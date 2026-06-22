import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import userAlertService from "@/services/UserAlertService";
import {
  logApiError,
  logApiSuccess,
  logAuthFailure,
} from "@/lib/apiLogger";

export async function POST(request) {
  let session;

  try {
    // Get user session
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure("POST", "/api/user-alerts/dismiss", null, "No session or user email");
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
        "/api/user-alerts/dismiss",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get alert ID from request body
    const { alertId } = await request.json();

    if (!alertId) {
      return NextResponse.json(
        { error: "Alert ID is required" },
        { status: 400 }
      );
    }

    // Dismiss the alert
    const dismissedAlert = await userAlertService.dismissAlert(alertId, user._id);

    logApiSuccess("POST", "/api/user-alerts/dismiss", 200, session.user, {
      alertId,
      alertType: dismissedAlert.type,
    });

    return NextResponse.json({
      success: true,
      message: "Alert dismissed successfully",
      alert: dismissedAlert,
    });
  } catch (error) {
    console.error("Error dismissing alert:", error);

    logApiError("POST", "/api/user-alerts/dismiss", 500, error, session?.user, {
      alertId: (await request.json()).alertId,
    });

    if (error.message === "Alert not found or access denied") {
      return NextResponse.json(
        { success: false, error: "Alert not found or access denied" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Failed to dismiss alert" },
      { status: 500 }
    );
  }
}
