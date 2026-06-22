import crypto from "crypto";

const SHOPIFY_API_KEY = process.env.SHOPIFY_API_KEY;
const SHOPIFY_API_SECRET = process.env.SHOPIFY_API_SECRET;
const SHOPIFY_SCOPES = process.env.SHOPIFY_SCOPES;
const SHOPIFY_REDIRECT_URI =
  process.env.SHOPIFY_REDIRECT_URI ||
  `${process.env.NEXTAUTH_URL}/api/shopify/callback`;

/**
 * Generate Shopify OAuth authorization URL
 * @param {string} shop - Shop domain (optional - if not provided, uses centralized OAuth for shop selection)
 * @returns {Object} Object containing OAuth URL, state, and nonce
 */
export function generateShopifyAuthUrl(shop = null) {
  const nonce = crypto.randomBytes(16).toString("hex");
  const state = crypto.randomBytes(16).toString("hex");

  const params = new URLSearchParams({
    client_id: SHOPIFY_API_KEY,
    scope: SHOPIFY_SCOPES,
    redirect_uri: SHOPIFY_REDIRECT_URI,
    state: state,
  });

  // If shop is provided, use shop-specific OAuth URL
  // If shop is not provided, try using admin.shopify.com for centralized shop selection
  // Note: This allows merchants to select their organization and shop during OAuth
  const oauthUrl = shop
    ? `https://${shop}/admin/oauth/authorize?${params.toString()}`
    : `https://admin.shopify.com/admin/oauth/authorize?${params.toString()}`;

  return {
    url: oauthUrl,
    state: state,
    nonce: nonce,
  };
}

export async function exchangeCodeForToken(shop, code) {
  const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: SHOPIFY_API_KEY,
      client_secret: SHOPIFY_API_SECRET,
      code: code,
    }),
  });

  if (!response.ok) {
    // Try to get the actual error message from Shopify
    let errorMessage = "Failed to exchange code for token";
    let errorDetails = null;

    try {
      const errorData = await response.json();
      errorDetails = errorData;

      // Shopify often returns errors in this format:
      // { error: "error_description" } or { errors: "..." }
      if (errorData.error) {
        errorMessage = errorData.error;
      } else if (errorData.error_description) {
        errorMessage = errorData.error_description;
      } else if (errorData.errors) {
        errorMessage =
          typeof errorData.errors === "string"
            ? errorData.errors
            : JSON.stringify(errorData.errors);
      }
    } catch (parseError) {
      // If response is not JSON, try to get text
      try {
        const textError = await response.text();
        errorMessage = textError || errorMessage;
      } catch (textError) {
        // Use default error message
      }
    }

    const error = new Error(errorMessage);
    error.status = response.status;
    error.details = errorDetails;
    error.response = {
      status: response.status,
      statusText: response.statusText,
    };

    throw error;
  }

  return response.json();
}

export async function verifyShopifyWebhook(data, hmacHeader) {
  if (!SHOPIFY_API_SECRET) {
    console.error("SHOPIFY_API_SECRET is not configured");
    return false;
  }

  if (!hmacHeader) {
    console.error("HMAC header is missing");
    return false;
  }

  // Calculate HMAC digest exactly as per Shopify documentation
  const calculatedHmacDigest = crypto
    .createHmac("sha256", SHOPIFY_API_SECRET)
    .update(data, "utf8")
    .digest("base64");

  // Use timingSafeEqual to prevent timing attacks
  const hmacValid = crypto.timingSafeEqual(
    Buffer.from(calculatedHmacDigest, "base64"),
    Buffer.from(hmacHeader, "base64")
  );

  return hmacValid;
}

export async function shopifyGraphqlRequest(
  shop,
  accessToken,
  query,
  variables = {}
) {
  const url = `https://${shop}/admin/api/${
    process.env.SHOPIFY_VERSION || "2025-07"
  }/graphql.json`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": accessToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  const json = await response.json();

  if (!response.ok || json.errors) {
    throw new Error(
      `Shopify GraphQL error: ${JSON.stringify(json.errors || json)}`
    );
  }

  return json.data;
}

export async function getShopifyOrders(shop, accessToken, limit = 50) {
  const query = `
    query getOrders($first: Int!) {
      orders(first: $first, query: "status:open") {
        edges {
          node {
            id
            name
            email
            phone
            createdAt
            totalPriceSet {
              shopMoney {
                amount
                currencyCode
              }
            }
            customer {
              id
              firstName
              lastName
              email
              phone
            }
            lineItems(first: 10) {
              edges {
                node {
                  id
                  title
                  quantity
                  variant {
                    id
                    title
                    price
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  return shopifyGraphqlRequest(shop, accessToken, query, { first: limit });
}

export async function getShopifyProducts(shop, accessToken, limit = 50) {
  const query = `
    query getProducts($first: Int!) {
      products(first: $first) {
        edges {
          node {
            id
            title
            handle
            description
            images(first: 1) {
              edges {
                node {
                  url
                  altText
                }
              }
            }
            variants(first: 10) {
              edges {
                node {
                  id
                  title
                  price
                  availableForSale
                }
              }
            }
          }
        }
      }
    }
  `;

  return shopifyGraphqlRequest(shop, accessToken, query, { first: limit });
}

export async function getShopifyAbandonedCarts(shop, accessToken, limit = 50) {
  const query = `
    query getAbandonedCheckouts($first: Int!) {
      abandonedCheckouts(first: $first) {
        edges {
          node {
            id
            createdAt
            updatedAt
            completedAt
            abandonedCheckoutUrl
            currencyCode
            totalPriceSet {
              shopMoney {
                amount
                currencyCode
              }
            }
            subtotalPriceSet {
              shopMoney {
                amount
                currencyCode
              }
            }
            totalTaxSet {
              shopMoney {
                amount
                currencyCode
              }
            }
            totalDiscountsSet {
              shopMoney {
                amount
                currencyCode
              }
            }
            lineItems(first: 100) {
              edges {
                node {
                  id
                  title
                  quantity
                  variant {
                    id
                    title
                    price
                    product {
                      id
                      title
                    }
                  }
                  customAttributes {
                    key
                    value
                  }
                }
              }
            }
            customer {
              id
              firstName
              lastName
              email
              phone
            }
            email
            phone
            shippingAddress {
              firstName
              lastName
              company
              address1
              address2
              city
              province
              country
              zip
              phone
              provinceCode
              countryCode
            }
            customAttributes {
              key
              value
            }
          }
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
        }
      }
    }
  `;

  const data = await shopifyGraphqlRequest(shop, accessToken, query, {
    first: limit,
  });

  // Transform GraphQL response to match REST API format
  const checkouts =
    data.abandonedCheckouts?.edges?.map((edge) => {
      const node = edge.node;
      return {
        id: node.id.split("/").pop(), // Extract numeric ID from GraphQL ID
        created_at: node.createdAt,
        updated_at: node.updatedAt,
        completed_at: node.completedAt,
        abandoned_checkout_url: node.abandonedCheckoutUrl,
        currency: node.currencyCode,
        total_price: node.totalPriceSet?.shopMoney?.amount,
        subtotal_price: node.subtotalPriceSet?.shopMoney?.amount,
        total_tax: node.totalTaxSet?.shopMoney?.amount,
        total_discounts: node.totalDiscountsSet?.shopMoney?.amount,
        line_items:
          node.lineItems?.edges?.map((item) => ({
            id: item.node.id.split("/").pop(),
            title: item.node.title,
            quantity: item.node.quantity,
            variant_id: item.node.variant?.id?.split("/").pop(),
            variant_title: item.node.variant?.title,
            price: item.node.variant?.price,
            product_id: item.node.variant?.product?.id?.split("/").pop(),
          })) || [],
        customer: node.customer
          ? {
              id: node.customer.id.split("/").pop(),
              first_name: node.customer.firstName,
              last_name: node.customer.lastName,
              email: node.customer.email,
              phone: node.customer.phone,
            }
          : null,
        email: node.email,
        phone: node.phone,
        shipping_address: node.shippingAddress,
        custom_attributes: node.customAttributes,
      };
    }) || [];

  return checkouts;
}

// Helper function to fetch customer information from Shopify using GraphQL
export async function getShopifyCustomer(shop, accessToken, customerId) {
  console.log(`Fetching customer info via GraphQL for ID: ${customerId}`);

  // Convert numeric ID to GraphQL global ID format if needed
  const gid = customerId.includes("gid://")
    ? customerId
    : `gid://shopify/Customer/${customerId}`;

  const query = `
    query getCustomer($id: ID!) {
      customer(id: $id) {
        id
        firstName
        lastName
        email
        phone
        acceptsMarketing
        acceptsMarketingUpdatedAt
        createdAt
        updatedAt
        state
        note
        verifiedEmail
        taxExempt
        tags
        ordersCount
        totalSpent
        defaultAddress {
          id
          firstName
          lastName
          company
          address1
          address2
          city
          province
          country
          zip
          phone
          provinceCode
          countryCode
        }
        addresses {
          id
          firstName
          lastName
          company
          address1
          address2
          city
          province
          country
          zip
          phone
        }
      }
    }
  `;

  try {
    const data = await shopifyGraphqlRequest(shop, accessToken, query, {
      id: gid,
    });

    if (!data.customer) {
      console.log(`Customer not found: ${customerId}`);
      return null;
    }

    const customer = data.customer;
    console.log(`Successfully fetched customer info for ID: ${customerId}`);

    // Transform GraphQL response to match REST API format for backward compatibility
    return {
      id: customer.id.split("/").pop(),
      first_name: customer.firstName,
      last_name: customer.lastName,
      email: customer.email,
      phone: customer.phone,
      accepts_marketing: customer.acceptsMarketing,
      accepts_marketing_updated_at: customer.acceptsMarketingUpdatedAt,
      created_at: customer.createdAt,
      updated_at: customer.updatedAt,
      state: customer.state,
      note: customer.note,
      verified_email: customer.verifiedEmail,
      tax_exempt: customer.taxExempt,
      tags: customer.tags,
      orders_count: customer.ordersCount,
      total_spent: customer.totalSpent,
      default_address: customer.defaultAddress
        ? {
            id: customer.defaultAddress.id.split("/").pop(),
            first_name: customer.defaultAddress.firstName,
            last_name: customer.defaultAddress.lastName,
            company: customer.defaultAddress.company,
            address1: customer.defaultAddress.address1,
            address2: customer.defaultAddress.address2,
            city: customer.defaultAddress.city,
            province: customer.defaultAddress.province,
            country: customer.defaultAddress.country,
            zip: customer.defaultAddress.zip,
            phone: customer.defaultAddress.phone,
            province_code: customer.defaultAddress.provinceCode,
            country_code: customer.defaultAddress.countryCode,
          }
        : null,
      addresses:
        customer.addresses?.map((addr) => ({
          id: addr.id.split("/").pop(),
          first_name: addr.firstName,
          last_name: addr.lastName,
          company: addr.company,
          address1: addr.address1,
          address2: addr.address2,
          city: addr.city,
          province: addr.province,
          country: addr.country,
          zip: addr.zip,
          phone: addr.phone,
        })) || [],
    };
  } catch (error) {
    // Check if it's a not found error
    if (error.message.includes("not found") || error.message.includes("404")) {
      console.log(`Customer not found: ${customerId}`);
      return null;
    }

    console.error(`Shopify GraphQL error fetching customer:`, error.message);
    throw new Error(`Failed to fetch customer info: ${error.message}`);
  }
}

// Helper function to register a webhook using GraphQL
export async function registerWebhookGraphQL(
  shop,
  accessToken,
  topic,
  callbackUrl
) {
  const mutation = `
    mutation webhookSubscriptionCreate($topic: WebhookSubscriptionTopic!, $webhookSubscription: WebhookSubscriptionInput!) {
      webhookSubscriptionCreate(topic: $topic, webhookSubscription: $webhookSubscription) {
        webhookSubscription {
          id
          topic
          format
          endpoint {
            __typename
            ... on WebhookHttpEndpoint {
              callbackUrl
            }
          }
          createdAt
          updatedAt
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const variables = {
    topic: topic,
    webhookSubscription: {
      callbackUrl: callbackUrl,
      format: "JSON",
    },
  };

  try {
    const data = await shopifyGraphqlRequest(
      shop,
      accessToken,
      mutation,
      variables
    );

    if (data.webhookSubscriptionCreate?.userErrors?.length > 0) {
      const errors = data.webhookSubscriptionCreate.userErrors;
      // Check if webhook already exists
      if (
        errors.some(
          (err) =>
            err.message.includes("already been taken") ||
            err.message.includes("already exists")
        )
      ) {
        return {
          success: true,
          alreadyExists: true,
          message: "Webhook already registered",
        };
      }
      throw new Error(`GraphQL errors: ${JSON.stringify(errors)}`);
    }

    return {
      success: true,
      webhook: data.webhookSubscriptionCreate.webhookSubscription,
    };
  } catch (error) {
    console.error(`Failed to register webhook for ${topic}:`, error.message);
    throw error;
  }
}

// Helper function to get all webhooks using GraphQL
export async function getWebhooksGraphQL(shop, accessToken, first = 250) {
  const query = `
    query getWebhookSubscriptions($first: Int!) {
      webhookSubscriptions(first: $first) {
        edges {
          node {
            id
            topic
            format
            endpoint {
              __typename
              ... on WebhookHttpEndpoint {
                callbackUrl
              }
            }
            createdAt
            updatedAt
          }
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
        }
      }
    }
  `;

  try {
    const data = await shopifyGraphqlRequest(shop, accessToken, query, {
      first,
    });
    return data.webhookSubscriptions?.edges?.map((edge) => edge.node) || [];
  } catch (error) {
    console.error("Failed to fetch webhooks:", error.message);
    throw error;
  }
}

// Helper function to delete a webhook using GraphQL
export async function deleteWebhookGraphQL(shop, accessToken, webhookId) {
  const mutation = `
    mutation webhookSubscriptionDelete($id: ID!) {
      webhookSubscriptionDelete(id: $id) {
        deletedWebhookSubscriptionId
        userErrors {
          field
          message
        }
      }
    }
  `;

  try {
    const data = await shopifyGraphqlRequest(shop, accessToken, mutation, {
      id: webhookId,
    });

    if (data.webhookSubscriptionDelete?.userErrors?.length > 0) {
      throw new Error(
        `GraphQL errors: ${JSON.stringify(
          data.webhookSubscriptionDelete.userErrors
        )}`
      );
    }

    return {
      success: true,
      deletedId: data.webhookSubscriptionDelete.deletedWebhookSubscriptionId,
    };
  } catch (error) {
    console.error(`Failed to delete webhook ${webhookId}:`, error.message);
    throw error;
  }
}

// Helper function to fetch shop info using GraphQL
export async function getShopInfoGraphQL(shop, accessToken) {
  const query = `
    query getShopInfo {
      shop {
        id
        name
        email
        myshopifyDomain
        primaryDomain {
          host
          url
        }
        currencyCode
        ianaTimezone
        weightUnit
        timezoneAbbreviation
        currencyFormats {
          moneyFormat
          moneyWithCurrencyFormat
        }
        plan {
          displayName
          partnerDevelopment
          shopifyPlus
        }
        billingAddress {
          firstName
          lastName
          company
          address1
          address2
          city
          province
          country
          zip
          phone
          provinceCode
          countryCodeV2
        }
      }
    }
  `;

  try {
    const data = await shopifyGraphqlRequest(shop, accessToken, query, {});

    // Transform to match REST API format for backward compatibility
    const shopData = data.shop;
    return {
      id: shopData.id.split("/").pop(),
      name: shopData.name,
      email: shopData.email,
      domain: shopData.primaryDomain?.host,
      myshopify_domain: shopData.myshopifyDomain,
      currency: shopData.currencyCode,
      iana_timezone: shopData.ianaTimezone,
      timezone: shopData.timezoneAbbreviation,
      weight_unit: shopData.weightUnit,
      money_format: shopData.currencyFormats?.moneyFormat,
      money_with_currency_format:
        shopData.currencyFormats?.moneyWithCurrencyFormat,
      plan_name: shopData.plan?.displayName,
      plan_display_name: shopData.plan?.displayName,
      shopify_plus: shopData.plan?.shopifyPlus,
      billing_address: shopData.billingAddress,
    };
  } catch (error) {
    console.error("Failed to fetch shop info:", error.message);
    throw error;
  }
}

// Helper function to fetch discount codes using GraphQL
export async function getDiscountCodesGraphQL(shop, accessToken, first = 250) {
  const query = `
    query getDiscountCodes($first: Int!) {
      codeDiscountNodes(first: $first) {
        edges {
          node {
            id
            codeDiscount {
              ... on DiscountCodeBasic {
                title
                codes(first: 10) {
                  edges {
                    node {
                      code
                    }
                  }
                }
                status
                startsAt
                endsAt
                usageLimit
                appliesOncePerCustomer
                asyncUsageCount
                customerGets {
                  value {
                    ... on DiscountPercentage {
                      percentage
                    }
                    ... on DiscountAmount {
                      amount {
                        amount
                        currencyCode
                      }
                    }
                  }
                }
                minimumRequirement {
                  ... on DiscountMinimumQuantity {
                    greaterThanOrEqualToQuantity
                  }
                  ... on DiscountMinimumSubtotal {
                    greaterThanOrEqualToSubtotal {
                      amount
                      currencyCode
                    }
                  }
                }
              }
              ... on DiscountCodeBxgy {
                title
                codes(first: 10) {
                  edges {
                    node {
                      code
                    }
                  }
                }
                status
                startsAt
                endsAt
                usageLimit
                appliesOncePerCustomer
                asyncUsageCount
              }
              ... on DiscountCodeFreeShipping {
                title
                codes(first: 10) {
                  edges {
                    node {
                      code
                    }
                  }
                }
                status
                startsAt
                endsAt
                usageLimit
                appliesOncePerCustomer
                asyncUsageCount
              }
            }
          }
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
        }
      }
    }
  `;

  try {
    const data = await shopifyGraphqlRequest(shop, accessToken, query, {
      first,
    });

    // Transform GraphQL response to match REST API format
    const discountCodes = [];

    data.codeDiscountNodes?.edges?.forEach((edge) => {
      const node = edge.node;
      const discount = node.codeDiscount;

      // Extract codes from the discount
      const codes =
        discount?.codes?.edges?.map((codeEdge) => codeEdge.node.code) || [];

      codes.forEach((code) => {
        let value = null;
        let valueType = null;

        // Determine value and value type based on discount type
        if (discount.customerGets?.value) {
          if (discount.customerGets.value.percentage !== undefined) {
            value = `-${discount.customerGets.value.percentage}`;
            valueType = "percentage";
          } else if (discount.customerGets.value.amount) {
            value = `-${discount.customerGets.value.amount.amount}`;
            valueType = "fixed_amount";
          }
        }

        discountCodes.push({
          id: node.id.split("/").pop(),
          code: code,
          title: discount.title,
          value: value,
          value_type: valueType,
          status: discount.status,
          starts_at: discount.startsAt,
          ends_at: discount.endsAt,
          usage_limit: discount.usageLimit,
          usage_count: discount.asyncUsageCount,
          applies_once_per_customer: discount.appliesOncePerCustomer,
        });
      });
    });

    return discountCodes;
  } catch (error) {
    console.error("Failed to fetch discount codes:", error.message);
    throw error;
  }
}

// Helper function to validate shop domain format
export function validateShopDomain(shop) {
  const shopRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;
  return shopRegex.test(shop);
}
