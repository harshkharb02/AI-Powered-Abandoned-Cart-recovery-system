import { NextResponse } from "next/server";
import { logApiError } from "@/lib/apiLogger";
import { getShopifyProducts } from "@/lib/shopify";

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

    // Check if we have stored products
    if (shopDoc.products) {
      return NextResponse.json({
        success: true,
        data: shopDoc.products,
      });
    }

    // Fallback: fetch from Shopify GraphQL API if not stored
    const { shop, accessToken } = shopDoc;

    console.log(`Fetching products via GraphQL for shop: ${shop}`);
    const productsData = await getShopifyProducts(shop, accessToken, limit);

    // Transform GraphQL response to match expected format
    const products =
      productsData.products?.edges?.map((edge) => {
        const product = edge.node;
        return {
          id: product.id.split("/").pop(),
          title: product.title,
          handle: product.handle,
          description: product.description,
          images:
            product.images?.edges?.map((img) => ({
              url: img.node.url,
              altText: img.node.altText,
            })) || [],
          variants:
            product.variants?.edges?.map((variant) => ({
              id: variant.node.id.split("/").pop(),
              title: variant.node.title,
              price: variant.node.price,
              availableForSale: variant.node.availableForSale,
            })) || [],
        };
      }) || [];

    console.log(`Successfully fetched ${products.length} products via GraphQL`);

    // Store the products for future use
    await ShopifyShop.findByIdAndUpdate(shopId, {
      products: products,
    });

    return NextResponse.json({
      success: true,
      data: products,
    });
  } catch (error) {
    logApiError("GET /api/shopify/products", error, {
      searchParams: Object.fromEntries(new URL(request.url).searchParams),
    });

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to fetch products",
      },
      { status: 500 }
    );
  }
}
