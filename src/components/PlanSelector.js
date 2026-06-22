"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import RazorpayCheckout from "./RazorpayCheckout";

const PlanSelector = ({ onPlanSelect, isLoading, onPaymentSuccess }) => {
  const [selectedPlan, setSelectedPlan] = useState("free_trial");
  const [orderData, setOrderData] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);

  const plans = [
    {
      id: "free_trial",
      name: "Free Trial",
      price: 0,
      period: "7 days",
      badge: "Most Popular",
      badgeColor: "bg-[#6938EF] text-white",
      description: "Perfect for getting started",
      features: [
        "25 Abandoned Cart Calls",
        "1 AI Agent",
        "1 Store Connection",
        "Basic Support",
        "7-day trial",
      ],
      excluded: ["Dedicated Number", "API Access", "Multi-Agent Support"],
      buttonText: "Start Free Trial",
      buttonStyle: "bg-[#6938EF] hover:bg-[#4C1D95]",
      cardStyle: "border-[#E2E8F0] hover:border-[#6938EF]",
      enabled: true,
    },
    {
      id: "starter",
      name: "Starter",
      price: 49,
      period: "month",
      description: "For growing businesses",
      features: [
        "75 Abandoned Cart Calls",
        "1 AI Agent",
        "1 Store Connection",
        "Dedicated Number",
        "Priority Support",
      ],
      excluded: ["API Access", "Multi-Agent Support"],
      buttonText: "Get Started",
      buttonStyle: "bg-[#6938EF] hover:bg-[#4C1D95]",
      cardStyle: "border-[#E2E8F0] hover:border-[#6938EF]",
      enabled: true,
    },
    {
      id: "growth",
      name: "Growth",
      price: 149,
      period: "month",
      badge: "Best Value",
      badgeColor: "bg-[#6938EF] text-white",
      description: "For scaling businesses",
      features: [
        "250 Abandoned Cart Calls",
        "3 AI Agents",
        "3 Store Connections",
        "Dedicated Number",
        "Priority Support",
        "Advanced Analytics",
      ],
      excluded: ["API Access", "Multi-Agent Support"],
      buttonText: "Choose Growth",
      buttonStyle: "bg-[#6938EF] hover:bg-[#4C1D95]",
      cardStyle:
        "border-[#E2E8F0] hover:border-[#6938EF] ring-2 ring-[#6938EF]",
      enabled: false,
      comingSoon: true,
    },
    {
      id: "enterprise",
      name: "Enterprise",
      price: 0,
      period: "custom",
      description: "For large organizations",
      features: [
        "Unlimited Calls",
        "Unlimited Agents",
        "Unlimited Stores",
        "API Access",
        "Multi-Agent Support",
        "Custom Integrations",
        "Dedicated Account Manager",
        "SLA Guarantee",
      ],
      excluded: [],
      buttonText: "Contact Sales",
      buttonStyle: "bg-[#6938EF] hover:bg-[#4C1D95]",
      cardStyle: "border-[#E2E8F0] hover:border-[#6938EF]",
      enabled: false,
      comingSoon: true,
    },
  ];

  // Commented out Scale plan as requested
  // {
  //   id: "scale",
  //   name: "Scale",
  //   price: 399,
  //   abandonedCalls: 1000,
  //   features: [
  //     { name: "Abandoned Cart Calls", value: "1,000", included: true },
  //     { name: "Agent Creation", value: "10", included: true },
  //     { name: "Store Connections", value: "10", included: true },
  //     { name: "Dedicated Number", value: "Yes", included: true },
  //     { name: "API Access", value: "Yes", included: true },
  //     { name: "Multi-Agent Support", value: "Yes", included: true },
  //     { name: "Priority Support", value: "Yes", included: true },
  //   ],
  //   gradient: "from-purple-100 to-purple-200",
  //   textColor: "text-gray-800",
  //   buttonColor: "bg-purple-600 hover:bg-purple-700",
  //   enabled: false,
  //   comingSoon: true,
  // },

  const handlePlanSelect = async (planId) => {
    const plan = plans.find((p) => p.id === planId);
    if (!plan || !plan.enabled) return;

    setSelectedPlan(planId);
    setProcessingPayment(true);

    try {
      if (planId === "free_trial") {
        // For free trial, just call onPlanSelect directly
        await onPlanSelect(planId);
      } else {
        // For paid plans, create subscription order first
        const response = await fetch("/api/payments/create-subscription", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ planId }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to create subscription");
        }

        // If free (trial), call onPlanSelect
        if (data.free) {
          await onPlanSelect(planId);
        } else if (data.subscription) {
          // Set order data for Razorpay checkout
          setOrderData({
            subscription: {
              id: data.subscription.id,
            },
            planName: plan.name,
            user: data.user || {},
          });
        }
      }
    } catch (error) {
      console.error("Error selecting plan:", error);
      setProcessingPayment(false);
    } finally {
      // Reset will be handled by RazorpayCheckout component
    }
  };

  const handlePaymentSuccess = async () => {
    setProcessingPayment(false);
    setOrderData(null);
    // Call onPaymentSuccess if provided (for onboarding flow)
    if (onPaymentSuccess) {
      onPaymentSuccess();
    } else {
      // Otherwise call onPlanSelect
      await onPlanSelect(selectedPlan);
    }
  };

  const handlePaymentError = (error) => {
    console.error("Payment error:", error);
    setProcessingPayment(false);
    // Keep orderData temporarily to show error state
    // Will be cleared when user clicks close in the modal
  };

  const handleClosePaymentModal = () => {
    setOrderData(null);
    setProcessingPayment(false);
  };

  const getPrice = (basePrice, period) => {
    if (basePrice === 0) {
      return period === "custom" ? "Custom" : "Free";
    }

    return `$${Math.round(basePrice).toLocaleString()}`;
  };

  return (
    <div className="flex flex-col min-h-full">
      <div className="container mx-auto px-4 py-6 flex-1 flex flex-col">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <h1 className="text-2xl md:text-3xl font-bold text-[#020617] mb-3">
            Choose Your Plan
          </h1>
          <p className="text-base text-[#64748B] max-w-2xl mx-auto">
            Start your journey with Skiddly and transform your customer
            experience with AI-powered abandoned cart recovery.
          </p>
        </motion.div>

        {/* Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto flex-1">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className={`relative bg-white rounded-lg shadow-sm border border-[#E2E8F0] transition-all duration-300 hover:shadow-md hover:border-[#6938EF] cursor-pointer ${
                selectedPlan === plan.id
                  ? "ring-2 ring-[#6938EF] border-[#6938EF]"
                  : ""
              }`}
            >
              {/* Badge */}
              {plan.badge && (
                <div
                  className={`absolute -top-2 left-1/2 transform -translate-x-1/2 px-3 py-1 rounded-full text-xs font-semibold ${plan.badgeColor} shadow-sm`}
                >
                  {plan.badge}
                </div>
              )}

              <div className="p-8 h-full flex flex-col">
                {/* Header */}
                <div className="text-center mb-4">
                  <h3 className="text-2xl font-bold text-[#020617] mb-2">
                    {plan.name}
                  </h3>
                  <p className="text-[#64748B] text-sm mb-4">
                    {plan.description}
                  </p>

                  {/* Price */}
                  <div className="mb-3">
                    <span className="text-3xl font-bold text-[#020617]">
                      {getPrice(plan.price, plan.period)}
                    </span>
                    {plan.price > 0 && (
                      <span className="text-[#64748B] ml-1 text-sm">
                        /{plan.period === "custom" ? "custom" : "month"}
                      </span>
                    )}
                  </div>

                  {/* Coming Soon Badge */}
                  {plan.comingSoon && (
                    <div className="inline-block bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium mb-3">
                      Coming Soon
                    </div>
                  )}
                </div>

                {/* Features */}
                <div className="flex-1 mb-4">
                  <div className="space-y-2">
                    {plan.features.map((feature, featureIndex) => (
                      <div key={featureIndex} className="flex items-center">
                        <svg
                          className="w-4 h-4 text-green-500 mr-2 flex-shrink-0"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <span className="text-[#020617] text-sm">
                          {feature}
                        </span>
                      </div>
                    ))}

                    {plan.excluded.map((excluded, excludedIndex) => (
                      <div
                        key={excludedIndex}
                        className="flex items-center opacity-50"
                      >
                        <svg
                          className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <span className="text-[#98A2B3] text-sm">
                          {excluded}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Button */}
                <button
                  onClick={() => handlePlanSelect(plan.id)}
                  disabled={!plan.enabled || isLoading || processingPayment}
                  className={`w-full py-3 px-4 rounded-md font-medium text-white transition-all duration-300 cursor-pointer ${
                    plan.enabled
                      ? `${plan.buttonStyle} hover:shadow-sm`
                      : "bg-gray-300 text-gray-500 cursor-not-allowed"
                  } ${
                    (isLoading || processingPayment) && selectedPlan === plan.id
                      ? "opacity-75"
                      : ""
                  }`}
                >
                  {(isLoading || processingPayment) &&
                  selectedPlan === plan.id ? (
                    <div className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      {processingPayment
                        ? "Processing..."
                        : "Processing..."}
                    </div>
                  ) : plan.comingSoon ? (
                    "Coming Soon"
                  ) : (
                    plan.buttonText
                  )}
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Footer Note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center mt-6"
        >
          {/* <p className="text-[#64748B] text-sm">
            All plans include 24/7 support and can be upgraded or downgraded at
            any time.
          </p> */}
          <p className="text-xs text-[#98A2B3] mt-1">
            Need help choosing?{" "}
            <span className="text-[#6938EF] font-medium cursor-pointer hover:underline">
              Contact our sales team
            </span>
          </p>
        </motion.div>
      </div>

      {/* Razorpay Checkout */}
      {orderData && (
        <RazorpayCheckout
          orderData={orderData}
          onSuccess={handlePaymentSuccess}
          onError={handlePaymentError}
          onClose={handleClosePaymentModal}
        />
      )}
    </div>
  );
};

export default PlanSelector;
