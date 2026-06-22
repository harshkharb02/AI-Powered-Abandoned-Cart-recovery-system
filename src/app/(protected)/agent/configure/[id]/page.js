"use client";

import { useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import DashboardLayout from "@/components/DashboardLayout";
import AgentWizard from "@/components/AgentWizard";

import useShopStore from "@/stores/shopStore";
import useWizardStore from "@/stores/wizardStore";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";

const AgentConfigurePage = () => {
  const router = useRouter();
  const params = useParams();
  const { data: session, status } = useSession();
  const { selectedShop } = useShopStore();
  const { resetWizard } = useWizardStore();
  const initialShopIdRef = useRef(selectedShop?._id || null);

  useEffect(() => {
    const currentId = selectedShop?._id || null;
    if (initialShopIdRef.current === null) {
      initialShopIdRef.current = currentId;
      return;
    }
    if (currentId !== initialShopIdRef.current) {
      router.push("/agent");
    }
  }, [selectedShop?._id, router]);

  // Cleanup wizard state when unmounting (navigating away from configure)
  useEffect(() => {
    return () => {
      // Reset wizard when component unmounts
      resetWizard();
    };
  }, [resetWizard]);

  // Fetch agent via React Query
  const {
    data: agent,
    isLoading: loading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["agent", params.id, selectedShop?._id],
    queryFn: async () => {
      const response = await axios.get(`/api/agents/${params.id}`);
      return response.data.data;
    },
    enabled: !!selectedShop && !!params.id,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });

  if (status === "loading" || loading) {
    return (
      <>
        <div className="p-4 sm:p-6 animate-pulse">
          {/* Top bar: title + live toggle */}
          <div className="flex items-center justify-between mb-6">
            <div className="h-6 sm:h-7 w-40 bg-gray-200 rounded" />
            <div className="h-6 w-16 bg-gray-200 rounded" />
          </div>

          {/* Body: left steps + right form */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Steps column */}
            <div className="lg:col-span-1 space-y-3">
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div key={i} className="h-10 bg-gray-200 rounded" />
              ))}
              <div className="mt-4 h-24 bg-gray-200 rounded" />
            </div>

            {/* Main form column */}
            <div className="lg:col-span-3">
              {/* Section title */}
              <div className="h-6 w-32 bg-gray-200 rounded mb-3" />
              <div className="h-4 w-64 bg-gray-200 rounded mb-6" />

              {/* Store Identity grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
                  <div className="h-10 bg-gray-200 rounded" />
                </div>
                <div>
                  <div className="h-4 w-20 bg-gray-200 rounded mb-2" />
                  <div className="h-10 bg-gray-200 rounded" />
                </div>
              </div>

              <div className="h-4 w-16 bg-gray-200 rounded mt-6 mb-2" />
              <div className="h-10 bg-gray-200 rounded" />

              <div className="my-6 h-[1px] bg-gray-200" />

              {/* Contact information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="h-4 w-28 bg-gray-200 rounded mb-2" />
                  <div className="h-10 bg-gray-200 rounded" />
                </div>
                <div>
                  <div className="h-4 w-28 bg-gray-200 rounded mb-2" />
                  <div className="h-10 bg-gray-200 rounded" />
                </div>
              </div>

              <div className="mt-6">
                <div className="h-4 w-32 bg-gray-200 rounded mb-2" />
                <div className="h-24 bg-gray-200 rounded" />
              </div>

              {/* Footer nav buttons */}
              <div className="flex items-center justify-end gap-3 mt-8">
                <div className="h-10 w-28 bg-gray-200 rounded" />
                <div className="h-10 w-28 bg-gray-200 rounded" />
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Error Loading Agent
            </h2>
            <p className="text-gray-600 mb-4">
              {String(error?.message || "Failed to fetch agent")}
            </p>
            <button
              onClick={() => router.push("/agent")}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Back to Agents
            </button>
          </div>
        </div>
      </>
    );
  }

  if (!selectedShop) {
    return (
      <>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No Shop Selected
            </h2>
            <p className="text-gray-600 mb-4">
              Please select a Shopify shop to configure agents.
            </p>
            <button
              onClick={() => router.push("/dashboard")}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col h-full">
        <AgentWizard
          agent={agent}
          selectedShop={selectedShop}
          onSave={() => refetch()}
          agentId={params.id}
        />
      </div>
    </>
  );
};

export default AgentConfigurePage;
