import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import UsageLog from "@/models/UsageLog";
import Agent from "@/models/Agent";
import ShopifyShop from "@/models/ShopifyShop";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function GET() {
  let session;

  try {
    // Get user session
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "GET",
        "/api/billing/usage",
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
        "/api/billing/usage",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get current plan
    const currentPlan = await UserPlan.findOne({
      userId: user._id,
      status: { $in: ["active", "trialing"] },
    }).sort({ createdAt: -1 });

    if (!currentPlan) {
      return NextResponse.json({
        success: true,
        usage: {
          abandonedCallsUsed: 0,
          abandonedSmsUsed: 0,
          agentsUsed: 0,
          storesUsed: 0,
          totalCost: 0,
          currentPeriod: {
            startDate: new Date(),
            endDate: new Date(),
          },
        },
      });
    }

    // Get current billing period
    const periodStart = currentPlan.currentPeriodLimits.periodStartDate;
    const periodEnd = currentPlan.currentPeriodLimits.periodEndDate;
    const billingPeriod = new Date().toISOString().slice(0, 7); // YYYY-MM format

    // Get usage statistics for current period
    const usageStats = await UsageLog.getUsageSummary(user._id, billingPeriod);

    // Get current resource counts
    const [agentsCount, storesCount] = await Promise.all([
      Agent.countDocuments({ userId: user._id }),
      ShopifyShop.countDocuments({ userId: user._id }),
    ]);

    // Calculate total cost for current period
    const totalCost = Object.values(usageStats).reduce(
      (sum, stat) => sum + (stat.totalAmount || 0),
      0
    );

    // Format usage data
    const formattedUsage = {
      abandonedCallsUsed: usageStats.call?.count || 0,
      abandonedSmsUsed: usageStats.sms?.count || 0,
      agentsUsed: agentsCount,
      storesUsed: storesCount,
      totalCost: totalCost,
      currentPeriod: {
        startDate: periodStart,
        endDate: periodEnd,
        isTrial: currentPlan.currentPeriodLimits.isTrial,
      },
      detailedUsage: {
        calls: {
          count: usageStats.call?.count || 0,
          totalDuration: usageStats.call?.totalDuration || 0,
          totalCost: usageStats.call?.totalAmount || 0,
          recoveredRevenue: usageStats.call?.totalRecoveredRevenue || 0,
        },
        sms: {
          count: usageStats.sms?.count || 0,
          totalCost: usageStats.sms?.totalAmount || 0,
        },
        agents: {
          count: agentsCount,
          totalCost: usageStats.agent_creation?.totalAmount || 0,
        },
        stores: {
          count: storesCount,
          totalCost: usageStats.store_connection?.totalAmount || 0,
        },
        api: {
          count: usageStats.api_call?.count || 0,
          totalCost: usageStats.api_call?.totalAmount || 0,
        },
      },
    };

    logApiSuccess("GET", "/api/billing/usage", 200, session.user, {
      abandonedCallsUsed: formattedUsage.abandonedCallsUsed,
      agentsUsed: formattedUsage.agentsUsed,
      storesUsed: formattedUsage.storesUsed,
      totalCost: formattedUsage.totalCost,
    });

    return NextResponse.json({
      success: true,
      usage: formattedUsage,
    });
  } catch (error) {
    console.error("Error fetching usage statistics:", error);

    logApiError("GET", "/api/billing/usage", 500, error, session?.user);

    return NextResponse.json(
      { success: false, error: "Failed to fetch usage statistics" },
      { status: 500 }
    );
  }
}
