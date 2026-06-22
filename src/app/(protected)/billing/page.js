"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import PlanSelector from "@/components/PlanSelector";
import RazorpayCheckout from "@/components/RazorpayCheckout";
import {
  FiCreditCard,
  FiCalendar,
  FiTrendingUp,
  FiCheck,
  FiAlertCircle,
  FiPhone,
  FiUser,
  FiShoppingBag,
  FiRefreshCw,
  FiClock,
  FiX,
} from "react-icons/fi";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

const BillingPage = () => {
  const { data: session } = useSession();
  const router = useRouter();
  const [currentPlan, setCurrentPlan] = useState(null);
  const [planHistory, setPlanHistory] = useState([]);
  const [usageStats, setUsageStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState("overview");
  const [showPlanSelector, setShowPlanSelector] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    if (session?.user) {
      fetchBillingData();
    }
  }, [session]);

  const fetchBillingData = async () => {
    try {
      setLoading(true);

      const [planResponse, usageResponse] = await Promise.all([
        fetch("/api/billing/current-plan"),
        fetch("/api/billing/usage"),
      ]);

      const [planData, usageData] = await Promise.all([
        planResponse.json(),
        usageResponse.json(),
      ]);

      if (planData.success) {
        setCurrentPlan(planData.plan);
        setPlanHistory(planData.history || []);
      }

      if (usageData.success) {
        setUsageStats(usageData.usage);
      }
    } catch (error) {
      console.error("Error fetching billing data:", error);
      toast.error("Failed to load billing information");
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (newPlanId) => {
    try {
      setProcessingPayment(true);

      // If upgrading to free trial, activate directly
      if (newPlanId === "free_trial") {
        await handleUpgradeFreeTrial(newPlanId);
        return;
      }

      // For paid plans, use upgrade API
      const response = await fetch("/api/billing/upgrade", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ planId: newPlanId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to upgrade plan");
      }

      if (data.subscription) {
        // Set order data for Razorpay checkout
        // Keep processingPayment as true - will be reset by handlePaymentSuccess, handlePaymentError, or handlePaymentClose
        setOrderData({
          subscription: {
            id: data.subscription.id,
          },
          planName: getPlanName(newPlanId),
          user: session?.user || {},
        });
      } else {
        toast.success("Plan upgraded successfully!");
        fetchBillingData();
        setShowPlanSelector(false);
        setProcessingPayment(false);
      }
    } catch (error) {
      console.error("Error upgrading plan:", error);
      toast.error(error.message || "Failed to upgrade plan");
      setProcessingPayment(false);
    }
  };

  const handleUpgradeFreeTrial = async (planId) => {
    try {
      const response = await fetch("/api/billing/change-plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plan: planId }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Switched to free trial");
        fetchBillingData();
        setShowPlanSelector(false);
        setProcessingPayment(false);
      } else {
        toast.error(data.error || "Failed to switch plan");
        setProcessingPayment(false);
      }
    } catch (error) {
      console.error("Error switching plan:", error);
      toast.error("Failed to switch plan");
      setProcessingPayment(false);
    }
  };

  const getPlanName = (planId) => {
    const plans = {
      free_trial: "Free Trial",
      starter: "Starter",
      growth: "Growth",
      scale: "Scale",
      enterprise: "Enterprise",
    };
    return plans[planId] || planId;
  };

  const handlePaymentSuccess = async () => {
    setProcessingPayment(false);
    setOrderData(null);
    toast.success("Payment successful! Your plan is now active.");
    fetchBillingData();
  };

  const handlePaymentError = (error) => {
    console.error("Payment error:", error);
    setProcessingPayment(false);
    setOrderData(null);
    toast.error("Payment failed. Please try again.");
  };

  const handlePaymentClose = () => {
    // Reset processing state when user closes/cancels payment modal
    setProcessingPayment(false);
    setOrderData(null);
  };

  const handleCancelSubscription = async (cancelAtCycleEnd = false) => {
    const message = cancelAtCycleEnd
      ? "Your subscription will be cancelled at the end of the billing cycle. Continue?"
      : "Are you sure you want to cancel your subscription immediately?";

    if (!confirm(message)) {
      return;
    }

    try {
      const response = await fetch(
        `/api/billing/cancel-subscription?cancelAtCycleEnd=${
          cancelAtCycleEnd ? 1 : 0
        }`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (data.success) {
        toast.success(data.message || "Subscription cancelled successfully");
        fetchBillingData();
      } else {
        toast.error(data.error || "Failed to cancel subscription");
      }
    } catch (error) {
      console.error("Error cancelling subscription:", error);
      toast.error("Failed to cancel subscription");
    }
  };

  const handlePauseSubscription = async () => {
    if (!confirm("Are you sure you want to pause your subscription?")) {
      return;
    }

    try {
      const response = await fetch("/api/billing/pause-subscription", {
        method: "POST",
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Subscription paused successfully");
        fetchBillingData();
      } else {
        toast.error(data.error || "Failed to pause subscription");
      }
    } catch (error) {
      console.error("Error pausing subscription:", error);
      toast.error("Failed to pause subscription");
    }
  };

  const handleResumeSubscription = async () => {
    try {
      const response = await fetch("/api/billing/resume-subscription", {
        method: "POST",
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Subscription resumed successfully");
        fetchBillingData();
      } else {
        toast.error(data.error || "Failed to resume subscription");
      }
    } catch (error) {
      console.error("Error resuming subscription:", error);
      toast.error("Failed to resume subscription");
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "text-green-600 bg-green-100";
      case "trialing":
        return "text-blue-600 bg-blue-100";
      case "pending":
        return "text-yellow-600 bg-yellow-100";
      case "past_due":
        return "text-orange-600 bg-orange-100";
      case "canceled":
        return "text-gray-600 bg-gray-100";
      case "expired":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const getStatusLabel = (status, planId) => {
    // Show "Free Trial" for free trial plans or trialing status
    if (planId === "free_trial" || status === "trialing") {
      return "Free Trial";
    }
    // Convert status to readable format
    return status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " ");
  };

  const isPlanExpired = () => {
    if (!currentPlan?.endDate) return false;
    return new Date(currentPlan.endDate) < new Date();
  };

  const isTrialExpired = () => {
    return (
      currentPlan?.trial?.endDate &&
      new Date(currentPlan.trial.endDate) < new Date()
    );
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full px-4 py-6 sm:px-6">
      {/* Fixed Header */}
      <div className="flex-shrink-0 pb-0">
        <div className="w-full border-b border-[#EAECF0] pb-6 mb-4">
          <h1 className="text-xl sm:text-2xl font-semibold text-[#000000]">
            Billing & Subscription
          </h1>
        </div>
        {/* Tabs under header */}
        <div className="mb-4 overflow-x-auto">
          <div className="bg-[#F2F4F7] border border-[#D0D5DD] p-1 rounded-lg inline-flex min-w-max">
            <div className="flex space-x-1">
              {[
                { id: "overview", label: "Overview", icon: FiCreditCard },
                { id: "usage", label: "Usage", icon: FiTrendingUp },
                { id: "history", label: "History", icon: FiCalendar },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setSelectedTab(tab.id)}
                    className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium cursor-pointer rounded-lg transition-all duration-200 ${
                      selectedTab === tab.id
                        ? "bg-[#020617] text-white"
                        : "text-[#020617] hover:bg-white/50"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto pt-0 pb-8">
        {/* Alert for Expired Plans */}
        {isPlanExpired() && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
            <FiAlertCircle className="w-5 h-5 text-red-600 mr-3" />
            <div>
              <p className="text-red-800 font-medium">
                Your subscription has expired
              </p>
              <p className="text-red-600 text-sm">
                Upgrade now to continue using Skiddly services
              </p>
            </div>
            <button
              onClick={() => setShowPlanSelector(true)}
              disabled={processingPayment}
              className="ml-auto px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {processingPayment ? "Processing..." : "Upgrade Now"}
            </button>
          </div>
        )}

        {isTrialExpired() && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center">
            <FiClock className="w-5 h-5 text-yellow-600 mr-3" />
            <div>
              <p className="text-yellow-800 font-medium">
                Your trial has expired
              </p>
              <p className="text-yellow-600 text-sm">
                Choose a plan to continue using Skiddly
              </p>
            </div>
            <button
              onClick={() => setShowPlanSelector(true)}
              disabled={processingPayment}
              className="ml-auto px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {processingPayment ? "Processing..." : "Choose Plan"}
            </button>
          </div>
        )}

        {/* Tab Content */}
        {selectedTab === "overview" && (
          <OverviewTab
            currentPlan={currentPlan}
            usageStats={usageStats}
            onUpgrade={handleUpgrade}
            onCancel={handleCancelSubscription}
            onPause={handlePauseSubscription}
            onResume={handleResumeSubscription}
            formatCurrency={formatCurrency}
            formatDate={formatDate}
            getStatusColor={getStatusColor}
            getStatusLabel={getStatusLabel}
            isPlanExpired={isPlanExpired()}
            isTrialExpired={isTrialExpired()}
            processingPayment={processingPayment}
          />
        )}

        {selectedTab === "usage" && (
          <UsageTab
            usageStats={usageStats}
            currentPlan={currentPlan}
            formatCurrency={formatCurrency}
          />
        )}

        {selectedTab === "history" && (
          <HistoryTab
            planHistory={planHistory}
            formatDate={formatDate}
            getStatusColor={getStatusColor}
            getStatusLabel={getStatusLabel}
          />
        )}

        {/* Plan Selector Modal */}
        {showPlanSelector && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg w-full max-w-full sm:max-w-6xl max-h-[90vh] overflow-auto">
              <div className="p-6 border-b flex justify-between items-center">
                <h2 className="text-2xl font-semibold text-[#000000]">
                  Choose Your Plan
                </h2>
                <button
                  onClick={() => setShowPlanSelector(false)}
                  className="text-[#667085] hover:text-[#000000]"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6">
                <PlanSelector
                  onPlanSelect={async (planId) => {
                    if (planId === "free_trial") {
                      await handleUpgrade(planId);
                    } else {
                      await handleUpgrade(planId);
                    }
                    setShowPlanSelector(false);
                  }}
                  isLoading={processingPayment}
                />
              </div>
            </div>
          </div>
        )}

        {/* Razorpay Checkout */}
        {orderData && (
          <RazorpayCheckout
            orderData={orderData}
            onSuccess={handlePaymentSuccess}
            onError={handlePaymentError}
            onClose={handlePaymentClose}
          />
        )}
      </div>
    </div>
  );
};

// Overview Tab Component
const OverviewTab = ({
  currentPlan,
  usageStats,
  onUpgrade,
  onCancel,
  onPause,
  onResume,
  formatCurrency,
  formatDate,
  getStatusColor,
  getStatusLabel,
  isPlanExpired,
  isTrialExpired,
  processingPayment,
}) => {
  if (!currentPlan) {
    return (
      <div className="text-center py-12">
        <FiCreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">No subscription found</p>
        <button
          onClick={() => (window.location.href = "/onboarding")}
          className="mt-4 px-4 py-2.5 bg-[#101828] text-white rounded-[6px] hover:bg-[#1a2332] transition-colors text-sm font-semibold"
        >
          Select a Plan
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Plan Card */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-semibold text-[#000000]">
            Current Plan
          </h2>
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
              currentPlan.status
            )}`}
          >
            {getStatusLabel(currentPlan.status, currentPlan.plan)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-2xl font-semibold text-[#000000] mb-2">
              {currentPlan.planName || currentPlan.plan}
            </h3>
            <p className="text-[#667085] mb-4">
              {formatCurrency(currentPlan.monthlyPrice)} / month
            </p>
            <div className="space-y-2">
              {currentPlan.nextBillingDate && (
                <p className="text-sm text-[#667085]">
                  <strong className="text-[#000000]">Next billing:</strong>{" "}
                  {formatDate(currentPlan.nextBillingDate)}
                </p>
              )}
              <p className="text-sm text-[#667085]">
                <strong className="text-[#000000]">Started:</strong>{" "}
                {formatDate(currentPlan.startDate)}
              </p>
              {currentPlan.endDate && (
                <p className="text-sm text-[#667085]">
                  <strong className="text-[#000000]">Ends:</strong>{" "}
                  {formatDate(currentPlan.endDate)}
                </p>
              )}
            </div>
          </div>

          <div>
            <h4 className="font-medium text-[#000000] mb-3">Plan Features</h4>
            <ul className="space-y-2">
              <li className="flex items-center text-sm text-[#667085]">
                <FiCheck className="w-4 h-4 text-green-500 mr-2" />
                {currentPlan.limits.abandonedCalls === -1
                  ? "Unlimited"
                  : currentPlan.limits.abandonedCalls}{" "}
                abandoned calls
              </li>
              <li className="flex items-center text-sm text-[#667085]">
                <FiCheck className="w-4 h-4 text-green-500 mr-2" />
                {currentPlan.limits.maxAgents === -1
                  ? "Unlimited"
                  : currentPlan.limits.maxAgents}{" "}
                agents
              </li>
              <li className="flex items-center text-sm text-[#667085]">
                <FiCheck className="w-4 h-4 text-green-500 mr-2" />
                {currentPlan.limits.maxStores === -1
                  ? "Unlimited"
                  : currentPlan.limits.maxStores}{" "}
                stores
              </li>
              {currentPlan.limits.hasDedicatedNumber && (
                <li className="flex items-center text-sm text-[#667085]">
                  <FiCheck className="w-4 h-4 text-green-500 mr-2" />
                  Dedicated phone number
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 pt-6 border-t border-[#EAECF0] flex gap-3 flex-wrap">
          {currentPlan.plan === "free_trial" && (
            <button
              onClick={() => onUpgrade("starter")}
              disabled={processingPayment}
              className="px-4 py-2.5 bg-[#101828] text-white rounded-[6px] hover:bg-[#1a2332] transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {processingPayment
                ? "Processing..."
                : "Upgrade to Starter ($49/month)"}
            </button>
          )}

          {currentPlan.status === "active" &&
            currentPlan.plan !== "free_trial" && (
              <>
                <button
                  onClick={() => onCancel(false)}
                  className="px-4 py-2 bg-red-100 text-red-600 rounded-md hover:bg-red-200 transition-colors"
                >
                  Cancel Now
                </button>
                <button
                  onClick={() => onCancel(true)}
                  className="px-4 py-2 bg-orange-100 text-orange-600 rounded-md hover:bg-orange-200 transition-colors"
                >
                  Cancel at Cycle End
                </button>
                <button
                  onClick={onPause}
                  className="px-4 py-2 bg-yellow-100 text-yellow-600 rounded-md hover:bg-yellow-200 transition-colors"
                >
                  Pause Subscription
                </button>
              </>
            )}

          {currentPlan.status === "paused" && (
            <>
              <button
                onClick={onResume}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                Resume Subscription
              </button>
              <button
                onClick={() => onCancel(false)}
                className="px-4 py-2 bg-red-100 text-red-600 rounded-md hover:bg-red-200 transition-colors"
              >
                Cancel Now
              </button>
                <button
                  onClick={() => onCancel(true)}
                  className="px-4 py-2 bg-orange-100 text-orange-600 rounded-md hover:bg-orange-200 transition-colors"
                >
                Cancel at Cycle End
              </button>
            </>
          )}

          {isPlanExpired && (
            <button
              onClick={() => onUpgrade("starter")}
              disabled={processingPayment}
              className="px-4 py-2.5 bg-[#101828] text-white rounded-[6px] hover:bg-[#1a2332] transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {processingPayment ? "Processing..." : "Renew Subscription"}
            </button>
          )}
        </div>
      </div>

      {/* Usage Overview */}
      {usageStats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-[#667085]">
                  Abandoned Calls
                </p>
                <p className="text-3xl font-bold text-[#000000]">
                  {usageStats.abandonedCallsUsed || 0}
                </p>
                <p className="text-sm text-[#667085] mt-2">
                  of{" "}
                  {currentPlan.limits.abandonedCalls === -1
                    ? "∞"
                    : currentPlan.limits.abandonedCalls}
                </p>
              </div>
            </div>
          </div>

          <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-[#667085]">Agents</p>
                <p className="text-3xl font-bold text-[#000000]">
                  {usageStats.agentsUsed || 0}
                </p>
                <p className="text-sm text-[#667085] mt-2">
                  of{" "}
                  {currentPlan.limits.maxAgents === -1
                    ? "∞"
                    : currentPlan.limits.maxAgents}
                </p>
              </div>
            </div>
          </div>

          <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-[#667085]">Stores</p>
                <p className="text-3xl font-bold text-[#000000]">
                  {usageStats.storesUsed || 0}
                </p>
                <p className="text-sm text-[#667085] mt-2">
                  of{" "}
                  {currentPlan.limits.maxStores === -1
                    ? "∞"
                    : currentPlan.limits.maxStores}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Usage Tab Component
const UsageTab = ({ usageStats, currentPlan, formatCurrency }) => {
  if (!usageStats || !currentPlan) {
    return (
      <div className="text-center py-12">
        <FiTrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">No usage data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-6">
        <h2 className="text-xl font-semibold text-[#000000] mb-6">
          Current Period Usage
        </h2>

        <div className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-4 bg-[#F9FAFB] rounded-lg border border-[#EAECF0]">
            <div className="flex items-center">
              <FiPhone className="w-5 h-5 text-[#667085] mr-3" />
              <div>
                <p className="font-medium text-[#000000]">Abandoned Calls</p>
                <p className="text-sm text-[#667085]">
                  {usageStats.abandonedCallsUsed || 0} of{" "}
                  {currentPlan.limits.abandonedCalls === -1
                    ? "Unlimited"
                    : currentPlan.limits.abandonedCalls}
                </p>
              </div>
            </div>
            <div className="w-full sm:w-32 bg-[#EAECF0] rounded-full h-2">
              <div
                className="bg-[#101828] h-2 rounded-full"
                style={{
                  width: `${
                    currentPlan.limits.abandonedCalls === -1
                      ? 0
                      : Math.min(
                          100,
                          ((usageStats.abandonedCallsUsed || 0) /
                            currentPlan.limits.abandonedCalls) *
                            100
                        )
                  }%`,
                }}
              ></div>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-4 bg-[#F9FAFB] rounded-lg border border-[#EAECF0]">
            <div className="flex items-center">
              <FiUser className="w-5 h-5 text-[#667085] mr-3" />
              <div>
                <p className="font-medium text-[#000000]">Agents</p>
                <p className="text-sm text-[#667085]">
                  {usageStats.agentsUsed || 0} of{" "}
                  {currentPlan.limits.maxAgents === -1
                    ? "Unlimited"
                    : currentPlan.limits.maxAgents}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-4 bg-[#F9FAFB] rounded-lg border border-[#EAECF0]">
            <div className="flex items-center">
              <FiShoppingBag className="w-5 h-5 text-[#667085] mr-3" />
              <div>
                <p className="font-medium text-[#000000]">Stores</p>
                <p className="text-sm text-[#667085]">
                  {usageStats.storesUsed || 0} of{" "}
                  {currentPlan.limits.maxStores === -1
                    ? "Unlimited"
                    : currentPlan.limits.maxStores}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// History Tab Component
const HistoryTab = ({
  planHistory,
  formatDate,
  getStatusColor,
  getStatusLabel,
}) => {
  if (!planHistory || planHistory.length === 0) {
    return (
      <div className="text-center py-12">
        <FiCalendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">No plan history available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-6">
        <h2 className="text-xl font-semibold text-[#000000] mb-6">
          Plan History
        </h2>

        <div className="space-y-4">
          {planHistory.map((entry, index) => (
            <div
              key={index}
              className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between py-4 border-b border-[#EAECF0] last:border-b-0"
            >
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-[#F9FAFB] rounded-full flex items-center justify-center border border-[#EAECF0]">
                  <FiRefreshCw className="w-5 h-5 text-[#667085]" />
                </div>
                <div>
                  <p className="font-medium text-[#000000]">
                    {entry.plan.charAt(0).toUpperCase() + entry.plan.slice(1)}{" "}
                    Plan
                  </p>
                  <p className="text-sm text-[#667085]">
                    {entry.reason
                      ? entry.reason.charAt(0).toUpperCase() +
                        entry.reason.slice(1)
                      : "Unknown"}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-[#000000]">
                  ${entry.price || 0}
                </p>
                <p className="text-sm text-[#667085]">
                  {formatDate(entry.startDate)} - {formatDate(entry.endDate)}
                </p>
                {/* Status Badge */}
                {entry.status && (
                  <span
                    className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                      entry.status
                    )}`}
                  >
                    {getStatusLabel(entry.status, entry.plan)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BillingPage;
