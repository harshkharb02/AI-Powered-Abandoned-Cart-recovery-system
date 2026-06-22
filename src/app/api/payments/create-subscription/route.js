import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import {
  createSubscriptionOrder,
  getOrCreateRazorpayCustomer,
} from "@/lib/razorpay";
import { PLAN_CONFIGS, RAZORPAY_PLAN_IDS } from "@/constants/plans";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function POST(request) {
  let session;
  let planId;

  try {
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "POST",
        "/api/payments/create-subscription",
        null,
        "No session or user email"
      );
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();

    // Find user
    const user = await User.findOne({ email: session.user.email });

    if (!user) {
      logAuthFailure(
        "POST",
        "/api/payments/create-subscription",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    planId = body.planId;

    if (!planId) {
      return NextResponse.json(
        { error: "Plan ID is required" },
        { status: 400 }
      );
    }

    // Validate plan
    if (!PLAN_CONFIGS[planId]) {
      return NextResponse.json(
        { error: "Invalid plan selected" },
        { status: 400 }
      );
    }

    const planConfig = PLAN_CONFIGS[planId];

    // For free trial, activate immediately without payment
    if (planId === "free_trial") {
      try {
        // End current plan if exists
        const currentPlan = await UserPlan.findOne({
          userId: user._id,
          status: { $in: ["active", "trialing"] },
        });

        if (currentPlan) {
          currentPlan.status = "canceled";
          currentPlan.endDate = new Date();
          currentPlan.history.push({
            plan: currentPlan.plan,
            startDate: currentPlan.startDate,
            endDate: currentPlan.endDate,
            reason: "upgrade",
            price: currentPlan.billing.monthlyPrice,
            status: currentPlan.status,
          });
          await currentPlan.save();
        }

        // Create trial plan
        const userPlan = await UserPlan.createTrialPlan(user._id);

        // Update user's subscription
        const trialEndDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await User.findByIdAndUpdate(user._id, {
          $set: {
            "subscription.plan": "free_trial",
            "subscription.status": "trialing",
            "subscription.limits": planConfig,
            "subscription.currentBillingPeriod": {
              startDate: new Date(),
              endDate: trialEndDate,
              isTrial: true,
              maxAbandonedCalls: planConfig.abandonedCalls,
              maxAbandonedSms: planConfig.abandonedSms,
            },
            "subscription.currentPeriodUsage": {
              abandonedCallsUsed: 0,
              abandonedSmsUsed: 0,
              lastUpdated: new Date(),
            },
            "subscription.userPlanId": userPlan._id,
            "subscription.trialEndDate": trialEndDate,
            "subscription.isTrialActive": true,
            "subscription.monthlyPrice": 0,
          },
        });

        logApiSuccess(
          "POST",
          "/api/payments/create-subscription",
          200,
          session.user,
          {
            plan: planId,
            type: "free_trial",
          }
        );

        return NextResponse.json({
          success: true,
          free: true,
          plan: planId,
          message: "Free trial activated successfully",
          userPlan: {
            id: userPlan._id,
            plan: userPlan.plan,
            status: userPlan.status,
          },
        });
      } catch (error) {
        console.error("Error activating free trial:", error);
        throw error;
      }
    }

    // For paid plans, create Razorpay subscription
    // First, get existing active plan to check for customerId and validate
    const existingPlan = await UserPlan.findOne({
      userId: user._id,
      status: { $in: ["active", "trialing", "pending", "past_due"] },
    });

    // If user has a pending subscription for the same plan, cancel it first
    if (existingPlan && existingPlan.plan === planId) {
      if (
        existingPlan.status === "pending" ||
        existingPlan.status === "past_due"
      ) {
        // Cancel the pending subscription in Razorpay if it exists
        if (existingPlan.razorpay?.subscriptionId) {
          try {
            const { cancelSubscription } = await import("@/lib/razorpay");
            await cancelSubscription(
              existingPlan.razorpay.subscriptionId,
              false
            );
            console.log(
              `✅ Cancelled stale Razorpay subscription: ${existingPlan.razorpay.subscriptionId}`
            );
          } catch (error) {
            console.error("Error cancelling pending subscription:", error);
            // If subscription is already expired/cancelled, that's fine - continue
            if (
              error.statusCode === 400 &&
              error.error?.code === "BAD_REQUEST_ERROR"
            ) {
              console.log(
                `ℹ️ Subscription ${existingPlan.razorpay.subscriptionId} is already expired/cancelled - continuing`
              );
            }
            // Continue anyway - we'll create a new one
          }
        }

        // Update status to cancelled
        existingPlan.status = "canceled";
        existingPlan.endDate = new Date();
        await existingPlan.save();

        // Continue to create new subscription
      } else if (existingPlan.status === "active") {
        return NextResponse.json(
          { error: "You already have this plan active" },
          { status: 400 }
        );
      }
    }

    let customerId = existingPlan?.razorpay?.customerId;

    // Create Razorpay customer if doesn't exist
    // Reuse customerId from existing plan if available
    if (!customerId) {
      const customer = await getOrCreateRazorpayCustomer({
        name: user.name,
        email: user.email,
        userId: user._id.toString(),
      });
      customerId = customer.id;
    }

    // Create subscription order
    const subscriptionResult = await createSubscriptionOrder(
      customerId,
      planId,
      planConfig
    );

    // Create UserPlan entry with Razorpay subscription info
    const trialEndDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const billingStartDate = new Date();
    const billingEndDate = new Date(
      billingStartDate.getTime() + 30 * 24 * 60 * 60 * 1000
    ); // 30 days

    const userPlan = new UserPlan({
      userId: user._id,
      plan: planId,
      billing: {
        type: planConfig.billingType,
        monthlyPrice: planConfig.monthlyPrice,
        currency: planConfig.currency || "USD",
        billingCycle: "monthly",
      },
      startDate: billingStartDate,
      endDate: billingEndDate,
      nextBillingDate: billingEndDate,
      status: "pending", // Start as pending until payment confirmation
      limits: planConfig,
      currentPeriodLimits: {
        maxAbandonedCalls: planConfig.abandonedCalls,
        maxAbandonedSms: planConfig.abandonedSms,
        periodStartDate: billingStartDate,
        periodEndDate: billingEndDate,
        isTrial: false,
      },
      razorpay: {
        customerId: customerId,
        subscriptionId: subscriptionResult.subscription_id,
        planId: RAZORPAY_PLAN_IDS[planId],
        // Additional Razorpay response data
        subscriptionDetails: subscriptionResult.subscription || {},
      },
    });

    await userPlan.save();

    // Update user with subscription info
    await User.findByIdAndUpdate(user._id, {
      $set: {
        "subscription.plan": planId,
        "subscription.status": "pending",
        "subscription.limits": planConfig,
        "subscription.currentBillingPeriod": {
          startDate: billingStartDate,
          endDate: billingEndDate,
          isTrial: false,
          maxAbandonedCalls: planConfig.abandonedCalls,
          maxAbandonedSms: planConfig.abandonedSms,
        },
        "subscription.currentPeriodUsage": {
          abandonedCallsUsed: 0,
          abandonedSmsUsed: 0,
          lastUpdated: new Date(),
        },
        "subscription.userPlanId": userPlan._id,
        "subscription.monthlyPrice": planConfig.monthlyPrice,
        "subscription.nextBillingDate": billingEndDate,
      },
    });

    logApiSuccess(
      "POST",
      "/api/payments/create-subscription",
      200,
      session.user,
      {
        plan: planId,
        subscriptionId: subscriptionResult.subscription_id,
      }
    );

    return NextResponse.json({
      success: true,
      subscription: {
        id: subscriptionResult.subscription_id,
        customer_id: customerId,
        status: "created",
        order_id: subscriptionResult.subscription_id,
      },
      user: {
        name: user.name,
        email: user.email,
      },
      userPlan: {
        id: userPlan._id,
        plan: userPlan.plan,
        status: userPlan.status,
      },
    });
  } catch (error) {
    console.error("Error creating subscription:", error);

    logApiError(
      "POST",
      "/api/payments/create-subscription",
      500,
      error,
      session?.user,
      {
        planId: planId,
      }
    );

    return NextResponse.json(
      {
        success: false,
        error: "Failed to create subscription",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
