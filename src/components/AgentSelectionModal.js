"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useAgents } from "@/hooks/useAgents";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { FiX } from "react-icons/fi";
import axios from "axios";
import useShopStore from "@/stores/shopStore";

// Placeholder avatar for agent cards (use local asset for consistency)
const AgentAvatar = () => (
  <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border border-gray-300">
    <img
      src="/man-avatar 1.svg"
      alt="Agent Avatar"
      className="w-full h-full object-cover"
    />
  </div>
);

const categories = [
  { id: "all", label: "All" },
  { id: "ecommerce", label: "Ecommerce" },
  { id: "fintech", label: "Fintech" },
  { id: "banking", label: "Banking" },
];

const AgentSelectionModal = ({ isOpen, onClose, onCreated }) => {
  const router = useRouter();
  const { selectedShop } = useShopStore();
  const { data: session } = useSession();
  const { data: agents = [] } = useAgents();
  const [selectedAgentId, setSelectedAgentId] = useState(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [defaultAgents, setDefaultAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch default agents from backend
  useEffect(() => {
    if (isOpen) {
      setSelectedAgentId(null); // Reset selection when modal opens
      fetchDefaultAgents();
    }
  }, [isOpen]);

  const fetchDefaultAgents = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get("/api/agents/default");
      if (response.data.success) {
        setDefaultAgents(response.data.data);
      } else {
        setError("Failed to fetch agents");
      }
    } catch (error) {
      console.error("Error fetching default agents:", error);
      setError("Failed to fetch agents");
    } finally {
      setLoading(false);
    }
  };

  // Filter agents by category
  const isComingSoon =
    activeCategory === "fintech" || activeCategory === "banking";
  const filteredAgents =
    activeCategory === "all" || activeCategory === "ecommerce"
      ? defaultAgents
      : defaultAgents.filter(
          (a) => a.category?.toLowerCase() === activeCategory
        );

  const handleAgentSelect = (agentId) => {
    setSelectedAgentId(agentId);
  };

  const handleContinue = async () => {
    if (selectedAgentId) {
      if (!selectedShop) {
        setError("Please select a shop before creating an agent");
        return;
      }

      // Check limit: count ALL agents (draft, inactive, live) regardless of status
      const maxAgents = session?.user?.subscription?.limits?.maxAgents ?? 1;
      const currentAgentsCount = agents?.length || 0;

      // Don't allow creation if limit is reached (even if agents are draft/inactive)
      if (currentAgentsCount >= maxAgents) {
        toast.error(
          `Agent limit reached for your plan (${maxAgents}/${maxAgents}). You cannot create more agents. Upgrade your plan to add more agents.`
        );
        return;
      }

      try {
        setLoading(true);
        // Create agent from template with selected shop
        const response = await axios.post("/api/agents/create-from-template", {
          assistantId: selectedAgentId,
          shopifyShopId: selectedShop._id,
        });

        if (response.data.success) {
          const createdAgent = response.data.data;

          // Notify parent so it can refresh data
          if (onCreated) {
            try {
              await onCreated(createdAgent);
            } catch (e) {
              // no-op
            }
          }

          // Redirect to configuration page with the created agent ID
          router.push(`/agent/configure/${createdAgent._id}`);
        } else {
          setError("Failed to create agent");
        }
      } catch (error) {
        console.error("Error creating agent from template:", error);
        setError("Failed to create agent");
      } finally {
        setLoading(false);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-5">
      {/* Blur background */}
      <div className="absolute inset-0 bg-black/50 transition-all" />
      {/* Modal */}
      <div
        className="relative bg-white rounded-lg shadow-2xl flex flex-col w-full max-w-5xl overflow-hidden"
        style={{
          height: "80vh",
          maxHeight: "80vh",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-6 border-b border-[#F2F4F7] flex-shrink-0">
          <h2 className="text-xl sm:text-2xl font-semibold text-black">
            Choose an Agent
          </h2>
          <button
            onClick={onClose}
            className="text-[#404968] hover:text-gray-600 transition-colors p-1"
          >
            <FiX className="w-4 h-4 sm:w-5 sm:h-5 cursor-pointer" />
          </button>
        </div>
        {/* Tabs */}
        <div className="px-4 sm:px-6 pt-4 sm:pt-6 flex-shrink-0">
          <div className="flex gap-1 p-1 cursor-pointer rounded-lg border border-[#EAECF0] bg-[#F2F4F7] w-fit h-10">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`rounded-md text-xs sm:text-sm font-semibold transition-colors px-2 sm:px-3 py-2 whitespace-nowrap flex items-center justify-center ${
                  activeCategory === cat.id
                    ? "bg-[#101828] text-white shadow-sm"
                    : "bg-transparent text-[#020617] hover:bg-white/50"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
        {/* Error Message */}
        {error && (
          <div className="px-4 sm:px-6 md:px-8 pt-4 flex-shrink-0">
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-sm">
              {error}
            </div>
          </div>
        )}
        {/* Agent Cards */}
        <div className="px-4  py-4  flex-1 min-h-0 overflow-y-auto">
          {isComingSoon ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="text-5xl mb-2">⏳</div>
                <p className="text-sm font-semibold text-[#101828]">
                  Coming soon
                </p>
                <p className="text-xs text-[#475467] mt-1">
                  This category will be available shortly.
                </p>
              </div>
            </div>
          ) : loading && defaultAgents.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#5B3DF6]"></div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ">
                {filteredAgents.map((agent, index) => (
                  <div
                    key={agent.assistantId}
                    onClick={() => handleAgentSelect(agent.assistantId)}
                    className={`relative group border rounded-lg p-2 sm:p-3 md:p-4  transition-all flex flex-col h-full overflow-hidden w-full
                      ${
                        selectedAgentId === agent.assistantId
                          ? "border-[#EAECF0] bg-[#F4F3FF]"
                          : "border-[#EAECF0] bg-[#F9FAFB] hover:border-[#5B3DF6] hover:shadow-sm"
                      }
                    `}
                  >
                    {/* Avatar and Type Section */}
                    <div className="flex items-center justify-between mb-3 sm:mb-4 overflow-hidden">
                      <div className="flex items-center justify-between gap-1 sm:gap-2 md:gap-4 flex-1 min-w-0">
                        <div className="w-6 h-6 sm:w-8 sm:h-8 md:w-11 md:h-11 rounded-full bg-white flex items-center justify-center overflow-hidden  flex-shrink-0">
                          <img
                            src="/man-avatar 1.svg"
                            alt="Agent Avatar"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex flex-col items-end gap-1 sm:gap-2 flex-shrink-0 min-w-0 max-w-[80px] xs:max-w-[100px] sm:max-w-[120px] md:max-w-[140px]">
                          <div className="bg-white rounded-full px-2.5 py-1">
                            <span
                              className={`text-xs leading-[8px]  font-semibold whitespace-nowrap ${
                                agent.type === "abandoned-cart"
                                  ? "text-[#039855]"
                                  : "text-[#1570EF]"
                              }`}
                            >
                              {agent.type === "abandoned-cart"
                                ? "Outbound"
                                : "Inbound"}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-[#475467] text-right break-words w-full overflow-hidden ">
                            <span className="block truncate">
                              {/* {agent.languages?.includes("Hindi")
                                ? agent.languages 
                                : (agent.languages || "English(US)") +
                                  " / Hindi"} */}
                              English (US)
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Name and Description */}
                    <div className="mb-2 sm:mb-3 md:mb-4 flex-grow min-h-0">
                      <h3 className="text-sm sm:text-base md:text-lg font-semibold text-black  line-clamp-2 break-words">
                        {agent.name}
                      </h3>
                      <p className="text-xs text-[#475467] leading-3 sm:leading-4 md:leading-[18px] line-clamp-2 sm:line-clamp-3 break-words">
                        {agent.description}
                      </p>
                    </div>

                    {/* Button - positioned at bottom */}
                    <div className="flex items-center mt-auto">
                      {index === 0 && agent.type === "abandoned-cart" ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAgentSelect(agent.assistantId);
                          }}
                          className={`flex w-fit items-center cursor-pointer justify-center gap-1 sm:gap-2 text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 sm:py-2.5 rounded  transition-colors ${
                            selectedAgentId === agent.assistantId
                              ? "bg-[#6938EF] text-white hover:bg-[#5a2dd4]"
                              : "bg-white text-[#101828] border border-[#EAECF0] hover:bg-gray-50"
                          }`}
                        >
                          <span className="whitespace-nowrap">
                            {selectedAgentId === agent.assistantId
                              ? "Selected"
                              : "Select"}
                          </span>
                          {selectedAgentId === agent.assistantId && (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 16 16"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M4 8.00033L6.82843 10.8288L12.4847 5.17188"
                                stroke="white"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </button>
                      ) : (
                        <div className="flex items-center cursor-not-allowed   border border-[#EAECF0] w-fit  justify-center gap-1 sm:gap-2 bg-gray-100 text-gray-500 text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 sm:py-2.5 rounded ">
                          <span className="whitespace-nowrap">Coming soon</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* White space for future cards */}
            </div>
          )}
        </div>
        {/* Footer */}
        <div className="flex justify-end px-4 sm:px-6 py-3 sm:py-4 border-t border-[#F2F4F7] bg-[#F2F4F7] flex-shrink-0 rounded-b-lg">
          <button
            className={`bg-[#101828] text-white px-4  py-2 rounded leading-[24px] font-semibold text-sm  transition-all duration-200 flex items-center gap-1 sm:gap-2 ${
              selectedAgentId && !loading && !isComingSoon
                ? "hover:bg-[#1a1f2e] cursor-pointer shadow-sm"
                : "opacity-60 cursor-not-allowed"
            }`}
            disabled={!selectedAgentId || loading || isComingSoon}
            onClick={handleContinue}
          >
            <span>{loading ? "Creating..." : "Continue"}</span>
            {!loading && (
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M3.75 9H14.25M14.25 9L9.75 4.5M14.25 9L9.75 13.5"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AgentSelectionModal;
