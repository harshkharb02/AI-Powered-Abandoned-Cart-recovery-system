import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import userAlertService from "@/services/UserAlertService";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function GET(request) {
  let session;

  try {
    // Get user session
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "GET",
        "/api/user-alerts",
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
        "/api/user-alerts",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("active") === "true";
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 10;

    let alerts;
    let pagination = null;

    if (activeOnly) {
      // Get only active alerts
      alerts = await userAlertService.getActiveAlerts(user._id, limit);
    } else {
      // Get all alerts with pagination
      const result = await userAlertService.getAllAlerts(user._id, page, limit);
      alerts = result.alerts;
      pagination = result.pagination;
    }

    // Get alert statistics
    const stats = await userAlertService.getAlertStats(user._id);

    logApiSuccess("GET", "/api/user-alerts", 200, session.user, {
      alertCount: alerts.length,
      activeOnly,
      stats,
    });

    return NextResponse.json({
      success: true,
      alerts,
      stats,
      pagination,
    });
  } catch (error) {
    console.error("Error fetching user alerts:", error);

    logApiError("GET", "/api/user-alerts", 500, error, session?.user, {
      activeOnly: new URL(request.url).searchParams.get("active"),
      page: new URL(request.url).searchParams.get("page"),
      limit: new URL(request.url).searchParams.get("limit"),
    });

    return NextResponse.json(
      { success: false, error: "Failed to fetch alerts" },
      { status: 500 }
    );
  }
}
