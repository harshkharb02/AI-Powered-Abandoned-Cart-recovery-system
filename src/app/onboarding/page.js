"use client";

import { useState, useEffect } from "react";

import { motion, AnimatePresence } from "framer-motion";
import { useSession } from "next-auth/react";
import PlanSelector from "../../components/PlanSelector";
import SetupCard from "../../components/SetupCard";
import { useRouter } from "next/navigation";

const OnboardingPage = () => {
  const { data: session } = useSession();
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [isCompleting, setIsCompleting] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const steps = [
    {
      id: 0,
      title: "Hello There!",
      subtitle: "Welcome to your new journey with Skiddly",
      type: "greeting",
    },
    {
      id: 1,
      title: "Welcome to",
      subtitle: "Skiddly",
      type: "brand",
    },
    {
      id: 2,
      title: "Choose Your Plan",
      subtitle: "Select a plan that fits your needs",
      type: "plan-selection",
    },
    {
      id: 3,
      title: "Setup your store first",
      subtitle: "Follow the following steps to start using your agent.",
      type: "setup",
      items: [
        {
          stepNumber: 1,
          title: "Connect Shopify",
          description: "Follow the following steps to start using.",
          icon: "/onboarding/shopify-icon.png",
        },
        {
          stepNumber: 2,
          title: "Connect Twillio",
          description: "Follow the following steps to start using.",
          icon: "/onboarding/twilio-icon.png",
        },
        {
          stepNumber: 3,
          title: "Choose Agent",
          description: "Follow the following steps to start using.",
          icon: "/man-avatar.svg",
        },
        {
          stepNumber: 4,
          title: "Start Calling",
          description: "Follow the following steps to start using.",
          icon: "/onboarding/Frame.svg",
        },
      ],
    },
  ];

  useEffect(() => {
    // Auto-advance through steps with delays
    const timers = [];

    timers.push(setTimeout(() => setCurrentStep(1), 2000)); // Show "Welcome to" after 2s
    timers.push(setTimeout(() => setCurrentStep(2), 4000)); // Show plan selection after 4s

    return () => timers.forEach((timer) => clearTimeout(timer));
  }, []);

  const handlePlanSelect = async (planId) => {
    try {
      setIsCompleting(true);
      setSelectedPlan(planId);

      // For free trial, just activate directly
      if (planId === "free_trial") {
        const response = await fetch("/api/auth/update-plan", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ plan: planId }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Failed to update plan");
        }

        // Move to next step (setup)
        setCurrentStep(3);
      } else {
        // For paid plans (Starter), the RazorpayCheckout in PlanSelector will handle payment
        // After successful payment, move to setup step
        // This is handled by PlanSelector's handlePaymentSuccess callback
      }
    } catch (error) {
      console.error("Error updating plan:", error);
      alert("Failed to update plan. Please try again.");
    } finally {
      setIsCompleting(false);
    }
  };

  const completeOnboarding = async () => {
    try {
      setIsCompleting(true);

      // Detect user's timezone
      const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      console.log("Detected timezone:", userTimezone);

      const response = await fetch("/api/auth/complete-onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          timezone: userTimezone,
        }),
      });

      if (!response.ok) throw new Error("Failed to complete onboarding");

      router.push("/dashboard");
    } catch (error) {
      console.error("Error completing onboarding:", error);
      alert("Failed to complete onboarding. Please try again.");
    } finally {
      setIsCompleting(false);
    }
  };

  const currentStepData = steps[currentStep];

  return (
    <div className="min-h-screen overflow-x-hidden overflow-y-auto bg-gradient-to-br from-purple-200 via-purple-50 to-purple-100 flex items-center justify-center p-4 sm:p-6 font-body">
      <div className="w-full max-w-5xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="text-center px-2 sm:px-4"
          >
            {currentStepData.type === "greeting" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <motion.h1
                  className="text-4xl sm:text-5xl font-heading font-semibold tracking-tight text-[#1D1A31] mb-4"
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                >
                  Hello There!
                </motion.h1>
              </motion.div>
            )}

            {currentStepData.type === "brand" && (
              <motion.div
                className="flex items-center justify-center flex-col"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <motion.p
                  className="text-sm sm:text-base font-heading text-[#7B6BA8] uppercase tracking-[0.3em] font-medium mb-0"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  WELCOME TO
                </motion.p>

                <img src="/skiddly.svg" className="w-60 h-30 -mt-2" />
              </motion.div>
            )}

            {currentStepData.type === "plan-selection" && (
              <PlanSelector
                onPlanSelect={handlePlanSelect}
                isLoading={isCompleting}
                onPaymentSuccess={() => setCurrentStep(3)}
              />
            )}

            {currentStepData.type === "setup" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className=" mx-auto"
              >
                <motion.div
                  className="text-center mb-8"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <h1 className="text-2xl sm:text-3xl font-heading font-semibold text-[#2F296B] mb-2">
                    {currentStepData.title}
                  </h1>
                  <p className="text-sm sm:text-base font-body text-[#4C4D64]">
                    {currentStepData.subtitle}
                  </p>
                </motion.div>

                {/* Cards Grid - responsive flex layout */}
                <motion.div
                  className="flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-2.5 mb-8 sm:mb-14 mx-auto px-4"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  {currentStepData.items.map((item, index) => (
                    <motion.div
                      key={index}
                      className="flex-1 min-w-0"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.7 + index * 0.1 }}
                    >
                      <SetupCard
                        stepNumber={item.stepNumber}
                        title={item.title}
                        description={item.description}
                        icon={item.icon}
                        iconFill={item.stepNumber === 3}
                      />
                    </motion.div>
                  ))}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2 }}
                  className="flex justify-center"
                >
                  <button
                    onClick={completeOnboarding}
                    className={`bg-[#101828] text-white text-sm py-2 px-4 rounded cursor-pointer hover:bg-gray-900 transition-colors font-semibold leading-[24px]
      ${isCompleting ? "opacity-50 pointer-events-none" : ""}`}
                  >
                    {isCompleting ? "Completing setup..." : "Continue"}
                  </button>
                </motion.div>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default OnboardingPage;
