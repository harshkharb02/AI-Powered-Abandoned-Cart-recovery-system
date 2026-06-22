/**
 * Cleanup Pending Subscriptions
 *
 * This script finds all pending subscriptions that are older than 24 hours
 * and cancels them in Razorpay and marks them as cancelled locally.
 *
 * Run: node scripts/cleanup-pending-subscriptions.js
 */

import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import connectDB from "../src/lib/mongodb.js";
import UserPlan from "../src/models/UserPlan.js";
import Razorpay from "razorpay";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
config({ path: join(__dirname, "../.env.local") });

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

async function cleanupPendingSubscriptions() {
  try {
    console.log("\n🧹 Starting cleanup of pending subscriptions...\n");

    await connectDB();

    // Find all pending subscriptions older than 24 hours
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const pendingSubscriptions = await UserPlan.find({
      status: "pending",
      createdAt: { $lt: twentyFourHoursAgo },
    });

    console.log(
      `Found ${pendingSubscriptions.length} pending subscriptions to cleanup\n`
    );

    let cancelledCount = 0;
    let failedCount = 0;

    for (const subscription of pendingSubscriptions) {
      try {
        console.log(`Processing subscription: ${subscription._id}`);

        // Cancel in Razorpay if subscription ID exists
        if (subscription.razorpay?.subscriptionId) {
          try {
            await razorpay.subscriptions.cancel(
              subscription.razorpay.subscriptionId,
              {
                cancel_at_cycle_end: 0,
              }
            );
            console.log(
              `  ✓ Cancelled in Razorpay: ${subscription.razorpay.subscriptionId}`
            );
          } catch (razorpayError) {
            console.log(
              `  ⚠️  Could not cancel in Razorpay (may already be cancelled): ${razorpayError.message}`
            );
          }
        }

        // Update local status
        subscription.status = "canceled";
        subscription.endDate = new Date();
        await subscription.save();

        console.log(`  ✓ Updated status to 'canceled'`);
        cancelledCount++;

        console.log(""); // Empty line for readability
      } catch (error) {
        console.error(
          `  ❌ Error processing subscription ${subscription._id}:`,
          error.message
        );
        failedCount++;
      }
    }

    console.log("\n✅ Cleanup Complete!");
    console.log(`  Cancelled: ${cancelledCount}`);
    console.log(`  Failed: ${failedCount}`);
    console.log(`  Total: ${pendingSubscriptions.length}\n`);
  } catch (error) {
    console.error("Error during cleanup:", error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

// Run cleanup
cleanupPendingSubscriptions();
