import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import { cancelSubscription } from "@/lib/razorpay";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

/**
 * Reset/Cancel current user plan for testing purposes
 * This allows users to select a new plan
 */
export async function POST(request) {
  let session;

  try {
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "POST",
        "/api/billing/reset-plan",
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
        "/api/billing/reset-plan",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Find active plan
    const activePlan = await UserPlan.findOne({
      userId: user._id,
      status: { $in: ["active", "trialing", "pending", "past_due"] },
    });

    // Cancel Razorpay subscription if exists
    if (activePlan?.razorpay?.subscriptionId) {
      try {
        await cancelSubscription(activePlan.razorpay.subscriptionId, false);
        console.log(
          `✅ Canceled Razorpay subscription: ${activePlan.razorpay.subscriptionId}`
        );
      } catch (razorpayError) {
        console.error("Error canceling Razorpay subscription:", razorpayError);
        // Continue even if Razorpay cancel fails
      }
    }

    // Cancel all active plans for this user
    if (activePlan) {
      activePlan.status = "canceled";
      activePlan.endDate = new Date();
      await activePlan.save();
      console.log(`✅ Canceled plan: ${activePlan.plan}`);
    }

    // Reset user subscription to free trial
    await User.findByIdAndUpdate(user._id, {
      $set: {
        "subscription.plan": "free_trial",
        "subscription.status": "trialing",
        "subscription.limits": {
          abandonedCalls: 25,
          abandonedSms: 0,
          maxAgents: 1,
          maxStores: 1,
          hasDedicatedNumber: false,
          hasApiAccess: false,
          hasMultiAgent: false,
        },
        "subscription.currentBillingPeriod": {
          startDate: new Date(),
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          isTrial: true,
          maxAbandonedCalls: 25,
          maxAbandonedSms: 0,
        },
        "subscription.currentPeriodUsage": {
          abandonedCallsUsed: 0,
          abandonedSmsUsed: 0,
          lastUpdated: new Date(),
        },
        "subscription.isTrialActive": true,
        "subscription.trialEndDate": new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
        "subscription.monthlyPrice": 0,
        "razorpay.subscriptionId": null,
      },
    });

    logApiSuccess("POST", "/api/billing/reset-plan", 200, session.user, {
      oldPlan: activePlan?.plan || "none",
      newPlan: "free_trial",
    });

    return NextResponse.json({
      success: true,
      message: "Plan reset successfully. You can now select a new plan.",
      plan: {
        id: "free_trial",
        name: "Free Trial",
        status: "trialing",
      },
    });
  } catch (error) {
    console.error("Error resetting plan:", error);

    logApiError(
      "POST",
      "/api/billing/reset-plan",
      500,
      error,
      session?.user,
      {}
    );

    return NextResponse.json(
      { success: false, error: "Failed to reset plan" },
      { status: 500 }
    );
  }
}
