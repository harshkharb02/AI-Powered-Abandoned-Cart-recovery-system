"use client";

import { useState, useRef, useEffect } from "react";
import {
  FiChevronDown,
  FiChevronUp,
  FiSearch,
  FiPlus,
  FiCheck,
} from "react-icons/fi";
import useShopStore from "@/stores/shopStore";
import { useShops, useShopConnection } from "@/hooks/useShops";
import ShopifyConnectModal from "./ShopifyConnectModal";

const ShopSwitcher = ({ isCollapsed }) => {
  const { selectedShop, setSelectedShop, _hasHydrated } = useShopStore();
  const { data: shops = [], isLoading: loading, hasCachedData } = useShops();
  const { updateShopsAfterConnection } = useShopConnection();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showConnectModal, setShowConnectModal] = useState(false);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Auto-select first shop if no shop is selected and shops are available
  useEffect(() => {
    if (_hasHydrated && shops && shops.length > 0) {
      if (!selectedShop) {
        setSelectedShop(shops[0]);
      } else {
        const shopExists = shops.some(
          (shop) => shop.shop === selectedShop.shop
        );
        if (!shopExists) {
          setSelectedShop(shops[0]);
        }
      }
    } else if (_hasHydrated && shops && shops.length === 0 && !loading) {
      if (selectedShop) {
        setSelectedShop(null);
      }
    }
  }, [shops, _hasHydrated, loading, setSelectedShop, selectedShop]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const handleShopSelect = (shop) => {
    setSelectedShop(shop);
    setIsOpen(false);
    setSearchQuery("");
  };

  const formatShopName = (shopDomain) => {
    if (!shopDomain) return "Unknown Shop";
    return shopDomain.replace(".myshopify.com", "").replace(/-/g, " ");
  };

  const getShopInitial = (shopDomain) => {
    const name = formatShopName(shopDomain);
    return name.charAt(0).toUpperCase();
  };

  const getShopEmail = (shop) => {
    // You can customize this based on your shop data structure
    return shop.email || `${formatShopName(shop.shop)}@shopify.com`;
  };

  // Filter shops based on search query
  const filteredShops = shops.filter((shop) => {
    const shopName = formatShopName(shop.shop).toLowerCase();
    const shopEmail = getShopEmail(shop).toLowerCase();
    const query = searchQuery.toLowerCase();
    return shopName.includes(query) || shopEmail.includes(query);
  });

  if (loading && !hasCachedData) {
    return (
      <div className="px-4 pb-4">
        <div className="animate-pulse">
          <div className="h-12 bg-purple-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (shops.length === 0) {
    return (
      <div className="px-4 pb-4">
        <button
          onClick={() => setShowConnectModal(true)}
          className={`w-full flex items-center justify-center gap-2 bg-white border border-[#D0D5DD] rounded-lg p-3 text-sm font-medium text-[#344054] hover:bg-gray-50 transition-colors ${
            isCollapsed ? "px-2" : "px-3"
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-[#F9F5FF] flex items-center justify-center">
            <FiPlus className="w-4 h-4 text-[#7F56D9]" />
          </div>
          {!isCollapsed && <span>Connect Shop</span>}
        </button>

        <ShopifyConnectModal
          isOpen={showConnectModal}
          onClose={() => setShowConnectModal(false)}
          onSuccess={() => {
            setShowConnectModal(false);
            updateShopsAfterConnection();
          }}
        />
      </div>
    );
  }

  return (
    <div className="px-4 pb-4" ref={dropdownRef}>
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex items-center cursor-pointer  border-[#BDB4FE]  ${
            isCollapsed ? "justify-center px-0 py-2" : "justify-between "
          } rounded-sm text-xs transition-all`}
        >
          <div
            className={`flex items-center ${
              isCollapsed ? "" : "min-w-0 flex-1"
            }`}
          >
            {/* Shop Icon/Avatar */}
            <div className="w-8 h-8 rounded-full flex bg-white p-2 items-center justify-center flex-shrink-0">
              <img src="/shopify.svg" alt="Shop" className="w-full h-full" />
            </div>
            {!isCollapsed && (
              <span className="mx-2">
                <svg
                  width="2"
                  height="24"
                  viewBox="0 0 2 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <line
                    x1="1.36523"
                    y1="2.18561e-08"
                    x2="1.36523"
                    y2="24"
                    stroke="url(#paint0_linear_896_5898)"
                  />
                  <defs>
                    <linearGradient
                      id="paint0_linear_896_5898"
                      x1="0.365234"
                      y1="-2.18561e-08"
                      x2="0.365233"
                      y2="24"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#F0ECFF" />
                      <stop offset="0.504808" stopColor="#9B8AFB" />
                      <stop offset="1" stopColor="#F0ECFF" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
            )}
            {!isCollapsed && (
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-semibold text-[#101828] truncate max-w-[160px]">
                  {selectedShop
                    ? formatShopName(selectedShop.shop)
                    : "Select Shop"}
                </p>
                {selectedShop && (
                  <p className="text-[10px] text-[#667085] truncate max-w-[160px]">
                    {getShopEmail(selectedShop)}
                  </p>
                )}
              </div>
            )}
          </div>

          {!isCollapsed && (
            <div className="flex-shrink-0 ml-2">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M5.33268 6.00032L7.99935 3.33366L10.666 6.00033M10.666 10.0003L7.99935 12.667L5.33268 10.0003"
                  stroke="#667085"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div
            className={`absolute  ${
              isCollapsed
                ? "left-10 ml-2 top-[46%] w-[200px]"
                : "left-0 right-0 top-full"
            } mt-2 bg-white border border-[#EAECF0] rounded shadow-lg z-50 overflow-hidden`}
          >
            {/* Search Input */}
            <div className="p-2 border-b border-[#EAECF0]">
              <div className="relative">
                <FiSearch className="absolute left-3 text-xs top-1/2 -translate-y-1/2 w-3 h-3 text-[#667085]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search shop..."
                  className="w-full pl-9 pr-3 text-xs py-2  border border-[#7F56D9] rounded "
                />
              </div>
            </div>

            {/* Shops Label */}
            <div className="px-2 pt-2 pb-2">
              <p className="text-xs font-semibold text-[#020617]">Shops</p>
            </div>

            {/* Shops List */}
            <div className="max-h-64 overflow-y-auto">
              {filteredShops.length > 0 ? (
                <div className="px-2 pb-2">
                  {filteredShops.map((shop) => (
                    <button
                      key={shop.shop}
                      onClick={() => handleShopSelect(shop)}
                      className={`w-full flex items-center gap-3 px-3 py-1 text-xs cursor-pointer rounded transition-colors ${
                        selectedShop?.shop === shop.shop
                          ? "bg-[#F9F5FF] text-[#6941C6]"
                          : "text-[#344054] hover:bg-[#F9FAFB]"
                      }`}
                    >
                      <div className="w-8 h-8 p-2 text-xs rounded-full  flex items-center justify-center flex-shrink-0 text-white font-semibold ">
                        <img
                          src="/shopify.svg"
                          alt="Shop"
                          className="w-full h-full"
                        />
                      </div>

                      <div className="flex-1 min-w-0 text-left">
                        <p className="text-xs font-medium truncate">
                          {formatShopName(shop.shop)}
                        </p>
                      </div>

                      {selectedShop?.shop === shop.shop && (
                        <FiCheck className="w-3 h-3 text-[#6941C6] flex-shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-3 py-8 text-center">
                  <p className="text-sm text-[#667085]">No shops found</p>
                </div>
              )}
            </div>

            {/* Add Shop Button */}
            <div className="border-t border-[#EAECF0] p-1 cursor-pointer">
              <button
                onClick={() => {
                  setIsOpen(false);
                  setSearchQuery("");
                  setShowConnectModal(true);
                }}
                className="w-full cursor-pointer flex items-center gap-3 px-2 py-2 text-sm text-[#344054] hover:bg-gray-100 rounded transition-colors"
              >
                <div className="w-6 h-6 rounded-full border-2 border-dashed border-[#D0D5DD] flex items-center justify-center flex-shrink-0">
                  <FiPlus className="w-3 h-3 text-[#667085]" />
                </div>
                <span className="font-medium text-sm">Add Shop</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <ShopifyConnectModal
        isOpen={showConnectModal}
        onClose={() => setShowConnectModal(false)}
        onSuccess={() => {
          setShowConnectModal(false);
          updateShopsAfterConnection();
        }}
      />
    </div>
  );
};

export default ShopSwitcher;
