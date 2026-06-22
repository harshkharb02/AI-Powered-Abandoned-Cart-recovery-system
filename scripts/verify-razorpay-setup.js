/**
 * Verify Razorpay Integration Setup
 * Run: node scripts/verify-razorpay-setup.js
 */

import Razorpay from "razorpay";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { config } from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
config({ path: join(__dirname, "../.env.local") });

console.log("\n🔍 Verifying Razorpay Integration Setup...\n");

// Check environment variables
console.log("📋 Checking Environment Variables:");
const requiredEnvVars = [
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "NEXT_PUBLIC_RAZORPAY_KEY_ID",
  "MONGODB_URI",
];

let envVarsMissing = false;
requiredEnvVars.forEach((varName) => {
  const value = process.env[varName];
  if (!value || value.includes("your_")) {
    console.log(`❌ ${varName} - NOT SET`);
    envVarsMissing = true;
  } else if (varName.includes("SECRET") || varName.includes("SECRET")) {
    console.log(`✅ ${varName} - SET (hidden for security)`);
  } else {
    console.log(`✅ ${varName} - SET`);
  }
});

if (envVarsMissing) {
  console.log("\n⚠️  Please set missing environment variables in .env.local");
  console.log("📝 See .env.example for reference\n");
} else {
  console.log("\n✅ All environment variables are set!\n");
}

// Check if Razorpay can be initialized
console.log("🔑 Testing Razorpay Initialization:");
try {
  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

  // Try to make a simple API call
  const plans = await razorpay.plans.all({ count: 1 });
  console.log("✅ Razorpay API connection successful!");

  if (plans && plans.items && plans.items.length > 0) {
    console.log(`📦 Found ${plans.count} plan(s) in your Razorpay account`);
  } else {
    console.log("⚠️  No plans found. Create plans in Razorpay Dashboard.");
  }
} catch (error) {
  console.log("❌ Razorpay initialization failed:");
  console.log(`   Error: ${error.message}`);
}

// Check plan IDs in constants
console.log("\n📄 Checking Plan Configuration:");
try {
  const plansPath = join(__dirname, "../src/constants/plans.js");
  const plansContent = readFileSync(plansPath, "utf-8");

  const placeholderRegex = /YOUR_RAZORPAY_PLAN_ID_HERE/g;
  if (plansContent.includes("YOUR_RAZORPAY_PLAN_ID_HERE")) {
    console.log(
      "⚠️  Found placeholder Plan IDs. Update them in src/constants/plans.js"
    );
  } else {
    console.log("✅ Plan IDs are configured");
  }

  // Extract plan IDs
  const planIdMatches = plansContent.match(/["']plan_[^"']+["']/g);
  if (planIdMatches) {
    console.log(`📦 Configured Plan IDs: ${planIdMatches.length}`);
    planIdMatches.forEach((match) => console.log(`   ${match}`));
  }
} catch (error) {
  console.log("❌ Could not read plans.js");
}

// Check if required files exist
console.log("\n📁 Checking Required Files:");
const requiredFiles = [
  "../src/app/api/payments/create-subscription/route.js",
  "../src/app/api/payments/verify-payment/route.js",
  "../src/app/api/payments/razorpay-webhook/route.js",
  "../src/app/api/billing/cancel-subscription/route.js",
  "../src/lib/razorpay.js",
  "../src/components/RazorpayCheckout.js",
  "../src/components/PlanSelector.js",
];

requiredFiles.forEach((file) => {
  try {
    const filePath = join(__dirname, file);
    readFileSync(filePath, "utf-8");
    console.log(`✅ ${file}`);
  } catch (error) {
    console.log(`❌ ${file} - MISSING`);
  }
});

// Final summary
console.log("\n" + "=".repeat(50));
console.log("📊 Setup Verification Summary");
console.log("=".repeat(50) + "\n");

if (!envVarsMissing) {
  console.log("✅ Your Razorpay integration is ready!");
  console.log("\n📝 Next Steps:");
  console.log("1. Test the payment flow in development");
  console.log("2. Configure webhook in Razorpay Dashboard");
  console.log("3. Update plan IDs with real Razorpay plan IDs");
  console.log("4. Test recurring charges");
  console.log("5. Deploy to production\n");
} else {
  console.log("⚠️  Please complete the setup before proceeding\n");
}
