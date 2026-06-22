import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import AbandonedCart from "@/models/AbandonedCart";
import Cart from "@/models/Cart";
import User from "@/models/User";
import Agent from "@/models/Agent";
import {
  logApiError,
  logApiSuccess,
  logAuthFailure,
  logDbOperation,
  logBusinessEvent,
} from "@/lib/apiLogger";

export async function GET(request) {
  let session;

  try {
    // Get user session
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure("GET", "/api/orders", null, "No session or user email");
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();

    // Find user
    const user = await User.findOne({ email: session.user.email });

    if (!user) {
      logAuthFailure(
        "GET",
        "/api/orders",
        session.user,
        "User not found in database"
      );
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 10;
    const search = searchParams.get("search") || "";
    const customerType = searchParams.get("customerType") || "";
    const sortBy = searchParams.get("sortBy") || "abandonedAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const shopId = searchParams.get("shopId");
    const statusFilter = searchParams.get("status") || "Abandoned";
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Filter parameters
    const filterStatus = searchParams.get("filterStatus") || "";
    const filterCustomerType = searchParams.get("filterCustomerType") || "";
    const filterCallOutcome = searchParams.get("filterCallOutcome") || "";
    const filterFinalAction = searchParams.get("filterFinalAction") || "";
    const filterCallStage = searchParams.get("filterCallStage") || "";
    const filterStartDate = searchParams.get("filterStartDate");
    const filterEndDate = searchParams.get("filterEndDate");

    // Build query based on status filter
    let query = { userId: user._id };
    let collection;

    // Add shop filter if provided
    if (shopId) {
      query.shopId = shopId;
    }

    // Add search filter if provided
    if (search) {
      query.$or = [
        { shopifyCheckoutId: { $regex: search, $options: "i" } },
        { correlationId: { $regex: search, $options: "i" } },
      ];
    }

    // Add date range filter if provided
    if (startDate && endDate) {
      const dateField =
        statusFilter === "In Checkout" ? "createdAt" : "abandonedAt";

      // Dates come from frontend already adjusted for shop timezone
      query[dateField] = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    // Add filter date range if provided (overrides main date range)
    if (filterStartDate && filterEndDate) {
      const dateField =
        (filterStatus || statusFilter) === "In Checkout"
          ? "createdAt"
          : "abandonedAt";

      query[dateField] = {
        $gte: new Date(filterStartDate),
        $lte: new Date(filterEndDate),
      };

      logBusinessEvent("orders_date_filter_applied", session.user, {
        dateField,
        filterStartDate,
        filterEndDate,
        gte: new Date(filterStartDate).toISOString(),
        lte: new Date(filterEndDate).toISOString(),
      });
    }

    // Determine collection and query based on status (filter takes precedence)
    const effectiveStatus = filterStatus || statusFilter;
    switch (effectiveStatus) {
      case "Abandoned":
        collection = AbandonedCart;
        query.isQualified = true;
        break;
      case "In Checkout":
        collection = Cart;
        query.status = "inCheckout";
        break;
      case "Not Qualified":
        collection = AbandonedCart;
        query.isQualified = false;
        break;
      case "Converted":
        collection = AbandonedCart;
        query.orderStage = "recovered";
        break;
      default:
        collection = AbandonedCart;
        query.isQualified = true;
    }

    // Apply advanced filters (only for AbandonedCart collection)
    if (collection === AbandonedCart) {
      // Filter by call outcome
      if (filterCallOutcome) {
        query.lastCallOutcome = filterCallOutcome;
      }

      // Filter by final action
      if (filterFinalAction) {
        query.finalAction = filterFinalAction;
      }

      // Filter by call stage
      if (filterCallStage) {
        switch (filterCallStage) {
          case "CALL COMPLETED":
            query.lastCallStatus = "picked";
            break;
          case "DNP":
            query.lastCallStatus = "not_picked";
            break;
          case "NOT STARTED":
            // Handle NOT STARTED without overwriting existing $or query
            if (query.$or) {
              // If $or already exists (from search), combine with NOT STARTED condition
              query.$and = [
                { $or: query.$or },
                {
                  $or: [
                    { lastCallStatus: { $exists: false } },
                    { lastCallStatus: null },
                    { totalAttempts: 0 },
                  ],
                },
              ];
              delete query.$or;
            } else {
              query.$or = [
                { lastCallStatus: { $exists: false } },
                { lastCallStatus: null },
                { totalAttempts: 0 },
              ];
            }
            break;
        }
      }
    }

    // Build sort object - adjust sortBy for In Checkout status
    let actualSortBy = sortBy;
    if (effectiveStatus === "In Checkout") {
      // Cart collection uses different field names
      if (sortBy === "abandonedAt") {
        actualSortBy = "createdAt";
      } else if (sortBy === "cartValue") {
        actualSortBy = "totalPrice";
      }
    }

    const sort = {};
    sort[actualSortBy] = sortOrder === "desc" ? -1 : 1;
    logBusinessEvent("orders_sorting_applied", session.user, {
      sortBy: actualSortBy,
      sortOrder,
      effectiveStatus,
    });

    // Fetch data with pagination
    // Only populate cartId if we're querying AbandonedCart collection
    let queryBuilder = collection
      .find(query)
      .sort(sort)
      .limit(limit)
      .skip((page - 1) * limit);

    // Only populate cartId and agentId for AbandonedCart collection (not for Cart)
    if (effectiveStatus !== "In Checkout") {
      queryBuilder = queryBuilder
        .populate("cartId")
        .populate("agentId", "name");
    }

    const data = await queryBuilder.lean();

    logBusinessEvent("orders_query_executed", session.user, {
      effectiveStatus,
      query: JSON.stringify(query, null, 2),
      filterParams: {
        filterStatus,
        filterCustomerType,
        filterCallOutcome,
        filterFinalAction,
        filterCallStage,
        filterStartDate,
        filterEndDate,
      },
      resultCount: data.length,
    });

    // Get total count for pagination
    const total = await collection.countDocuments(query);

    // Transform data to match frontend expectations
    const orders = data.map((item, index) => {
      // Get cart data - handle different collection structures
      let cart, abandonedCart;

      if (effectiveStatus === "In Checkout") {
        // For inCheckout status, item is the cart itself
        cart = item;
        abandonedCart = null;
        logBusinessEvent("orders_processing_in_checkout_cart", session.user, {
          cartIndex: index + 1,
          cartId: cart._id,
          shopifyCheckoutId: cart.shopifyCheckoutId,
          customerName: `${cart.customerFirstName} ${cart.customerLastName}`,
          totalPrice: cart.totalPrice,
          createdAt: cart.createdAt,
        });
      } else {
        // For other statuses, item is abandonedCart with populated cartId
        abandonedCart = item;
        cart = item.cartId;
      }

      // Determine customer type based on order count
      let customerType = "NEW";
      if (cart?.customer?.orders_count !== undefined) {
        const orderCount = cart.customer.orders_count;
        if (orderCount === 0) {
          customerType = "NEW";
        } else if (orderCount >= 1 && orderCount <= 4) {
          customerType = "RETURNING";
        } else if (orderCount >= 5) {
          customerType = "VIP";
        }
      }

      // Calculate discount information
      const totalDiscount = parseFloat(cart?.totalDiscounts || 0);
      const discountCodes = cart?.discountCodes || [];
      const appliedDiscounts = discountCodes.map((discount) => ({
        code: discount.code,
        amount: parseFloat(discount.amount || 0),
        type: discount.type,
      }));

      // Base order object with common fields
      const baseOrder = {
        id:
          effectiveStatus === "In Checkout"
            ? `CART_${cart._id.toString().slice(-6).toUpperCase()}`
            : `ACO_${abandonedCart._id.toString().slice(-6).toUpperCase()}`,
        status: effectiveStatus,
        cartId: cart?._id,
        customer: {
          name:
            cart?.customerFirstName && cart?.customerLastName
              ? `${cart.customerFirstName} ${cart.customerLastName}`
              : "Unknown Customer",
          email: cart?.customerEmail || "unknown@email.com",
          phone:
            cart?.customerPhone || cart?.smsMarketingPhone || "+0000000000",
        },
        cartValue: parseFloat(cart?.totalPrice || 0),
        currency: cart?.currency || "USD",
        items:
          cart?.lineItems?.map((item) => ({
            title: item.title,
            quantity: item.quantity,
            price: parseFloat(item.price || 0),
          })) || [],
        customerType: customerType,
        location: {
          city: cart?.shippingAddress?.city || "Unknown",
          state: cart?.shippingAddress?.province || "Unknown",
          country: cart?.shippingAddress?.country || "Unknown",
        },
        totalDiscount: totalDiscount,
        appliedDiscounts: appliedDiscounts,
        createdAt: cart?.createdAt,
        shopifyCheckoutId: cart?.shopifyCheckoutId,
      };

      // Status-specific data
      if (effectiveStatus === "In Checkout") {
        // In Checkout: Only cart data, no abandoned cart info
        return {
          ...baseOrder,
          inCheckoutSince: cart?.createdAt,
        };
      } else if (effectiveStatus === "Not Qualified") {
        // Not Qualified: Show why not qualified, no call data
        return {
          ...baseOrder,
          abandonedCartId: abandonedCart?._id,
          abandonedAt: abandonedCart?.abandonedAt,
          orderStage: abandonedCart?.orderStage || "abandoned",
          isQualified: false,
          reasonOfNotQualified: abandonedCart?.reasonOfNotQualified || [],
          correlationId: abandonedCart?.correlationId,
          updatedAt: abandonedCart?.updatedAt,
        };
      } else {
        // Abandoned & Converted: Full data including call info
        return {
          ...baseOrder,
          abandonedCartId: abandonedCart?._id,
          abandonedAt: abandonedCart?.abandonedAt,
          orderStage: abandonedCart?.orderStage || "abandoned",
          // Call-related data (only for Abandoned and Converted)
          callStage:
            abandonedCart?.lastCallStatus === "picked"
              ? "CALL COMPLETED"
              : abandonedCart?.lastCallStatus === "not_picked"
              ? "DNP"
              : "NOT STARTED",
          callOutcome: abandonedCart?.lastCallOutcome || "PENDING",
          callAttempts: abandonedCart?.totalAttempts || 0,
          callEndReason:
            abandonedCart?.callEndingReason ||
            abandonedCart?.providerEndReason ||
            "No calls made",
          lastAttemptTime: abandonedCart?.lastAttemptTime,
          nextCallTime: abandonedCart?.nextCallTime,
          callDuration: "0:00",
          // Additional abandoned cart data
          agentId: abandonedCart?.agentId,
          agentName: abandonedCart?.agentId?.name || "Unknown Agent",
          isDNP: abandonedCart?.isDNP || false,
          finalAction: abandonedCart?.finalAction,
          callAnalysis: abandonedCart?.callAnalysis,
          nextAttemptShouldBeMade: abandonedCart?.nextAttemptShouldBeMade,
          orderQueueStatus: abandonedCart?.orderQueueStatus,
          isQualified: abandonedCart?.isQualified,
          reasonOfNotQualified: abandonedCart?.reasonOfNotQualified || [],
          isEligibleForQueue: abandonedCart?.isEligibleForQueue,
          completedAt: abandonedCart?.completedAt,
          correlationId: abandonedCart?.correlationId,
          updatedAt: abandonedCart?.updatedAt,
          callEndingReason: abandonedCart?.callEndingReason,
          providerEndReason: abandonedCart?.providerEndReason,
        };
      }
    });

    logBusinessEvent("orders_transformation_completed", session.user, {
      orderCount: orders.length,
      effectiveStatus,
      firstOrderSample:
        effectiveStatus === "In Checkout" && orders.length > 0
          ? orders[0]
          : null,
    });

    // Filter by customer type if specified
    let filteredOrders = orders;
    if (customerType && customerType !== "All Customers") {
      filteredOrders = filteredOrders.filter(
        (order) => order.customerType === customerType
      );
      logBusinessEvent("orders_customer_type_filtered", session.user, {
        filteredCount: filteredOrders.length,
        customerType,
        effectiveStatus,
      });
    }

    // Apply additional customer type filter if provided
    if (filterCustomerType) {
      filteredOrders = filteredOrders.filter(
        (order) => order.customerType === filterCustomerType
      );
      console.log(
        `Filtered to ${filteredOrders.length} orders by filter customer type: ${filterCustomerType}`
      );
    }

    // Calculate summary statistics
    const totalValue = filteredOrders.reduce(
      (sum, order) => sum + order.cartValue,
      0
    );
    const avgCartValue =
      filteredOrders.length > 0 ? totalValue / filteredOrders.length : 0;

    logDbOperation("read", collection.modelName || "Mixed", session.user, {
      operation: "fetch_orders",
      statusFilter: effectiveStatus,
      count: filteredOrders.length,
      total: total,
      page: page,
      limit: limit,
      search: search,
      customerType: customerType,
      filterCustomerType: filterCustomerType,
      filterCallOutcome: filterCallOutcome,
      filterFinalAction: filterFinalAction,
      filterCallStage: filterCallStage,
      shopId: shopId,
    });

    logApiSuccess("GET", "/api/orders", 200, session.user, {
      orderCount: filteredOrders.length,
      total: total,
      totalValue: totalValue,
      avgCartValue: avgCartValue,
      page: page,
      limit: limit,
    });

    console.log(
      `Returning response: ${filteredOrders.length} orders, total: ${total}, status: ${effectiveStatus}`
    );

    return NextResponse.json({
      success: true,
      orders: filteredOrders,
      summary: {
        totalAbandoned: total,
        totalValue: totalValue,
        avgCartValue: avgCartValue,
      },
      pagination: {
        page: page,
        limit: limit,
        total: total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching orders:", error);

    logApiError("GET", "/api/orders", 500, error, session?.user, {
      page: new URL(request.url).searchParams.get("page"),
      limit: new URL(request.url).searchParams.get("limit"),
      search: new URL(request.url).searchParams.get("search"),
      customerType: new URL(request.url).searchParams.get("customerType"),
      sortBy: new URL(request.url).searchParams.get("sortBy"),
      sortOrder: new URL(request.url).searchParams.get("sortOrder"),
      shopId: new URL(request.url).searchParams.get("shopId"),
      status: new URL(request.url).searchParams.get("status"),
    });

    return NextResponse.json(
      { success: false, error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

// Helper function to format date
function formatDate(dateString) {
  if (!dateString) return "Never";

  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
