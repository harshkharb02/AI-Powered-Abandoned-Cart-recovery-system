"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import DashboardLayout from "@/components/DashboardLayout";
import Toggle from "@/components/ui/Toggle";
import AgentSelectionModal from "@/components/AgentSelectionModal";
import { FiPlus, FiSettings, FiPhone, FiUser } from "react-icons/fi";
import axios from "axios";
import useShopStore from "@/stores/shopStore";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { validateAllSteps } from "@/utils/validation";
import { useAgents } from "@/hooks/useAgents";

const AGENT_TYPE_LABELS = {
  "abandoned-cart": "Outbound",
  "customer-support": "Inbound",
};

const AGENT_TYPE_DESC = {
  "abandoned-cart":
    "Calls leads who have abandoned their cart as per your instructions.",
  "customer-support":
    "Supports customers with their queries and provides support to them.",
};

const AGENT_TYPE_COLOR = {
  "abandoned-cart": "bg-green-100 text-green-800",
  "customer-support": "bg-blue-100 text-blue-800",
  default: "bg-gray-100 text-gray-800",
};

const AGENT_STATUS_LABELS = {
  active: "Live",
  draft: "Draft",
  inactive: "Inactive",
};

const AGENT_STATUS_COLOR = {
  active: "bg-green-100 text-green-800",
  draft: "bg-yellow-100 text-yellow-800",
  inactive: "bg-gray-100 text-gray-800",
  default: "bg-gray-100 text-gray-800",
};

const AgentPage = () => {
  const router = useRouter();
  const { selectedShop, _hasHydrated } = useShopStore();
  const { data: session } = useSession();
  const [showAgentModal, setShowAgentModal] = useState(false);
  const queryClient = useQueryClient();

  // Get all agents for limit check (not filtered by shop)
  const { data: allAgents = [] } = useAgents();

  const {
    data: agents = [],
    isLoading: loading,
    error,
  } = useQuery({
    queryKey: ["agents", selectedShop?._id],
    queryFn: async () => {
      const response = await axios.get(
        `/api/agents?shopId=${selectedShop._id}`
      );
      return response.data.data;
    },
    enabled: !!selectedShop?._id,
    refetchOnMount: true,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const handleOpenAgentModal = () => {
    // Check limit: count ALL agents (draft, inactive, live) regardless of status
    const maxAgents = session?.user?.subscription?.limits?.maxAgents ?? 1;
    const currentAgentsCount = allAgents?.length || 0;

    // Don't allow creation if limit is reached (even if agents are draft/inactive)
    if (currentAgentsCount >= maxAgents) {
      toast.error(
        `Agent limit reached for your plan (${maxAgents}/${maxAgents}). You cannot create more agents. Upgrade your plan to add more agents.`
      );
      return;
    }
    setShowAgentModal(true);
  };

  const handleConfigure = (agentId) => {
    router.push(`/agent/configure/${agentId}`);
  };

  const toggleLiveMutation = useMutation({
    mutationFn: async ({ agentId, currentIsLive }) => {
      const newIsLive = !currentIsLive;
      await axios.put(`/api/agents/${agentId}`, {
        "testLaunch.isLive": newIsLive,
      });
      return { agentId, newIsLive };
    },
    onMutate: async ({ agentId, currentIsLive }) => {
      await queryClient.cancelQueries({
        queryKey: ["agents", selectedShop?._id],
      });
      const previous = queryClient.getQueryData(["agents", selectedShop?._id]);
      queryClient.setQueryData(["agents", selectedShop?._id], (old = []) =>
        old.map((a) =>
          a._id === agentId
            ? {
                ...a,
                testLaunch: { ...(a.testLaunch || {}), isLive: !currentIsLive },
              }
            : a
        )
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ["agents", selectedShop?._id],
          context.previous
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["agents", selectedShop?._id],
      });
    },
  });

  const getIssuesCount = (agent) => {
    try {
      const { isValid, stepErrors } = validateAllSteps(agent || {});
      if (isValid) return 0;
      let count = 0;
      Object.values(stepErrors || {}).forEach((errObj) => {
        if (errObj && typeof errObj === "object") {
          count += Object.keys(errObj).length;
        }
      });
      return count;
    } catch (_e) {
      return 0;
    }
  };

  const handleToggleLive = (agent) => {
    const currentIsLive = !!agent.testLaunch?.isLive;
    const issues = getIssuesCount(agent);
    if (!currentIsLive && issues > 0) {
      return; // do not allow enabling live when issues exist
    }
    toggleLiveMutation.mutate({ agentId: agent._id, currentIsLive });
  };

  const getAgentAvatar = (agent) => {
    // If agentPersona exists and has a voiceName, show avatar image, else initials
    if (
      agent.agentPersona &&
      agent.agentPersona.voiceName &&
      agent.agentPersona.voiceName.includes("female")
    ) {
      // Use a placeholder female avatar
      return (
        <img
          src="/avatar-female.png"
          alt={agent.agentPersona.agentName || agent.name}
          className="w-12 h-12 rounded-full object-cover"
        />
      );
    }
    if (
      agent.agentPersona &&
      agent.agentPersona.voiceName &&
      agent.agentPersona.voiceName.includes("male")
    ) {
      // Use a placeholder male avatar
      return (
        <img
          src="/avatar-male.png"
          alt={agent.agentPersona.agentName || agent.name}
          className="w-12 h-12 rounded-full object-cover"
        />
      );
    }
    // Fallback: initials
    const initials = (agent.agentPersona?.agentName || agent.name || "")
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    return (
      <div className="w-12 h-12 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-white font-semibold text-sm">
        {initials}
      </div>
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "inactive":
        return "bg-gray-100 text-gray-800";
      case "draft":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "abandoned-cart":
        return "bg-green-100 text-green-800";
      case "customer-support":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (!_hasHydrated || loading) {
    return (
      <>
        <div className="flex flex-col h-full">
          {/* Fixed Header */}
          <div className="flex-shrink-0 p-6 pb-0">
            <div className="flex w-full justify-between items-center border-b border-[#EAECF0] pb-6 mb-4">
              <div>
                <h1 className="text-2xl font-semibold text-[#000000]">
                  Agents
                </h1>
              </div>
              <button
                disabled
                className="bg-[#101828]/60 text-white leading-6  px-4 py-2.5 rounded-[6px] flex items-center gap-2 cursor-not-allowed"
              >
                <span className="text-sm font-semibold">Add a new agent</span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4.5 9H9M9 9H13.5M9 9V13.5M9 9V4.5"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Skeleton Content */}
          <div className="flex-1 overflow-y-auto p-6 pt-0 pb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="border border-[#D0D5DD] rounded-lg bg-white flex flex-col min-h-[188px]"
                >
                  {/* Header mimic */}
                  <div className="flex p-4 gap-4 overflow-hidden">
                    <div className="flex flex-col items-center flex-shrink-0">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full bg-gray-200" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="h-4 sm:h-5 bg-gray-200 rounded w-2/3" />
                      <div className="h-3 bg-gray-200 rounded w-5/6" />
                      <div className="h-3 bg-gray-200 rounded w-3/4" />
                      <div className="h-4 bg-gray-200 rounded w-1/2" />
                    </div>
                  </div>
                  {/* Footer mimic */}
                  <div className="mt-auto border-t border-[#EAECF0] p-4 flex items-center justify-between">
                    <div className="h-5 w-20 bg-gray-200 rounded" />
                    <div className="h-8 w-24 bg-gray-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  if (!selectedShop) {
    return (
      <>
        <div className="flex flex-col h-full">
          {/* Fixed Header */}
          <div className="flex-shrink-0 p-6 pb-0">
            <div className="flex w-full justify-between items-center border-b border-[#EAECF0] pb-6 mb-4">
              <h1 className="text-2xl font-semibold text-[#000000]">Agents</h1>
              <button
                onClick={handleOpenAgentModal}
                className="bg-[#101828] text-white px-4 leading-6 spacing py-2 cursor-pointer rounded-md flex items-center gap-2"
              >
                <span className="text-sm">Add a new agent</span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4.5 9H9M9 9H13.5M9 9V13.5M9 9V4.5"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 pt-0 pb-8">
            <div className="flex flex-col gap-4 items-center justify-center w-full mt-30">
              <img
                src="/dropbox.svg"
                alt="agent"
                className="w-[160px] h-[160px]"
              />
              <h2 className="text-2xl font-semibold text-[#000000]">
                No Shop Selected
              </h2>
              <p className="text-gray-600 text-center">
                Please select a Shopify shop to view and manage agents.
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col h-full">
        {/* Fixed Header */}
        <div className="flex-shrink-0 p-6 pb-0">
          <div className="flex w-full justify-between items-center border-b border-[#EAECF0] pb-6 mb-4">
            <div>
              <h1 className="text-2xl font-semibold text-[#000000]">Agents</h1>
            </div>
            <button
              onClick={handleOpenAgentModal}
              className="bg-[#101828] text-white leading-6  px-4 py-2.5 cursor-pointer rounded-[6px] flex items-center gap-2"
            >
              <span className="text-sm font-semibold">Add a new agent</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4.5 9H9M9 9H13.5M9 9V13.5M9 9V4.5"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 pt-0 pb-8">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          {agents.length === 0 ? (
            <div className="flex flex-col gap-4 items-center justify-center w-full mt-30">
              <img
                src="/dropbox.svg"
                alt="agent"
                className="w-[160px] h-[160px]"
              />
              <h2 className="text-2xl font-semibold text-[#000000]">
                No agents Available
              </h2>
              <p className="text-gray-600 text-center">
                No agents have been created for this shop yet.
              </p>
              <button
                onClick={handleOpenAgentModal}
                className="border w-fit font-medium border-[#D0D5DD] cursor-pointer bg-white text-[#101828] px-4 py-2 rounded-md flex items-center gap-2"
              >
                <span>Add a new agent</span>
                <FiPlus className="w-4 h-4 font-bold" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {agents.map((agent) => (
                <div
                  key={agent._id}
                  className={`border rounded-lg   hover:shadow-md transition-shadow flex flex-col h-fit ${
                    agent.testLaunch?.isLive
                      ? "bg-[#F4F3FF] border-[#BDB4FE]"
                      : "bg-[#F2F4F7] border-[#D0D5DD]"
                  }`}
                >
                  {/* Agent Header */}
                  <div className="flex p-4 gap-4  overflow-hidden">
                    {/* Left side - Avatar and Type */}
                    <div className="flex flex-col items-center  flex-shrink-0">
                      {/* Avatar Circle */}
                      <div className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full bg-white flex items-center justify-center relative">
                        <img
                          src="/man-avatar 1.svg"
                          alt="Agent Avatar"
                          className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 object-cover rounded-full"
                        />

                        <div className="absolute -bottom-3 px-1.5 sm:px-2 md:px-2.5  rounded-full bg-white">
                          <span
                            className={`text-xs font-semibold whitespace-nowrap ${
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
                      </div>
                    </div>

                    {/* Right side - Agent Name and Description */}
                    <div className=" min-w-0">
                      <h3 className="text-sm sm:text-base md:text-lg font-semibold text-black mb-1 truncate whitespace-nowrap">
                        {agent.name?.length > 40
                          ? agent.name.slice(0, 40) + "..."
                          : agent.name}
                      </h3>
                      <p className="text-xs text-[#667085] leading-3 sm:leading-4 mb-2 sm:mb-3 line-clamp-2 sm:line-clamp-3 break-words">
                        {agent.type === "abandoned-cart"
                          ? "Calls leads who has abandoned their cart as per your instructions."
                          : "Supports customer with their queries and provide support to them."}
                      </p>

                      {/* Phone and Language Details */}
                      <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                        <span className="text-xs font-semibold text-[#1D2939] truncate">
                          {agent.testLaunch?.connectedPhoneNumbers?.length > 0
                            ? agent.testLaunch.connectedPhoneNumbers[0]
                                ?.phoneNumber || "No Number connected"
                            : "No Number connected"}
                        </span>
                        <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-[#D0D5DD] rounded-full flex-shrink-0"></div>
                        <span className="text-xs font-semibold text-[#1D2939] truncate">
                          {agent.agentPersona.language}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Live Toggle, Issues, and Configure Button - All in One Row */}
                  <div className="flex p-4 items-center justify-between gap-1 sm:gap-2 border-t border-[#EAECF0]  bg-white  rounded-b-lg  overflow-hidden">
                    {/* Left side - Live Toggle */}
                    <div className="flex items-center gap-2">
                      <Toggle
                        label="Live"
                        checked={!!agent.testLaunch?.isLive}
                        onChange={() => handleToggleLive(agent)}
                        disabled={
                          !agent.testLaunch?.isLive && getIssuesCount(agent) > 0
                        }
                      />
                    </div>

                    {/* Middle - Issues (only show if live) */}
                    <div className="flex-1 flex justify-start">
                      {!agent.testLaunch?.isLive &&
                        getIssuesCount(agent) > 0 && (
                          <span className="text-xs font-semibold text-[#F04438]">
                            {getIssuesCount(agent)}{" "}
                            {getIssuesCount(agent) === 1 ? "issue" : "issues"}
                          </span>
                        )}
                    </div>

                    {/* Right side - Configure Button */}
                    <button
                      onClick={() => handleConfigure(agent._id)}
                      className="bg-white cursor-pointer border border-[#D0D5DD] text-[#101828] px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 rounded hover:bg-gray-50 transition-colors flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
                    >
                      {/* <FiSettings className="w-3 h-3 sm:w-4 sm:h-4" /> */}
                      <span className="inline">Configure</span>
                    </button>
                  </div>
                </div>
              ))}

              {/* Build Your Agent Card */}
              <div className="bg-[#F9FAFB] border-2 border-dashed border-[#D0D5DD] rounded-lg p-6 hover:border-purple-400 transition-colors ">
                <div className="flex items-center justify-center">
                  <div className=" flex items-center justify-center relative">
                    {/* Larger star */}
                    <svg
                      width="37"
                      height="36"
                      viewBox="0 0 37 36"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M12.332 22.5C19.6441 22.5 22.832 19.4235 22.832 12C22.832 19.4235 25.9976 22.5 33.332 22.5C25.9976 22.5 22.832 25.6656 22.832 33C22.832 25.6656 19.6441 22.5 12.332 22.5Z"
                        stroke="#98A2B3"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M3.33203 9.75C8.03267 9.75 10.082 7.77229 10.082 3C10.082 7.77229 12.1171 9.75 16.832 9.75C12.1171 9.75 10.082 11.785 10.082 16.5C10.082 11.785 8.03267 9.75 3.33203 9.75Z"
                        stroke="#98A2B3"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </div>
                <h3 className="font-semibold text-black text-center text-[20px]">
                  Build your agent
                </h3>
                <p className="text-xs text-[#667085] text-center mb-4 tracking-tight">
                  Customize an agent from scratch, just the way you like it.
                </p>
                <button
                  onClick={handleOpenAgentModal}
                  className="w-fit m-auto cursor-pointer  bg-white border border-[#D0D5DD] text-[#101828] px-4 py-2 rounded hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 text-sm font-semibold"
                >
                  {/* <FiSettings className="w-4 h-4" /> */}
                  Configure
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <AgentSelectionModal
        isOpen={showAgentModal}
        onClose={() => setShowAgentModal(false)}
        onCreated={async () => {
          // Make sure list refreshes when returning from configuration
          await queryClient.invalidateQueries({
            queryKey: ["agents", selectedShop?._id],
          });
        }}
      />
    </>
  );
};

export default AgentPage;
