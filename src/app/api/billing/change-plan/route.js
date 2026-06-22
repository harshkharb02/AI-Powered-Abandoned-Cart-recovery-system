import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import { PLAN_CONFIGS } from "@/constants/plans";
import userAlertService from "@/services/UserAlertService";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function POST(request) {
  let session;

  try {
    // Get user session
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "POST",
        "/api/billing/change-plan",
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
        "/api/billing/change-plan",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get request body
    const { plan } = await request.json();

    if (!plan) {
      return NextResponse.json({ error: "Plan is required" }, { status: 400 });
    }

    // Validate plan
    if (!PLAN_CONFIGS[plan]) {
      return NextResponse.json(
        { error: "Invalid plan selected" },
        { status: 400 }
      );
    }

    // Check if plan is available (not coming soon)
    const availablePlans = ["free_trial", "starter"];
    if (!availablePlans.includes(plan)) {
      return NextResponse.json(
        { error: "This plan is not currently available" },
        { status: 400 }
      );
    }

    // Get current plan
    const currentPlan = await UserPlan.findOne({
      userId: user._id,
      status: { $in: ["active", "trialing"] },
    });

    if (currentPlan && currentPlan.plan === plan) {
      return NextResponse.json(
        { error: "You are already on this plan" },
        { status: 400 }
      );
    }

    // Create or upgrade plan
    let newPlan;
    if (plan === "free_trial") {
      // For free trial, use createTrialPlan to get proper 7-day duration
      newPlan = await UserPlan.createTrialPlan(user._id);
    } else {
      // For paid plans, use upgradePlan
      newPlan = await UserPlan.upgradePlan(user._id, plan, "user_upgrade");
    }

    // Update user's subscription information
    const planConfig = PLAN_CONFIGS[plan];
    const isFreeTrial = plan === "free_trial";

    await User.findOneAndUpdate(
      { _id: user._id },
      {
        $set: {
          "subscription.plan": plan,
          "subscription.status": isFreeTrial ? "trialing" : "active",
          "subscription.limits": planConfig,
          "subscription.currentBillingPeriod": {
            startDate: newPlan.startDate,
            endDate: newPlan.endDate,
            isTrial: isFreeTrial,
            maxAbandonedCalls: planConfig.abandonedCalls,
            maxAbandonedSms: planConfig.abandonedSms,
          },
          "subscription.currentPeriodUsage": {
            abandonedCallsUsed: 0,
            abandonedSmsUsed: 0,
            lastUpdated: new Date(),
          },
          "subscription.nextBillingDate": newPlan.endDate,
          "subscription.monthlyPrice": planConfig.monthlyPrice,
        },
      }
    );

    // Check and resolve any related alerts
    await userAlertService.checkAndResolveAlerts(user._id, {
      subscription: {
        status: plan === "free_trial" ? "trialing" : "active",
        currentBillingPeriod: {
          maxAbandonedCalls: planConfig.abandonedCalls,
        },
      },
    });

    logApiSuccess("POST", "/api/billing/change-plan", 200, session.user, {
      oldPlan: currentPlan?.plan || "none",
      newPlan: plan,
    });

    return NextResponse.json({
      success: true,
      message: `Successfully changed to ${planConfig.name} plan`,
      plan: {
        id: newPlan._id,
        plan: newPlan.plan,
        planName: planConfig.name,
        status: newPlan.status,
        monthlyPrice: newPlan.billing.monthlyPrice,
        currency: newPlan.billing.currency,
        billingCycle: newPlan.billing.billingCycle,
        startDate: newPlan.startDate,
        endDate: newPlan.endDate,
        nextBillingDate: newPlan.nextBillingDate,
        limits: newPlan.limits,
      },
    });
  } catch (error) {
    console.error("Error changing plan:", error);

    logApiError("POST", "/api/billing/change-plan", 500, error, session?.user, {
      plan: (await request.json()).plan,
    });

    return NextResponse.json(
      { success: false, error: "Failed to change plan" },
      { status: 500 }
    );
  }
}
