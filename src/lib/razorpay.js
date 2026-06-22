import Razorpay from "razorpay";
import crypto from "crypto";
import { RAZORPAY_PLAN_IDS } from "../constants/plans.js";

// Lazy initialization of Razorpay instance to avoid build-time errors
let razorpayInstance = null;

function getRazorpayInstance() {
  if (!razorpayInstance) {
    // Check if credentials are available at runtime
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error(
        "Razorpay credentials not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables."
      );
    }

    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpayInstance;
}

const razorpay = {
  get instance() {
    return getRazorpayInstance();
  },
};

/**
 * Create a Razorpay customer
 */
export async function createRazorpayCustomer(userData) {
  try {
    const customer = await razorpay.instance.customers.create({
      name: userData.name,
      email: userData.email,
      contact: userData.phone || undefined,
      notes: {
        user_id: userData.userId,
      },
    });
    return customer;
  } catch (error) {
    console.error("Error creating Razorpay customer:", error);
    throw error;
  }
}

/**
 * Get or create a Razorpay customer
 * If customer already exists, returns existing customer
 */
export async function getOrCreateRazorpayCustomer(userData) {
  try {
    // Try to find existing customer by email
    const customers = await razorpay.instance.customers.all({
      email: userData.email,
    });

    if (customers.items && customers.items.length > 0) {
      console.log("Found existing Razorpay customer:", customers.items[0].id);
      return customers.items[0];
    }

    // Customer doesn't exist, create new one
    console.log("Creating new Razorpay customer");
    return await createRazorpayCustomer(userData);
  } catch (error) {
    // If error is about customer existing, try to fetch it
    if (
      error.error?.code === "BAD_REQUEST_ERROR" &&
      error.error?.description?.includes("already exists")
    ) {
      console.log("Customer already exists, attempting to fetch...");
      const customers = await razorpay.instance.customers.all({
        email: userData.email,
      });

      if (customers.items && customers.items.length > 0) {
        return customers.items[0];
      }
    }

    console.error("Error getting/creating Razorpay customer:", error);
    throw error;
  }
}

/**
 * Create a subscription order for plan activation
 */
export async function createSubscriptionOrder(customerId, planId, planConfig) {
  try {
    // Get the Razorpay plan ID
    const razorpayPlanId = RAZORPAY_PLAN_IDS[planId];

    if (!razorpayPlanId) {
      throw new Error(
        `Plan ID mapping not found for plan: ${planId}. Please update RAZORPAY_PLAN_IDS in constants/plans.js`
      );
    }

    // Check if plan ID is still a placeholder
    if (razorpayPlanId.includes("YOUR_RAZORPAY_PLAN_ID_HERE")) {
      throw new Error(
        `Razorpay plan ID not configured for ${planId}. Please create the plan in Razorpay Dashboard and update RAZORPAY_PLAN_IDS in src/constants/plans.js`
      );
    }

    const subscriptionOptions = {
      plan_id: razorpayPlanId,
      customer_notify: 1,
      total_count: 24, // Maximum allowed by Razorpay
      addons: [],
      notes: {
        plan_name: planConfig.name,
        plan_id: planId,
      },
    };

    const subscription = await razorpay.instance.subscriptions.create(
      subscriptionOptions
    );

    console.log("🔍 Subscription Created:", {
      id: subscription.id,
      status: subscription.status,
      short_url: subscription.short_url,
      customer_id: customerId,
      plan_id: razorpayPlanId,
    });

    return {
      success: true,
      subscription_id: subscription.id,
      customer_id: customerId,
      subscription: subscription,
    };
  } catch (error) {
    console.error("Error creating subscription order:", error);
    throw error;
  }
}

/**
 * Cancel a subscription
 */
export async function cancelSubscription(
  subscriptionId,
  cancelAtCycleEnd = false
) {
  try {
    console.log("🔍 Calling Razorpay cancel API:", {
      subscriptionId,
      cancelAtCycleEnd,
      payload: { cancel_at_cycle_end: cancelAtCycleEnd },
    });

    // First, fetch current subscription status for debugging
    const currentSubscription = await razorpay.instance.subscriptions.fetch(
      subscriptionId
    );
    console.log("🔍 Current subscription status BEFORE cancel:", {
      id: currentSubscription.id,
      status: currentSubscription.status,
      ended_at: currentSubscription.ended_at,
    });

    // Use direct HTTP request instead of SDK to ensure parameters are sent correctly
    const response = await fetch(
      `https://api.razorpay.com/v1/subscriptions/${subscriptionId}/cancel`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${Buffer.from(
            `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
          ).toString("base64")}`,
        },
        body: JSON.stringify({
          cancel_at_cycle_end: cancelAtCycleEnd,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("🔍 Razorpay API Error Response:", {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
        subscriptionId,
        cancelAtCycleEnd,
      });
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const subscription = await response.json();

    console.log("🔍 Razorpay cancel API response:", subscription);

    // Log key status indicators
    console.log("🔍 Cancellation Result:", {
      status: subscription.status,
      ended_at: subscription.ended_at,
      has_scheduled_changes: subscription.has_scheduled_changes,
      change_scheduled_at: subscription.change_scheduled_at,
    });

    return subscription;
  } catch (error) {
    console.error("Error cancelling subscription:", error);
    console.error("Error details:", {
      message: error.message,
      error: error.error,
      statusCode: error.statusCode,
    });
    throw error;
  }
}

/**
 * Pause a subscription
 */
export async function pauseSubscription(subscriptionId) {
  try {
    const subscription = await razorpay.instance.subscriptions.pause(
      subscriptionId
    );
    return subscription;
  } catch (error) {
    console.error("Error pausing subscription:", error);
    throw error;
  }
}

/**
 * Resume a subscription
 */
export async function resumeSubscription(subscriptionId) {
  try {
    const subscription = await razorpay.instance.subscriptions.resume(
      subscriptionId
    );
    return subscription;
  } catch (error) {
    console.error("Error resuming subscription:", error);
    throw error;
  }
}

/**
 * Verify Razorpay webhook signature
 */
export function verifyWebhookSignature(payload, signature) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(payload)
      .digest("hex");

    return generatedSignature === signature;
  } catch (error) {
    console.error("Error verifying webhook signature:", error);
    return false;
  }
}

// Export both the instance getter and the default export for backward compatibility
export default getRazorpayInstance;
