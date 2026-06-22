import { NextResponse } from "next/server";
import { logApiError } from "@/lib/apiLogger";
import connectDB from "@/lib/mongodb";
import ShopifyShop from "@/models/ShopifyShop";
import { getShopifyCustomer } from "@/lib/shopify";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get("customerId");
    const shopId = searchParams.get("shopId");

    if (!customerId) {
      return NextResponse.json(
        { success: false, error: "Customer ID is required" },
        { status: 400 }
      );
    }

    if (!shopId) {
      return NextResponse.json(
        { success: false, error: "Shop ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Get the shop document from database
    const shopDoc = await ShopifyShop.findById(shopId);
    if (!shopDoc) {
      return NextResponse.json(
        { success: false, error: "Shop not found" },
        { status: 404 }
      );
    }

    const { shop, accessToken } = shopDoc;

    // Fetch customer info from Shopify GraphQL API
    console.log(`Fetching customer info via GraphQL for ID: ${customerId}`);

    const customerInfo = await getShopifyCustomer(
      shop,
      accessToken,
      customerId
    );

    if (!customerInfo) {
      return NextResponse.json(
        { success: false, error: "Customer not found" },
        { status: 404 }
      );
    }

    console.log(`Successfully fetched customer info for ID: ${customerId}`);

    return NextResponse.json({
      success: true,
      data: customerInfo,
    });
  } catch (error) {
    logApiError("GET /api/shopify/customer-info", error, {
      searchParams: Object.fromEntries(new URL(request.url).searchParams),
    });

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to fetch customer info",
      },
      { status: 500 }
    );
  }
}
