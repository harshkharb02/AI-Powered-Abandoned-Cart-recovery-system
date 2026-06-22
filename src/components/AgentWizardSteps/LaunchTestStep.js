"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import ReactDOM from "react-dom";
import {
  FiPlay,
  FiCheckCircle,
  FiAlertTriangle,
  FiClock,
  FiSettings,
  FiBarChart2,
  FiPhone,
  FiUser,
  FiBox,
} from "react-icons/fi";
import TwilioConnectionModal from "@/components/TwilioConnectionModal";
import { useTwilio } from "@/hooks/useTwilio";
import toast from "react-hot-toast";
import { useScrollToError } from "@/hooks/useScrollToError";

// Section Separator Component
const SectionSeparator = () => (
  <div className="border-t-2 border-dashed border-gray-200 my-8"></div>
);

// Test Agent Modal Component (uses portal to render at document body)
const TestAgentModal = ({
  isOpen,
  onClose,
  testName,
  setTestName,
  testNumber,
  setTestNumber,
  testing,
  onInitiateCall,
  testNameError,
  testNumberError,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-[544px] ">
        <div className="flex items-center justify-between pb-4 p-6 ">
          <h3 className="text-2xl font-semibold text-gray-900 flex items-center gap-2">
            <span
              className="w-[40px] h-[40px] rounded-full flex items-center justify-center"
              aria-label="agent"
            >
              <img
                src="/female-avatar.svg"
                alt="agent"
                className="w-full h-full"
              />
            </span>
            Test Agent
            <span className="mx-2 text-[#667085]">•</span>
            <span className="text-xs font-medium text-[#667085]">
              Abandoned checkout agent
            </span>
          </h3>
          <button className="cursor-pointer" onClick={onClose}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M15 15L10 10M10 10L5 5M10 10L15 5M10 10L5 15"
                stroke="#404968"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        <div className="space-y-3 p-8 py-6">
          <div>
            <label className="block text-sm font-medium text-[#020617] mb-2">
              Name
            </label>
            <input
              type="text"
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 text-sm ${
                testNameError
                  ? "border-red-500 focus:ring-red-500"
                  : "border-[#E2E8F0] focus:ring-purple-500"
              }`}
              placeholder="Eg. Sanjeev"
            />
            {testNameError && (
              <p className="mt-1 text-xs text-red-600">{testNameError}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-[#020617] mb-2">
              Phone Number
            </label>
            <input
              type="tel"
              value={testNumber}
              onChange={(e) => setTestNumber(e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 text-sm ${
                testNumberError
                  ? "border-red-500 focus:ring-red-500"
                  : "border-[#E2E8F0] focus:ring-purple-500"
              }`}
              placeholder="Eg. +1234567890"
            />
            {testNumberError && (
              <p className="mt-1 text-xs text-red-600">{testNumberError}</p>
            )}
          </div>
        </div>
        <div className="p-4 flex justify-center bg-[#F2F4F7] rounded-b-lg">
          <button
            className="px-4 py-2 bg-[#101828] leading-[24px] cursor-pointer text-white rounded hover:bg-gray-800 disabled:opacity-60 flex items-center gap-2 text-sm font-medium"
            onClick={onInitiateCall}
            disabled={testing}
          >
            {testing ? "Calling..." : "Start Call"}
            <svg
              width="19"
              height="18"
              viewBox="0 0 19 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.25 9H14.75M14.75 9L10.25 4.5M14.75 9L10.25 13.5"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
};

const LaunchTestStep = ({
  config,
  onUpdate,
  agentConfig,
  onSave,
  loading,
  errors = {},
  phoneError = false,
  shopInfo,
}) => {
  const params = useParams();
  const agentIdFromUrl = params?.id || params?.agentId || agentConfig?.agentId;
  console.log("agentConfig", agentConfig);
  const [showTwilioModal, setShowTwilioModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [testNumber, setTestNumber] = useState("");
  const [testing, setTesting] = useState(false);
  const [testName, setTestName] = useState("");
  const [testNameError, setTestNameError] = useState("");
  const [testNumberError, setTestNumberError] = useState("");
  const { numbers, hasNumbers, updateNumbersAfterConnection } = useTwilio();
  const hasPhoneError = phoneError;

  // Display helper: show only the name (strip trailing email in parentheses)
  const getDisplayName = (fullName) => {
    if (!fullName) return "";
    const match = fullName.match(/^([^()]+)(?:\s*\([^)]*\))?$/);
    return match ? match[1].trim() : fullName;
  };

  // Auto-scroll to first error field
  useScrollToError(errors, ["phoneNumber", "isLive"]);
  // Find the selected phone number from the numbers array

  const selectedPhoneNumber =
    config?.connectedPhoneNumbers?.length > 0
      ? config.connectedPhoneNumbers[0]
      : null;

  const handleChange = (field, value) => {
    onUpdate({ [field]: value });
  };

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

  const handleNumberSelect = (number) => {
    // Update the config with the full number object in connectedPhoneNumbers array
    onUpdate({ connectedPhoneNumbers: number ? [number] : [] });
  };

  // Auto-select phone number when only one is available
  useEffect(() => {
    if (hasNumbers && numbers.length === 1 && !selectedPhoneNumber) {
      handleNumberSelect(numbers[0]);
    }
  }, [hasNumbers, numbers, selectedPhoneNumber]);

  // Safety check for config
  if (!config) {
    return (
      <div className="space-y-8">
        <div className="text-center py-8">
          <p className="text-sm text-gray-500">Loading configuration...</p>
        </div>
      </div>
    );
  }

  const getStatusColor = (status) => {
    switch (status) {
      case "validated":
        return "text-green-600 bg-green-100";
      case "failed":
        return "text-red-600 bg-red-100";
      default:
        return "text-yellow-600 bg-yellow-100";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "validated":
        return FiCheckCircle;
      case "failed":
        return FiAlertTriangle;
      default:
        return FiClock;
    }
  };

  const getDeploymentStatusColor = (status) => {
    switch (status) {
      case "live":
        return "text-green-600 bg-green-100";
      case "testing":
        return "text-blue-600 bg-blue-100";
      case "paused":
        return "text-orange-600 bg-orange-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const getDialCode = (countryCode) => {
    const map = {
      US: "+1",
      CA: "+1",
      IN: "+91",
      GB: "+44",
      AU: "+61",
      NZ: "+64",
      SG: "+65",
      DE: "+49",
      FR: "+33",
      ES: "+34",
      IT: "+39",
      BR: "+55",
    };
    if (!countryCode) return "+1";
    return map[countryCode] || "+1";
  };

  // Initialize default test number prefix from shop country
  useEffect(() => {
    if (shopInfo?.country_code && !testNumber) {
      setTestNumber(getDialCode(shopInfo.country_code) + " ");
    }
  }, [shopInfo?.country_code]);

  const initiateTestCall = async () => {
    setTestNameError("");
    setTestNumberError("");

    if (!testName || testName.trim().length < 2) {
      setTestNameError("Enter a valid name");
      return;
    }
    if (!testNumber || testNumber.trim().length < 4) {
      setTestNumberError("Enter a valid phone number");
      return;
    }
    if (!selectedPhoneNumber) {
      // keep the existing red border on select above using hasPhoneError prop
      return;
    }
    try {
      setTesting(true);
      const res = await fetch("/api/test-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: testNumber.trim(),
          agentId: agentIdFromUrl,
          customerName: testName.trim(),
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setShowTestModal(false);
        setShowSuccessModal(true);
        // Reset form state
        setTestName("");
        setTestNumber(getDialCode(shopInfo?.country_code));
      } else {
        setShowErrorModal(true);
      }
    } catch (e) {
      console.error(e);
      setShowErrorModal(true);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Test & Launch Header */}
      <div>
        <h2 className="text-lg font-medium text-gray-900 mb-2">
          Test & launch
        </h2>
        <p className="text-sm text-gray-500">
          Test outbound flows and deploy live agent.
        </p>
      </div>

      {/* Agent Cards Section */}
      <div className="space-y-3">
        {/* First Agent Card */}
        <div data-field="phoneNumber">
          <div className="flex items-center justify-between bg-[#F2F4F7] border border-[#EAECF0] rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <div className="w-[40px] h-[44px] bg-white rounded-full flex items-center justify-center">
                {agentConfig.gender === "female" ? (
                  <img
                    src="/female-avatar.svg"
                    alt="Mia"
                    className="w-full h-full"
                  />
                ) : (
                  <img
                    src="/man-avatar 1.svg"
                    alt="Mia"
                    className="w-full h-full"
                  />
                )}
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-900">
                  {getDisplayName(agentConfig.agentName)}
                </h4>
                {/* <p className="text-xs text-gray-500">{agentConfig.language}</p> */}
                <div className="flex  flex-col   mt-1">
                  <span className="text-xs text-[#667085]">
                    Your Abondoned Checkout agent
                  </span>
                  <span className="text-xs mt-1 font-medium text-[#667085]">
                    {selectedPhoneNumber
                      ? selectedPhoneNumber.phoneNumber
                      : "No number connected"}
                  </span>
                </div>
              </div>
            </div>
            {!hasNumbers || numbers.length === 0 ? (
              <button
                onClick={() => setShowTwilioModal(true)}
                className="px-4 py-2 text-sm bg-[#101828] text-white rounded  transition-colors font-medium leading-[24px] cursor-pointer"
              >
                Add New Number
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  value={selectedPhoneNumber?._id || ""}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    const number = numbers.find((n) => n._id === selectedId);
                    handleNumberSelect(number);
                  }}
                  className={`px-4 py-2 border rounded text-sm font-medium leading-[24px] focus:outline-none ${
                    hasPhoneError
                      ? "border-red-500 focus:ring-1 focus:ring-red-500"
                      : "border-[#D0D5DD] focus:ring-1 focus:ring-purple-500"
                  }`}
                >
                  <option value="">Select number</option>
                  {numbers.map((number) => (
                    <option key={number._id} value={number._id}>
                      {number.phoneNumber} ({number.type})
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setShowTwilioModal(true)}
                  className="px-4 py-2 text-sm bg-[#101828] text-white rounded  transition-colors font-medium leading-[24px] cursor-pointer"
                >
                  Add New Number
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Second Agent Card */}
        <div className="bg-[#F4F3FF] rounded-lg border border-[#9B8AFB] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-[44px] h-[44px] bg-[#F4F3FF] rounded-full flex items-center justify-center">
                <img
                  src="/female-avatar.svg"
                  alt="Agent"
                  className="w-full h-full"
                />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#101828]">Mia</h4>

                <div className="flex  flex-col   mt-1">
                  <span className="text-xs text-[#667085]">
                    Our Abondoned Checkout agent
                  </span>
                  <span className="text-xs mt-1 font-medium text-[#667085]">
                    English (US)
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowTestModal(true)}
              className="px-4 py-2 bg-white text-[#101828] rounded border border-[#D0D5DD]  transition-colors text-sm font-medium leading-[24px] cursor-pointer"
            >
              Test Agent
            </button>
          </div>
        </div>
      </div>

      {/* Phone selection moved into the top card; auto-select when only one */}

      {/* Connected Knowledge Base Section - Disabled for now */}
      {/* <div className="space-y-4 opacity-50 pointer-events-none">
        <h3 className="text-sm font-medium text-gray-900">
          Connected knowledge base
        </h3>
        <p className="text-xs text-gray-500">
          Choose a knowledge base from the Agent so that your agent can call
          from connected to respective text.
        </p>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-900">
              <span className="font-medium">Coming Soon...</span>
            </div>
            <button
              disabled
              className="px-3 py-1.5 bg-gray-100 border border-gray-300 text-gray-400 rounded-md cursor-not-allowed text-xs font-medium"
            >
              Create New
            </button>
          </div>
        </div>
      </div> */}

      {/* Policy Links Section */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-900">
              Refund policy
            </label>
            <input
              type="text"
              value={config.policyLinks?.refundPolicy || ""}
              onChange={(e) =>
                handleChange("policyLinks", {
                  ...config.policyLinks,
                  refundPolicy: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500 text-sm"
              placeholder="Enter link here"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-900">
              Cancellation policy
            </label>
            <input
              type="text"
              value={config.policyLinks?.cancellationPolicy || ""}
              onChange={(e) =>
                handleChange("policyLinks", {
                  ...config.policyLinks,
                  cancellationPolicy: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500 text-sm"
              placeholder="Enter link here"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-900">
              Shipping policy
            </label>
            <input
              type="text"
              value={config.policyLinks?.shippingPolicy || ""}
              onChange={(e) =>
                handleChange("policyLinks", {
                  ...config.policyLinks,
                  shippingPolicy: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500 text-sm"
              placeholder="Enter link here"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-900">
              Terms and conditions
            </label>
            <input
              type="text"
              value={config.policyLinks?.termsAndConditions || ""}
              onChange={(e) =>
                handleChange("policyLinks", {
                  ...config.policyLinks,
                  termsAndConditions: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500 text-sm"
              placeholder="Enter link here"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-900">
              Warranty
            </label>
            <input
              type="text"
              value={config.policyLinks?.warranty || ""}
              onChange={(e) =>
                handleChange("policyLinks", {
                  ...config.policyLinks,
                  warranty: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500 text-sm"
              placeholder="Enter link here"
            />
          </div>
        </div>
      </div>

      {/* Twilio Connect Modal */}
      <TwilioConnectionModal
        isOpen={showTwilioModal}
        onClose={() => setShowTwilioModal(false)}
        onConnect={handleTwilioConnect}
      />

      {/* Test Agent Modal - Rendered outside scrollable container */}
      <TestAgentModal
        isOpen={showTestModal}
        onClose={() => setShowTestModal(false)}
        testName={testName}
        setTestName={setTestName}
        testNumber={testNumber}
        setTestNumber={setTestNumber}
        testing={testing}
        onInitiateCall={initiateTestCall}
        testNameError={testNameError}
        testNumberError={testNumberError}
      />

      {/* Success Modal */}
      {showSuccessModal &&
        ReactDOM.createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white rounded-lg relative shadow-lg w-full max-w-[544px] p-8 text-center">
              <div
                className="absolute top-8 right-8 cursor-pointer"
                onClick={() => setShowSuccessModal(false)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M15 15L10 10M10 10L5 5M10 10L15 5M10 10L5 15"
                    stroke="#404968"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="mb-6 flex justify-center mt-4">
                <img
                  src="/Success.png"
                  alt="Success"
                  className="w-[164px] h-[164px]"
                />
              </div>
              <h2 className="text-2xl font-semibold text-[#020617] mb-2">
                Agent is calling you!
              </h2>
            </div>
          </div>,
          document.body
        )}

      {/* Error Modal */}
      {showErrorModal &&
        ReactDOM.createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white rounded-lg relative shadow-lg w-full max-w-[544px] p-8 text-center">
              <div
                className="absolute top-8 right-8 cursor-pointer"
                onClick={() => setShowErrorModal(false)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M15 15L10 10M10 10L5 5M10 10L15 5M10 10L5 15"
                    stroke="#404968"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="mb-6 flex justify-center mt-4">
                <svg
                  width="164"
                  height="165"
                  viewBox="0 0 164 165"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="82" cy="82.5" r="60" fill="#F04438" />
                  <circle cx="82" cy="82.5" r="50" fill="#FDA29B" />
                  <circle cx="82" cy="82.5" r="40" fill="#FECDC8" />
                  <path
                    d="M62 62L102 102M102 62L62 102"
                    stroke="white"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-semibold text-[#020617] mb-1">
                We couldn't make the call
              </h2>
              <p className="text-sm text-[#667085]">Please try again later.</p>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default LaunchTestStep;
