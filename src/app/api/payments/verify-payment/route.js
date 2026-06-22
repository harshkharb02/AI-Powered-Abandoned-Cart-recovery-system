import { NextResponse } from "next/server";
import crypto from "crypto";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import { SUBSCRIPTION_STATUS, PLAN_CONFIGS } from "@/constants/plans";

export async function POST(request) {
  let session;

  try {
    session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();

    const {
      razorpay_payment_id,
      razorpay_subscription_id,
      razorpay_signature,
    } = await request.json();

    if (
      !razorpay_payment_id ||
      !razorpay_subscription_id ||
      !razorpay_signature
    ) {
      return NextResponse.json(
        { success: false, error: "Missing payment details" },
        { status: 400 }
      );
    }

    // Find the user
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    // Find the user plan by subscription ID
    const userPlan = await UserPlan.findOne({
      "razorpay.subscriptionId": razorpay_subscription_id,
      userId: user._id,
    });

    if (!userPlan) {
      return NextResponse.json(
        { success: false, error: "Subscription not found" },
        { status: 404 }
      );
    }

    // Verify signature using Razorpay's algorithm
    const secret = process.env.RAZORPAY_KEY_SECRET;
    // Per Razorpay Subscriptions docs, signature base string is:
    // payment_id + '|' + subscription_id
    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_payment_id}|${razorpay_subscription_id}`)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      console.error("Invalid payment signature", {
        received: razorpay_signature,
        generated: generatedSignature,
      });
      return NextResponse.json(
        { success: false, error: "Invalid signature" },
        { status: 400 }
      );
    }

    // Signature is valid - activate subscription with idempotency check
    // Note: Webhook may also try to activate, so we check status first
    // This ensures only ONE of them activates (whichever arrives first)

    // Store payment information
    if (!userPlan.razorpay) {
      userPlan.razorpay = {};
    }

    userPlan.razorpay.lastPaymentId = razorpay_payment_id;
    userPlan.razorpay.paymentVerified = true;
    userPlan.razorpay.paymentVerifiedAt = new Date();
    userPlan.lastPaymentDate = new Date();

    // Only activate if not already activated (idempotency check)
    if (userPlan.status !== SUBSCRIPTION_STATUS.ACTIVE) {
      userPlan.status = SUBSCRIPTION_STATUS.ACTIVE;

      // Update User with complete subscription data
      const planConfig = PLAN_CONFIGS[userPlan.plan];
      await User.findByIdAndUpdate(user._id, {
        $set: {
          "subscription.status": SUBSCRIPTION_STATUS.ACTIVE,
          "subscription.plan": userPlan.plan,
          "subscription.limits": planConfig,
          "subscription.currentBillingPeriod": {
            startDate: userPlan.startDate,
            endDate: userPlan.endDate,
            isTrial: false,
            maxAbandonedCalls: planConfig.abandonedCalls,
            maxAbandonedSms: planConfig.abandonedSms,
          },
          "subscription.currentPeriodUsage": {
            abandonedCallsUsed: 0,
            abandonedSmsUsed: 0,
            lastUpdated: new Date(),
          },
          "subscription.nextBillingDate": userPlan.nextBillingDate,
          "subscription.userPlanId": userPlan._id,
          "subscription.monthlyPrice": planConfig.monthlyPrice,
          "subscription.lastPaymentDate": new Date(),
        },
      });

      console.log(
        `✅ Payment verified and subscription activated for user: ${user._id}`
      );
    } else {
      console.log(
        `ℹ️ Payment verified but subscription already active for user: ${user._id}`
      );
    }

    await userPlan.save();

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully",
    });
  } catch (error) {
    console.error("Error verifying payment:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal Server Error",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
