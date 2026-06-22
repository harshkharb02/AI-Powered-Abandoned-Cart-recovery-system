import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import { resumeSubscription } from "@/lib/razorpay";
import { SUBSCRIPTION_STATUS } from "@/constants/plans";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function POST(request) {
  let session;

  try {
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "POST",
        "/api/billing/resume-subscription",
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
        "/api/billing/resume-subscription",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get paused subscription
    const userPlan = await UserPlan.findOne({
      userId: user._id,
      status: SUBSCRIPTION_STATUS.PAUSED,
    });

    if (!userPlan) {
      return NextResponse.json(
        { error: "No paused subscription found" },
        { status: 404 }
      );
    }

    // Check if user has Razorpay subscription
    if (!userPlan.razorpay?.subscriptionId) {
      return NextResponse.json(
        { error: "Cannot resume subscription without Razorpay integration" },
        { status: 400 }
      );
    }

    // Resume Razorpay subscription
    try {
      await resumeSubscription(userPlan.razorpay.subscriptionId);

      // Update local status
      userPlan.status = SUBSCRIPTION_STATUS.ACTIVE;
      await userPlan.save();

      // Update user
      await User.findByIdAndUpdate(user._id, {
        $set: {
          "subscription.status": SUBSCRIPTION_STATUS.ACTIVE,
        },
      });

      logApiSuccess(
        "POST",
        "/api/billing/resume-subscription",
        200,
        session.user,
        {
          plan: userPlan.plan,
          subscriptionId: userPlan.razorpay.subscriptionId,
        }
      );

      return NextResponse.json({
        success: true,
        message: "Subscription resumed successfully",
      });
    } catch (razorpayError) {
      console.error("Error resuming Razorpay subscription:", razorpayError);

      logApiError(
        "POST",
        "/api/billing/resume-subscription",
        500,
        razorpayError,
        session.user,
        {
          subscriptionId: userPlan.razorpay.subscriptionId,
        }
      );

      return NextResponse.json(
        { error: "Failed to resume subscription in Razorpay" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error resuming subscription:", error);

    logApiError(
      "POST",
      "/api/billing/resume-subscription",
      500,
      error,
      session?.user,
      {}
    );

    return NextResponse.json(
      { success: false, error: "Failed to resume subscription" },
      { status: 500 }
    );
  }
}
