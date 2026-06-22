"use client";

import { useState, useEffect, useMemo, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { DateRange } from "react-date-range";
import { fromZonedTime, toZonedTime, format } from "date-fns-tz";
import { startOfDay, endOfDay } from "date-fns";
import { useInView } from "react-intersection-observer";
import "react-date-range/dist/styles.css"; // main css file
import "react-date-range/dist/theme/default.css"; // theme css file
import DashboardLayout from "@/components/DashboardLayout";
import useShopStore from "@/stores/shopStore";
import CallDetailsModal from "./CallDetailsModal";
import FilterModal from "./FilterModal";

function OrdersContent() {
  const { selectedShop } = useShopStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Helper function to get date in shop's timezone - memoized to prevent recalculation
  const getDateInShopTimezone = useMemo(() => {
    return (daysAgo = 0) => {
      const timezone = selectedShop?.iana_timezone || "America/New_York";
      const now = new Date();

      // Get current date in shop's timezone
      const shopDate = toZonedTime(now, timezone);

      // Subtract days
      const targetDate = new Date(shopDate);
      targetDate.setDate(targetDate.getDate() - daysAgo);

      // Convert back to UTC
      return fromZonedTime(targetDate, timezone);
    };
  }, [selectedShop?.iana_timezone]);

  // Compute default dates - memoized to prevent infinite loop
  const defaultStartDate = useMemo(
    () => getDateInShopTimezone(7).toISOString(),
    [getDateInShopTimezone]
  );
  const defaultEndDate = useMemo(
    () => getDateInShopTimezone(0).toISOString(),
    [getDateInShopTimezone]
  );

  // URL parameter state management with inline defaults
  const page = parseInt(searchParams.get("page")) || 1;
  const limit = parseInt(searchParams.get("limit")) || 10;
  const searchTerm = searchParams.get("search") || "";
  const customerFilter = searchParams.get("customerType") || "All Customers";
  const sortBy = searchParams.get("sortBy") || "Sort by Date";
  const statusFilter = searchParams.get("status") || "Abandoned";
  const startDate = searchParams.get("startDate") || defaultStartDate;
  const endDate = searchParams.get("endDate") || defaultEndDate;

  // Filter parameters
  const filterStatus = searchParams.get("filterStatus") || "";
  const filterCustomerType = searchParams.get("filterCustomerType") || "";
  const filterCallOutcome = searchParams.get("filterCallOutcome") || "";
  const filterFinalAction = searchParams.get("filterFinalAction") || "";
  const filterCallStage = searchParams.get("filterCallStage") || "";
  const filterStartDate = searchParams.get("filterStartDate") || "";
  const filterEndDate = searchParams.get("filterEndDate") || "";

  // Local state for UI-only items
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedCallIndex, setSelectedCallIndex] = useState(0);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [callDetails, setCallDetails] = useState(null);
  const [loadingCallDetails, setLoadingCallDetails] = useState(false);
  const [activeTab, setActiveTab] = useState("summary");
  const [sortConfig, setSortConfig] = useState({
    key: "abandonedAt",
    direction: "desc",
  });

  // Scroll state for table
  const tableScrollRef = useRef(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  // Intersection observers for first and last columns
  const { ref: firstColumnRef, inView: firstColumnInView } = useInView({
    threshold: 0.1,
    rootMargin: "0px",
  });

  const { ref: lastColumnRef, inView: lastColumnInView } = useInView({
    threshold: 0.1,
    rootMargin: "0px",
  });

  // Date range state - synced with URL params
  const [dateRange, setDateRange] = useState([
    {
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      key: "selection",
    },
  ]);

  // Sync dateRange when URL params change
  useEffect(() => {
    setDateRange([
      {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        key: "selection",
      },
    ]);
  }, [startDate, endDate]);

  // Update arrow visibility based on intersection observers
  useEffect(() => {
    setShowLeftArrow(!firstColumnInView);
    setShowRightArrow(!lastColumnInView);
  }, [firstColumnInView, lastColumnInView]);

  // Scroll handlers
  const scrollTable = (direction) => {
    if (tableScrollRef.current) {
      const scrollAmount = 300; // Scroll by 300px
      const currentScroll = tableScrollRef.current.scrollLeft;
      const newScroll =
        direction === "left"
          ? currentScroll - scrollAmount
          : currentScroll + scrollAmount;

      tableScrollRef.current.scrollTo({
        left: newScroll,
        behavior: "smooth",
      });
    }
  };

  // Helper function to update URL parameters
  const updateURLParams = (newParams) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(newParams).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") {
        params.delete(key);
      } else {
        params.set(key, value.toString());
      }
    });

    router.push(`?${params.toString()}`, { scroll: false });
  };

  // Check if any filters are active
  const hasActiveFilters = () => {
    return !!(
      filterStatus ||
      filterCustomerType ||
      filterCallOutcome ||
      filterFinalAction ||
      filterCallStage ||
      filterStartDate ||
      filterEndDate
    );
  };

  // Reset all filters
  const resetFilters = () => {
    updateURLParams({
      filterStatus: null,
      filterCustomerType: null,
      filterCallOutcome: null,
      filterFinalAction: null,
      filterCallStage: null,
      filterStartDate: null,
      filterEndDate: null,
      page: 1,
    });
  };

  // Apply filters from modal
  const handleApplyFilters = (filters) => {
    updateURLParams({
      ...filters,
      page: 1,
    });
  };

  // React Query for fetching orders
  const { data: ordersData, isLoading } = useQuery({
    queryKey: [
      "orders",
      page,
      limit,
      searchTerm,
      customerFilter,
      sortBy,
      statusFilter,
      selectedShop?._id,
      startDate,
      endDate,
      filterStatus,
      filterCustomerType,
      filterCallOutcome,
      filterFinalAction,
      filterCallStage,
      filterStartDate,
      filterEndDate,
    ],
    queryFn: async () => {
      if (!selectedShop) {
        return {
          orders: [],
          summary: { totalAbandoned: 0, totalValue: 0, avgCartValue: 0 },
          pagination: { page: 1, limit: 2, total: 0, pages: 0 },
        };
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        shopId: selectedShop._id,
        ...(searchTerm && { search: searchTerm }),
        ...(customerFilter !== "All Customers" && {
          customerType: customerFilter,
        }),
        ...(statusFilter && { status: statusFilter }),
        sortBy:
          sortBy === "Sort by Date"
            ? "abandonedAt"
            : sortBy === "Sort by Value"
            ? "cartValue"
            : "abandonedAt",
        sortOrder: "desc",
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        // Filter parameters
        ...(filterStatus && { filterStatus }),
        ...(filterCustomerType && { filterCustomerType }),
        ...(filterCallOutcome && { filterCallOutcome }),
        ...(filterFinalAction && { filterFinalAction }),
        ...(filterCallStage && { filterCallStage }),
        ...(filterStartDate && { filterStartDate }),
        ...(filterEndDate && { filterEndDate }),
      });

      const response = await fetch(`/api/orders?${params}`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to fetch orders");
      }

      return data;
    },
    enabled: !!selectedShop, // Fetch when shop is selected (params always have defaults)
    staleTime: 0, // Always consider data stale - fetch fresh data every time
    cacheTime: 0, // Don't cache data

    refetchOnMount: true, // Always refetch on component mount
  });

  // Sorting functions (moved up to avoid hoisting issues)
  const sortOrders = (orders) => {
    if (!sortConfig.key) return orders;

    return [...orders].sort((a, b) => {
      let aValue, bValue;

      switch (sortConfig.key) {
        case "cartValue":
          aValue = a.cartValue || 0;
          bValue = b.cartValue || 0;
          break;
        case "abandonedAt":
          aValue = new Date(a.abandonedAt || a.createdAt);
          bValue = new Date(b.abandonedAt || b.createdAt);
          break;
        case "lastCallTime":
          aValue = a.lastAttemptTime
            ? new Date(a.lastAttemptTime)
            : new Date(0);
          bValue = b.lastAttemptTime
            ? new Date(b.lastAttemptTime)
            : new Date(0);
          break;
        case "nextCallTime":
          aValue = a.nextCallTime ? new Date(a.nextCallTime) : new Date(0);
          bValue = b.nextCallTime ? new Date(b.nextCallTime) : new Date(0);
          break;
        default:
          return 0;
      }

      if (aValue < bValue) {
        return sortConfig.direction === "asc" ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === "asc" ? 1 : -1;
      }
      return 0;
    });
  };

  const orders = sortOrders(ordersData?.orders || []);
  const summary = ordersData?.summary || {
    totalAbandoned: 0,
    totalValue: 0,
    avgCartValue: 0,
  };
  const pagination = ordersData?.pagination || {
    page: 1,
    limit: 2,
    total: 0,
    pages: 0,
  };
  const loading = isLoading;

  // Event handlers that update URL parameters
  const handleSearchChange = (value) => {
    updateURLParams({ search: value, page: 1 });
  };

  const handleCustomerFilterChange = (value) => {
    updateURLParams({ customerType: value, page: 1 });
  };

  const handleSortByChange = (value) => {
    updateURLParams({ sortBy: value, page: 1 });
  };

  const handleStatusFilterChange = (value) => {
    updateURLParams({ status: value, page: 1 });
  };

  const handlePageChange = (newPage) => {
    updateURLParams({ page: newPage });
  };

  const handleDateRangeChange = (ranges) => {
    // Only update local state, don't apply to URL yet
    setDateRange([ranges.selection]);
  };

  const handleApplyDateRange = () => {
    const selection = dateRange[0];
    if (selection.startDate && selection.endDate) {
      const timezone = selectedShop?.iana_timezone || "America/New_York";

      // Use date-fns to get start and end of day, then convert to UTC
      const startOfDayInShop = startOfDay(selection.startDate);
      const endOfDayInShop = endOfDay(selection.endDate);

      // Convert from shop timezone to UTC
      const startDateUTC = fromZonedTime(startOfDayInShop, timezone);
      const endDateUTC = fromZonedTime(endOfDayInShop, timezone);

      updateURLParams({
        startDate: startDateUTC.toISOString(),
        endDate: endDateUTC.toISOString(),
        page: 1,
      });
    }
    setShowDatePicker(false);
  };

  const formatCurrency = (amount, currency) => {
    // Use currency from shop store if available, otherwise fallback to parameter or USD
    const currencyToUse = selectedShop?.currency || currency || "USD";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyToUse,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    // Use timezone from shop store if available, otherwise use default
    const timezone = selectedShop?.iana_timezone || "America/New_York";
    const date = new Date(dateString);

    // Convert UTC date to shop's timezone and format
    const shopDate = toZonedTime(date, timezone);
    return format(shopDate, "MMM d, h:mm a", { timeZone: timezone });
  };

  const getCustomerTypeColor = (type) => {
    switch (type) {
      case "NEW":
        return "text-[#1E40AF] border border-[#DBEAFE]";
      case "RETURNING":
        return "text-[#DC2626] border border-[#FECACA]";
      case "VIP":
        return "text-[#7C3AED] border border-[#DDD6FE]";
      default:
        return "text-[#6B7280] border border-[#F3F4F6]";
    }
  };

  const getOrderStageColor = (stage) => {
    switch (stage) {
      case "abandoned":
        return "text-[#F04438] border border-[#FECDCA]";
      case "contacted":
        return "text-[#1570EF] border border-[#D1E9FF]";
      case "converted":
        return "text-[#12B76A] border border-[#ABEFC6]";
      default:
        return "text-[#667085] border border-[#EAECF0]";
    }
  };

  const getCallStageColor = (stage) => {
    switch (stage) {
      case "CALL COMPLETED":
        return "text-[#059669] border border-[#A7F3D0]";
      case "CALL IN PROGRESS":
        return "text-[#7C3AED] border border-[#DDD6FE]";
      case "DNP":
        return "text-[#DC2626] border border-[#FECACA]";
      case "NOT STARTED":
        return "text-[#6B7280] border border-[#F3F4F6]";
      default:
        return "text-[#6B7280] border border-[#F3F4F6]";
    }
  };

  const getCallOutcomeColor = (outcome) => {
    switch (outcome) {
      case "DISCOUNT SHARED":
        return "text-[#F79009] border border-[#FEDF89]";
      case "NO ANSWER":
      case "no_answer":
        return "text-[#7C3AED] border border-[#DDD6FE]";
      case "FREE SHIPPING ADDED":
        return "text-[#059669] border border-[#A7F3D0]";
      case "customer_busy":
        return "text-[#F79009] border border-[#FEDF89]";
      case "call_disconnected":
        return "text-[#DC2626] border border-[#FECACA]";
      case "converted":
        return "text-[#059669] border border-[#A7F3D0]";
      case "wants_discount":
        return "text-[#EA580C] border border-[#FED7AA]";
      case "not_interested":
        return "text-[#6B7280] border border-[#F3F4F6]";
      case "will_think_about_it":
        return "text-[#7C2D12] border border-[#FED7AA]";
      case "completed_purchase":
        return "text-[#059669] border border-[#A7F3D0]";
      case "reschedule_request":
        return "text-[#1E40AF] border border-[#DBEAFE]";
      case "do_not_call_request":
        return "text-[#991B1B] border border-[#FEE2E2]";
      case "technical_issues":
        return "text-[#92400E] border border-[#FEF3C7]";
      case "wrong_person":
        return "text-[#6B7280] border border-[#F3F4F6]";
      case "voicemail":
        return "text-[#4338CA] border border-[#E0E7FF]";
      case "network_error":
        return "text-[#DC2626] border border-[#FECACA]";
      case "wrong_number":
        return "text-[#6B7280] border border-[#F3F4F6]";
      case "number_not_reachable":
        return "text-[#991B1B] border border-[#FEE2E2]";
      case "switched_off":
        return "text-[#6B7280] border border-[#F3F4F6]";
      case "call_rejected":
        return "text-[#DC2626] border border-[#FECACA]";
      default:
        return "text-[#6B7280] border border-[#F3F4F6]";
    }
  };

  // Helper function to format call stage labels
  const formatCallStage = (stage) => {
    switch (stage) {
      case "DNP":
        return "Not Picked";
      case "CALL COMPLETED":
        return "Picked";
      case "CALL IN PROGRESS":
        return "Call In Progress";
      case "NOT STARTED":
        return "Not Started";
      default:
        return stage;
    }
  };

  // Helper function to format call outcome labels
  const formatCallOutcome = (outcome) => {
    switch (outcome) {
      case "call_disconnected":
        return "Call Disconnected";
      case "customer_busy":
        return "Customer Busy";
      case "DISCOUNT SHARED":
        return "Discount Shared";
      case "FREE SHIPPING ADDED":
        return "Free Shipping Added";
      case "NO ANSWER":
        return "No Answer";
      case "converted":
        return "Converted";
      case "wants_discount":
        return "Wants Discount";
      default:
        return outcome;
    }
  };

  // Helper function to format final action labels
  const formatFinalAction = (action) => {
    switch (action) {
      case "SMS_sent_with_discount_code":
        return "SMS Sent with Discount";
      case "reschedule_call":
        return "Reschedule Call";
      case "left_voicemail":
        return "Left Voicemail";
      case "marked_dnc":
        return "Marked DNC";
      case "order_completed":
        return "Order Completed";
      case "scheduled_retry":
        return "Scheduled Retry";
      case "whatsapp_sent":
        return "WhatsApp Sent";
      case "no_action_required":
        return "No Action Required";
      default:
        return (
          action?.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()) ||
          "N/A"
        );
    }
  };

  // Helper function to format call status
  const formatCallStatus = (status) => {
    switch (status) {
      case "picked":
        return "Picked";
      case "not_picked":
        return "Not Picked";
      case "failed":
        return "Not Picked";
      case "in_progress":
        return "In Progress";
      default:
        return (
          status?.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()) ||
          "N/A"
        );
    }
  };

  // Helper function to format duration
  const formatDuration = (duration) => {
    if (!duration || duration === 0) return "0m 0s";
    const minutes = Math.floor(duration / 60);
    const seconds = Math.floor(duration % 60);
    return `${minutes}m ${seconds}s`;
  };

  // Helper function to get call status color
  const getCallStatusColor = (status) => {
    switch (status) {
      case "picked":
        return "text-[#12B76A] border border-[#ABEFC6]";
      case "not_picked":
      case "failed":
        return "text-[#F04438] border border-[#FECDCA]";
      case "in_progress":
        return "text-[#7C3AED] border border-[#DDD6FE]";
      default:
        return "text-[#667085] border border-[#EAECF0]";
    }
  };

  const getCallQueueStatusColor = (status) => {
    switch (status) {
      case "Pending":
        return "text-[#F79009] border border-[#FEDF89]";
      case "In_Queue":
        return "text-[#1570EF] border border-[#D1E9FF]";
      case "Completed":
        return "text-[#12B76A] border border-[#ABEFC6]";
      case "Failed":
        return "text-[#F04438] border border-[#FECDCA]";
      default:
        return "text-[#667085] border border-[#EAECF0]";
    }
  };

  const getFinalActionColor = (action) => {
    switch (action) {
      case "SMS_sent_with_discount_code":
        return "text-[#059669] border border-[#A7F3D0]";
      case "reschedule_call":
        return "text-[#1E40AF] border border-[#DBEAFE]";
      case "left_voicemail":
        return "text-[#7C3AED] border border-[#DDD6FE]";
      case "marked_dnc":
        return "text-[#991B1B] border border-[#FEE2E2]";
      case "order_completed":
        return "text-[#059669] border border-[#A7F3D0]";
      case "scheduled_retry":
        return "text-[#F79009] border border-[#FEDF89]";
      case "whatsapp_sent":
        return "text-[#25D366] border border-[#D1FAE5]";
      case "no_action_required":
        return "text-[#6B7280] border border-[#F3F4F6]";
      default:
        return "text-[#6B7280] border border-[#F3F4F6]";
    }
  };

  // Function to parse transcript into chat format
  const parseTranscript = (transcript) => {
    if (!transcript) return null;

    const lines = transcript.split("\n").filter((line) => line.trim());
    const messages = [];

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      if (trimmedLine.startsWith("AI:") || trimmedLine.startsWith("User:")) {
        const isAI = trimmedLine.startsWith("AI:");
        const message = trimmedLine.replace(/^(AI:|User:)\s*/, "");

        messages.push(
          <div
            key={index}
            className={`flex mb-4 ${isAI ? "justify-start" : "justify-end"}`}
          >
            <div
              className={`flex items-start space-x-2 max-w-xs lg:max-w-md ${
                isAI ? "" : "flex-row-reverse space-x-reverse"
              }`}
            >
              {/* Avatar */}
              <div
                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  isAI
                    ? "bg-white border border-[#D0D5DD]"
                    : "bg-[#101828] border border-[#D0D5DD] text-white"
                }`}
              >
                {isAI ? (
                  <div>
                    <img src="/man-avatar 1.svg" alt="AI Avatar" />
                  </div>
                ) : (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13.3327 14C13.3327 12.1591 10.9449 10.6667 7.99935 10.6667C5.05383 10.6667 2.66602 12.1591 2.66602 14M7.99935 8.66667C6.1584 8.66667 4.66602 7.17428 4.66602 5.33333C4.66602 3.49238 6.1584 2 7.99935 2C9.8403 2 11.3327 3.49238 11.3327 5.33333C11.3327 7.17428 9.8403 8.66667 7.99935 8.66667Z"
                      stroke="white"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>

              {/* Message bubble */}
              <div
                className={`px-3 py-2 rounded-lg ${
                  isAI
                    ? "bg-white border border-[#D0D5DD]"
                    : "bg-[#101828] text-white"
                }`}
              >
                <p
                  className={`text-sm ${isAI ? "text-gray-800" : "text-white"}`}
                >
                  {message}
                </p>
              </div>
            </div>
          </div>
        );
      }
    });

    return messages.length > 0 ? (
      messages
    ) : (
      <div className="text-center text-gray-500 py-4">
        No conversation found in transcript
      </div>
    );
  };

  // Function to render tab content
  const renderTabContent = () => {
    if (!callDetails || !callDetails[selectedCallIndex]) {
      return <div className="text-sm text-gray-700">No data available</div>;
    }

    const call = callDetails[selectedCallIndex];

    switch (activeTab) {
      case "summary":
        return (
          <div className="text-sm text-gray-700">
            {call.summary ? (
              <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
                {call.summary || call.callAnalysis?.summary}
              </div>
            ) : (
              <div className="text-sm text-gray-700">
                <h3 className="text-sm font-medium text-gray-900 mb-3">
                  Summary
                </h3>
                <div className="bg-[#F9FAFB] border-[#EAECF0] border p-6 rounded-2xl">
                  No summary available for this call.
                </div>
              </div>
            )}
          </div>
        );

      case "transcript":
        return (
          <div className="text-sm text-gray-700">
            {call.transcript ? (
              <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
                {parseTranscript(call.transcript)}
              </div>
            ) : (
              <div className="text-sm text-gray-700">
                <h3 className="text-sm font-medium text-gray-900 mb-3">
                  Transcript
                </h3>
                <div className="bg-[#F9FAFB] border-[#EAECF0] border p-6 rounded-2xl">
                  No transcript available for this call.
                </div>
              </div>
            )}
          </div>
        );

      case "recording":
        return (
          <div className="text-sm text-gray-700">
            {call.recordingUrl ? (
              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Call Recording</p>
                  <audio controls className="w-full">
                    <source src={call.recordingUrl} type="audio/wav" />
                    <source src={call.recordingUrl} type="audio/mpeg" />
                    Your browser does not support the audio element.
                  </audio>
                </div>
                <div className="text-xs text-gray-500">
                  Duration: {formatDuration(call.duration)}
                </div>
              </div>
            ) : (
              <div className="text-sm text-gray-700">
                <h3 className="text-sm font-medium text-gray-900 mb-3">
                  Call Recording
                </h3>
                <div className="bg-[#F9FAFB] border-[#EAECF0] border p-6 rounded-2xl">
                  No recording available for this call.
                </div>
              </div>
            )}
          </div>
        );

      default:
        return <div className="text-sm text-gray-700">No data available</div>;
    }
  };

  const handleOrderClick = async (order) => {
    setSelectedOrder(order);
    setSelectedCallIndex(0); // Show latest call first
    setCallDetails(null);
    setLoadingCallDetails(true);

    try {
      // Only fetch call details for Abandoned and Converted orders
      if (order.status === "Abandoned" || order.status === "Converted") {
        const response = await fetch(
          `/api/orders/${order.abandonedCartId}/calls`
        );
        const data = await response.json();

        if (data.success) {
          setCallDetails(data.calls);
        } else {
          console.error("Failed to fetch call details:", data.error);
          setCallDetails([]);
        }
      } else {
        setCallDetails([]);
      }
    } catch (error) {
      console.error("Error fetching call details:", error);
      setCallDetails([]);
    } finally {
      setLoadingCallDetails(false);
    }
  };

  const closeSlider = () => {
    setSelectedOrder(null);
    setSelectedCallIndex(0);
    setCallDetails(null);
    setLoadingCallDetails(false);
    setActiveTab("summary");
  };

  // Sorting functions
  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) {
      return (
        <svg
          className="w-4 h-4 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
          />
        </svg>
      );
    }

    return sortConfig.direction === "asc" ? (
      <svg
        className="w-4 h-4 text-[#111827]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12"
        />
      </svg>
    ) : (
      <svg
        className="w-4 h-4 text-[#111827]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4"
        />
      </svg>
    );
  };

  // Close date picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showDatePicker && !event.target.closest(".date-picker-container")) {
        setShowDatePicker(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showDatePicker]);

  // Skeleton components
  const SkeletonBox = ({ className = "" }) => (
    <div className={`animate-pulse bg-gray-200 rounded ${className}`}></div>
  );

  const getColumnCount = () => {
    // Base columns: Customer, Cart Value, Customer Type, Date, Items, Location = 6
    let count = 6;

    if (statusFilter === "Not Qualified") {
      count += 1; // Reason Not Qualified
    }

    if (statusFilter === "Abandoned" || statusFilter === "Converted") {
      count += 8; // Last Call Time, Call Attempts, Call Stage, Call Outcome, Final Action, Call End Reason, Next Attempt, Call Queue Status
    }

    return count;
  };

  const SkeletonTableRow = () => (
    <tr className="animate-pulse">
      {Array.from({ length: getColumnCount() }).map((_, index) => (
        <td key={index} className="px-6 py-4">
          <div className="flex flex-col space-y-2">
            <SkeletonBox className="h-4 w-3/4" />
            <SkeletonBox className="h-3 w-1/2" />
            <SkeletonBox className="h-3 w-2/3" />
          </div>
        </td>
      ))}
    </tr>
  );

  if (!selectedShop) {
    return (
      <>
        <div className="p-6 bg-white ">
          <div className="flex flex-col items-center justify-center h-64">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                No Shop Selected
              </h2>
              <p className="text-gray-600 mb-4">
                Please select a shop from the sidebar to view orders.
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="flex  h-full w-full ">
      <div className="flex flex-col relative w-full h-full bg-white overflow-hidden">
        {/* Fixed Header */}
        <div className="flex-shrink-0 h-full p-6 pb-0">
          <div className="flex justify-between items-center border-b border-[#EAECF0] pb-4 mb-4">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
            </div>

            {/* Date Range Picker and Filter Button */}
            <div className="flex items-center gap-3">
              {/* Date Range Picker */}
              <div className="relative date-picker-container">
                <button
                  onClick={() => setShowDatePicker(!showDatePicker)}
                  className="flex items-center cursor-pointer gap-2 px-3 py-2 border border-[#D0D5DD] rounded bg-white hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-[#5925DC] focus:border-[#5925DC]"
                >
                  <span className="text-sm font-semibold text-[#101828] leading-6 tracking-[-4%] ">
                    {dateRange[0].startDate.toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "2-digit",
                    })}
                    -
                    {dateRange[0].endDate.toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "2-digit",
                    })}
                  </span>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M3 6H15M3 6V12.6001C3 13.4402 3 13.86 3.16349 14.1809C3.3073 14.4632 3.5366 14.6929 3.81885 14.8367C4.1394 15 4.55925 15 5.39768 15H12.6023C13.4408 15 13.86 15 14.1805 14.8367C14.4628 14.6929 14.6929 14.4632 14.8367 14.1809C15 13.8604 15 13.4411 15 12.6027V6M3 6V5.40015C3 4.56007 3 4.13972 3.16349 3.81885C3.3073 3.5366 3.5366 3.3073 3.81885 3.16349C4.13972 3 4.56007 3 5.40015 3H6M15 6V5.39768C15 4.55925 15 4.1394 14.8367 3.81885C14.6929 3.5366 14.4628 3.3073 14.1805 3.16349C13.8597 3 13.4402 3 12.6001 3H12M12 1.5V3M12 3H6M6 1.5V3"
                      stroke="#667085"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                {showDatePicker && (
                  <>
                    <div
                      className="fixed inset-0 bg-black/50 z-40"
                      onClick={() => setShowDatePicker(false)}
                    ></div>
                    <div className="absolute right-0  top-full mt-2 z-50">
                      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-4">
                        <DateRange
                          ranges={dateRange}
                          onChange={handleDateRangeChange}
                          showSelectionPreview={true}
                          moveRangeOnFirstSelection={false}
                          showMonthAndYearPickers={true}
                          months={1}
                          direction="horizontal"
                        />
                        <div className="text-xs text-gray-500 mt-2 text-center">
                          Times shown in:{" "}
                          {selectedShop?.timezone ||
                            "America/New_York (GMT-05:00)"}
                        </div>
                        <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-gray-200">
                          <button
                            onClick={() => setShowDatePicker(false)}
                            className="px-3 py-2 text-sm cursor-pointer bg-white border border-[#D0D5DD] rounded text-[#101828] hover:text-gray-800"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleApplyDateRange}
                            className="px-3 cursor-pointer py-2 text-sm border border-[#D0D5DD] bg-[#101828] text-white rounded hover:bg-[#101828]/80"
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Filter Button */}
            </div>
          </div>
          {/* Date picker popover is rendered inside .date-picker-container above */}

          {/* Scrollable Content */}
          <div className="flex-1  overflow-y-auto ">
            {/* Summary Statistics */}
            <div className="grid grid-cols-3 gap-6 mb-6">
              {loading ? (
                <>
                  <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
                    <div className="flex items-center justify-between">
                      <SkeletonBox className="h-8 w-16" />
                    </div>
                    <SkeletonBox className="h-4 w-24 mt-2" />
                  </div>
                  <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
                    <div className="flex items-center justify-between">
                      <SkeletonBox className="h-8 w-20" />
                    </div>
                    <SkeletonBox className="h-4 w-20 mt-2" />
                  </div>
                  <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
                    <div className="flex items-center justify-between">
                      <SkeletonBox className="h-8 w-18" />
                    </div>
                    <SkeletonBox className="h-4 w-24 mt-2" />
                  </div>
                </>
              ) : (
                <>
                  <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-bold text-[#101828]">
                        {summary.totalAbandoned}
                      </span>
                    </div>
                    <div className="text-sm text-[#667085] mt-2">
                      Total{" "}
                      {statusFilter === "Abandoned"
                        ? "Abandoned"
                        : statusFilter === "In Checkout"
                        ? "In Checkout"
                        : statusFilter === "Not Qualified"
                        ? "Not Qualified"
                        : statusFilter === "Converted"
                        ? "Converted"
                        : "Orders"}
                    </div>
                  </div>
                  <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-bold text-[#101828]">
                        {formatCurrency(summary.totalValue)}
                      </span>
                    </div>
                    <div className="text-sm text-[#667085] mt-2">
                      Total Value
                    </div>
                  </div>
                  <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-bold text-[#101828]">
                        {formatCurrency(summary.avgCartValue)}
                      </span>
                    </div>
                    <div className="text-sm text-[#667085] mt-2">
                      Avg Cart Value
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className=" flex items-center  justify-between pr-2 mb-6">
              <div className="flex items-center  ">
                <h2 className="text-lg font-medium mr-4 text-[#020617] ">
                  Status:
                </h2>
                <div
                  className={`flex space-x-1 bg-[#F2F4F7] border border-[#D0D5DD] p-1 rounded-lg w-fit ${
                    hasActiveFilters() ? "opacity-50 pointer-events-none" : ""
                  }`}
                >
                  {[
                    { key: "Abandoned", label: "Abandoned" },
                    { key: "In Checkout", label: "In Checkout" },
                    { key: "Not Qualified", label: "Not Qualified" },
                    { key: "Converted", label: "Converted" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => handleStatusFilterChange(tab.key)}
                      disabled={loading || hasActiveFilters()}
                      className={`px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                        statusFilter === tab.key
                          ? "bg-[#101828] text-white"
                          : "text-[#020617] ] hover:bg-white/50"
                      } ${
                        loading || hasActiveFilters()
                          ? "opacity-50 cursor-not-allowed"
                          : "cursor-pointer"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                {hasActiveFilters() && (
                  <span className="text-xs text-[#475467] italic ml-4">
                    Status tabs disabled while filters are active
                  </span>
                )}
              </div>
              <div className="relative">
                <button
                  onClick={() => setShowFilterModal(true)}
                  className="flex items-center cursor-pointer gap-2 px-3 py-2 border border-[#E2E8F0] rounded bg-white hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-[#5925DC] focus:border-[#5925DC] transition-colors"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M3 4.5H15M5.25 9H12.75M7.5 13.5H10.5"
                      stroke="#667085"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="text-base mr-2 font-semibold text-[#101828]">
                    Filters
                  </span>
                  {hasActiveFilters() && (
                    <span className="flex items-center justify-center w-5 h-5 bg-[#6938EF] text-white text-xs font-bold rounded-full">
                      {
                        Object.values({
                          filterStatus,
                          filterCustomerType,
                          filterCallOutcome,
                          filterFinalAction,
                          filterCallStage,
                          filterStartDate,
                          filterEndDate,
                        }).filter((v) => v).length
                      }
                    </span>
                  )}
                </button>
                {hasActiveFilters() && (
                  <button
                    onClick={resetFilters}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition-colors cursor-pointer shadow-sm"
                    title="Reset filters"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M9 3L3 9M3 3L9 9"
                        stroke="white"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* Orders Table */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] overflow-hidden relative flex-1 flex flex-col ">
              {/* Enhanced Left side blur effect */}
              {showLeftArrow && (
                <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-white via-white/80 to-transparent z-20 pointer-events-none"></div>
              )}

              {/* Enhanced Right side blur effect */}
              {showRightArrow && (
                <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-white via-white/80 to-transparent z-20 pointer-events-none"></div>
              )}

              {/* Bottom blur effect */}
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white via-white/80 to-transparent z-10 pointer-events-none"></div>

              {/* Left scroll arrow */}
              {showLeftArrow && (
                <button
                  onClick={() => scrollTable("left")}
                  className="absolute left-2 top-1/2 transform -translate-y-1/2 z-30 w-8 h-8 bg-white border border-gray-300 rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-colors cursor-pointer"
                  aria-label="Scroll left"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M10 12L6 8L10 4"
                      stroke="#374151"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}

              {/* Right scroll arrow */}
              {showRightArrow && (
                <button
                  onClick={() => scrollTable("right")}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 z-30 w-8 h-8 bg-white border border-gray-300 rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-colors cursor-pointer"
                  aria-label="Scroll right"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M6 4L10 8L6 12"
                      stroke="#374151"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}

              <div
                ref={tableScrollRef}
                className="overflow-y-auto overflow-x-auto scrollbar-hide"
                style={{
                  scrollbarWidth: "none",
                  msOverflowStyle: "none",
                  height: "calc(100vh - 450px)",
                }}
              >
                <style jsx>{`
                  .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                  }
                `}</style>
                <table
                  className="min-w-full w-full rounded-t-2xl"
                  style={{
                    width: "100%",
                    tableLayout:
                      statusFilter === "In Checkout" || loading
                        ? "fixed"
                        : "auto",
                  }}
                >
                  {statusFilter === "In Checkout" && (
                    <colgroup>
                      {["26%", "14%", "12%", "18%", "18%", "12%"].map(
                        (w, i) => (
                          <col key={`ic-${i}`} style={{ width: w }} />
                        )
                      )}
                    </colgroup>
                  )}
                  {loading && statusFilter === "Not Qualified" && (
                    <colgroup>
                      {["24%", "12%", "12%", "14%", "26%", "6%", "6%"].map(
                        (w, i) => (
                          <col key={`nq-${i}`} style={{ width: w }} />
                        )
                      )}
                    </colgroup>
                  )}
                  {loading &&
                    (statusFilter === "Abandoned" ||
                      statusFilter === "Converted") && (
                      <colgroup>
                        {[
                          180, 120, 130, 140, 140, 110, 130, 140, 140, 140, 140,
                          140, 200, 150,
                        ].map((w, i) => (
                          <col key={`ac-${i}`} style={{ width: w }} />
                        ))}
                      </colgroup>
                    )}
                  <thead className="bg-[#F9FAFB] sticky top-0 z-10">
                    <tr>
                      {/* Common columns for all statuses */}
                      <th
                        ref={firstColumnRef}
                        className="px-6 font-normal py-4 text-left text-xs text-[#667085]"
                        style={{ width: "auto" }}
                      >
                        Customer
                      </th>
                      <th
                        className={`px-6 py-4 text-center text-xs cursor-pointer transition-colors ${
                          sortConfig.key === "cartValue"
                            ? "font-semibold text-[#111827]"
                            : "font-normal text-[#667085] hover:text-[#374151]"
                        }`}
                        style={{ width: "auto" }}
                        onClick={() => handleSort("cartValue")}
                      >
                        <div className="flex items-center justify-center gap-1">
                          Cart Value
                          {getSortIcon("cartValue")}
                        </div>
                      </th>
                      <th
                        className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                        style={{ width: "auto" }}
                      >
                        Customer Type
                      </th>

                      {/* Status-specific columns */}
                      {statusFilter === "In Checkout" ? (
                        <th
                          className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                          style={{ width: "auto" }}
                        >
                          In Checkout Since
                        </th>
                      ) : (
                        <th
                          className={`px-6 py-4 text-center text-xs cursor-pointer transition-colors ${
                            sortConfig.key === "abandonedAt"
                              ? "font-semibold text-[#111827]"
                              : "font-normal text-[#667085] hover:text-[#374151]"
                          }`}
                          style={{ width: "140px" }}
                          onClick={() => handleSort("abandonedAt")}
                        >
                          <div className="flex items-center justify-center gap-1">
                            Abandoned At
                            {getSortIcon("abandonedAt")}
                          </div>
                        </th>
                      )}

                      {/* Not Qualified specific column */}
                      {statusFilter === "Not Qualified" && (
                        <th
                          className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                          style={{ width: "200px" }}
                        >
                          Reason Not Qualified
                        </th>
                      )}

                      {/* Call-related columns only for Abandoned and Converted */}
                      {(statusFilter === "Abandoned" ||
                        statusFilter === "Converted") && (
                        <>
                          <th
                            className={`px-6 py-4 text-center text-xs cursor-pointer transition-colors ${
                              sortConfig.key === "lastCallTime"
                                ? "font-semibold text-[#111827]"
                                : "font-normal text-[#667085] hover:text-[#374151]"
                            }`}
                            style={{ width: "140px" }}
                            onClick={() => handleSort("lastCallTime")}
                          >
                            <div className="flex items-center justify-center gap-1">
                              Last Call Time
                              {getSortIcon("lastCallTime")}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                            style={{ width: "110px" }}
                          >
                            Call Attempts
                          </th>
                          <th
                            className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                            style={{ width: "130px" }}
                          >
                            Call Stage
                          </th>
                          <th
                            className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                            style={{ width: "140px" }}
                          >
                            Call Outcome
                          </th>
                          <th
                            className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                            style={{ width: "140px" }}
                          >
                            Final Action
                          </th>
                          <th
                            className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                            style={{ width: "140px" }}
                          >
                            Call End Reason
                          </th>
                          <th
                            className={`px-6 py-4 text-center text-xs cursor-pointer transition-colors ${
                              sortConfig.key === "nextCallTime"
                                ? "font-semibold text-[#111827]"
                                : "font-normal text-[#667085] hover:text-[#374151]"
                            }`}
                            style={{ width: "140px" }}
                            onClick={() => handleSort("nextCallTime")}
                          >
                            <div className="flex items-center justify-center gap-1">
                              Next Attempt
                              {getSortIcon("nextCallTime")}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                            style={{ width: "140px" }}
                          >
                            Call Queue Status
                          </th>
                        </>
                      )}

                      {/* Common columns for all statuses */}
                      <th
                        className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                        style={{ width: "auto" }}
                      >
                        Items
                      </th>
                      <th
                        ref={lastColumnRef}
                        className="px-6 py-4 text-center font-normal text-xs text-[#667085]"
                        style={{ width: "auto" }}
                      >
                        Location
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-[#F2F4F7]">
                    {loading ? (
                      <>
                        {Array.from({ length: 2 }).map((_, index) => (
                          <SkeletonTableRow key={`skeleton-${index}`} />
                        ))}
                      </>
                    ) : orders.length > 0 ? (
                      orders.map((order, index) => (
                        <tr
                          key={order.id}
                          className={`hover:bg-gray-50 cursor-pointer ${
                            index === orders.length - 1
                              ? "border-b border-[#F2F4F7]"
                              : ""
                          }`}
                          onClick={() => handleOrderClick(order)}
                        >
                          {/* Common columns */}

                          {/* 1. Customer */}
                          <td
                            className="px-6 py-4 whitespace-nowrap"
                            style={{ width: "180px" }}
                          >
                            <div>
                              <div className="text-sm font-semibold mb-1 leading-5 text-[#101828]">
                                {order.customer.name}
                              </div>
                              <div className="text-xs mb-1 leading-4 text-[#475467]">
                                {order.customer.phone}
                              </div>
                              <div className="text-xs leading-4 text-[#475467]">
                                {order.customer.email}
                              </div>
                            </div>
                          </td>

                          {/* 2. Cart Value */}
                          <td
                            className="px-6 py-4 whitespace-nowrap text-center"
                            style={{ width: "140px" }}
                          >
                            <div className="text-sm font-semibold mb-1 text-[#101828]">
                              {formatCurrency(order.cartValue)}
                            </div>
                            {order.appliedDiscounts &&
                              order.appliedDiscounts.length > 0 && (
                                <>
                                  <div className="text-xs leading-4 mb-1 text-[#475467]">
                                    {order.appliedDiscounts[0].code}
                                  </div>
                                  <div className="text-xs leading-4 text-[#F04438]">
                                    -{formatCurrency(order.totalDiscount)}
                                  </div>
                                </>
                              )}
                          </td>

                          {/* 3. Customer Type */}
                          <td
                            className="px-6 py-4 whitespace-nowrap text-center"
                            style={{ width: "120px" }}
                          >
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getCustomerTypeColor(
                                order.customerType
                              )}`}
                            >
                              {order.customerType}
                            </span>
                          </td>

                          {/* 4. Abandoned / In Checkout Since */}
                          <td
                            className="px-6 py-4 whitespace-nowrap text-center text-sm leading-5 text-[#475467]"
                            style={{ width: "140px" }}
                          >
                            {statusFilter === "In Checkout"
                              ? formatDate(
                                  order.inCheckoutSince || order.createdAt
                                )
                              : formatDate(order.abandonedAt)}
                          </td>

                          {/* Not Qualified: Reason Not Qualified */}
                          {statusFilter === "Not Qualified" && (
                            <td
                              className="px-6 py-4 whitespace-nowrap text-center text-sm leading-5 text-[#475467]"
                              style={{ width: "200px" }}
                            >
                              {order.reasonOfNotQualified &&
                              order.reasonOfNotQualified.length > 0 ? (
                                <div className="flex flex-wrap gap-1 justify-center">
                                  {order.reasonOfNotQualified.map(
                                    (reason, idx) => (
                                      <span
                                        key={idx}
                                        className="inline-flex px-2 py-1 text-xs font-semibold rounded-full text-[#F79009] border border-[#FEDF89]"
                                      >
                                        {reason}
                                      </span>
                                    )
                                  )}
                                </div>
                              ) : (
                                "No reason provided"
                              )}
                            </td>
                          )}

                          {/* Call-related columns only for Abandoned and Converted */}
                          {(statusFilter === "Abandoned" ||
                            statusFilter === "Converted") && (
                            <>
                              {/* 5. Last Call Time */}
                              <td
                                className="px-6 py-4 whitespace-nowrap text-center text-sm leading-5 text-[#475467]"
                                style={{ width: "140px" }}
                              >
                                {order.lastAttemptTime
                                  ? formatDate(order.lastAttemptTime)
                                  : "N/A"}
                              </td>

                              {/* 6. Call Attempts */}
                              <td
                                className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold leading-5 text-[#475467]"
                                style={{ width: "110px" }}
                              >
                                {order.callAttempts || 0}
                              </td>

                              {/* 7. Call Stage */}
                              <td
                                className="px-6 py-4 whitespace-nowrap text-center"
                                style={{ width: "130px" }}
                              >
                                <span
                                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getCallStageColor(
                                    order.callStage
                                  )}`}
                                >
                                  {formatCallStage(order.callStage)}
                                </span>
                              </td>

                              {/* 8. Call Outcome */}
                              <td
                                className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold leading-5"
                                style={{ width: "140px" }}
                              >
                                <span
                                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getCallOutcomeColor(
                                    order.callOutcome
                                  )}`}
                                >
                                  {formatCallOutcome(order.callOutcome)}
                                </span>
                              </td>

                              {/* 9. Final Action */}
                              <td
                                className="px-6 py-4 whitespace-nowrap text-center"
                                style={{ width: "140px" }}
                              >
                                <span
                                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getFinalActionColor(
                                    order.finalAction
                                  )}`}
                                >
                                  {formatFinalAction(order.finalAction)}
                                </span>
                              </td>

                              {/* 10. Call End Reason */}
                              <td
                                className="px-6 py-4 whitespace-nowrap text-center text-sm text-[#475467] leading-5"
                                style={{ width: "140px" }}
                              >
                                {order.callEndReason
                                  ? order.callEndReason
                                      .replace(/-/g, " ")
                                      .replace(/\b\w/g, (l) => l.toUpperCase())
                                  : "N/A"}
                              </td>

                              {/* 11. Next Attempt */}
                              <td
                                className="px-6 py-4 whitespace-nowrap text-center text-sm text-[#475467] leading-5"
                                style={{ width: "140px" }}
                              >
                                {order.nextCallTime
                                  ? formatDate(order.nextCallTime)
                                  : "No next attempt"}
                              </td>

                              {/* 12. Call Queue Status */}
                              <td
                                className="px-6 py-4 whitespace-nowrap text-center"
                                style={{ width: "140px" }}
                              >
                                <span
                                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getCallQueueStatusColor(
                                    order.orderQueueStatus
                                  )}`}
                                >
                                  {order.orderQueueStatus || "N/A"}
                                </span>
                              </td>
                            </>
                          )}

                          {/* Common columns */}

                          {/* Items */}
                          <td
                            className="px-6 py-4 whitespace-nowrap text-center"
                            style={{ width: "200px" }}
                          >
                            <div className="text-sm leading-5 text-[#475467]">
                              {order.items.length} items
                            </div>
                            <div className="text-sm leading-5 text-[#475467]">
                              {order.items.map((item) => item.title).join(", ")}
                            </div>
                          </td>

                          {/* Location */}
                          <td
                            className="px-6 py-4 whitespace-nowrap text-center"
                            style={{ width: "150px" }}
                          >
                            <div className="text-sm leading-5 text-[#475467]">
                              {order.location.city}, {order.location.state}
                            </div>
                            <div className="text-sm leading-5 text-[#475467]">
                              {order.location.country}
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={getColumnCount()}
                          className="px-6 py-12 text-center"
                        >
                          <div className="flex flex-col  items-center justify-center">
                            <div className="w-24 h-24 flex items-center justify-center mb-4">
                              <img
                                src="dropbox.svg"
                                alt="dropbox"
                                className="w-24 h-24"
                              />
                            </div>
                            {/* <h3 className="text-lg font-medium text-gray-900 mb-2">
                             
                            </h3> */}
                            <p className="text-[#000000] text-lg ">
                              {statusFilter === "Abandoned"
                                ? "No abandoned carts found for the selected date range."
                                : statusFilter === "In Checkout"
                                ? "No orders currently in checkout."
                                : statusFilter === "Not Qualified"
                                ? "No orders that don't meet the qualification criteria."
                                : "No converted orders found for the selected date range."}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Fixed Pagination - Fixed at bottom of container */}
            <div className="absolute bottom-0 left-0 right-0 bg-white px-6  flex  border-gray-200 z-10">
              {/* Pagination Layout: Previous | Page Numbers | Next */}
              <div className="flex items-center border-t py-6 px-4 border-[#DCDFEA] w-full justify-between gap-3">
                {loading ? (
                  <>
                    <SkeletonBox className="h-8 w-20" />
                    <div className="flex items-center gap-2">
                      <SkeletonBox className="h-10 w-10 rounded-full" />
                      <SkeletonBox className="h-10 w-10 rounded-full" />
                      <SkeletonBox className="h-10 w-10 rounded-full" />
                    </div>
                    <SkeletonBox className="h-8 w-16" />
                  </>
                ) : (
                  <>
                    {/* Previous Button */}
                    <button
                      onClick={() =>
                        handlePageChange(Math.max(1, pagination.page - 1))
                      }
                      disabled={pagination.page === 1}
                      className="flex items-center gap-2 text-base font-semibold text-[#111322] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer hover:opacity-70 transition-opacity"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M8.92259 5.5886C9.24803 5.26317 9.24803 4.73553 8.92259 4.41009C8.59715 4.08466 8.06951 4.08466 7.74408 4.41009L2.74408 9.41009C2.41864 9.73553 2.41864 10.2632 2.74408 10.5886L7.74408 15.5886C8.06951 15.914 8.59715 15.914 8.92259 15.5886C9.24803 15.2632 9.24803 14.7355 8.92259 14.4101L5.34518 10.8327L16.6667 10.8327C17.1269 10.8327 17.5 10.4596 17.5 9.99935C17.5 9.53911 17.1269 9.16602 16.6667 9.16602L5.34518 9.16602L8.92259 5.5886Z"
                          fill="#111322"
                        />
                      </svg>
                      Previous
                    </button>

                    {/* Page Numbers */}
                    <div className="flex items-center gap-2">
                      {(() => {
                        const currentPage = pagination.page;
                        const totalPages = pagination.pages;
                        const pages = [];

                        // Always show page 1
                        pages.push(
                          <button
                            key={1}
                            onClick={() => handlePageChange(1)}
                            className={`w-10 h-10 rounded-full cursor-pointer flex items-center justify-center text-sm font-semibold transition-all ${
                              currentPage === 1
                                ? "bg-[#111322] text-white"
                                : "text-[#4A5578] border border-[#EFF1F5] hover:bg-gray-100"
                            }`}
                          >
                            1
                          </button>
                        );

                        // Logic for middle pages
                        if (totalPages > 1) {
                          // Show ellipsis after page 1 if current page is far from start
                          if (currentPage > 4) {
                            pages.push(
                              <span key="ellipsis1" className="text-gray-500">
                                ...
                              </span>
                            );
                          }

                          // Show pages around current page
                          const startPage = Math.max(2, currentPage - 1);
                          const endPage = Math.min(
                            totalPages - 1,
                            currentPage + 1
                          );

                          for (let i = startPage; i <= endPage; i++) {
                            if (i !== 1 && i !== totalPages) {
                              pages.push(
                                <button
                                  key={i}
                                  onClick={() => handlePageChange(i)}
                                  className={`w-10 h-10 rounded-full cursor-pointer flex items-center justify-center text-sm font-semibold transition-all ${
                                    currentPage === i
                                      ? "bg-[#111322] text-white"
                                      : "text-[#4A5578] border border-[#EFF1F5] hover:bg-gray-100"
                                  }`}
                                >
                                  {i}
                                </button>
                              );
                            }
                          }

                          // Show ellipsis before last page if current page is far from end
                          if (currentPage < totalPages - 3) {
                            pages.push(
                              <span key="ellipsis2" className="text-gray-500">
                                ...
                              </span>
                            );
                          }

                          // Always show last page (if more than 1 page)
                          if (totalPages > 1) {
                            pages.push(
                              <button
                                key={totalPages}
                                onClick={() => handlePageChange(totalPages)}
                                className={`w-10 h-10 rounded-full cursor-pointer flex items-center justify-center text-sm font-semibold transition-all ${
                                  currentPage === totalPages
                                    ? "bg-[#111322] text-white"
                                    : "text-[#4A5578] border border-[#EFF1F5] hover:bg-gray-100"
                                }`}
                              >
                                {totalPages}
                              </button>
                            );
                          }
                        }

                        return pages;
                      })()}
                    </div>

                    {/* Next Button */}
                    <button
                      onClick={() =>
                        handlePageChange(
                          Math.min(pagination.pages, pagination.page + 1)
                        )
                      }
                      disabled={pagination.page === pagination.pages}
                      className="flex items-center gap-2 text-base font-semibold text-[#111322] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer hover:opacity-70 transition-opacity"
                    >
                      Next
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M12.2559 4.41009C11.9305 4.08466 11.4028 4.08466 11.0774 4.41009C10.752 4.73553 10.752 5.26317 11.0774 5.5886L14.6548 9.16602H3.33333C2.8731 9.16602 2.5 9.53911 2.5 9.99935C2.5 10.4596 2.8731 10.8327 3.33333 10.8327H14.6548L11.0774 14.4101C10.752 14.7355 10.752 15.2632 11.0774 15.5886C11.4028 15.914 11.9305 15.914 12.2559 15.5886L17.2559 10.5886C17.5814 10.2632 17.5814 9.73553 17.2559 9.41009L12.2559 4.41009Z"
                          fill="#111322"
                        />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Call Details Modal */}
          {selectedOrder && (
            <CallDetailsModal
              selectedOrder={selectedOrder}
              callDetails={callDetails}
              loadingCallDetails={loadingCallDetails}
              selectedCallIndex={selectedCallIndex}
              setSelectedCallIndex={setSelectedCallIndex}
              onClose={closeSlider}
              formatDate={formatDate}
              formatDuration={formatDuration}
              getCallStatusColor={getCallStatusColor}
              formatCallStatus={formatCallStatus}
              renderTabContent={renderTabContent}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />
          )}

          {/* Filter Modal */}
          {showFilterModal && (
            <FilterModal
              isOpen={showFilterModal}
              onClose={() => setShowFilterModal(false)}
              onApply={handleApplyFilters}
              currentFilters={{
                filterStatus,
                filterCustomerType,
                filterCallOutcome,
                filterFinalAction,
                filterCallStage,
                filterStartDate,
                filterEndDate,
                baseStartDate: startDate,
                baseEndDate: endDate,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 bg-white">
          <div className="flex flex-col items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading orders...</p>
            </div>
          </div>
        </div>
      }
    >
      <OrdersContent />
    </Suspense>
  );
}
