"use client";

import { useEffect, useState } from "react";

export default function ManageShopifyPage() {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const res = await fetch("/api/shopify/shops");
      if (res.ok) {
        const json = await res.json();
        setShops(Array.isArray(json.data) ? json.data : []);
      }
      setLoading(false);
    };
    load();
  }, []);

  // Deletion intentionally disabled for now; complex dependencies with agents
  const remove = async () => {};

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-4">Shopify Store</h1>
      {loading ? (
        <p>Loading…</p>
      ) : shops.length === 0 ? (
        <p className="text-sm text-gray-600">No connected stores.</p>
      ) : (
        <div className="border-[#EAECF0] p-6 rounded-2xl border bg-[#F9FAFB]">
          {shops.map((s) => (
            <div key={s._id} className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-lg font-semibold text-gray-900">
                    {s.shop}
                  </div>
                  <div className="text-xs text-gray-500">
                    Connected: {new Date(s.connectedAt).toLocaleString()}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-medium ${
                    s.webhooksRegistered
                      ? "bg-green-100 text-green-700 border border-green-700"
                      : "bg-yellow-100 text-yellow-700 border border-yellow-700"
                  }`}
                >
                  {s.webhooksRegistered
                    ? "Webhooks registered"
                    : "Webhooks pending"}
                </span>
              </div>
              {s.shopifyShopInfo && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="text-gray-500 text-xs mb-1">Store</div>
                    <div className="text-gray-900 font-medium">
                      {s.shopifyShopInfo.name}
                    </div>
                    <div className="text-gray-600">
                      {s.shopifyShopInfo.country_name}
                    </div>
                    <div className="text-gray-600">
                      Currency: {s.shopifyShopInfo.currency}
                    </div>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="text-gray-500 text-xs mb-1">Owner</div>
                    <div className="text-gray-900 font-medium">
                      {s.shopifyShopInfo.shop_owner}
                    </div>
                    <div className="text-gray-600">
                      {s.shopifyShopInfo.email}
                    </div>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="text-gray-500 text-xs mb-1">Plan</div>
                    <div className="text-gray-900 font-medium">
                      {s.shopifyShopInfo.plan_display_name}
                    </div>
                    <div className="text-gray-600">
                      Weight unit: {s.shopifyShopInfo.weight_unit}
                    </div>
                  </div>
                </div>
              )}
              {Array.isArray(s.registeredWebhooks) &&
                s.registeredWebhooks.length > 0 && (
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="text-gray-900 font-semibold mb-2">
                      Registered Webhooks
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {s.registeredWebhooks.map((w, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 text-xs rounded border border-gray-300 bg-gray-50"
                        >
                          {w.topic} - {w.status}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              <div className="text-xs text-gray-500">
                Deletion disabled for now; removing a connected store could stop
                the abandoned cart calling flow if used by a live agent.
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
