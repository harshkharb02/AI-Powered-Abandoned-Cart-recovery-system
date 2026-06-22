"use client";

import { useState, useMemo } from "react";


export default function Toggle({
  label,
  checked,
  initial = false,
  onChange,
  onToggle,
  disabled = false,
  className = "",
}) {
  const isControlled = useMemo(() => typeof checked === "boolean", [checked]);
  const [internal, setInternal] = useState(initial);

  const isOn = isControlled ? checked : internal;

  const handleToggle = () => {
    if (disabled) return;
    const newState = !isOn;
    if (!isControlled) setInternal(newState);
    if (onChange) onChange(newState);
    if (onToggle) onToggle(newState);
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {label && (
        <span className="text-xs font-medium text-[#667085] whitespace-nowrap leading-[20px]">
          {label}
        </span>
      )}
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={isOn}
        disabled={disabled}
        className={`
          relative
          flex-shrink-0
          w-[40px] h-[24px]
          rounded-full
          transition-colors duration-200
       

          ${
            isOn
              ? "bg-[#7A5AF8] "
              : "   bg-[#D0D5DD]"
          
          }
          ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
          focus:outline-none f
        `}
        style={{
          minWidth: 40,
          minHeight: 24,
          boxShadow: "0px 0px 4px 0px #00000033 inset"
        }}
      >
        <span
          className={`
            absolute
            top-1/2
            left-0
            transform
            -translate-y-1/2
            transition-transform
            duration-200
            ${isOn ? "translate-x-[19px]" : "translate-x-[3px]"}
            flex items-center justify-center
          `}
        >
          <span
            className={`
              block
              w-[19px] h-[19px]
              rounded-full
              bg-white
              shadow-[0_1px_4px_0_rgba(16,24,40,0.10)]
              border
              border-[#D0D5DD]
              transition-all
              duration-200
            `}
          />
        </span>
      </button>
    </div>
  );
}
