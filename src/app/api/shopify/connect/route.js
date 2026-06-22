import { NextResponse } from "next/server";
import { generateShopifyAuthUrl, validateShopDomain } from "@/lib/shopify";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import ShopifyShop from "@/models/ShopifyShop";
import {
  logApiError,
  logApiSuccess,
  logDbOperation,
  logAuthFailure,
  logExternalApi,
  logBusinessEvent,
} from "@/lib/apiLogger";

export async function POST(request) {
  let session;

  try {
    session = await auth();
    if (!session || !session.user) {
      logAuthFailure(
        "POST",
        "/api/shopify/connect",
        null,
        "No session or user"
      );
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();

    // Clean up old incomplete connections (older than 1 hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const deletedCount = await ShopifyShop.deleteMany({
      accessToken: null,
      createdAt: { $lt: oneHourAgo },
    });

    if (deletedCount.deletedCount > 0) {
      logDbOperation("delete", "ShopifyShop", session.user, {
        deletedCount: deletedCount.deletedCount,
        reason: "Cleanup incomplete connections",
      });
    }

    const { shop } = await request.json();

    // If shop is null/empty, use centralized OAuth for shop selection
    // This allows merchants to select their organization and shop during OAuth
    const useDirectInstall = !shop || shop === null;

    if (!useDirectInstall) {
      // Validate shop domain format only if shop is provided
      if (!validateShopDomain(shop)) {
        logApiError(
          "POST",
          "/api/shopify/connect",
          400,
          new Error("Invalid shop domain format"),
          session.user,
          {
            shop,
          }
        );
        return NextResponse.json(
          { error: "Invalid shop domain format. Use: your-shop.myshopify.com" },
          { status: 400 }
        );
      }
    }

    // Get user by email first (needed for shop check)
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      logAuthFailure(
        "POST",
        "/api/shopify/connect",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if shop is already connected to a DIFFERENT user (block cross-account connections)
    if (!useDirectInstall && shop) {
      const shopConnectedToOtherUser = await ShopifyShop.findOne({
        shop: shop,
        isActive: true,
        userId: { $ne: user._id }, // Different user
        accessToken: { $ne: null }, // Has valid token
      });

      if (shopConnectedToOtherUser) {
        logBusinessEvent(
          "shopify_connect_blocked_other_account",
          session.user,
          {
            shop,
            connectedUserId: shopConnectedToOtherUser.userId.toString(),
          }
        );

        return NextResponse.json(
          {
            error: `This Shopify store is already connected to another account. Please disconnect it from the other account first or contact support if you believe this is an error.`,
          },
          { status: 403 }
        );
      }
    }

    // Check if shop is already connected for this user (only if shop is provided)
    const existingShop = useDirectInstall
      ? null
      : await ShopifyShop.findOne({
          userId: user._id,
          shop: shop,
        });

    // IMPORTANT: Create the connection record with OAuth state FIRST
    // This ensures the record exists before redirecting, so if Shopify redirects
    // immediately (when app is already installed), our callback can find the state

    // For direct install (no shop), Shopify will let merchant select shop during OAuth
    // For manual connect (with shop), use shop-specific OAuth URL
    const { url, state, nonce } = generateShopifyAuthUrl(
      useDirectInstall ? null : shop
    );

    logExternalApi("Shopify", "generate_auth_url", session.user, {
      shop: shop || "direct_install",
      state,
      nonce,
      useDirectInstall,
      hasExistingShop: !!existingShop,
    });

    // If shop exists with access token, validate it before proceeding
    if (existingShop && existingShop.accessToken && existingShop.isActive) {
      // Try to validate the token by making a test API call
      try {
        const { getShopInfoGraphQL } = await import("@/lib/shopify");
        await getShopInfoGraphQL(shop, existingShop.accessToken);

        // Token is valid and shop is active - inform user but still allow reconnection
        // This handles cases where user wants to reconnect after app uninstall/reinstall
        logBusinessEvent("shopify_connect_reconnect_attempt", session.user, {
          shop,
          reason: "Shop already connected with valid token",
        });

        // Token is valid and shop is active - proceed with OAuth to refresh/reconnect
        // Delete the existing connection to start fresh - user wants to reconnect
        await ShopifyShop.findByIdAndDelete(existingShop._id);
        logDbOperation("delete", "ShopifyShop", session.user, {
          shopId: existingShop._id.toString(),
          reason: "Remove existing connection for reconnection attempt",
        });
      } catch (tokenError) {
        // Token is invalid/expired - delete invalid connection and proceed
        logBusinessEvent("shopify_connect_token_invalid", session.user, {
          shop,
          reason: "Access token validation failed, allowing reconnection",
          error: tokenError.message,
        });

        await ShopifyShop.findByIdAndDelete(existingShop._id);
        logDbOperation("delete", "ShopifyShop", session.user, {
          shopId: existingShop._id.toString(),
          reason: "Remove invalid/expired connection for reconnection",
        });
      }
    } else if (existingShop && !existingShop.accessToken) {
      // If incomplete connection exists, remove it to start fresh
      await ShopifyShop.findByIdAndDelete(existingShop._id);
      logDbOperation("delete", "ShopifyShop", session.user, {
        shopId: existingShop._id.toString(),
        reason: "Remove incomplete connection for reconnection",
      });
    } else if (existingShop && !existingShop.isActive) {
      // Shop exists but is marked as inactive (e.g., app was uninstalled)
      // Remove inactive connection
      await ShopifyShop.findByIdAndDelete(existingShop._id);
      logDbOperation("delete", "ShopifyShop", session.user, {
        shopId: existingShop._id.toString(),
        reason: "Remove inactive connection for reconnection",
      });
    }

    // CRITICAL: Create or update shop connection with OAuth state BEFORE redirecting
    // This ensures the record exists when Shopify redirects back (even immediately)
    // For direct install, we'll create a temporary record and update it with shop when callback comes
    // Note: For direct install, shop will be null initially and will be set in callback
    const shopConnection = await ShopifyShop.findOneAndUpdate(
      { userId: user._id, oauthState: state }, // Use state as unique identifier for direct install
      {
        userId: user._id,
        shop: shop || null, // Will be set in callback for direct install
        oauthState: state,
        oauthNonce: nonce,
        isActive: false,
        accessToken: null,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    logDbOperation("upsert", "ShopifyShop", session.user, {
      shopId: shopConnection._id.toString(),
      shop,
      oauthState: state,
      isNew: !existingShop,
    });

    logBusinessEvent("shopify_connect_initiated", session.user, {
      shop,
      oauthState: state,
    });

    logApiSuccess("POST", "/api/shopify/connect", 200, session.user, {
      shop,
      authUrlGenerated: true,
    });

    return NextResponse.json({
      authUrl: url,
      state: state,
      message: "Redirect to Shopify authorization",
    });
  } catch (error) {
    logApiError("POST", "/api/shopify/connect", 500, error, session?.user, {
      shop: request.body?.shop,
    });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
