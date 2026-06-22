import { NextResponse } from "next/server";
import { verifyShopifyWebhook, getShopifyCustomer } from "@/lib/shopify";
import connectDB from "@/lib/mongodb";
import Cart from "@/models/Cart";
import AbandonedCart from "@/models/AbandonedCart";
import ShopifyShop from "@/models/ShopifyShop";
import { generateWebhookCorrelationId } from "@/utils/correlationUtils";
import {
  logApiError,
  logApiSuccess,
  logBusinessEvent,
  logDbOperation,
} from "@/lib/apiLogger";

export async function POST(request) {
  try {
    // Get the raw body for webhook verification
    const body = await request.text();

    // Get Shopify webhook headers
    const hmacHeader = request.headers.get("x-shopify-hmac-sha256");
    const topicHeader = request.headers.get("x-shopify-topic");
    const shopHeader = request.headers.get("x-shopify-shop-domain");

    logBusinessEvent("shopify_webhook_received", null, {
      topic: topicHeader,
      shop: shopHeader,
      hasHmac: !!hmacHeader,
      bodyLength: body?.length || 0,
      bodyPreview: body?.substring(0, 100) || "empty",
    });

    // Verify webhook authenticity
    if (!hmacHeader) {
      logApiError(
        "POST",
        "/api/shopify/webhooks",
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
        "/api/shopify/webhooks",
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

    const isValid = await verifyShopifyWebhook(body, hmacHeader);
    if (!isValid) {
      logApiError(
        "POST",
        "/api/shopify/webhooks",
        401,
        new Error("HMAC verification failed"),
        null,
        {
          topic: topicHeader,
          shop: shopHeader,
        }
      );
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    // Parse the webhook payload
    let webhookData;
    try {
      if (!body || body.trim() === "") {
        logApiError(
          "POST",
          "/api/shopify/webhooks",
          400,
          new Error("Empty webhook body received"),
          null,
          {
            topic: topicHeader,
            shop: shopHeader,
          }
        );
        return NextResponse.json(
          { error: "Empty webhook body" },
          { status: 400 }
        );
      }

      webhookData = JSON.parse(body);
      logBusinessEvent("shopify_webhook_parsed", null, {
        topic: topicHeader,
        shop: shopHeader,
        webhookId: webhookData?.id || "unknown",
      });
    } catch (parseError) {
      logApiError("POST", "/api/shopify/webhooks", 400, parseError, null, {
        topic: topicHeader,
        shop: shopHeader,
        rawBody: body,
      });
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400 }
      );
    }

    // Validate webhook data
    const isGdprTopic =
      topicHeader === "customers/data_request" ||
      topicHeader === "customers/redact" ||
      topicHeader === "shop/redact";

    if (!isGdprTopic) {
      if (!webhookData || !webhookData.id) {
        logApiError(
          "POST",
          "/api/shopify/webhooks",
          400,
          new Error("Invalid webhook data - missing ID"),
          null,
          {
            topic: topicHeader,
            shop: shopHeader,
            webhookData,
          }
        );
        return NextResponse.json(
          { error: "Invalid webhook data" },
          { status: 400 }
        );
      }
    }

    await connectDB();

    // Generate correlation ID for this webhook
    const correlationId = generateWebhookCorrelationId(
      topicHeader,
      webhookData.id
    );

    // Handle different webhook topics
    switch (topicHeader) {
      case "checkouts/create":
        await handleCheckoutCreateWebhook(
          webhookData,
          shopHeader,
          correlationId
        );
        break;
      case "checkouts/update":
        await handleCheckoutUpdateWebhook(
          webhookData,
          shopHeader,
          correlationId
        );
        break;
      case "orders/create":
        await handleOrderCreateWebhook(webhookData, shopHeader, correlationId);
        break;
      case "customers/data_request":
        await handleGdprCustomerDataRequest(webhookData, shopHeader);
        break;
      case "customers/redact":
        await handleGdprCustomerRedact(webhookData, shopHeader);
        break;
      case "shop/redact":
        await handleGdprShopRedact(webhookData, shopHeader);
        break;
      default:
        logBusinessEvent("shopify_webhook_unhandled", null, {
          topic: topicHeader,
          shop: shopHeader,
        });
    }

    logApiSuccess("POST", "/api/shopify/webhooks", 200, null, {
      topic: topicHeader,
      shop: shopHeader,
      webhookId: webhookData?.id || "unknown",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logApiError("POST", "/api/shopify/webhooks", 500, error, null, {
      topic: topicHeader,
      shop: shopHeader,
    });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Handle checkout create webhook - add to Cart collection
async function handleCheckoutCreateWebhook(
  webhookData,
  shopDomain,
  correlationId
) {
  try {
    const checkout = webhookData;

    logBusinessEvent("shopify_checkout_create", null, {
      checkoutId: checkout.id,
      shop: shopDomain,
      customerEmail: checkout.email,
      totalPrice: checkout.total_price,
    });

    // Extract shop domain from abandoned checkout URL as fallback
    const urlShopDomain = extractShopDomainFromUrl(
      checkout.abandoned_checkout_url
    );
    const finalShopDomain = urlShopDomain || shopDomain;

    // Find the shop and user
    const shop = await ShopifyShop.findOne({ shop: finalShopDomain });
    if (!shop) {
      logApiError(
        "POST",
        "/api/shopify/webhooks",
        404,
        new Error(`Shop not found: ${finalShopDomain}`),
        null,
        {
          checkoutId: checkout.id,
          shopDomain: finalShopDomain,
        }
      );
      throw new Error(`Shop not found: ${finalShopDomain}`);
    }

    // Check if cart already exists
    const existingCart = await Cart.findOne({
      shopifyCheckoutId: checkout.id.toString(),
    });

    let cart;
    if (existingCart) {
      // Update existing cart
      cart = await Cart.findOneAndUpdate(
        { shopifyCheckoutId: checkout.id.toString() },
        {
          ...(await buildCartData(
            checkout,
            shop,
            correlationId,
            finalShopDomain
          )),
          lastActivityAt: new Date(),
        },
        { new: true }
      );
      logDbOperation("update", "Cart", null, {
        cartId: cart._id.toString(),
        checkoutId: checkout.id,
        shop: finalShopDomain,
      });
    } else {
      // Create new cart in inCheckout status
      cart = await Cart.create({
        ...(await buildCartData(
          checkout,
          shop,
          correlationId,
          finalShopDomain
        )),
        status: "inCheckout",
      });
      logDbOperation("create", "Cart", null, {
        cartId: cart._id.toString(),
        checkoutId: checkout.id,
        shop: finalShopDomain,
      });
    }
  } catch (error) {
    logApiError("POST", "/api/shopify/webhooks", 500, error, null, {
      checkoutId: checkout.id,
      shopDomain: finalShopDomain,
    });
    throw error;
  }
}

// GDPR: customers/data_request – gather any personal data you store about this customer
async function handleGdprCustomerDataRequest(payload, shopDomain) {
  try {
    logBusinessEvent("gdpr_data_request", null, {
      shop: shopDomain,
      customerId: payload?.customer?.id,
      customerEmail: payload?.customer?.email,
    });
    // Intentionally lightweight: actual data export (if required) should be handled asynchronously
    // according to your business process. We acknowledge receipt and process offline.
  } catch (error) {
    logApiError("POST", "/api/shopify/webhooks", 500, error, null, {
      gdprType: "data_request",
      shop: shopDomain,
    });
    throw error;
  }
}

// GDPR: customers/redact – delete/anonymize personal data for this customer
async function handleGdprCustomerRedact(payload, shopDomain) {
  try {
    const customerId = payload?.customer?.id?.toString();
    const customerEmail = payload?.customer?.email;

    logBusinessEvent("gdpr_customer_redact", null, {
      shop: shopDomain,
      customerId,
      customerEmail,
    });

    // Best-effort anonymization in our data models without altering flow metrics
    const redactQuery = [];
    if (customerId) {
      redactQuery.push({ customerId });
    }
    if (customerEmail) {
      redactQuery.push({ customerEmail });
    }

    if (redactQuery.length > 0) {
      const cartUpdateResult = await Cart.updateMany(
        { shopDomain, $or: redactQuery },
        {
          $set: {
            customerEmail: null,
            customerPhone: null,
            customerFirstName: null,
            customerLastName: null,
            customer: null,
          },
        }
      );
      const abandonedCartUpdateResult = await AbandonedCart.updateMany(
        { shopDomain, $or: redactQuery },
        {
          $set: {
            customerEmail: null,
            customerPhone: null,
            customerFirstName: null,
            customerLastName: null,
          },
        }
      );

      logDbOperation("update", "Cart", null, {
        gdprType: "customer_redact",
        shop: shopDomain,
        customerId,
        customerEmail,
        updatedCount: cartUpdateResult.modifiedCount,
      });

      logDbOperation("update", "AbandonedCart", null, {
        gdprType: "customer_redact",
        shop: shopDomain,
        customerId,
        customerEmail,
        updatedCount: abandonedCartUpdateResult.modifiedCount,
      });
    }
  } catch (error) {
    logApiError("POST", "/api/shopify/webhooks", 500, error, null, {
      gdprType: "customer_redact",
      shop: shopDomain,
      customerId,
      customerEmail,
    });
    throw error;
  }
}

// GDPR: shop/redact – delete/anonymize all shop-scoped data you store
async function handleGdprShopRedact(payload, shopDomain) {
  try {
    logBusinessEvent("gdpr_shop_redact", null, { shop: shopDomain });

    // Do not disrupt analytics; perform non-destructive, privacy-respecting cleanup
    const cartUpdateResult = await Cart.updateMany(
      { shopDomain },
      {
        $set: {
          customerEmail: null,
          customerPhone: null,
          customerFirstName: null,
          customerLastName: null,
          customer: null,
        },
      }
    );
    const abandonedCartUpdateResult = await AbandonedCart.updateMany(
      { shopDomain },
      {
        $set: {
          customerEmail: null,
          customerPhone: null,
          customerFirstName: null,
          customerLastName: null,
        },
      }
    );

    logDbOperation("update", "Cart", null, {
      gdprType: "shop_redact",
      shop: shopDomain,
      updatedCount: cartUpdateResult.modifiedCount,
    });

    logDbOperation("update", "AbandonedCart", null, {
      gdprType: "shop_redact",
      shop: shopDomain,
      updatedCount: abandonedCartUpdateResult.modifiedCount,
    });
  } catch (error) {
    logApiError("POST", "/api/shopify/webhooks", 500, error, null, {
      gdprType: "shop_redact",
      shop: shopDomain,
    });
    throw error;
  }
}

// Handle checkout update webhook - update cart activity
async function handleCheckoutUpdateWebhook(
  webhookData,
  shopDomain,
  correlationId
) {
  try {
    const checkout = webhookData;

    logBusinessEvent("shopify_checkout_update", null, {
      checkoutId: checkout.id,
      shop: shopDomain,
      customerEmail: checkout.email,
      totalPrice: checkout.total_price,
    });

    // Extract shop domain from abandoned checkout URL as fallback
    const urlShopDomain = extractShopDomainFromUrl(
      checkout.abandoned_checkout_url
    );
    const finalShopDomain = urlShopDomain || shopDomain;

    // Find the shop and user
    const shop = await ShopifyShop.findOne({ shop: finalShopDomain });
    if (!shop) {
      logApiError(
        "POST",
        "/api/shopify/webhooks",
        404,
        new Error(`Shop not found: ${finalShopDomain}`),
        null,
        {
          checkoutId: checkout.id,
          shopDomain: finalShopDomain,
        }
      );
      throw new Error(`Shop not found: ${finalShopDomain}`);
    }

    // Find existing cart
    const existingCart = await Cart.findOne({
      shopifyCheckoutId: checkout.id.toString(),
    });

    if (existingCart) {
      // Update cart data and reset activity timer
      const updatedCart = await Cart.findOneAndUpdate(
        { shopifyCheckoutId: checkout.id.toString() },
        {
          ...(await buildCartData(
            checkout,
            shop,
            correlationId,
            finalShopDomain
          )),
          lastActivityAt: new Date(), // Reset the timer
          status: "inCheckout", // Ensure it's back to inCheckout if it was marked as abandoned
        },
        { new: true }
      );
      logDbOperation("update", "Cart", null, {
        cartId: updatedCart._id.toString(),
        checkoutId: checkout.id,
        shop: finalShopDomain,
        action: "activity_reset",
      });
    } else {
      // Create new cart if it doesn't exist (shouldn't happen normally)
      const newCart = await Cart.create({
        ...(await buildCartData(
          checkout,
          shop,
          correlationId,
          finalShopDomain
        )),
        status: "inCheckout",
      });
      logDbOperation("create", "Cart", null, {
        cartId: newCart._id.toString(),
        checkoutId: checkout.id,
        shop: finalShopDomain,
        action: "from_update",
      });
    }
  } catch (error) {
    logApiError("POST", "/api/shopify/webhooks", 500, error, null, {
      checkoutId: checkout.id,
      shopDomain: finalShopDomain,
    });
    throw error;
  }
}

// Handle order create webhook - mark cart as purchased and update abandoned cart status
async function handleOrderCreateWebhook(
  webhookData,
  shopDomain,
  correlationId
) {
  try {
    const order = webhookData;

    logBusinessEvent("shopify_order_create", null, {
      orderId: order.id,
      checkoutId: order.checkout_id,
      shop: shopDomain,
      totalPrice: order.total_price,
    });

    // If an order is created, it means the checkout was completed
    if (order.checkout_id) {
      // Mark the original cart as purchased
      const purchasedCart = await Cart.findOneAndUpdate(
        { shopifyCheckoutId: order.checkout_id.toString() },
        { status: "purchased", completedAt: new Date() },
        { new: true }
      );

      if (purchasedCart) {
        logDbOperation("update", "Cart", null, {
          cartId: purchasedCart._id.toString(),
          checkoutId: order.checkout_id,
          shop: shopDomain,
          action: "marked_purchased",
        });
      }

      // Find and update the corresponding abandoned cart
      const abandonedCart = await AbandonedCart.findOne({
        shopifyCheckoutId: order.checkout_id.toString(),
      });

      if (abandonedCart) {
        // Determine recovery status based on call attempts
        const recoveryStatus =
          abandonedCart.totalAttempts > 0 ? "recovered" : "converted";
        const recoveryDescription =
          abandonedCart.totalAttempts > 0
            ? "Purchase completed after intervention - Customer bought after our call/SMS"
            : "Purchase completed before intervention - Customer bought before we could contact";

        // Update abandoned cart with recovery information
        const updatedAbandonedCart = await AbandonedCart.findOneAndUpdate(
          { shopifyCheckoutId: order.checkout_id.toString() },
          {
            orderStage: recoveryStatus,
            finalAction: recoveryDescription,
            nextAttemptShouldBeMade: false,
            isEligibleForQueue: false,
            completedAt: new Date(),
            recoveryStatus: recoveryStatus,
            recoveryDescription: recoveryDescription,
            totalAttempts: abandonedCart.totalAttempts,
            lastRecoveryAttempt:
              abandonedCart.totalAttempts > 0
                ? abandonedCart.lastAttemptTime
                : null,
          },
          { new: true }
        );

        logDbOperation("update", "AbandonedCart", null, {
          abandonedCartId: updatedAbandonedCart._id.toString(),
          checkoutId: order.checkout_id,
          shop: shopDomain,
          action: "marked_recovered",
          recoveryStatus: recoveryStatus,
        });

        // Log business event for recovery tracking
        logBusinessEvent("cart_recovery", null, {
          abandonedCartId: updatedAbandonedCart._id,
          cartId: purchasedCart._id,
          totalAttempts: abandonedCart.totalAttempts,
          recoveryStatus: recoveryStatus,
          orderValue: order.total_price,
          shopDomain: shopDomain,
          correlationId: correlationId,
        });
      } else {
        logBusinessEvent("order_no_abandoned_cart", null, {
          checkoutId: order.checkout_id,
          orderId: order.id,
          shop: shopDomain,
        });
      }
    }
  } catch (error) {
    logApiError("POST", "/api/shopify/webhooks", 500, error, null, {
      orderId: order.id,
      checkoutId: order.checkout_id,
      shop: shopDomain,
    });
    throw error;
  }
}

// Helper function to extract shop domain from abandoned checkout URL
function extractShopDomainFromUrl(abandonedCheckoutUrl) {
  if (!abandonedCheckoutUrl) return null;

  try {
    const url = new URL(abandonedCheckoutUrl);
    const hostname = url.hostname;

    // Extract shop name from hostname (e.g., "culaterline.myshopify.com" -> "culaterline.myshopify.com")
    if (hostname.endsWith(".myshopify.com")) {
      return hostname;
    }

    return null;
  } catch (error) {
    logApiError("POST", "/api/shopify/webhooks", 500, error, null, {
      abandonedCheckoutUrl,
    });
    return null;
  }
}

// Helper function to build cart data from Shopify checkout
async function buildCartData(checkout, shop, correlationId, shopDomain = null) {
  // Use provided shop domain or extract from abandoned checkout URL as fallback
  const urlShopDomain = extractShopDomainFromUrl(
    checkout.abandoned_checkout_url
  );
  const finalShopDomain = shopDomain || urlShopDomain || shop.shop;

  // Fetch customer information if customerId exists
  let customerInfo = null;
  if (checkout.customer?.id) {
    try {
      customerInfo = await getShopifyCustomer(
        shop.shop,
        shop.accessToken,
        checkout.customer.id.toString()
      );
      logBusinessEvent("customer_info_fetched", null, {
        checkoutId: checkout.id,
        customerId: checkout.customer.id,
        shop: shop.shop,
      });
    } catch (error) {
      logApiError("POST", "/api/shopify/webhooks", 500, error, null, {
        checkoutId: checkout.id,
        customerId: checkout.customer.id,
        shop: shop.shop,
        action: "fetch_customer_info",
      });
      // Continue without customer info - don't fail the whole operation
    }
  }

  return {
    userId: shop.userId,
    shopId: shop._id,

    shopifyCheckoutId: checkout.id.toString(),
    token: checkout.token,
    cartToken: checkout.cart_token,
    shopDomain: finalShopDomain,

    // Customer information
    customerEmail: checkout.email,
    customerPhone: checkout.phone,
    customerFirstName: checkout.customer?.first_name,
    customerLastName: checkout.customer?.last_name,
    customerId: checkout.customer?.id?.toString(),
    customer: customerInfo, // Full customer data from Shopify API

    // Cart details
    totalPrice: checkout.total_price,
    subtotalPrice: checkout.subtotal_price,
    totalTax: checkout.total_tax,
    totalDiscounts: checkout.total_discounts,
    currency: checkout.currency,
    presentmentCurrency: checkout.presentment_currency,

    // Line items
    lineItems:
      checkout.line_items?.map((item) => ({
        key: item.key,
        title: item.title,
        presentmentTitle: item.presentment_title,
        variantTitle: item.variant_title,
        presentmentVariantTitle: item.presentment_variant_title,
        quantity: item.quantity,
        price: item.price,
        linePrice: item.line_price,
        variantPrice: item.variant_price,
        variantId: item.variant_id?.toString(),
        productId: item.product_id?.toString(),
        sku: item.sku,
        vendor: item.vendor,
        grams: item.grams,
        taxable: item.taxable,
        requiresShipping: item.requires_shipping,
        giftCard: item.gift_card,
      })) || [],

    // Checkout URLs and references
    abandonedCheckoutUrl: checkout.abandoned_checkout_url,

    // Timestamps
    shopifyCreatedAt: new Date(checkout.created_at),
    shopifyUpdatedAt: new Date(checkout.updated_at),

    // Address information
    shippingAddress: checkout.shipping_address
      ? {
          firstName: checkout.shipping_address.first_name,
          lastName: checkout.shipping_address.last_name,
          company: checkout.shipping_address.company,
          address1: checkout.shipping_address.address1,
          address2: checkout.shipping_address.address2,
          city: checkout.shipping_address.city,
          province: checkout.shipping_address.province,
          country: checkout.shipping_address.country,
          zip: checkout.shipping_address.zip,
          phone: checkout.shipping_address.phone,
          provinceCode: checkout.shipping_address.province_code,
          countryCode: checkout.shipping_address.country_code,
        }
      : undefined,

    // Additional Shopify data
    buyerAcceptsMarketing: checkout.buyer_accepts_marketing,
    buyerAcceptsSmsMarketing: checkout.buyer_accepts_sms_marketing,
    smsMarketingPhone: checkout.sms_marketing_phone,
    customerLocale: checkout.customer_locale,
    sourceName: checkout.source_name,
    landingSite: checkout.landing_site,
    referringSite: checkout.referring_site,
    note: checkout.note,
    noteAttributes: checkout.note_attributes,
    discountCodes: checkout.discount_codes,
    taxLines: checkout.tax_lines,
    shippingLines: checkout.shipping_lines,
    gateway: checkout.gateway,
    deviceId: checkout.device_id,
    locationId: checkout.location_id,

    // Correlation ID for tracing
    correlationId,
  };
}
