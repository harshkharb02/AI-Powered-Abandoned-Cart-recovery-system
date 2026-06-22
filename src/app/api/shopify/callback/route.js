import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  exchangeCodeForToken,
  registerWebhookGraphQL,
  getShopInfoGraphQL,
} from "@/lib/shopify";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import ShopifyShop from "@/models/ShopifyShop";
import {
  logApiError,
  logApiSuccess,
  logBusinessEvent,
  logDbOperation,
  logExternalApi,
  logExternalApiError,
} from "@/lib/apiLogger";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const shop = searchParams.get("shop");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    // Get session for user identification
    const session = await auth();
    const userInfo = session?.user || null;

    logBusinessEvent("shopify_callback_received", userInfo, {
      shop,
      state,
      hasCode: !!code,
      hasError: !!error,
    });

    if (error) {
      // Clean up any incomplete connection for this state
      if (state) {
        await connectDB();
        await ShopifyShop.deleteMany({ oauthState: state });
        logDbOperation("delete", "ShopifyShop", userInfo, {
          reason: "cleanup_on_error",
          state,
        });
      }
      logBusinessEvent("shopify_callback_error", userInfo, {
        error,
        shop,
        state,
      });
      return NextResponse.redirect(
        `${process.env.NEXTAUTH_URL}/dashboard?error=shopify_auth_denied`
      );
    }

    if (!code || !shop || !state) {
      // Clean up any incomplete connection for this state
      if (state) {
        await connectDB();
        await ShopifyShop.deleteMany({ oauthState: state });
        logDbOperation("delete", "ShopifyShop", userInfo, {
          reason: "cleanup_invalid_params",
          state,
        });
      }
      logApiError(
        "GET",
        "/api/shopify/callback",
        400,
        new Error("Invalid callback parameters"),
        userInfo,
        {
          hasCode: !!code,
          hasShop: !!shop,
          hasState: !!state,
        }
      );
      return NextResponse.redirect(
        `${process.env.NEXTAUTH_URL}/dashboard?error=invalid_callback_params`
      );
    }

    await connectDB();

    // Find shop connection by state (stored during OAuth initiation)
    const shopConnection = await ShopifyShop.findOne({ oauthState: state });
    if (!shopConnection) {
      logApiError(
        "GET",
        "/api/shopify/callback",
        404,
        new Error("No shop connection found with state"),
        userInfo,
        {
          state,
        }
      );
      // Clean up any stale connections for this state
      await ShopifyShop.deleteMany({ oauthState: state });
      return NextResponse.redirect(
        `${process.env.NEXTAUTH_URL}/dashboard?error=invalid_state`
      );
    }

    // Get the user
    const user = await User.findById(shopConnection.userId);
    if (!user) {
      logApiError(
        "GET",
        "/api/shopify/callback",
        404,
        new Error("User not found for shop connection"),
        userInfo,
        {
          userId: shopConnection.userId,
          shop,
        }
      );
      return NextResponse.redirect(
        `${process.env.NEXTAUTH_URL}/dashboard?error=user_not_found`
      );
    }

    // Create user info object for logging
    const userInfoForLogging = { id: user._id.toString(), email: user.email };

    // CRITICAL: Check if shop is already connected to a DIFFERENT user (block cross-account connections)
    try {
      const shopConnectedToOtherUser = await ShopifyShop.findOne({
        shop: shop,
        isActive: true,
        userId: { $ne: user._id }, // Different user
        accessToken: { $ne: null }, // Has valid token
        _id: { $ne: shopConnection._id }, // Not the current connection being processed
      });

      if (shopConnectedToOtherUser) {
        // Clean up the temporary connection created during OAuth init
        await ShopifyShop.findByIdAndDelete(shopConnection._id).catch(() => {});

        logBusinessEvent(
          "shopify_connect_blocked_other_account",
          userInfoForLogging,
          {
            shop,
            connectedUserId: shopConnectedToOtherUser.userId.toString(),
          }
        );

        return NextResponse.redirect(
          `${process.env.NEXTAUTH_URL}/dashboard?error=shop_connected_to_other_account`
        );
      }
    } catch (crossAccountCheckError) {
      // Log error but continue - we'll check again after token exchange
      logApiError(
        "GET",
        "/api/shopify/callback",
        500,
        crossAccountCheckError,
        userInfoForLogging
      );
    }

    // If this shop is already connected for this user, short-circuit with a clear error
    try {
      const existingActiveConnection = await ShopifyShop.findOne({
        userId: user._id,
        shop: shop,
        isActive: true,
        _id: { $ne: shopConnection._id },
      });

      if (existingActiveConnection) {
        // Clean up the temporary connection created during OAuth init
        await ShopifyShop.findByIdAndDelete(shopConnection._id).catch(() => {});

        logBusinessEvent("shopify_shop_already_connected", userInfoForLogging, {
          shop,
          existingShopId: existingActiveConnection._id.toString(),
        });

        return NextResponse.redirect(
          `${process.env.NEXTAUTH_URL}/dashboard?error=shop_already_connected`
        );
      }
    } catch (dupeCheckError) {
      // Continue with normal flow if dupe check fails unexpectedly
      logApiError(
        "GET",
        "/api/shopify/callback",
        500,
        dupeCheckError,
        userInfoForLogging
      );
    }

    // Exchange authorization code for access token
    logExternalApi("Shopify", "exchange_code_for_token", userInfoForLogging, {
      shop,
    });

    let tokenResponse;
    try {
      tokenResponse = await exchangeCodeForToken(shop, code);
    } catch (tokenError) {
      // Log the actual Shopify error details
      logExternalApiError(
        "Shopify",
        "exchange_code_for_token",
        tokenError,
        userInfoForLogging,
        {
          shop,
          status: tokenError.status,
          errorMessage: tokenError.message,
          errorDetails: tokenError.details,
        }
      );

      // Check if the error indicates the app is already installed
      const errorMsg = (tokenError.message || "").toLowerCase();
      const errorDetailsStr = JSON.stringify(
        tokenError.details || {}
      ).toLowerCase();

      if (
        errorMsg.includes("already") ||
        errorMsg.includes("duplicate") ||
        errorMsg.includes("exists") ||
        errorDetailsStr.includes("already") ||
        tokenError.status === 400 ||
        tokenError.status === 409
      ) {
        // Clean up the temporary connection
        await ShopifyShop.findByIdAndDelete(shopConnection._id).catch(() => {});

        logBusinessEvent("shopify_app_already_installed", userInfoForLogging, {
          shop,
          error: tokenError.message,
          status: tokenError.status,
        });

        return NextResponse.redirect(
          `${process.env.NEXTAUTH_URL}/dashboard?error=shop_already_connected`
        );
      }

      // For other token exchange errors, redirect with generic error
      logApiError(
        "GET",
        "/api/shopify/callback",
        500,
        tokenError,
        userInfoForLogging,
        {
          shop,
          tokenErrorStatus: tokenError.status,
          tokenErrorMessage: tokenError.message,
        }
      );

      return NextResponse.redirect(
        `${process.env.NEXTAUTH_URL}/dashboard?error=token_exchange_failed`
      );
    }

    // FINAL CHECK: Before finalizing connection, verify shop isn't connected to another user
    // This is a safety check in case the shop was connected between our initial check and now
    const finalCheckShopConnected = await ShopifyShop.findOne({
      shop: shop,
      isActive: true,
      userId: { $ne: user._id }, // Different user
      accessToken: { $ne: null }, // Has valid token
      _id: { $ne: shopConnection._id }, // Not the current connection being processed
    });

    if (finalCheckShopConnected) {
      // Clean up the temporary connection created during OAuth init
      await ShopifyShop.findByIdAndDelete(shopConnection._id).catch(() => {});

      logBusinessEvent(
        "shopify_connect_blocked_final_check",
        userInfoForLogging,
        {
          shop,
          connectedUserId: finalCheckShopConnected.userId.toString(),
        }
      );

      return NextResponse.redirect(
        `${process.env.NEXTAUTH_URL}/dashboard?error=shop_connected_to_other_account`
      );
    }

    // Update shop connection with Shopify connection details (without shop info for now)
    // Ensure shop field is set - use shop from URL parameter (from Shopify callback)
    await ShopifyShop.findByIdAndUpdate(shopConnection._id, {
      shop: shop, // Ensure shop is set from Shopify callback parameter
      accessToken: tokenResponse.access_token,
      scope: tokenResponse.scope,
      isActive: true,
      connectedAt: new Date(),
      oauthState: null, // Clear the state
      oauthNonce: null, // Clear the nonce
    });

    logDbOperation("update", "ShopifyShop", userInfoForLogging, {
      shopId: shopConnection._id.toString(),
      shop,
      operation: "update_with_access_token",
    });

    logBusinessEvent("shopify_connection_success", userInfoForLogging, {
      shop,
      shopId: shopConnection._id.toString(),
    });

    // Register webhooks automatically after successful connection
    try {
      // Ensure we use HTTPS for webhook URLs (Shopify requirement)
      let webhookUrl = `${process.env.NEXTAUTH_URL}/api/shopify/webhooks`;

      // For development, if NEXTAUTH_URL is HTTP, we need to use a public HTTPS URL
      if (
        process.env.NODE_ENV === "development" &&
        webhookUrl.startsWith("http://")
      ) {
        // Use ngrok or similar for development webhooks
        if (process.env.WEBHOOK_URL) {
          webhookUrl = `${process.env.WEBHOOK_URL}/api/shopify/webhooks`;
        } else {
          logBusinessEvent("shopify_webhook_skipped", userInfoForLogging, {
            shop,
            reason: "development_no_https",
          });

          // Update shop connection to show webhook registration was skipped
          await ShopifyShop.findByIdAndUpdate(shopConnection._id, {
            webhooksRegistered: false,
            registeredWebhooks: [
              {
                topic: "development_skipped",
                error:
                  "HTTPS required for webhooks. Set WEBHOOK_URL for development.",
                status: "skipped",
              },
            ],
          });

          // Don't proceed with webhook registration in development without HTTPS
          return NextResponse.redirect(
            `${process.env.NEXTAUTH_URL}/dashboard?success=shopify_connected&webhook_skipped=true`
          );
        }
      }
      const webhookTopics = [
        "CHECKOUTS_CREATE",
        "CHECKOUTS_UPDATE",
        "ORDERS_CREATE",
        // GDPR compliance topics - using valid Admin API topics
        "CUSTOMERS_UPDATE",
        "CUSTOMERS_DELETE",
        "APP_UNINSTALLED",
      ];

      const registeredWebhooks = [];
      let webhookSuccessCount = 0;

      // Register webhooks using GraphQL Admin API
      for (const topic of webhookTopics) {
        try {
          logExternalApi(
            "Shopify",
            "register_webhook_graphql",
            userInfoForLogging,
            {
              shop,
              topic,
            }
          );

          const result = await registerWebhookGraphQL(
            shop,
            tokenResponse.access_token,
            topic,
            webhookUrl
          );

          if (result.success) {
            if (result.alreadyExists) {
              logBusinessEvent(
                "shopify_webhook_already_exists",
                userInfoForLogging,
                {
                  shop,
                  topic,
                }
              );
              registeredWebhooks.push({
                topic,
                status: "already_registered",
                webhookId: "existing",
                callbackUrl: webhookUrl,
              });
              webhookSuccessCount++;
            } else {
              logBusinessEvent(
                "shopify_webhook_registered",
                userInfoForLogging,
                {
                  shop,
                  topic,
                  webhookId: result.webhook?.id,
                }
              );

              registeredWebhooks.push({
                topic,
                status: "registered",
                webhookId: result.webhook?.id,
                callbackUrl:
                  result.webhook?.endpoint?.callbackUrl || webhookUrl,
              });
              webhookSuccessCount++;
            }
          }
        } catch (webhookError) {
          logExternalApiError(
            "Shopify",
            "register_webhook_graphql",
            webhookError,
            userInfoForLogging,
            {
              shop,
              topic,
            }
          );
          registeredWebhooks.push({
            topic,
            error: webhookError.message,
            status: "failed",
          });
        }
      }

      // Update shop connection with webhook registration status
      await ShopifyShop.findByIdAndUpdate(shopConnection._id, {
        webhooksRegistered: webhookSuccessCount > 0,
        webhookRegistrationDate: new Date(),
        registeredWebhooks: registeredWebhooks,
      });

      logBusinessEvent(
        "shopify_webhook_registration_completed",
        userInfoForLogging,
        {
          shop,
          successCount: webhookSuccessCount,
          totalCount: webhookTopics.length,
        }
      );
    } catch (webhookError) {
      logExternalApiError(
        "Shopify",
        "register_webhooks",
        webhookError,
        userInfoForLogging,
        {
          shop,
        }
      );
      // Don't fail the connection if webhook registration fails
      // But still update shop connection to show webhook registration failed
      await ShopifyShop.findByIdAndUpdate(shopConnection._id, {
        webhooksRegistered: false,
        registeredWebhooks: [
          {
            topic: "all",
            error: webhookError.message,
            status: "failed",
          },
        ],
      });
    }

    // Fetch shop info from Shopify GraphQL API (after all other operations are complete)
    try {
      logExternalApi("Shopify", "fetch_shop_info_graphql", userInfoForLogging, {
        shop,
        accessToken: tokenResponse.access_token ? "present" : "missing",
        scope: tokenResponse.scope,
      });

      const shopifyShopInfo = await getShopInfoGraphQL(
        shop,
        tokenResponse.access_token
      );

      // Update shop connection with shop info
      // Extract shop domain from shopifyShopInfo if shop field is null/missing
      const shopDomain =
        shop || shopifyShopInfo?.myshopify_domain || shopifyShopInfo?.domain;

      await ShopifyShop.findOneAndUpdate(
        { _id: shopConnection._id },
        {
          $set: {
            shop: shopDomain, // Ensure shop field is always set from shopifyShopInfo if missing
            shopifyShopInfo: shopifyShopInfo,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

      logBusinessEvent("shopify_shop_info_fetched", userInfoForLogging, {
        shop,
        shopId: shopifyShopInfo.id,
        shopName: shopifyShopInfo.name,
      });
    } catch (shopInfoError) {
      logExternalApiError(
        "Shopify",
        "fetch_shop_info_graphql",
        shopInfoError,
        userInfoForLogging,
        {
          shop,
        }
      );
      // Don't fail the connection if shop info fetch fails
    }

    logApiSuccess("GET", "/api/shopify/callback", 200, userInfoForLogging, {
      shop,
    });

    return NextResponse.redirect(
      `${process.env.NEXTAUTH_URL}/dashboard?success=shopify_connected`
    );
  } catch (error) {
    // Get session for error logging
    const session = await auth();
    const userInfo = session?.user || null;

    logApiError("GET", "/api/shopify/callback", 500, error, userInfo, {
      shop: new URL(request.url).searchParams.get("shop"),
      state: new URL(request.url).searchParams.get("state"),
    });
    // Clean up incomplete connection on token exchange failure
    const state = new URL(request.url).searchParams.get("state");
    if (state) {
      await ShopifyShop.deleteMany({ oauthState: state });
    }
    return NextResponse.redirect(
      `${process.env.NEXTAUTH_URL}/dashboard?error=token_exchange_failed`
    );
  }
}
