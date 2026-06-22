/**
 * Test script for cron API routes
 * Run this to test if the API routes are working correctly
 */

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

async function testCronAPIs() {
  console.log("🧪 Testing Cron API Routes...\n");

  // Step 1: Initialize queues first
  console.log("Step 1: Initializing queues...");
  try {
    const initResponse = await fetch(`${BASE_URL}/api/init-queues`);
    const initData = await initResponse.json();

    if (initResponse.ok) {
      console.log("✅ Queues initialized successfully");
      console.log("   Response:", JSON.stringify(initData, null, 2));
    } else {
      console.log("❌ Failed to initialize queues");
      console.log("   Error:", initData.error || "Unknown error");
      return;
    }
  } catch (error) {
    console.log("❌ Error initializing queues:", error.message);
    return;
  }

  console.log(""); // Empty line

  // Step 2: Test the cron APIs
  const endpoints = [
    {
      name: "Queue Status",
      url: `${BASE_URL}/api/cron/status`,
      method: "GET",
    },
    {
      name: "Cart Scanner",
      url: `${BASE_URL}/api/cron/cart-scanner`,
      method: "GET",
    },
    {
      name: "Call Processor",
      url: `${BASE_URL}/api/cron/call-processor`,
      method: "GET",
    },
  ];

  for (const endpoint of endpoints) {
    try {
      console.log(`Testing ${endpoint.name}...`);

      const response = await fetch(endpoint.url, {
        method: endpoint.method,
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (response.ok) {
        console.log(`✅ ${endpoint.name}: SUCCESS`);
        console.log(`   Response:`, JSON.stringify(data, null, 2));
      } else {
        console.log(`❌ ${endpoint.name}: FAILED`);
        console.log(`   Status: ${response.status}`);
        console.log(`   Error:`, data.error || "Unknown error");
      }
    } catch (error) {
      console.log(`❌ ${endpoint.name}: ERROR`);
      console.log(`   Error:`, error.message);
    }

    console.log(""); // Empty line for readability
  }
}

// Run the test
testCronAPIs().catch(console.error);
