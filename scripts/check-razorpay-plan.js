import Razorpay from "razorpay";
import { RAZORPAY_PLAN_IDS } from "../src/constants/plans.js";

// Initialize Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

async function checkPlanDetails() {
  try {
    console.log("🔍 Checking Razorpay Plan Details...\n");

    const planId = RAZORPAY_PLAN_IDS.starter;
    console.log(`Plan ID: ${planId}`);

    // Get plan details
    const plan = await razorpay.plans.fetch(planId);
    console.log("\n📋 Plan Details:");
    console.log(JSON.stringify(plan, null, 2));

    // Check if plan has proper billing cycle
    if (plan.interval) {
      console.log(`\n✅ Billing Interval: ${plan.interval}`);
      console.log(`✅ Interval Count: ${plan.interval_count}`);
    } else {
      console.log("\n❌ No billing interval configured!");
    }

    // Check if plan has proper amount
    if (plan.item && plan.item.amount) {
      console.log(
        `\n✅ Plan Amount: ${plan.item.amount} ${plan.item.currency}`
      );
    } else {
      console.log("\n❌ No amount configured!");
    }

    // Check if plan is active
    if (plan.status === "active") {
      console.log("\n✅ Plan Status: Active");
    } else {
      console.log(`\n❌ Plan Status: ${plan.status}`);
    }
  } catch (error) {
    console.error("❌ Error checking plan details:", error);
  }
}

checkPlanDetails();
