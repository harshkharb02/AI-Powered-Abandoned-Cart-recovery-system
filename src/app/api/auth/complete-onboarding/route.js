import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import subscriptionService from "@/services/subscriptionService";
import {
  logApiError,
  logApiSuccess,
  logAuthFailure,
  logDbOperation,
  logBusinessEvent,
} from "@/lib/apiLogger";

export async function POST(req) {
  try {
    const session = await auth();

    if (!session) {
      logAuthFailure(
        "POST",
        "/api/auth/complete-onboarding",
        null,
        "No session"
      );
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Get timezone from request body
    const { timezone } = await req.json();
    const userTimezone = timezone || "UTC";

    await connectDB();

    // Check if user already has a plan
    const { default: UserPlan } = await import("@/models/UserPlan");
    const existingPlan = await UserPlan.findOne({
      userId: session.user.id,
      status: { $in: ["active", "trialing"] },
    });

    let userPlan;
    if (!existingPlan) {
      // Initialize trial plan only if one doesn't exist
      userPlan = await subscriptionService.initializeTrialPlan(session.user.id);
    } else {
      userPlan = existingPlan;
    }

    // Update user's onboarding status and timezone
    const updatedUser = await User.findByIdAndUpdate(
      session.user.id,
      {
        onboardingCompleted: true,
        timezone: userTimezone,
        updatedAt: new Date(),
      },
      { new: true }
    );

    if (!updatedUser) {
      logApiError(
        "POST",
        "/api/auth/complete-onboarding",
        404,
        new Error("User not found"),
        session.user.id
      );
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    logDbOperation("update", "User", session.user.id, {
      operation: "complete_onboarding",
      previousStatus: false,
      newStatus: true,
    });

    logDbOperation("create", "UserPlan", session.user.id, {
      operation: "initialize_trial_plan",
      planId: userPlan._id,
      plan: userPlan.plan,
    });

    logBusinessEvent("onboarding_completed", session.user.id, {
      email: updatedUser.email,
      provider: updatedUser.provider,
      timezone: userTimezone,
      planId: userPlan._id,
      plan: userPlan.plan,
    });

    logApiSuccess(
      "POST",
      "/api/auth/complete-onboarding",
      200,
      session.user.id,
      {
        email: updatedUser.email,
        planId: userPlan._id,
      }
    );

    return NextResponse.json(
      {
        message: "Onboarding completed successfully",
        user: {
          id: updatedUser._id.toString(),
          email: updatedUser.email,
          name: updatedUser.name,
          image: updatedUser.image,
          emailVerified: updatedUser.emailVerified,
          provider: updatedUser.provider,
          onboardingCompleted: updatedUser.onboardingCompleted,
          subscription: updatedUser.subscription,
          createdAt: updatedUser.createdAt,
          updatedAt: updatedUser.updatedAt,
        },
        plan: {
          id: userPlan._id,
          plan: userPlan.plan,
          status: userPlan.status,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    logApiError(
      "POST",
      "/api/auth/complete-onboarding",
      500,
      error,
      session?.user?.id
    );
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
