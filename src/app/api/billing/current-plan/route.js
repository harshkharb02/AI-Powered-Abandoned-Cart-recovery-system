import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import { PLAN_CONFIGS } from "@/constants/plans";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function GET() {
  let session;

  try {
    // Get user session
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "GET",
        "/api/billing/current-plan",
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
        "GET",
        "/api/billing/current-plan",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get current plan: only active or trialing plans are considered "current"
    // Pending plans are not active - they mean payment hasn't been confirmed yet
    // Priority: trialing > active (most recent first)
    const currentPlan = await UserPlan.findOne({
      userId: user._id,
      status: {
        $in: ["active", "trialing"],
      },
    }).sort({ createdAt: -1 });

    // Get all plans for history
    const allPlans = await UserPlan.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(10);

    const history = allPlans.map((plan) => ({
      plan: plan.plan,
      startDate: plan.startDate,
      endDate: plan.endDate || new Date(),
      reason: plan.history?.[0]?.reason || "started",
      price: plan.billing.monthlyPrice,
      status: plan.status,
    }));

    if (!currentPlan) {
      return NextResponse.json({
        success: true,
        plan: null,
        history: history,
        message: "No active plan found",
      });
    }

    // Get plan configuration
    const planConfig = PLAN_CONFIGS[currentPlan.plan];

    // Format plan data for frontend
    const formattedPlan = {
      _id: currentPlan._id,
      plan: currentPlan.plan,
      planName: planConfig?.name || currentPlan.plan,
      status: currentPlan.status,
      monthlyPrice: currentPlan.billing.monthlyPrice,
      currency: currentPlan.billing.currency,
      billingCycle: currentPlan.billing.billingCycle,
      startDate: currentPlan.startDate,
      endDate: currentPlan.endDate,
      nextBillingDate: currentPlan.nextBillingDate,
      lastPaymentDate: currentPlan.lastPaymentDate,
      limits: currentPlan.limits,
      currentPeriodLimits: currentPlan.currentPeriodLimits,
      trial: currentPlan.trial,
      isTrialActive: currentPlan.isTrialActive,
      isActive: currentPlan.isActive,
    };

    logApiSuccess("GET", "/api/billing/current-plan", 200, session.user, {
      plan: currentPlan.plan,
      status: currentPlan.status,
    });

    return NextResponse.json({
      success: true,
      plan: formattedPlan,
      history: history,
    });
  } catch (error) {
    logApiError("GET", "/api/billing/current-plan", 500, error, session?.user);

    return NextResponse.json(
      { success: false, error: "Failed to fetch current plan" },
      { status: 500 }
    );
  }
}
