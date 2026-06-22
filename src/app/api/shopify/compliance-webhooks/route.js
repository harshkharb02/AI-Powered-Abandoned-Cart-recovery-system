import { NextResponse } from "next/server";
import { verifyShopifyWebhook } from "@/lib/shopify";
import connectDB from "@/lib/mongodb";
import ShopifyShop from "@/models/ShopifyShop";
import { logApiError, logApiSuccess, logBusinessEvent } from "@/lib/apiLogger";

export async function POST(request) {
  let topicHeader = null;
  let shopHeader = null;

  try {
    // Get the raw body for webhook verification (CRITICAL: must be raw, not parsed)
    const body = await request.text();

    // Get Shopify webhook headers
    const hmacHeader = request.headers.get("x-shopify-hmac-sha256");
    topicHeader = request.headers.get("x-shopify-topic");
    shopHeader = request.headers.get("x-shopify-shop-domain");

    logBusinessEvent("compliance_webhook_received", null, {
      topic: topicHeader,
      shop: shopHeader,
      hasHmac: !!hmacHeader,
      bodyLength: body?.length || 0,
    });

    // Verify webhook authenticity
    if (!hmacHeader) {
      logApiError(
        "POST",
        "/api/shopify/compliance-webhooks",
        401,
        new Error("Missing HMAC header"),
        null,
        {
          topic: topicHeader,
          shop: shopHeader,
        }
      );
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.SHOPIFY_API_SECRET) {
      logApiError(
        "POST",
        "/api/shopify/compliance-webhooks",
        401,
        new Error("SHOPIFY_API_SECRET environment variable is not set"),
        null,
        {
          topic: topicHeader,
          shop: shopHeader,
        }
      );
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Validate required headers
    if (!topicHeader) {
      logApiError(
        "POST",
        "/api/shopify/compliance-webhooks",
        400,
        new Error("Missing x-shopify-topic header"),
        null,
        { shop: shopHeader }
      );
      return NextResponse.json(
        { error: "Missing topic header" },
        { status: 400 }
      );
    }

    if (!shopHeader) {
      logApiError(
        "POST",
        "/api/shopify/compliance-webhooks",
        400,
        new Error("Missing x-shopify-shop-domain header"),
        null,
        { topic: topicHeader }
      );
      return NextResponse.json(
        { error: "Missing shop header" },
        { status: 400 }
      );
    }

    // Verify HMAC signature (CRITICAL: Must return 401 for invalid HMAC)
    const isValid = await verifyShopifyWebhook(body, hmacHeader);
    if (!isValid) {
      logApiError(
        "POST",
        "/api/shopify/compliance-webhooks",
        401,
        new Error("Invalid HMAC signature - webhook not from Shopify"),
        null,
        {
          topic: topicHeader,
          shop: shopHeader,
          hmacHeader: hmacHeader?.substring(0, 20) + "...",
          bodyLength: body?.length || 0,
          hasApiSecret: !!process.env.SHOPIFY_API_SECRET,
        }
      );
      // CRITICAL: Must return 401 for Shopify compliance
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse the webhook payload
    const payload = JSON.parse(body);

    // Handle different compliance webhook topics
    switch (topicHeader) {
      case "customers/data_request":
        await handleCustomerDataRequest(payload, shopHeader);
        break;
      case "customers/redact":
        await handleCustomerRedact(payload, shopHeader);
        break;
      case "shop/redact":
        await handleShopRedact(payload, shopHeader);
        break;
      default:
        logApiError(
          "POST",
          "/api/shopify/compliance-webhooks",
          400,
          new Error(`Unknown compliance webhook topic: ${topicHeader}`),
          null,
          { topic: topicHeader, shop: shopHeader }
        );
        return NextResponse.json(
          { error: "Unknown webhook topic" },
          { status: 400 }
        );
    }

    logApiSuccess("POST", "/api/shopify/compliance-webhooks", 200, null, {
      topic: topicHeader,
      shop: shopHeader,
      action: "compliance_webhook_processed",
    });

    return NextResponse.json({ success: true, message: "Webhook processed" });
  } catch (error) {
    logApiError("POST", "/api/shopify/compliance-webhooks", 500, error, null, {
      topic: topicHeader,
      shop: shopHeader,
    });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Handle customer data request webhook
async function handleCustomerDataRequest(payload, shop) {
  try {
    await connectDB();

    const { shop_id, shop_domain, orders_requested, customer, data_request } =
      payload;

    logBusinessEvent("customer_data_request", null, {
      shop_id,
      shop_domain,
      customer_id: customer?.id,
      customer_email: customer?.email,
      orders_requested: orders_requested?.length || 0,
      data_request_id: data_request?.id,
    });

    // Find the shop connection
    const shopConnection = await ShopifyShop.findOne({
      shop: shop_domain,
      isActive: true,
    });

    if (!shopConnection) {
      logApiError(
        "POST",
        "/api/shopify/compliance-webhooks",
        404,
        new Error(`Shop not found: ${shop_domain}`),
        null,
        { shop_domain }
      );
      return;
    }

    // TODO: Implement data retrieval logic
    // You need to:
    // 1. Retrieve all customer data associated with the customer ID
    // 2. Retrieve all order data for the requested orders
    // 3. Compile the data and send it to the store owner
    // 4. Log the data request for compliance tracking

    console.log(`Customer data request received for shop: ${shop_domain}`);
    console.log(`Customer ID: ${customer?.id}, Email: ${customer?.email}`);
    console.log(`Orders requested: ${orders_requested?.join(", ")}`);

    // For now, just log the request
    // In production, you would:
    // - Query your database for customer data
    // - Query your database for order data
    // - Compile and format the data
    // - Send to store owner via email or secure portal
  } catch (error) {
    logApiError("POST", "/api/shopify/compliance-webhooks", 500, error, null, {
      shop,
      payload,
    });
    throw error;
  }
}

// Handle customer redact webhook
async function handleCustomerRedact(payload, shop) {
  try {
    await connectDB();

    const { shop_id, shop_domain, customer, orders_to_redact } = payload;

    logBusinessEvent("customer_redact", null, {
      shop_id,
      shop_domain,
      customer_id: customer?.id,
      customer_email: customer?.email,
      orders_to_redact: orders_to_redact?.length || 0,
    });

    // Find the shop connection
    const shopConnection = await ShopifyShop.findOne({
      shop: shop_domain,
      isActive: true,
    });

    if (!shopConnection) {
      logApiError(
        "POST",
        "/api/shopify/compliance-webhooks",
        404,
        new Error(`Shop not found: ${shop_domain}`),
        null,
        { shop_domain }
      );
      return;
    }

    // TODO: Implement data deletion logic
    // You need to:
    // 1. Delete all customer data associated with the customer ID
    // 2. Delete all order data for the specified orders
    // 3. Anonymize or remove any references to the customer
    // 4. Log the deletion for compliance tracking

    console.log(`Customer redact request received for shop: ${shop_domain}`);
    console.log(`Customer ID: ${customer?.id}, Email: ${customer?.email}`);
    console.log(`Orders to redact: ${orders_to_redact?.join(", ")}`);

    // For now, just log the request
    // In production, you would:
    // - Delete customer data from your database
    // - Delete order data from your database
    // - Remove any cached data
    // - Update any analytics or reporting data
  } catch (error) {
    logApiError("POST", "/api/shopify/compliance-webhooks", 500, error, null, {
      shop,
      payload,
    });
    throw error;
  }
}

// Handle shop redact webhook
async function handleShopRedact(payload, shop) {
  try {
    await connectDB();

    const { shop_id, shop_domain } = payload;

    logBusinessEvent("shop_redact", null, {
      shop_id,
      shop_domain,
    });

    // Find the shop connection
    const shopConnection = await ShopifyShop.findOne({
      shop: shop_domain,
      isActive: true,
    });

    if (!shopConnection) {
      logApiError(
        "POST",
        "/api/shopify/compliance-webhooks",
        404,
        new Error(`Shop not found: ${shop_domain}`),
        null,
        { shop_domain }
      );
      return;
    }

    // TODO: Implement shop data deletion logic
    // You need to:
    // 1. Delete all shop-specific data
    // 2. Delete all customer data for this shop
    // 3. Delete all order data for this shop
    // 4. Delete any configuration or settings
    // 5. Log the deletion for compliance tracking

    console.log(`Shop redact request received for shop: ${shop_domain}`);

    // Mark the shop as inactive and schedule for deletion
    await ShopifyShop.findByIdAndUpdate(shopConnection._id, {
      isActive: false,
      redactedAt: new Date(),
      redactReason: "shop_uninstalled",
    });

    // For now, just mark as inactive
    // In production, you would:
    // - Delete all shop data from your database
    // - Delete all customer data for this shop
    // - Delete all order data for this shop
    // - Clean up any external services
    // - Schedule a cleanup job for any remaining data
  } catch (error) {
    logApiError("POST", "/api/shopify/compliance-webhooks", 500, error, null, {
      shop,
      payload,
    });
    throw error;
  }
}
