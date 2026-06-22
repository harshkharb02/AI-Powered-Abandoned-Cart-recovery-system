import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import { pauseSubscription } from "@/lib/razorpay";
import { SUBSCRIPTION_STATUS } from "@/constants/plans";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function POST(request) {
  let session;

  try {
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "POST",
        "/api/billing/pause-subscription",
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
        "/api/billing/pause-subscription",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get active subscription
    const userPlan = await UserPlan.findOne({
      userId: user._id,
      status: { $in: ["active", "trialing"] },
    });

    if (!userPlan) {
      return NextResponse.json(
        { error: "No active subscription found" },
        { status: 404 }
      );
    }

    // Check if user has Razorpay subscription
    if (!userPlan.razorpay?.subscriptionId) {
      return NextResponse.json(
        { error: "Cannot pause subscription without Razorpay integration" },
        { status: 400 }
      );
    }

    // Pause Razorpay subscription
    try {
      await pauseSubscription(userPlan.razorpay.subscriptionId);

      // Update local status
      userPlan.status = SUBSCRIPTION_STATUS.PAUSED;
      await userPlan.save();

      // Update user
      await User.findByIdAndUpdate(user._id, {
        $set: {
          "subscription.status": SUBSCRIPTION_STATUS.PAUSED,
        },
      });

      logApiSuccess(
        "POST",
        "/api/billing/pause-subscription",
        200,
        session.user,
        {
          plan: userPlan.plan,
          subscriptionId: userPlan.razorpay.subscriptionId,
        }
      );

      return NextResponse.json({
        success: true,
        message: "Subscription paused successfully",
      });
    } catch (razorpayError) {
      console.error("Error pausing Razorpay subscription:", razorpayError);

      logApiError(
        "POST",
        "/api/billing/pause-subscription",
        500,
        razorpayError,
        session.user,
        {
          subscriptionId: userPlan.razorpay.subscriptionId,
        }
      );

      return NextResponse.json(
        { error: "Failed to pause subscription in Razorpay" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error pausing subscription:", error);

    logApiError(
      "POST",
      "/api/billing/pause-subscription",
      500,
      error,
      session?.user,
      {}
    );

    return NextResponse.json(
      { success: false, error: "Failed to pause subscription" },
      { status: 500 }
    );
  }
}
