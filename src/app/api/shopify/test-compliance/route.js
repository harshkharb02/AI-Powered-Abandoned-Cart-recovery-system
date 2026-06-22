import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import ShopifyShop from "@/models/ShopifyShop";
import { logApiSuccess, logApiError, logBusinessEvent } from "@/lib/apiLogger";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const shop = searchParams.get("shop");
    const topic = searchParams.get("topic") || "customers/data_request";

    // Log the test request
    logBusinessEvent("compliance_webhook_test", null, {
      shop: shop || "test",
      topic,
      testType: "manual_test",
    });

    // Create test payloads for each compliance webhook type
    const testPayloads = {
      "customers/data_request": {
        shop_id: 954889,
        shop_domain: shop || "test-shop.myshopify.com",
        orders_requested: [299938, 280263, 220458],
        customer: {
          id: 191167,
          email: "john@example.com",
          phone: "555-625-1199",
        },
        data_request: {
          id: 9999,
        },
      },
      "customers/redact": {
        shop_id: 954889,
        shop_domain: shop || "test-shop.myshopify.com",
        customer: {
          id: 191167,
          email: "john@example.com",
          phone: "555-625-1199",
        },
        orders_to_redact: [299938, 280263, 220458],
      },
      "shop/redact": {
        shop_id: 954889,
        shop_domain: shop || "test-shop.myshopify.com",
      },
    };

    const testPayload =
      testPayloads[topic] || testPayloads["customers/data_request"];

    // Test the compliance webhook endpoint
    const webhookUrl = `${process.env.NEXTAUTH_URL}/api/shopify/compliance-webhooks`;

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-shopify-topic": topic,
        "x-shopify-shop-domain": shop || "test-shop.myshopify.com",
        "x-shopify-hmac-sha256": "invalid-hmac-for-testing", // This will fail HMAC verification and should return 401
      },
      body: JSON.stringify(testPayload),
    });

    const responseData = await response.json();

    logApiSuccess(
      "GET",
      "/api/shopify/test-compliance",
      response.status,
      null,
      {
        topic,
        shop: shop || "test",
        webhookUrl,
        responseStatus: response.status,
        responseData,
      }
    );

    return NextResponse.json({
      success: true,
      message: "Compliance webhook test completed",
      topic,
      shop: shop || "test",
      webhookUrl,
      testPayload,
      response: {
        status: response.status,
        data: responseData,
      },
      instructions: {
        note: "This test uses an invalid HMAC signature and should return HTTP 401 (Unauthorized). This is the correct behavior for Shopify compliance.",
        expectedBehavior: {
          statusCode: 401,
          message: "Should return 401 Unauthorized for invalid HMAC",
          reason:
            "Shopify requires 401 response for invalid webhook signatures",
        },
        nextSteps: [
          "1. Verify this test returns HTTP 401 (this is correct!)",
          "2. Test with valid HMAC using Shopify CLI: shopify app webhook trigger",
          "3. Check Partner Dashboard for webhook delivery status",
          "4. Real webhooks from Shopify will have valid HMAC signatures",
        ],
      },
    });
  } catch (error) {
    logApiError("GET", "/api/shopify/test-compliance", 500, error, null, {
      error: error.message,
    });

    return NextResponse.json(
      {
        error: "Test failed",
        message: error.message,
        webhookUrl: `${process.env.NEXTAUTH_URL}/api/shopify/compliance-webhooks`,
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { topic, shop, payload } = body;

    // Log the test request
    logBusinessEvent("compliance_webhook_test_post", null, {
      shop: shop || "test",
      topic: topic || "customers/data_request",
      testType: "manual_post_test",
    });

    // Test the compliance webhook endpoint
    const webhookUrl = `${process.env.NEXTAUTH_URL}/api/shopify/compliance-webhooks`;

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-shopify-topic": topic || "customers/data_request",
        "x-shopify-shop-domain": shop || "test-shop.myshopify.com",
        "x-shopify-hmac-sha256": "test-hmac-for-testing",
      },
      body: JSON.stringify(payload || {}),
    });

    const responseData = await response.json();

    return NextResponse.json({
      success: true,
      message: "Compliance webhook test completed",
      topic: topic || "customers/data_request",
      shop: shop || "test",
      webhookUrl,
      testPayload: payload || {},
      response: {
        status: response.status,
        data: responseData,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Test failed",
        message: error.message,
        webhookUrl: `${process.env.NEXTAUTH_URL}/api/shopify/compliance-webhooks`,
      },
      { status: 500 }
    );
  }
}
