import { NextResponse } from "next/server";
import { logApiError } from "@/lib/apiLogger";
import { getDiscountCodesGraphQL } from "@/lib/shopify";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get("shopId");
    const limit = parseInt(searchParams.get("limit")) || 250;

    if (!shopId) {
      return NextResponse.json(
        { success: false, error: "Shop ID is required" },
        { status: 400 }
      );
    }

    // Import ShopifyShop model
    const { default: ShopifyShop } = await import("@/models/ShopifyShop");

    // First, get the shop document from database
    const shopDoc = await ShopifyShop.findById(shopId);
    if (!shopDoc) {
      return NextResponse.json(
        { success: false, error: "Shop not found" },
        { status: 404 }
      );
    }

    // Check if we have stored discount codes
    if (shopDoc.discountCodes) {
      return NextResponse.json({
        success: true,
        data: shopDoc.discountCodes,
      });
    }

    // Fallback: fetch from Shopify GraphQL API if not stored
    const { shop, accessToken } = shopDoc;

    console.log(`Fetching discount codes via GraphQL for shop: ${shop}`);
    const discountCodes = await getDiscountCodesGraphQL(
      shop,
      accessToken,
      limit
    );

    console.log(
      `Successfully fetched ${discountCodes.length} discount codes via GraphQL`
    );

    // Store the discount codes for future use (optional)
    // await ShopifyShop.findByIdAndUpdate(shopId, {
    //   discountCodes: discountCodes,
    // });

    return NextResponse.json({
      success: true,
      data: discountCodes,
    });
  } catch (error) {
    logApiError("GET /api/shopify/discount-codes", error, {
      searchParams: Object.fromEntries(new URL(request.url).searchParams),
    });

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to fetch discount codes",
      },
      { status: 500 }
    );
  }
}
