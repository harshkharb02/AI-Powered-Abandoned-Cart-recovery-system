import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import ShopifyShop from "@/models/ShopifyShop";
import { getWebhooksGraphQL, deleteWebhookGraphQL } from "@/lib/shopify";

export async function POST(request) {
  try {
    const { shop, accessToken } = await request.json();

    if (!shop || !accessToken) {
      return NextResponse.json(
        { error: "Shop and access token are required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Find shop connection
    const shopConnection = await ShopifyShop.findOne({
      shop: shop,
      isActive: true,
    });
    if (!shopConnection) {
      return NextResponse.json(
        { error: "No active Shopify connection found for this shop" },
        { status: 404 }
      );
    }

    // Get all existing webhooks using GraphQL
    const webhooks = await getWebhooksGraphQL(shop, accessToken);

    console.log(`Found ${webhooks.length} existing webhooks via GraphQL`);

    const removedWebhooks = [];
    let removedCount = 0;

    // Remove each webhook using GraphQL
    for (const webhook of webhooks) {
      try {
        const result = await deleteWebhookGraphQL(
          shop,
          accessToken,
          webhook.id
        );

        if (result.success) {
          console.log(
            `Successfully removed webhook: ${webhook.topic} (ID: ${webhook.id})`
          );
          removedWebhooks.push({
            id: webhook.id,
            topic: webhook.topic,
            status: "removed",
          });
          removedCount++;
        }
      } catch (error) {
        console.error(`Error removing webhook ${webhook.id}:`, error);
        removedWebhooks.push({
          id: webhook.id,
          topic: webhook.topic,
          status: "failed",
          error: error.message,
        });
      }
    }

    // Update shop connection to reflect webhooks are removed
    await ShopifyShop.findByIdAndUpdate(shopConnection._id, {
      webhooksRegistered: false,
      registeredWebhooks: [],
      webhookRegistrationDate: null,
    });

    console.log(
      `Webhook removal completed via GraphQL. ${removedCount}/${webhooks.length} webhooks removed.`
    );

    return NextResponse.json({
      success: true,
      message: `Webhook removal completed. ${removedCount}/${webhooks.length} webhooks removed.`,
      removedWebhooks,
      totalFound: webhooks.length,
      totalRemoved: removedCount,
    });
  } catch (error) {
    console.error("Webhook removal error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
