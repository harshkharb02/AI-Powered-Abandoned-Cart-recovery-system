import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import { cancelSubscription } from "@/lib/razorpay";
import { SUBSCRIPTION_STATUS } from "@/constants/plans";
import { logApiError, logApiSuccess, logAuthFailure } from "@/lib/apiLogger";

export async function POST(request) {
  let session;

  try {
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "POST",
        "/api/billing/cancel-subscription",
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
        "/api/billing/cancel-subscription",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Parse optional body safely; also allow query param ?cancelAtCycleEnd=1
    let cancelAtCycleEnd = false;
    try {
      const url = new URL(request.url);
      const q = url.searchParams.get("cancelAtCycleEnd");
      if (q === "1" || q === "true") cancelAtCycleEnd = true;
      // Body may be empty
      const text = await request.text();
      if (text) {
        const body = JSON.parse(text);
        if (typeof body.cancelAtCycleEnd === "boolean") {
          cancelAtCycleEnd = body.cancelAtCycleEnd;
        }
      }
    } catch (_) {
      // ignore, default false
    }

    // Get active subscription
    const userPlan = await UserPlan.findOne({
      userId: user._id,
      status: { $in: ["active", "trialing", "past_due"] },
    });

    if (!userPlan) {
      return NextResponse.json(
        { error: "No active subscription found" },
        { status: 404 }
      );
    }

    // Check if user has Razorpay subscription
    if (!userPlan.razorpay?.subscriptionId) {
      // For free trial or manual subscriptions, just update status
      userPlan.status = SUBSCRIPTION_STATUS.CANCELED;
      userPlan.endDate = new Date();
      await userPlan.save();

      // Update user
      await User.findByIdAndUpdate(user._id, {
        $set: {
          "subscription.status": SUBSCRIPTION_STATUS.CANCELED,
        },
      });

      logApiSuccess(
        "POST",
        "/api/billing/cancel-subscription",
        200,
        session.user,
        {
          plan: userPlan.plan,
          type: "manual",
        }
      );

      return NextResponse.json({
        success: true,
        message: "Subscription cancelled successfully",
      });
    }

    // Cancel Razorpay subscription
    try {
      const rzSub = await cancelSubscription(
        userPlan.razorpay.subscriptionId,
        cancelAtCycleEnd
      );

      // Log the full Razorpay response for debugging
      console.log("🔍 Razorpay Cancel Response:", {
        subscriptionId: userPlan.razorpay.subscriptionId,
        cancelAtCycleEnd,
        razorpayResponse: rzSub,
        status: rzSub?.status,
        current_end: rzSub?.current_end,
        ended_at: rzSub?.ended_at,
        has_scheduled_changes: rzSub?.has_scheduled_changes,
        change_scheduled_at: rzSub?.change_scheduled_at,
      });

      // Update subscription details with Razorpay response
      userPlan.razorpay.subscriptionDetails = {
        ...(userPlan.razorpay.subscriptionDetails || {}),
        ...rzSub,
      };

      // Check if cancellation was immediately processed
      const isImmediateCancellation =
        rzSub.ended_at !== null && rzSub.ended_at > 0;
      const isScheduledCancellation = rzSub.has_scheduled_changes === true;

      // If immediate cancellation (ended_at is set), update status now
      if (isImmediateCancellation) {
        userPlan.status = SUBSCRIPTION_STATUS.CANCELED;
        userPlan.endDate = new Date(rzSub.ended_at * 1000);

        // Update user - payment cancelled but service continues until endDate
        await User.findByIdAndUpdate(user._id, {
          $set: {
            "subscription.status": SUBSCRIPTION_STATUS.CANCELED,
            "subscription.serviceEndDate": new Date(rzSub.ended_at * 1000),
          },
        });

        console.log(
          "✅ Subscription immediately cancelled - service until",
          userPlan.endDate
        );
      }
      // If scheduled for cancellation, just update end date
      else if (isScheduledCancellation) {
        console.log("⏰ Cancellation scheduled for later");
        if (rzSub.current_end) {
          userPlan.endDate = new Date(rzSub.current_end * 1000);
        }
      }
      // Otherwise, fall back to webhook-driven update
      else {
        console.log("⏳ Waiting for Razorpay to process cancellation...");
        if (rzSub.current_end) {
          userPlan.endDate = new Date(rzSub.current_end * 1000);
        }
      }

      await userPlan.save();

      logApiSuccess(
        "POST",
        "/api/billing/cancel-subscription",
        200,
        session.user,
        {
          plan: userPlan.plan,
          subscriptionId: userPlan.razorpay.subscriptionId,
          cancelAtCycleEnd,
          razorpayStatus: rzSub.status,
        }
      );

      return NextResponse.json({
        success: true,
        message: cancelAtCycleEnd
          ? "Cancellation scheduled. Status will update when Razorpay sends 'subscription.cancelled' webhook."
          : "Cancellation requested. Status will update upon 'subscription.cancelled' webhook.",
      });
    } catch (razorpayError) {
      console.error("Error cancelling Razorpay subscription:", razorpayError);

      logApiError(
        "POST",
        "/api/billing/cancel-subscription",
        500,
        razorpayError,
        session.user,
        {
          subscriptionId: userPlan.razorpay.subscriptionId,
        }
      );

      return NextResponse.json(
        { error: "Failed to cancel subscription in Razorpay" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error cancelling subscription:", error);

    logApiError(
      "POST",
      "/api/billing/cancel-subscription",
      500,
      error,
      session?.user,
      {}
    );

    return NextResponse.json(
      { success: false, error: "Failed to cancel subscription" },
      { status: 500 }
    );
  }
}
