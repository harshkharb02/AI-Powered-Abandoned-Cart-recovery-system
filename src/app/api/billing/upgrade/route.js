import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import { cancelSubscription } from "@/lib/razorpay";
import {
  getOrCreateRazorpayCustomer,
  createSubscriptionOrder,
} from "@/lib/razorpay";
import { RAZORPAY_PLAN_IDS } from "@/constants/plans";
import { SUBSCRIPTION_STATUS } from "@/constants/plans";
import { PLAN_CONFIGS } from "@/constants/plans";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function POST(request) {
  let session;
  let planId;

  try {
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "POST",
        "/api/billing/upgrade",
        null,
        "No session or user email"
      );
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();

    const user = await User.findOne({ email: session.user.email });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    planId = body.planId;

    if (!planId || !PLAN_CONFIGS[planId]) {
      return NextResponse.json(
        { error: "Invalid plan selected" },
        { status: 400 }
      );
    }

    const planConfig = PLAN_CONFIGS[planId];

    // Get current active or trialing plan (pending plans are not considered active)
    const currentPlan = await UserPlan.findOne({
      userId: user._id,
      status: { $in: ["active", "trialing"] },
    });

    // Get any pending plans (these will be cancelled when creating new subscription)
    const pendingPlans = await UserPlan.find({
      userId: user._id,
      status: "pending",
    });

    // Cancel/expire any existing pending plans before creating new one
    if (pendingPlans.length > 0) {
      for (const pendingPlan of pendingPlans) {
        // Try to cancel Razorpay subscription if it exists
        if (pendingPlan.razorpay?.subscriptionId) {
          try {
            await cancelSubscription(
              pendingPlan.razorpay.subscriptionId,
              false
            );
          } catch (error) {
            console.error("Error canceling pending subscription:", error);
          }
        }
        // Mark pending plan as cancelled/expired
        pendingPlan.status = "canceled";
        pendingPlan.endDate = new Date();
        await pendingPlan.save();
      }
    }

    // If trying to upgrade to the same plan as current active/trialing plan
    if (currentPlan?.plan === planId) {
      return NextResponse.json(
        { error: "You are already on this plan" },
        { status: 400 }
      );
    }

    // For free trial or paid plans starting from free trial
    if (!currentPlan && (planId === "free_trial" || planId === "starter")) {
      // If it's free trial, activate immediately
      if (planId === "free_trial") {
        const userPlan = await UserPlan.createTrialPlan(user._id);
        const planConfig = PLAN_CONFIGS[planId];

        await User.findByIdAndUpdate(user._id, {
          $set: {
            "subscription.plan": "free_trial",
            "subscription.status": "trialing",
            "subscription.userPlanId": userPlan._id,
            "subscription.isTrialActive": true,
            "subscription.limits": planConfig,
            "subscription.currentBillingPeriod": {
              startDate: userPlan.startDate,
              endDate: userPlan.endDate,
              isTrial: true,
              maxAbandonedCalls: planConfig.abandonedCalls,
              maxAbandonedSms: planConfig.abandonedSms,
            },
            "subscription.currentPeriodUsage": {
              abandonedCallsUsed: 0,
              abandonedSmsUsed: 0,
              lastUpdated: new Date(),
            },
            "subscription.monthlyPrice": 0,
          },
        });
        return NextResponse.json({ success: true, userPlan });
      }
    }

    // Get or create Razorpay customer
    let customerId = currentPlan?.razorpay?.customerId;

    if (!customerId) {
      const customer = await getOrCreateRazorpayCustomer({
        name: user.name,
        email: user.email,
        userId: user._id.toString(),
      });
      customerId = customer.id;
    }

    // Cancel existing subscription if upgrading
    if (currentPlan?.razorpay?.subscriptionId) {
      try {
        await cancelSubscription(currentPlan.razorpay.subscriptionId, false);
        currentPlan.status = "canceled";
        currentPlan.endDate = new Date();
        await currentPlan.save();
      } catch (error) {
        console.error("Error canceling previous subscription:", error);
      }
    }

    // Create new subscription
    const subscriptionResult = await createSubscriptionOrder(
      customerId,
      planId,
      planConfig
    );

    // Create new UserPlan
    const billingStartDate = new Date();
    const billingEndDate = new Date(
      billingStartDate.getTime() + 30 * 24 * 60 * 60 * 1000
    );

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
      status: "pending",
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
      },
      history: currentPlan
        ? [
            ...currentPlan.history,
            {
              plan: currentPlan.plan,
              startDate: currentPlan.startDate,
              endDate: currentPlan.endDate,
              reason: "upgrade",
              price: currentPlan.billing.monthlyPrice,
              status: currentPlan.status,
            },
          ]
        : [],
    });

    await userPlan.save();

    // DO NOT update user's subscription yet - wait for payment confirmation
    // User stays on current plan until payment is confirmed via webhook

    logApiSuccess("POST", "/api/billing/upgrade", 200, session.user, {
      oldPlan: currentPlan?.plan || "none",
      newPlan: planId,
      subscriptionId: subscriptionResult.subscription_id,
    });

    return NextResponse.json({
      success: true,
      message: "Upgrade successful. Payment required.",
      subscription: {
        id: subscriptionResult.subscription_id,
        status: "created",
      },
    });
  } catch (error) {
    console.error("Error upgrading plan:", error);

    logApiError("POST", "/api/billing/upgrade", 500, error, session?.user, {
      planId: planId,
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to upgrade plan",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
