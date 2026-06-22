"use client";

import { useEffect, useState } from "react";

export default function ManageTwilioPage() {
  const [numbers, setNumbers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const res = await fetch("/api/twilio/numbers");
      if (res.ok) {
        const json = await res.json();
        setNumbers(Array.isArray(json.numbers) ? json.numbers : []);
      }
      setLoading(false);
    };
    load();
  }, []);

  return (
    <div className="p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-gray-900">
            Twilio Numbers
          </h1>
          <p className="text-sm text-gray-600">
            Manage connected phone numbers, monitor usage, and review their
            connection status.
          </p>
        </div>

        {loading ? (
          <div className="border border-[#EAECF0] rounded-2xl bg-[#F9FAFB] p-6">
            <p className="text-sm text-gray-600">Loading…</p>
          </div>
        ) : numbers.length === 0 ? (
          <div className="border border-dashed border-[#C7D2FE] rounded-2xl bg-white p-6 text-center space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">
              No numbers connected
            </h2>
            <p className="text-sm text-gray-600">
              Connect a Twilio number from the integrations page to start making
              calls with your agents.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {numbers.map((n) => {
              const isActive = n.isActive;
              const statusBadgeClasses = isActive
                ? "bg-green-100 text-green-700 border border-green-700"
                : "bg-gray-100 text-gray-600 border border-gray-300";

              return (
                <div
                  key={n.phoneNumber}
                  className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB] space-y-5"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="text-lg font-semibold text-gray-900">
                        {n.phoneNumber}
                      </div>
                      <div className="text-xs text-gray-500">
                        Connected:{" "}
                        {n.assignedAt
                          ? new Date(n.assignedAt).toLocaleString()
                          : "Not available"}{" "}
                        · Type: {n.type || "N/A"}
                      </div>
                    </div>
                    <div className="flex flex-col items-start sm:items-end gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${statusBadgeClasses}`}
                      >
                        {isActive ? "Active" : "Inactive"}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700 border border-blue-700">
                        Calls {n.callsUsed ?? 0}/{n.maxCalls ?? "∞"}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                      <div className="text-gray-500 text-xs mb-1">Twilio SID</div>
                      <div className="text-gray-900 font-medium break-all">
                        {n.sid || "—"}
                      </div>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                      <div className="text-gray-500 text-xs mb-1">
                        VAPI Status
                      </div>
                      <div className="text-gray-900 font-medium">
                        {n.vapiStatus || "Pending"}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        ID: {n.vapiNumberId || "—"}
                      </div>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                      <div className="text-gray-500 text-xs mb-1">
                        Security
                      </div>
                      <div className="text-gray-900 font-medium">
                        Token stored securely
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Managed by Skiddly
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-gray-500">
                    Deletion disabled for now; removing a number could stop the
                    abandoned cart calling flow if used by a live agent.
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
