"use client";

import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

const RazorpayCheckout = ({ orderData, onSuccess, onError, onClose }) => {
  const razorpayLoaded = useRef(false);
  const checkoutAttempted = useRef(false);
  const [paymentStatus, setPaymentStatus] = useState(null); // null, 'processing', 'success', 'cancelled', 'failed'
  const statusRef = useRef(null);
  const razorpayRef = useRef(null);

  const setStatus = (status) => {
    statusRef.current = status;
    setPaymentStatus(status);
  };

  useEffect(() => {
    if (!orderData || checkoutAttempted.current) return;

    const loadRazorpay = () => {
      if (razorpayLoaded.current) {
        initializeCheckout();
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => {
        razorpayLoaded.current = true;
        initializeCheckout();
      };
      script.onerror = () => {
        console.error("Failed to load Razorpay checkout");
        toast.error("Failed to load payment gateway");
        if (onError) onError(new Error("Failed to load payment gateway"));
      };
      document.body.appendChild(script);
    };

    const initializeCheckout = () => {
      if (checkoutAttempted.current) return;
      checkoutAttempted.current = true;

      try {
        if (!window.Razorpay) {
          throw new Error("Razorpay SDK not loaded");
        }

        console.log("🔍 Razorpay Checkout Options:", {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          subscription_id: orderData.subscription.id,
          orderData: orderData,
        });

        const options = {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          subscription_id: orderData.subscription.id,
          handler: async function (response) {
            console.log("Payment authorization successful:", response);

            // Show processing state
            setStatus("processing");

            // STEP 4: Verify the payment on the backend
            try {
              const verifyResponse = await fetch(
                "/api/payments/verify-payment",
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_subscription_id: response.razorpay_subscription_id,
                    razorpay_signature: response.razorpay_signature,
                  }),
                }
              );

              const verifyData = await verifyResponse.json();

              if (!verifyData.success) {
                console.error("Payment verification failed:", verifyData.error);
                toast.error(`Payment verification failed: ${verifyData.error}`);
                if (onError)
                  onError(
                    new Error(verifyData.error || "Payment verification failed")
                  );
                return;
              }

              // Payment verified successfully
              setStatus("success");
              toast.success("Payment verified successfully!");

              // Call success callback after showing success state
              setTimeout(() => {
                if (onSuccess) onSuccess(response);
              }, 2000);
            } catch (error) {
              console.error("Error verifying payment:", error);
              setStatus("failed");
              toast.error(
                "Payment verification failed. Please contact support."
              );
              if (onError) {
                setTimeout(() => {
                  onError(error);
                }, 2000);
              }
            }
          },
          prefill: {
            name: orderData.user?.name || "",
            email: orderData.user?.email || "",
            contact: orderData.user?.phone || "",
          },
          theme: {
            color: "#6938EF",
          },
          // Enable international payments
          // Note: For subscriptions, international cards will be available
          // PayPal and other wallets may have limited support for subscriptions
          international: {
            enabled: true,
          },
          // Disable Razorpay's retry screen so we can show a clear failure UI
          retry: {
            enabled: false,
          },
          modal: {
            ondismiss: function () {
              // If we've already recorded an outcome (failed/success/processing),
              // do not overwrite it as cancelled.
              if (!statusRef.current) {
                checkoutAttempted.current = false;
                setStatus("cancelled");
              }
              // The onClose callback will handle cleanup when user clicks Close.
            },
          },
        };

        const razorpay = new window.Razorpay(options);
        razorpayRef.current = razorpay;
        razorpay.on("payment.failed", function (response) {
          // Close Razorpay's modal immediately and show our custom failed UI.
          try {
            if (
              razorpayRef.current &&
              typeof razorpayRef.current.close === "function"
            ) {
              razorpayRef.current.close();
            }
          } catch (_) {}

          checkoutAttempted.current = false;
          setStatus("failed");

          // Do not show toast or call onError here to avoid duplicate UX.
          // The custom modal provides the feedback and user can retry via plan cards.
        });

        razorpay.open();
      } catch (error) {
        console.error("Error initializing Razorpay checkout:", error);
        toast.error("Failed to initialize payment");
        checkoutAttempted.current = false;
        if (onError) onError(error);
      }
    };

    loadRazorpay();

    // Cleanup: ensure Razorpay modal is closed if component unmounts
    return () => {
      try {
        if (
          razorpayRef.current &&
          typeof razorpayRef.current.close === "function"
        ) {
          razorpayRef.current.close();
        }
      } catch (_) {}
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderData]); // Only depend on orderData to avoid re-opening modal

  // Don't render anything if no status
  if (!paymentStatus) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/70 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
        {paymentStatus === "processing" && (
          <div className="flex flex-col items-center">
            <div className="relative w-20 h-20 mb-6">
              <div className="absolute inset-0 border-4 border-purple-200 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-purple-600 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">
              Processing Payment
            </h3>
            <p className="text-gray-600 text-center">
              Please wait while we verify your payment...
            </p>
          </div>
        )}

        {paymentStatus === "success" && (
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <svg
                className="w-12 h-12 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">
              Payment Successful!
            </h3>
            <p className="text-gray-600 text-center mb-4">
              Your subscription has been activated successfully.
            </p>
          </div>
        )}

        {paymentStatus === "cancelled" && (
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mb-6">
              <svg
                className="w-12 h-12 text-orange-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">
              Payment Cancelled
            </h3>
            <p className="text-gray-600 text-center mb-6">
              You cancelled the payment process. Your subscription was not
              activated.
            </p>
            <button
              onClick={() => {
                // Prevent automatic re-open since orderData is still present
                checkoutAttempted.current = true;
                setStatus(null);
                if (onClose) onClose();
              }}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Close
            </button>
          </div>
        )}

        {paymentStatus === "failed" && (
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6">
              <svg
                className="w-12 h-12 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">
              Payment Failed
            </h3>
            <p className="text-gray-600 text-center mb-6">
              We couldn't process your payment. Please try again.
            </p>
            <button
              onClick={() => {
                // Prevent automatic re-open since orderData is still present
                checkoutAttempted.current = true;
                setStatus(null);
                if (onClose) onClose();
              }}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RazorpayCheckout;
