import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import AbandonedCart from "@/models/AbandonedCart";
import ProcessedCallQueue from "@/models/ProcessedCallQueue";
import Cart from "@/models/Cart";
import Agent from "@/models/Agent";
import ShopifyShop from "@/models/ShopifyShop";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { startOfDay, endOfDay, subDays, format } from "date-fns";
import {
  logApiError,
  logApiSuccess,
  logAuthFailure,
  logBusinessEvent,
} from "@/lib/apiLogger";

export async function GET(request) {
  let session;

  try {
    // Get user session
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure("GET", "/api/dashboard", null, "No session or user email");
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get("shopId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!shopId) {
      return NextResponse.json(
        { error: "Shop ID is required" },
        { status: 400 }
      );
    }

    // Get shop timezone
    const shop = await ShopifyShop.findById(shopId);
    if (!shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    const timezone = shop.shopifyShopInfo?.iana_timezone || "America/New_York";

    // Parse and convert dates to UTC
    let startDateUTC, endDateUTC;

    if (startDate && endDate) {
      // Convert from shop timezone to UTC
      const startOfDayInShop = startOfDay(new Date(startDate));
      const endOfDayInShop = endOfDay(new Date(endDate));

      startDateUTC = fromZonedTime(startOfDayInShop, timezone);
      endDateUTC = fromZonedTime(endOfDayInShop, timezone);
    } else {
      // Default to last 30 days
      const now = new Date();
      const thirtyDaysAgo = subDays(now, 30);

      const startOfDayInShop = startOfDay(thirtyDaysAgo);
      const endOfDayInShop = endOfDay(now);

      startDateUTC = fromZonedTime(startOfDayInShop, timezone);
      endDateUTC = fromZonedTime(endOfDayInShop, timezone);
    }

    // Get all abandoned carts for the shop in the date range
    const abandonedCarts = await AbandonedCart.find({
      shopId: shopId,
      abandonedAt: {
        $gte: startDateUTC,
        $lte: endDateUTC,
      },
    }).populate("cartId", "totalPrice currency");

    // Get all processed calls for the shop in the date range
    const processedCalls = await ProcessedCallQueue.find({
      shopId: shopId,
      addedAt: {
        $gte: startDateUTC,
        $lte: endDateUTC,
      },
    });

    // Get agents for the shop
    const agents = await Agent.find({
      userId: session.user.id,
      type: "abandoned-cart",
    });

    // Calculate analytics
    const analytics = calculateAnalytics(
      abandonedCarts,
      processedCalls,
      agents,
      timezone
    );

    logApiSuccess("GET", "/api/dashboard", session.user.id, {
      shopId,
      dateRange: { startDate: startDateUTC, endDate: endDateUTC },
      analytics: {
        totalCalls: analytics.callsMade,
        conversionRate: analytics.conversionRate,
        revenue: analytics.revenue,
      },
    });

    return NextResponse.json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    console.error("Dashboard API error:", error);
    logApiError("GET", "/api/dashboard", 500, error, session?.user?.id, {
      errorMessage: error.message,
    });

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

function calculateAnalytics(abandonedCarts, processedCalls, agents, timezone) {
  // Basic metrics
  const totalAbandonedCarts = abandonedCarts.length;
  const totalCalls = processedCalls.length;

  // Calculate conversions (carts marked as converted or recovered)
  const convertedCarts = abandonedCarts.filter(
    (cart) => cart.orderStage === "converted" || cart.orderStage === "recovered"
  );

  const conversionRate =
    totalAbandonedCarts > 0
      ? Math.round((convertedCarts.length / totalAbandonedCarts) * 100)
      : 0;

  // Calculate revenue from converted carts
  const totalRevenue = convertedCarts.reduce((sum, cart) => {
    const cartValue = parseFloat(cart.cartId?.totalPrice || 0);
    return sum + cartValue;
  }, 0);

  // Calculate average call duration
  const callsWithDuration = processedCalls.filter((call) => call.duration > 0);
  const avgCallDuration =
    callsWithDuration.length > 0
      ? Math.round(
          callsWithDuration.reduce((sum, call) => sum + call.duration, 0) /
            callsWithDuration.length
        )
      : 0;

  // Calculate calls by status
  const callsByStatus = {
    picked: processedCalls.filter((call) => call.picked).length,
    notPicked: processedCalls.filter((call) => !call.picked).length,
  };

  // Calculate calls by outcome
  const callsByOutcome = processedCalls.reduce((acc, call) => {
    const outcome = call.callOutcome || "unknown";
    acc[outcome] = (acc[outcome] || 0) + 1;
    return acc;
  }, {});

  // Calculate abandoned carts by time period
  const now = new Date();
  const sevenDaysAgo = subDays(now, 7);
  const thirtyDaysAgo = subDays(now, 30);
  const ninetyDaysAgo = subDays(now, 90);

  const abandonedCartsLast7Days = abandonedCarts.filter(
    (cart) => cart.abandonedAt >= sevenDaysAgo
  ).length;

  const abandonedCartsLast30Days = abandonedCarts.filter(
    (cart) => cart.abandonedAt >= thirtyDaysAgo
  ).length;

  const abandonedCartsLast90Days = abandonedCarts.filter(
    (cart) => cart.abandonedAt >= ninetyDaysAgo
  ).length;

  // Generate trend data for charts
  const trendData = generateTrendData(abandonedCarts, processedCalls, timezone);

  // Calculate agent performance
  const agentPerformance = calculateAgentPerformance(
    agents,
    processedCalls,
    abandonedCarts
  );

  return {
    // Top metrics
    callsMade: totalCalls,
    avgCallTime: avgCallDuration,
    conversionRate: conversionRate,
    revenue: Math.round(totalRevenue * 100) / 100, // Round to 2 decimal places

    // Abandoned carts summary
    abandonedCarts: {
      last7Days: abandonedCartsLast7Days,
      last30Days: abandonedCartsLast30Days,
      last90Days: abandonedCartsLast90Days,
    },

    // Trend data for charts
    trends: {
      abandonedCarts: trendData.abandonedCarts,
      conversionRate: trendData.conversionRate,
    },

    // Agent performance
    agentPerformance: agentPerformance,

    // Additional metrics
    callsByStatus,
    callsByOutcome,
    totalAbandonedCarts,
    convertedCarts: convertedCarts.length,
  };
}

function generateTrendData(abandonedCarts, processedCalls, timezone) {
  // Generate data for the last 30 days
  const days = 30;
  const trendData = {
    abandonedCarts: [],
    conversionRate: [],
  };

  for (let i = days - 1; i >= 0; i--) {
    const date = subDays(new Date(), i);
    const startOfDayUTC = fromZonedTime(startOfDay(date), timezone);
    const endOfDayUTC = fromZonedTime(endOfDay(date), timezone);

    // Count abandoned carts for this day
    const dayAbandonedCarts = abandonedCarts.filter(
      (cart) =>
        cart.abandonedAt >= startOfDayUTC && cart.abandonedAt <= endOfDayUTC
    );

    // Count conversions for this day
    const dayConversions = dayAbandonedCarts.filter(
      (cart) =>
        cart.orderStage === "converted" || cart.orderStage === "recovered"
    );

    const conversionRate =
      dayAbandonedCarts.length > 0
        ? Math.round((dayConversions.length / dayAbandonedCarts.length) * 100)
        : 0;

    const dateLabel = format(date, "MMM dd");

    trendData.abandonedCarts.push({
      date: dateLabel,
      value: dayAbandonedCarts.length,
    });

    trendData.conversionRate.push({
      date: dateLabel,
      value: conversionRate,
    });
  }

  return trendData;
}

function calculateAgentPerformance(agents, processedCalls, abandonedCarts) {
  return agents.map((agent) => {
    const agentCalls = processedCalls.filter(
      (call) => call.agentId && call.agentId.toString() === agent._id.toString()
    );
    const agentAbandonedCarts = abandonedCarts.filter(
      (cart) => cart.agentId && cart.agentId.toString() === agent._id.toString()
    );

    const successfulCalls = agentCalls.filter((call) => call.picked).length;
    const successRate =
      agentCalls.length > 0
        ? Math.round((successfulCalls / agentCalls.length) * 100)
        : 0;

    const avgDuration =
      agentCalls.length > 0
        ? Math.round(
            agentCalls.reduce((sum, call) => sum + (call.duration || 0), 0) /
              agentCalls.length
          )
        : 0;

    // Calculate revenue from this agent's converted carts
    const convertedCarts = agentAbandonedCarts.filter(
      (cart) =>
        cart.orderStage === "converted" || cart.orderStage === "recovered"
    );

    const revenue = convertedCarts.reduce((sum, cart) => {
      const cartValue = parseFloat(cart.cartId?.totalPrice || 0);
      return sum + cartValue;
    }, 0);

    return {
      agent: agent.name || "Unknown Agent",
      calls: agentCalls.length,
      avgDuration: `${Math.floor(avgDuration / 60)}m ${avgDuration % 60}s`,
      successRate: successRate,
      revenue: Math.round(revenue * 100) / 100,
    };
  });
}
