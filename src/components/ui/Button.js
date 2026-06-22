// components/ui/Button.js
"use client";

import React from "react";

const BigButton = ({
  children,
  loading,
  loadingText,
  showIcon = false,
  ...props
}) => {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      style={{
        boxShadow: "0px 4px 20px 0px #00000026",
      }}
      className={`w-full h-[47px] cursor-pointer flex justify-center items-center gap-2 py-2 px-4 rounded-md text-sm font-medium text-white bg-[#6938EF] border border-[#5925DC] hover:bg-[#2d243f] disabled:opacity-50 ${props.className}`}
    >
      {loading ? (
        <div className="flex items-center gap-2">
          {/* Spinner */}
          <svg
            className="animate-spin h-5 w-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            ></path>
          </svg>
          {loadingText || "Loading..."}
        </div>
      ) : (
        <>
          {children}
          {showIcon && (
            <svg
              width="17"
              height="16"
              viewBox="0 0 17 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M3.83301 7.99967H13.1663M13.1663 7.99967L8.49967 3.33301M13.1663 7.99967L8.49967 12.6663"
                stroke="#F8FAFC"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </>
      )}
    </button>
  );
};

export default BigButton;
