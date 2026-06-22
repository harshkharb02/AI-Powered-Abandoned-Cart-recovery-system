import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function GET() {
  let session;

  try {
    // Get user session
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "GET",
        "/api/billing/history",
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
        "/api/billing/history",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get all user plans with history
    const userPlans = await UserPlan.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(10);

    // Format plan history
    const planHistory = [];
    const billingHistory = [];

    userPlans.forEach((plan) => {
      // Add plan history entries
      if (plan.history && plan.history.length > 0) {
        plan.history.forEach((entry) => {
          planHistory.push({
            plan: entry.plan,
            startDate: entry.startDate,
            endDate: entry.endDate,
            reason: entry.reason,
            price: entry.price,
            status: entry.status,
          });
        });
      }

      // Add billing entries for each plan
      if (plan.billing.monthlyPrice > 0) {
        billingHistory.push({
          id: plan._id,
          description: `${
            plan.plan.charAt(0).toUpperCase() + plan.plan.slice(1)
          } Plan - ${plan.billing.billingCycle}`,
          amount: plan.billing.monthlyPrice * 100, // Convert to cents
          currency: plan.billing.currency,
          date: plan.startDate,
          status: plan.status,
          plan: plan.plan,
          billingCycle: plan.billing.billingCycle,
        });
      }

      // Add trial entries
      if (plan.trial && plan.trial.isActive) {
        billingHistory.push({
          id: `${plan._id}_trial`,
          description: "Free Trial",
          amount: 0,
          currency: plan.billing.currency,
          date: plan.trial.startDate,
          status: "completed",
          plan: "free_trial",
          billingCycle: "trial",
        });
      }
    });

    // Sort billing history by date (newest first)
    billingHistory.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Sort plan history by start date (newest first)
    planHistory.sort((a, b) => new Date(b.startDate) - new Date(a.startDate));

    logApiSuccess("GET", "/api/billing/history", 200, session.user, {
      planHistoryCount: planHistory.length,
      billingHistoryCount: billingHistory.length,
    });

    return NextResponse.json({
      success: true,
      history: {
        planHistory,
        billingHistory,
      },
    });
  } catch (error) {
    console.error("Error fetching billing history:", error);

    logApiError("GET", "/api/billing/history", 500, error, session?.user);

    return NextResponse.json(
      { success: false, error: "Failed to fetch billing history" },
      { status: 500 }
    );
  }
}
