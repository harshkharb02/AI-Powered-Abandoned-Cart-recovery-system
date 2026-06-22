"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import useShopStore from "@/stores/shopStore";
import useSidebarStore from "@/stores/sidebarStore";
import {
  FiHome,
  FiBox,
  FiUser,
  FiBook,
  FiLink,
  FiBarChart2,
  FiSettings,
  FiCreditCard,
  FiChevronLeft,
  FiChevronRight,
  FiLogOut,
  FiUser as FiUserIcon,
  FiLock,
} from "react-icons/fi";
import ShopSwitcher from "./ShopSwitcher";

const Sidebar = () => {
  const { isCollapsed, toggleCollapsed } = useSidebarStore();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();

  const userMenuRef = useRef(null);
  const HomeIcon = () => {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M11.3333 13.9997H4.66667C3.19391 13.9997 2 12.8057 2 11.333V7.13805C2 6.20556 2.48707 5.34082 3.28453 4.85751L6.61786 2.83731C7.4674 2.32246 8.5326 2.32246 9.38213 2.83731L12.7155 4.85751C13.5129 5.34082 14 6.20556 14 7.13805V11.333C14 12.8057 12.8061 13.9997 11.3333 13.9997Z"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6 11.333H10"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };
  const OrdersIcon = () => {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M1.79688 4.78979L7.79687 7.45648L8.20301 6.54264L2.20301 3.87598L1.79688 4.78979ZM8.49994 14.3329V6.99955H7.49994V14.3329H8.49994ZM8.20301 7.45648L14.203 4.78979L13.7969 3.87598L7.79687 6.54264L8.20301 7.45648Z"
          fill="#9B8AFB"
        />
        <path
          d="M2 11.4064V4.59299C2 4.43492 2.09309 4.29167 2.23755 4.22747L7.83753 1.73858C7.941 1.69261 8.059 1.69261 8.16247 1.73858L13.7625 4.22747C13.9069 4.29167 14 4.43492 14 4.59299V11.4064C14 11.5645 13.9069 11.7078 13.7625 11.772L8.16247 14.2608C8.059 14.3068 7.941 14.3068 7.83753 14.2608L2.23755 11.772C2.09309 11.7078 2 11.5645 2 11.4064Z"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5 3L10.7625 5.56109C10.9069 5.62529 11 5.76854 11 5.92661V8.33333"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };
  const AgentIcon = () => {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3.33398 13.3333V12.6667C3.33398 10.0893 5.42332 8 8.00065 8C10.578 8 12.6673 10.0893 12.6673 12.6667V13.3333"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.00065 8.00033C9.47338 8.00033 10.6673 6.80639 10.6673 5.33366C10.6673 3.8609 9.47338 2.66699 8.00065 2.66699C6.52789 2.66699 5.33398 3.8609 5.33398 5.33366C5.33398 6.80639 6.52789 8.00033 8.00065 8.00033Z"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };
  const IntegrationIcon = () => {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M2.66602 4V8C2.66602 8 2.66602 10 7.33268 10C11.9993 10 11.9993 8 11.9993 8V4"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M7.33268 2C11.9993 2 11.9993 4 11.9993 4C11.9993 4 11.9993 6 7.33268 6C2.66602 6 2.66602 4 2.66602 4C2.66602 4 2.66602 2 7.33268 2Z"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M7.33268 14C2.66602 14 2.66602 12 2.66602 12V8"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.6673 13.9997C13.4037 13.9997 14.0007 13.4027 14.0007 12.6663C14.0007 11.9299 13.4037 11.333 12.6673 11.333C12.4245 11.333 12.1968 11.3979 12.0007 11.5114C11.6021 11.7419 11.334 12.1728 11.334 12.6663C11.334 13.1599 11.6021 13.5907 12.0007 13.8213C12.1968 13.9347 12.4245 13.9997 12.6673 13.9997Z"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.666 14.667C13.7706 14.667 14.666 13.7716 14.666 12.667C14.666 11.5624 13.7706 10.667 12.666 10.667C11.5614 10.667 10.666 11.5624 10.666 12.667C10.666 13.7716 11.5614 14.667 12.666 14.667Z"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="0.3 2"
        />
      </svg>
    );
  };
  const BillingIcon = () => {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M2 6.33366L8 2.66699L14 6.33366"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M3.33398 13.333H12.6673"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6.66602 6H9.33268"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4 11.3333V8"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6.66602 11.3333V8"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.33398 11.3333V8"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 11.3333V8"
          stroke="#9B8AFB"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };
  // Split navigation into two sections: main and billing
  const mainNavigationItems = [
    { name: "Home", icon: HomeIcon, path: "/dashboard" },
    { name: "Orders", icon: OrdersIcon, path: "/orders" },
    { name: "Agent", icon: AgentIcon, path: "/agent" },
    // { name: "Knowledge", icon: FiBook, path: "/knowledge" },
    // { name: "Integration", icon: IntegrationIcon, path: "/integration" },
    // { name: "Analytics", icon: FiBarChart2, path: "/analytics" },
  ];
  const secondaryNavigationItems = [
    // { name: "Configuration", icon: FiSettings, path: "/configuration" },
    { name: "Billing & Usage", icon: BillingIcon, path: "/billing" },
  ];

  const handleNavigation = (path) => {
    router.push(path);
  };

  const handleSignOut = async () => {
    // Clear the shop store from localStorage
    const { clearShops } = useShopStore.getState();
    clearShops();

    await signOut({ callbackUrl: "/auth" });
  };

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div
      className={`bg-gradient-to-b from-purple-200 via-purple-50 to-purple-100 relative h-[100vh] transition-all duration-500 ease-in-out ${
        isCollapsed ? "w-[74px]" : "w-56"
      }`}
    >
      <button
        onClick={toggleCollapsed}
        className="px-1 py-3 rounded-full absolute cursor-pointer -right-3 top-1/2 -translate-y-1/2 bg-white border border-[#D9D6FE] transition-all duration-300 hover:scale-110 hover:shadow-lg"
        style={{ zIndex: 10 }}
      >
        <div className="transition-transform duration-300">
          {isCollapsed ? (
            <FiChevronRight className="w-3 h-3 text-[#000000] transition-all duration-300" />
          ) : (
            <FiChevronLeft className="w-3 h-3 text-[#000000] transition-all duration-300" />
          )}
        </div>
      </button>
      <div className="flex flex-col h-full">
        {/* Logo Section */}
        <div className="p-4 py-[40px] transition-all duration-500">
          <div className="flex items-center justify-center">
            <div
              className={`transition-all duration-500 ${
                isCollapsed ? "opacity-0 scale-95" : "opacity-100 scale-100"
              }`}
            >
              {!isCollapsed && (
                <div className="flex items-center justify-center">
                  <img
                    src="/skiddly.svg"
                    alt="Skiddly Logo"
                    className="w-34 h-10 transition-all duration-500"
                  />
                </div>
              )}
            </div>
            <div
              className={`transition-all duration-500 ${
                isCollapsed ? "opacity-100 scale-100" : "opacity-0 scale-95"
              }`}
            >
              {isCollapsed && (
                <div className="flex items-center justify-center">
                  <img
                    src="/skiddlysmall.png"
                    alt="Skiddly Logo"
                    className="w-6 h-8 m-auto transition-all duration-500"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Shop Switcher */}
        <ShopSwitcher isCollapsed={isCollapsed} />

        {/* Navigation Items - Scrollable Container */}
        <div className="flex-1 p-4 transition-all duration-500">
          <nav className="flex flex-col space-y-1 transition-all duration-500">
            {/* Main navigation */}
            {mainNavigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;

              return (
                <button
                  key={item.name}
                  style={
                    isActive
                      ? {
                          boxShadow: "0px 4px 8px 0px #6C44FA1A",
                        }
                      : {}
                  }
                  onClick={() => handleNavigation(item.path)}
                  className={`w-full flex items-center cursor-pointer justify-between rounded p-2 ${
                    isActive
                      ? "bg-white text-[#000000] border border-[#BDB4FE] shadow-md"
                      : "text-[#000000] hover:bg-[#F2F4F7]"
                  } ${isCollapsed ? "w-full justify-center" : ""}`}
                >
                  <div className="flex items-center">
                    <Icon className="transition-all duration-300" />
                    {!isCollapsed && (
                      <span
                        className="font-medium ml-2 text-sm leading-[20px] transition-opacity duration-500"
                        style={{
                          transitionDelay: isCollapsed ? "0ms" : "300ms",
                          opacity: isCollapsed ? 0 : 1,
                        }}
                      >
                        {item.name}
                      </span>
                    )}
                  </div>
                  {isActive && !isCollapsed && (
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M4.5 9L7.5 6L4.5 3"
                        stroke="black"
                        strokeWidth="1.15"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              );
            })}

            {/* Gap of 24px between Configuration and Billing & Usage */}
            <div className="mt-6" />

            {/* Billing navigation */}
            {secondaryNavigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;

              return (
                <button
                  key={item.name}
                  style={
                    isActive
                      ? {
                          boxShadow: "0px 4px 8px 0px #6C44FA1A",
                        }
                      : {}
                  }
                  onClick={() => handleNavigation(item.path)}
                  className={`w-full flex items-center cursor-pointer justify-between rounded p-2 ${
                    isActive
                      ? "bg-white text-[#000000] border border-[#BDB4FE] shadow-md"
                      : "text-[#000000] hover:bg-[#F2F4F7]"
                  } ${isCollapsed ? "w-full justify-center" : ""}`}
                >
                  <div className="flex items-center">
                    <Icon className="transition-all duration-300" />
                    {!isCollapsed && (
                      <span
                        className="font-medium ml-2 text-sm leading-[20px] transition-opacity duration-500"
                        style={{
                          transitionDelay: isCollapsed ? "0ms" : "300ms",
                          opacity: isCollapsed ? 0 : 1,
                        }}
                      >
                        {item.name}
                      </span>
                    )}
                  </div>
                  <div>
                    {isActive && (
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 12 12"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M4.5 9L7.5 6L4.5 3"
                          stroke="black"
                          strokeWidth="1.15"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile Section */}
        <div
          className="p-4 relative transition-all duration-500"
          ref={userMenuRef}
        >
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className={`w-full flex items-center cursor-pointer border-[#BDB4FE] ${
              isCollapsed ? "justify-center px-0 py-2" : "justify-between "
            } rounded-sm text-xs `}
          >
            <div
              className={`flex items-center ${
                isCollapsed ? "" : "min-w-0 flex-1"
              }`}
            >
              {/* User Avatar */}
              <div className="w-8 h-8 rounded-full flex bg-white  items-center justify-center flex-shrink-0">
                {session?.user?.image ? (
                  <img
                    src={session.user.image}
                    alt={session.user.name || "User"}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-medium">
                      {session?.user?.name?.charAt(0) || "U"}
                    </span>
                  </div>
                )}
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
                <div
                  className="flex-1 min-w-0 text-left transition-opacity duration-500"
                  style={{
                    transitionDelay: isCollapsed ? "0ms" : "300ms",
                    opacity: isCollapsed ? 0 : 1,
                  }}
                >
                  <p className="text-sm font-semibold text-[#101828] truncate max-w-[160px]">
                    {session?.user?.name || "User"}
                  </p>
                  <p className="text-[10px] text-[#667085] truncate max-w-[160px]">
                    Manage account
                  </p>
                </div>
              )}
            </div>

            {!isCollapsed && (
              <div
                className="flex-shrink-0 ml-2 transition-opacity duration-500"
                style={{
                  transitionDelay: isCollapsed ? "0ms" : "300ms",
                  opacity: isCollapsed ? 0 : 1,
                }}
              >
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

          {/* User Dropdown Menu */}
          {showUserMenu && (
            <div
              className={`absolute ${
                isCollapsed
                  ? "left-10 ml-2 -top-[90%] w-[168px]"
                  : "right-0 top-[90%] w-[168px]"
              } mt-2 bg-white border border-[#EAECF0] rounded-lg shadow-[0px_4px_16px_0px_#00000026]
 z-50 overflow-hidden`}
            >
              {/* Reset Password */}
              <button
                onClick={() => {
                  setShowUserMenu(false);
                  // Add reset password functionality here
                  router.push("/auth/reset-password");
                }}
                disabled={true}
                className={`w-full flex text-left  p-2 text-sm text-[#344054] hover:bg-[#F9FAFB] rounded transition-colors cursor-not-allowed`}
              >
                <span className="font-medium text-[#344054]">
                  Reset Password
                </span>
              </button>

              {/* Divider */}
              <div className="border-t border-[#F2F4F7]" />

              {/* Log Out */}
              <button
                onClick={() => {
                  setShowUserMenu(false);
                  handleSignOut();
                }}
                className={`w-full flex text-left  p-2 text-sm text-[#F04438] hover:bg-red-50 rounded transition-colors cursor-pointer }`}
              >
                <span className="font-medium ">Log Out</span>
              </button>
            </div>
          )}
        </div>
        {!isCollapsed && (
        <button
            type="button"
            onClick={() =>
              window.open(
                "mailto:support@skiddlyai.com?subject=Feature%20Suggestion%20for%20Skiddly",
                "_blank",
                "noopener"
              )
            }
            className={`p-4 mx-4 my-[40px] mt-[10px] text-left border border-[#BDB4FE] rounded-lg relative opacity-0 translate-y-4 will-change-transform hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6938EF]`}
            style={{
              background:
                "linear-gradient(308.37deg, #EBE9FE 27.9%, #FFFFFF 100%)",
              animation:
                "sidebar-suggestion-fadein 0.7s cubic-bezier(0.4,0,0.2,1) 0.3s forwards",
            }}
            aria-label="Suggest a feature"
          >
            <div className="absolute bottom-0 right-0">
              <svg
                width="57"
                height="62"
                viewBox="0 0 57 62"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle
                  opacity="0.6"
                  cx="36.5001"
                  cy="36.5001"
                  r="23.2979"
                  stroke="#D9D6FE"
                  strokeWidth="0.51773"
                />
                <circle
                  opacity="0.8"
                  cx="36.5001"
                  cy="36.5001"
                  r="16.5674"
                  stroke="#D9D6FE"
                  strokeWidth="0.51773"
                />
                <circle
                  opacity="0.4"
                  cx="36.5001"
                  cy="36.5001"
                  r="30.0284"
                  stroke="#D9D6FE"
                  strokeWidth="0.51773"
                />
                <circle
                  opacity="0.2"
                  cx="36.5"
                  cy="36.5"
                  r="36.2411"
                  stroke="#D9D6FE"
                  strokeWidth="0.51773"
                />
                <path
                  d="M37.5355 39.0887L39.8653 36.7589M39.8653 36.7589L37.5355 34.4291M39.8653 36.7589H33.6525M43.7483 36.7589C43.7483 32.8988 40.619 29.7695 36.7589 29.7695C32.8988 29.7695 29.7695 32.8988 29.7695 36.7589C29.7695 40.619 32.8988 43.7483 36.7589 43.7483C40.619 43.7483 43.7483 40.619 43.7483 36.7589Z"
                  stroke="#9B8AFB"
                  strokeWidth="1.16489"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="text-sm mb-2 font-semibold leading-6 text-[#6938EF]">
              Any Suggestions?
            </p>
            <p className="text-xs text-[#9B8AFB] leading-[16px] mb-2 break-words">
              Suggest us some more features which are important to you.
            </p>
          </button>
        )}
        <style jsx global>{`
          @keyframes sidebar-suggestion-fadein {
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}</style>
      </div>
    </div>
  );
};

export default Sidebar;
