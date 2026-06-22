"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const SkeletonCard = () => (
  <div className="bg-[#F9FAFB] border-[#EAECF0] border p-4 rounded-2xl animate-pulse">
    <div className="h-4 bg-gray-300 rounded w-24 mb-2"></div>
    <div className="h-5 bg-gray-300 rounded w-32"></div>
  </div>
);

const SkeletonHeader = () => (
  <div className="flex items-center justify-between p-6 border-b border-[#EAECF0] min-h-[120px]">
    <div className="flex-1">
      <div className="h-7 bg-gray-300 rounded w-64 mb-3 animate-pulse"></div>
      <div className="h-4 bg-gray-300 rounded w-48 mb-2 animate-pulse"></div>
      <div className="h-4 bg-gray-300 rounded w-40 animate-pulse"></div>
    </div>
    <div className="h-6 w-6 bg-gray-300 rounded animate-pulse"></div>
  </div>
);

const SkeletonNavigation = () => (
  <div className="p-4 border-b border-gray-200">
    <div className="flex space-x-1">
      {[...Array(3)].map((_, i) => (
        <div
          key={i}
          className="h-9 w-24 bg-gray-300 rounded-lg animate-pulse"
        ></div>
      ))}
    </div>
  </div>
);

const SkeletonLoader = () => (
  <div className="space-y-6">
    {/* Call Insights Skeleton */}
    <div>
      <div className="h-5 bg-gray-300 rounded w-24 mb-3 animate-pulse"></div>
      <div className="grid grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>

    {/* Additional Details Skeleton */}
    <div>
      <div className="h-5 bg-gray-300 rounded w-32 mb-3 animate-pulse"></div>
      <div className="grid grid-cols-1 gap-4">
        <SkeletonCard />
      </div>
    </div>

    {/* Tabs Skeleton */}
    <div>
      <div className="bg-[#F2F4F7] border border-[#D0D5DD] p-1 rounded-lg w-fit mx-auto animate-pulse">
        <div className="flex space-x-1">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-9 w-32 bg-gray-300 rounded-lg"></div>
          ))}
        </div>
      </div>
      <div className="mt-4 bg-[#F9FAFB] border-[#EAECF0] border p-6 rounded-2xl animate-pulse">
        <div className="space-y-3">
          <div className="h-4 bg-gray-300 rounded w-full"></div>
          <div className="h-4 bg-gray-300 rounded w-5/6"></div>
          <div className="h-4 bg-gray-300 rounded w-4/6"></div>
        </div>
      </div>
    </div>
  </div>
);

const CallDetailsModal = ({
  selectedOrder,
  callDetails,
  loadingCallDetails,
  selectedCallIndex,
  setSelectedCallIndex,
  onClose,
  formatDate,
  formatDuration,
  getCallStatusColor,
  formatCallStatus,
  renderTabContent,
  activeTab,
  setActiveTab,
}) => {
  return (
    <AnimatePresence mode="wait">
      {selectedOrder && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          style={{
            background:
              "linear-gradient(270deg, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.15) 100%)",
          }}
          className="fixed inset-0 z-50  overflow-hidden "
          onClick={onClose}
        >
          <motion.div
            key="modal-panel"
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              height: "calc(100vh - 24px)",
            }}
            className="absolute right-0 top-0  w-1/2 m-3 bg-white rounded-lg shadow-2xl"
          >
            <div className="h-full flex flex-col">
              {/* Header */}
              {loadingCallDetails ? (
                <SkeletonHeader />
              ) : (
                <div className="flex items-center justify-between p-6 border-b border-[#EAECF0] min-h-[120px]">
                  <div>
                    <h2 className="text-xl font-semibold text-[#101828]">
                      {callDetails && callDetails[selectedCallIndex] ? (
                        <>
                          Call #{selectedCallIndex + 1} -{" "}
                          {formatDate(callDetails[selectedCallIndex].createdAt)}
                        </>
                      ) : (
                        "Call Details"
                      )}
                    </h2>
                    {callDetails && callDetails[selectedCallIndex] && (
                      <>
                        <p className="text-sm text-[#667085] mt-2">
                          Customer:{" "}
                          {callDetails[selectedCallIndex].customerNumber}
                        </p>
                        <p className="text-sm text-[#667085] mt-1">
                          Duration:{" "}
                          {formatDuration(
                            callDetails[selectedCallIndex].duration
                          )}
                        </p>
                      </>
                    )}
                  </div>
                  <button
                    onClick={onClose}
                    className="text-[#020617] cursor-pointer py-[10.5px] px-4 border border-[#E2E8F0] rounded-md transition-colors"
                  >
                    Close
                  </button>
                </div>
              )}

              {/* Call Navigation */}
              {loadingCallDetails ? (
                <SkeletonNavigation />
              ) : (
                callDetails &&
                callDetails.length > 1 && (
                  <div className="p-4 border-b border-gray-200">
                    <div className="bg-[#F2F4F7] border border-[#D0D5DD] p-1 rounded-lg w-fit">
                      <div className="flex space-x-1">
                        {callDetails.map((call, index) => (
                          <button
                            key={call.id}
                            onClick={() => setSelectedCallIndex(index)}
                            className={`px-4 py-2 text-sm font-medium cursor-pointer rounded-lg transition-all duration-200 ${
                              selectedCallIndex === index
                                ? "bg-[#020617] text-white shadow-sm"
                                : "text-[#020617] hover:bg-white/50"
                            }`}
                          >
                            Call #{index + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              )}

              {/* Call Details */}
              <div className="flex-1 overflow-y-auto p-6">
                {loadingCallDetails ? (
                  <SkeletonLoader />
                ) : callDetails && callDetails[selectedCallIndex] ? (
                  <div className="space-y-6">
                    {/* Call Insights */}
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-3">
                        Call Insights
                      </h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-[#F9FAFB] border-[#EAECF0] border p-4 rounded-2xl">
                          <div className="text-sm text-[#667085] font-medium">
                            Call Status
                          </div>
                          <div className="mt-1">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getCallStatusColor(
                                callDetails[selectedCallIndex].callStatus
                              )}`}
                            >
                              {formatCallStatus(
                                callDetails[selectedCallIndex].callStatus
                              )}
                            </span>
                          </div>
                        </div>
                        <div className="bg-[#F9FAFB] border-[#EAECF0] border p-4 rounded-2xl">
                          <div className="text-sm text-[#667085] font-medium">
                            Customer Name
                          </div>
                          <div className="text-sm font-medium text-[#101828]">
                            {callDetails[selectedCallIndex].callAnalysis
                              ?.structuredData?.customerName || "N/A"}
                          </div>
                        </div>
                        <div className="bg-[#F9FAFB] border-[#EAECF0] border p-4 rounded-2xl">
                          <div className="text-sm text-[#667085] font-medium">
                            Call Outcome
                          </div>
                          <div className="text-sm font-medium text-[#101828]">
                            {callDetails[selectedCallIndex].callOutcome
                              ?.replace(/_/g, " ")
                              .replace(/\b\w/g, (l) => l.toUpperCase()) ||
                              "N/A"}
                          </div>
                        </div>
                        <div className="bg-[#F9FAFB] border-[#EAECF0] border p-4 rounded-2xl">
                          <div className="text-sm text-[#667085] font-medium">
                            Final Action
                          </div>
                          <div className="text-sm font-medium text-[#101828]">
                            {callDetails[selectedCallIndex].finalAction
                              ?.replace(/_/g, " ")
                              .replace(/\b\w/g, (l) => l.toUpperCase()) ||
                              "N/A"}
                          </div>
                        </div>
                        <div className="bg-[#F9FAFB] border-[#EAECF0] border p-4 rounded-2xl">
                          <div className="text-sm text-[#667085] font-medium">
                            Ended Reason
                          </div>
                          <div className="text-sm font-medium text-[#101828]">
                            {callDetails[selectedCallIndex].endedReason
                              ?.replace(/_/g, " ")
                              .replace(/\b\w/g, (l) => l.toUpperCase()) ||
                              "N/A"}
                          </div>
                        </div>
                        <div className="bg-[#F9FAFB] border-[#EAECF0] border p-4 rounded-2xl">
                          <div className="text-sm text-[#667085] font-medium">
                            Next Call Time
                          </div>
                          <div className="text-sm font-medium text-[#101828]">
                            {callDetails[selectedCallIndex].nextCallTime
                              ? formatDate(
                                  callDetails[selectedCallIndex].nextCallTime
                                )
                              : "Not Scheduled"}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Additional Details */}
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-3">
                        Additional Details
                      </h3>
                      <div className="grid grid-cols-1 gap-4">
                        <div className="bg-[#F9FAFB] border-[#EAECF0] border p-4 rounded-2xl">
                          <div className="text-sm text-[#667085] font-medium">
                            Purchase Completed
                          </div>
                          <div
                            className={`text-sm font-medium ${
                              callDetails[selectedCallIndex].callAnalysis
                                ?.structuredData?.purchaseCompleted
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            {callDetails[selectedCallIndex].callAnalysis
                              ?.structuredData?.purchaseCompleted
                              ? "Yes"
                              : "No"}
                          </div>
                        </div>
                      </div>

                      {/* Additional structured data if available */}
                      {callDetails[selectedCallIndex].callAnalysis
                        ?.structuredData?.additionalNotes && (
                        <div className="mt-4">
                          <div className="bg-[#F9FAFB] border-[#EAECF0] border p-4 rounded-2xl">
                            <div className="text-sm text-[#667085] font-medium mb-2">
                              Additional Notes
                            </div>
                            <div className="text-sm text-[#101828]">
                              {
                                callDetails[selectedCallIndex].callAnalysis
                                  .structuredData.additionalNotes
                              }
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Content Tabs */}
                    <div>
                      <div className="bg-[#F2F4F7] cursor-pointer border mx-auto border-[#D0D5DD] p-1 rounded-lg w-fit">
                        <div className="flex space-x-1">
                          {[
                            { key: "summary", label: "Summary" },
                            { key: "transcript", label: "Transcript" },
                            { key: "recording", label: "Call Recording" },
                          ].map((tab) => (
                            <button
                              key={tab.key}
                              onClick={() => setActiveTab(tab.key)}
                              className={`px-3 py-2 text-sm font-medium cursor-pointer rounded-lg transition-all duration-200 ${
                                activeTab === tab.key
                                  ? "bg-[#020617] text-white"
                                  : "text-[#020617] hover:bg-white/50"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="mt-4">{renderTabContent()}</div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                      <p className="text-gray-500">No call details available</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CallDetailsModal;
