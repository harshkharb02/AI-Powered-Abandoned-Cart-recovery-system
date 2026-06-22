"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import DashboardLayout from "@/components/DashboardLayout";
import DashboardAlerts from "@/components/DashboardAlerts";
import ShopifyConnectModal from "@/components/ShopifyConnectModal";
import TwilioConnectionModal from "@/components/TwilioConnectionModal";
import toast from "react-hot-toast";
import {
  FiShoppingBag,
  FiPhone,
  FiUser,
  FiBox,
  FiTrendingUp,
  FiTrendingDown,
  FiCalendar,
  FiChevronDown,
} from "react-icons/fi";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import useShopStore from "@/stores/shopStore";
import { useShopConnection } from "@/hooks/useShops";
import { useTwilio } from "@/hooks/useTwilio";
import axios from "axios";

// Card icon backgrounds
const ICON_BG = {
  green: "bg-green-100 text-green-600",
  red: "bg-red-100 text-red-600",
  purple: "bg-purple-100 text-purple-600",
};

const DashboardPage = () => {
  const { data: session } = useSession();
  const { selectedShop } = useShopStore();
  const { updateShopsAfterConnection } = useShopConnection();
  const { hasNumbers, updateNumbersAfterConnection } = useTwilio();
  const router = useRouter();
  const [showShopifyModal, setShowShopifyModal] = useState(false);
  const [showTwilioModal, setShowTwilioModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [onboardingSteps, setOnboardingSteps] = useState([
    {
      id: 1,
      title: "Connect Shopify",
      icon: "/shopify.svg",
      color: "green",
      description: "Link your store to start syncing data",
      completed: false,
    },
    {
      id: 2,
      title: "Connect Twilio",
      icon: "/twilio.svg",
      color: "red",
      description: "Set up your phone system for calls",
      completed: false,
    },
    {
      id: 3,
      title: "Choose Agent",
      icon: "/usericon.svg",
      color: "purple",
      description: "Select your AI assistant personality",
      completed: false,
    },
  ]);

  // Date range state
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
    endDate: new Date(),
  });
  const [customDates, setCustomDates] = useState({
    start: "",
    end: "",
  });

  // Fetch agents using React Query
  const {
    data: agents = [],
    isLoading: agentsLoading,
    error: agentsError,
  } = useQuery({
    queryKey: ["agents", selectedShop?._id],
    queryFn: async () => {
      if (!selectedShop) return [];
      const response = await axios.get(
        `/api/agents?shopId=${selectedShop._id}`
      );
      return response.data.success ? response.data.data : [];
    },
    enabled: !!selectedShop, // Only fetch when shop is selected
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch dashboard analytics using React Query
  const {
    data: analyticsData = {
      callsMade: 0,
      avgCallTime: 0,
      conversionRate: 0,
      revenue: 0,
      abandonedCarts: {
        last7Days: 0,
        last30Days: 0,
        last90Days: 0,
      },
      trends: {
        abandonedCarts: [],
        conversionRate: [],
      },
      agentPerformance: [],
    },
    isLoading: analyticsLoading,
    error: analyticsError,
  } = useQuery({
    queryKey: [
      "dashboard",
      selectedShop?._id,
      dateRange.startDate,
      dateRange.endDate,
    ],
    queryFn: async () => {
      if (!selectedShop) return null;

      const params = new URLSearchParams({
        shopId: selectedShop._id,
        startDate: dateRange.startDate.toISOString(),
        endDate: dateRange.endDate.toISOString(),
      });

      const response = await axios.get(`/api/dashboard?${params}`);
      return response.data.success ? response.data.data : null;
    },
    enabled: !!selectedShop, // Only fetch when shop is selected
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Update loading state - show skeleton when fetching any requirements
  useEffect(() => {
    // Show skeleton only when actively fetching data
    const isFetchingData = agentsLoading || analyticsLoading;

    // If no shop is selected, don't show loading - go straight to onboarding
    if (!selectedShop) {
      setIsLoading(false);
      return;
    }

    // If shop is selected, show loading while fetching data
    setIsLoading(isFetchingData);
  }, [agentsLoading, analyticsLoading, selectedShop]);

  // Update onboarding steps based on session data, shop context, and Twilio numbers
  useEffect(() => {
    if (session?.user) {
      const hasShopifyConnection = !!selectedShop;

      setOnboardingSteps((prev) =>
        prev.map((step) => {
          if (step.id === 1) {
            return {
              ...step,
              completed: hasShopifyConnection,
            };
          }
          if (step.id === 2) {
            return {
              ...step,
              completed: hasNumbers,
            };
          }
          if (step.id === 3) {
            return {
              ...step,
              completed: agents.length > 0,
            };
          }
          return step;
        })
      );
    }
  }, [session, selectedShop, hasNumbers, agents.length]);

  // Check for URL parameters for success/error messages from Shopify OAuth
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get("success");
    const error = urlParams.get("error");

    if (success === "shopify_connected") {
      setOnboardingSteps((prev) =>
        prev.map((step) => {
          if (step.id === 1) {
            return { ...step, completed: true };
          }
          return step;
        })
      );

      // Check if webhook registration was skipped
      const webhookSkipped = urlParams.get("webhook_skipped");

      if (webhookSkipped === "true") {
        toast(
          "Shopify connected! Webhooks skipped in development. Set WEBHOOK_URL for full functionality.",
          {
            icon: "⚠️",
          }
        );
      } else {
        toast.success("Shopify connected successfully!");
      }

      // Clear the URL parameter
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    if (error) {
      let errorMessage = "An error occurred during Shopify connection.";

      switch (error) {
        case "invalid_state":
          errorMessage =
            "Connection session expired. Please try connecting again.";
          break;
        case "shopify_auth_denied":
          errorMessage = "Shopify authorization was denied. Please try again.";
          break;
        case "invalid_callback_params":
          errorMessage = "Invalid connection parameters. Please try again.";
          break;
        case "token_exchange_failed":
          errorMessage =
            "Failed to complete Shopify connection. Please try again.";
          break;
        case "shop_already_connected":
          errorMessage =
            "This shop is already connected. Switch shops in Shopify Admin and try again.";
          break;
        case "shop_connected_to_other_account":
          errorMessage =
            "This Shopify store is already connected to another account. Please disconnect it from the other account first or contact support if you believe this is an error.";
          break;
        case "connection_exists":
          errorMessage = "Shopify is already connected to another account.";
          break;
        default:
          errorMessage = `Connection error: ${error}`;
      }

      console.error("Shopify connection error:", errorMessage);
      toast.error(errorMessage);

      // Clear the URL parameter
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleTwilioConnect = async (numberData) => {
    try {
      console.log("Twilio connected with number:", numberData);

      // Update the numbers after connection
      await updateNumbersAfterConnection();

      toast.success(
        `Twilio connected successfully! Number: ${numberData.phoneNumber}`
      );
    } catch (error) {
      console.error("Error connecting Twilio:", error);
      toast.error("Failed to connect Twilio. Please try again.");
    }
  };

  // Date range handlers
  const formatDateRange = () => {
    if (!dateRange.startDate || !dateRange.endDate) return "Select Date Range";

    const start = dateRange.startDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
    const end = dateRange.endDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });

    return `${start} - ${end}`;
  };

  const handleApplyCustomDates = () => {
    if (!customDates.start || !customDates.end) {
      toast.error("Select both start and end dates");
      return;
    }

    const start = new Date(customDates.start);
    const end = new Date(customDates.end);

    if (start > end) {
      toast.error("Start date must be before end date");
      return;
    }

    setDateRange({ startDate: start, endDate: end });
    setShowDatePicker(false);
    toast.success("Custom date range applied");
  };

  // Skeleton Components
  const SkeletonMetricCard = () => (
    <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB] animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-8 w-16 bg-gray-300 rounded"></div>
      </div>
      <div className="h-4 w-20 bg-gray-300 rounded mt-2"></div>
    </div>
  );

  const SkeletonAbandonedCarts = () => (
    <div className="space-y-4">
      <div className="h-6 w-32 bg-gray-300 rounded animate-pulse"></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SkeletonMetricCard />
        <SkeletonMetricCard />
        <SkeletonMetricCard />
      </div>
    </div>
  );

  const SkeletonChart = () => (
    <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm animate-pulse">
      <div className="h-6 w-32 bg-gray-300 rounded mb-6"></div>
      <div className="h-40 bg-gray-200 rounded"></div>
    </div>
  );

  const SkeletonTable = () => (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden animate-pulse">
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="h-6 w-48 bg-gray-300 rounded"></div>
      </div>
      <div className="p-6 space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center space-x-4">
            <div className="h-8 w-8 bg-gray-300 rounded-full"></div>
            <div className="h-4 w-20 bg-gray-300 rounded"></div>
            <div className="h-4 w-16 bg-gray-300 rounded"></div>
            <div className="h-4 w-12 bg-gray-300 rounded"></div>
            <div className="h-4 w-16 bg-gray-300 rounded"></div>
          </div>
        ))}
      </div>
    </div>
  );

  // Analytics Components
  const MetricCard = ({ title, value, icon, trend, trendValue }) => (
    <div className=" border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
      <div className="flex items-center justify-between">
        <span className="text-3xl font-bold text-gray-900">{value}</span>
      </div>
      <div className="text-sm text-[#667085] mt-2">{title}</div>
    </div>
  );

  const AbandonedCartsSection = ({ data }) => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Abandoned Carts</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard title="Last 7 days" value={data?.last7Days || 0} />
        <MetricCard title="Last 30 days" value={data?.last30Days || 0} />
        <MetricCard title="Last 90 days" value={data?.last90Days || 0} />
      </div>
    </div>
  );

  const TrendChart = ({ title, data, color = "blue" }) => {
    // Transform data for recharts
    const chartData = data.map((point) => ({
      name: point.date,
      value: point.value,
    }));

    const strokeColor = color === "red" ? "#ef4444" : "#3b82f6";
    const fillColor = color === "red" ? "#fecaca" : "#dbeafe";

    return (
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">{title}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart
            width={500}
            height={200}
            data={chartData}
            margin={{
              top: 10,
              right: 30,
              left: 0,
              bottom: 0,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#6b7280" }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#6b7280" }}
              domain={[0, 5]}
              ticks={[0, 1, 2, 3, 4, 5]}
              tickFormatter={(value) => `${value} cr`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#1f2937",
                border: "none",
                borderRadius: "8px",
                color: "white",
                fontSize: "12px",
              }}
              formatter={(value, name) => [
                `${value}${title === "Conversion Rate" ? "%" : ""}`,
                "",
              ]}
              labelFormatter={(label) => `(${label})`}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={strokeColor}
              fill={fillColor}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  };

  const AgentPerformanceTable = ({ data }) => (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm ">
      <div className="px-6 py-4 border-b border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900">
          Agent Level performance
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Agent
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Calls
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Avg. duration
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <div className="flex items-center">
                  Success rate
                  <FiChevronDown className="w-4 h-4 ml-1" />
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Revenue
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.map((agent, index) => (
              <tr key={index} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                      <span className="text-sm font-medium text-blue-600">
                        {agent.agent.charAt(0)}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {agent.agent}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                  {agent.calls}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                  {agent.avgDuration}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                  {agent.successRate}%
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                  ${agent.revenue.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Card design similar to /integration page
  function OnboardingCard({ step, onAction }) {
    return (
      <div
        className={`flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-4 bg-[#F9FAFB] border border-[#D0D5DD] rounded-lg mb-2 transition-all ${
          step.completed ? "ring-2 ring-green-400" : "hover:shadow-sm"
        }`}
      >
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`p-4 rounded-full  flex items-center justify-center text-xl font-bold border border-[#EAECF0] ${
              step.completed ? "bg-[#F2F4F7]" : "bg-white"
            }`}
          >
            <img src={step.icon} alt={step.title} className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[20px] font-semibold text-[#101828]">
                {step.id}.
              </span>
              <span className="text-[20px] font-semibold text-[#101828]">
                {step.title}
              </span>
              {step.completed && (
                <span className="ml-2 border border-green-700 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                  Connected
                </span>
              )}
            </div>
            {/* Optionally, you can show description here if needed */}
            {/* <p className="text-xs text-gray-500">{step.description}</p> */}
          </div>
        </div>
        <button
          onClick={onAction}
          disabled={step.completed}
          className={`w-full sm:w-auto sm:ml-4 px-4 py-2 rounded leading-6 text-sm font-medium transition-colors ${
            step.completed
              ? "bg-[#F2F4F7] text-[#101828] cursor-not-allowed"
              : "bg-[#101828] text-white hover:bg-[#1A1A2E] cursor-pointer"
          }`}
          style={{ minWidth: 80 }}
        >
          {step.completed ? "Completed" : "Continue"}
        </button>
      </div>
    );
  }

  // Show analytics if all requirements are met: agent, shop, and number
  const showAnalytics =
    selectedShop && hasNumbers && agents.length > 0 && !agentsLoading;

  return (
    <>
      <div className="flex flex-col h-full bg-white">
        {/* Fixed Header */}
        <div className="flex-shrink-0 p-6 pb-0 bg-white">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 pb-6 mb-4">
            <h1 className="text-2xl font-bold text-gray-900">Home</h1>
            {showAnalytics && (
              <div className="relative">
                <button
                  onClick={() => setShowDatePicker(!showDatePicker)}
                  className="flex w-full sm:w-auto items-center justify-center sm:justify-start gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 shadow-sm"
                >
                  <FiCalendar className="w-4 h-4" />
                  {formatDateRange()}
                  <FiChevronDown className="w-4 h-4" />
                </button>
                {showDatePicker && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                    <div className="p-4">
                      <div className="text-sm font-medium text-gray-900 mb-3">
                        Select Date Range
                      </div>
                      <div className="space-y-2">
                        <button
                          onClick={() => {
                            const now = new Date();
                            setDateRange({
                              startDate: new Date(
                                now.getTime() - 7 * 24 * 60 * 60 * 1000
                              ),
                              endDate: now,
                            });
                            setCustomDates({ start: "", end: "" });
                            setShowDatePicker(false);
                          }}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-md"
                        >
                          Last 7 days
                        </button>
                        <button
                          onClick={() => {
                            const now = new Date();
                            setDateRange({
                              startDate: new Date(
                                now.getTime() - 30 * 24 * 60 * 60 * 1000
                              ),
                              endDate: now,
                            });
                            setCustomDates({ start: "", end: "" });
                            setShowDatePicker(false);
                          }}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-md"
                        >
                          Last 30 days
                        </button>
                        <button
                          onClick={() => {
                            const now = new Date();
                            setDateRange({
                              startDate: new Date(
                                now.getTime() - 90 * 24 * 60 * 60 * 1000
                              ),
                              endDate: now,
                            });
                            setCustomDates({ start: "", end: "" });
                            setShowDatePicker(false);
                          }}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-md"
                        >
                          Last 90 days
                        </button>
                        <div className="border-t pt-2 mt-2 space-y-3">
                          <div className="text-xs text-gray-500">
                            Custom Range
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            <label className="flex flex-col text-xs text-gray-600">
                              Start date
                              <input
                                type="date"
                                value={customDates.start}
                                max={customDates.end || undefined}
                                onChange={(e) =>
                                  setCustomDates((prev) => ({
                                    ...prev,
                                    start: e.target.value,
                                  }))
                                }
                                className="mt-1 rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </label>
                            <label className="flex flex-col text-xs text-gray-600">
                              End date
                              <input
                                type="date"
                                value={customDates.end}
                                min={customDates.start || undefined}
                                onChange={(e) =>
                                  setCustomDates((prev) => ({
                                    ...prev,
                                    end: e.target.value,
                                  }))
                                }
                                className="mt-1 rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </label>
                          </div>
                          <button
                            onClick={handleApplyCustomDates}
                            className="w-full rounded-md bg-gray-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-gray-800"
                          >
                            Apply custom dates
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto pt-0 pb-8">
          {/* User Alerts */}
          <DashboardAlerts />

          {isLoading ? (
            // Skeleton Loading State
            <div className="space-y-8">
              {/* Top Metrics Skeleton */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <SkeletonMetricCard />
                <SkeletonMetricCard />
                <SkeletonMetricCard />
                <SkeletonMetricCard />
              </div>

              {/* Abandoned Carts Skeleton */}
              <SkeletonAbandonedCarts />

              {/* Charts Skeleton */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <SkeletonChart />
                <SkeletonChart />
              </div>

              {/* Table Skeleton */}
              <SkeletonTable />
            </div>
          ) : showAnalytics ? (
            // Analytics Dashboard
            <div className="space-y-8">
              {/* Top Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard
                  title="Calls made"
                  value={analyticsData.callsMade || 0}
                  icon={<FiPhone className="w-5 h-5 text-blue-500" />}
                />
                <MetricCard
                  title="Avg. call time"
                  value={`${Math.floor(
                    (analyticsData.avgCallTime || 0) / 60
                  )}m ${(analyticsData.avgCallTime || 0) % 60}s`}
                  icon={<FiBox className="w-5 h-5 text-purple-500" />}
                />
                <MetricCard
                  title="Conversion rate"
                  value={`${analyticsData.conversionRate || 0}%`}
                  icon={<FiTrendingUp className="w-5 h-5 text-green-500" />}
                />
                <MetricCard
                  title="Revenue"
                  value={`$${(analyticsData.revenue || 0).toLocaleString()}`}
                  icon={<FiShoppingBag className="w-5 h-5 text-orange-500" />}
                />
              </div>

              {/* Abandoned Carts Summary */}
              <AbandonedCartsSection data={analyticsData.abandonedCarts} />

              {/* Trend Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <TrendChart
                  title="Abandoned Carts"
                  data={analyticsData.trends?.abandonedCarts || []}
                  color="red"
                />
                <TrendChart
                  title="Conversion Rate"
                  data={analyticsData.trends?.conversionRate || []}
                  color="blue"
                />
              </div>

              {/* Agent Performance Table */}
              <AgentPerformanceTable
                data={analyticsData.agentPerformance || []}
              />
            </div>
          ) : (
            // Onboarding Flow
            <div>
              <div className="flex items-left flex-col justify-center space-x-2 mb-6">
                <p className="text-2xl text-[#000000] font-semibold">
                  Hi {session?.user?.name?.split(" ")[0] || "User"}!
                </p>
                <p className="text-[#667085] text-base font-medium">
                  Start setting up your store
                </p>
              </div>

              {/* Scrollable Content */}

              {/* Plan Information */}
              {session?.user?.plan && (
                <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-1">
                        {session.user.plan === "free"
                          ? "Free Plan"
                          : session.user.plan === "infrasonic"
                          ? "Infrasonic Plan"
                          : "Ultrasonic Plan"}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Credits remaining: {session.user.credits || 0} outbound
                        calls
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-purple-600">
                        {session.user.credits || 0}
                      </div>
                      <div className="text-xs text-gray-500">credits left</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Onboarding Steps */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 mb-8">
                {onboardingSteps.map((step) => (
                  <OnboardingCard
                    key={step.id}
                    step={step}
                    onAction={() => {
                      if (step.id === 1) {
                        if (step.completed) {
                          router.push("/integration");
                        } else {
                          setShowShopifyModal(true);
                        }
                      } else if (step.id === 2) {
                        if (step.completed) {
                          router.push("/integration");
                        } else {
                          setShowTwilioModal(true);
                        }
                      } else if (step.id === 3) {
                        router.push("/agent");
                      }
                    }}
                  />
                ))}
              </div>

              {/* Bottom Section */}
              <div className="text-center py-12">
                <div className="  rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <img
                    src="/dropbox.svg"
                    alt="goodthings"
                    className="w-[160px]  h-[160px]"
                  />
                </div>
                <p className="text-2xl text-[#020617] font-semibold mb-2">
                  Good things coming your way!
                </p>
                <p className="text-base text-[#667085] font-medium mb-6">
                  Complete setting up your store to start calling your abandoned
                  leads.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Shopify Connect Modal */}
      <ShopifyConnectModal
        isOpen={showShopifyModal}
        onClose={() => setShowShopifyModal(false)}
        onSuccess={() => {
          setShowShopifyModal(false);
          updateShopsAfterConnection();
          setOnboardingSteps((prev) =>
            prev.map((step) => {
              if (step.id === 1) {
                return { ...step, completed: true };
              }
              return step;
            })
          );
        }}
      />

      {/* Twilio Connect Modal */}
      <TwilioConnectionModal
        isOpen={showTwilioModal}
        onClose={() => setShowTwilioModal(false)}
        onConnect={handleTwilioConnect}
      />
    </>
  );
};

export default DashboardPage;
