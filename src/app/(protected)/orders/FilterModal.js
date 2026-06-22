"use client";

import { useState, useEffect, useRef } from "react";
import { FiX } from "react-icons/fi";
import { DateRange } from "react-date-range";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { startOfDay, endOfDay } from "date-fns";
import Select from "react-select";
import useShopStore from "@/stores/shopStore";
import {
  CALL_OUTCOMES_PICKED,
  CALL_OUTCOMES_NOT_PICKED,
  FINAL_ACTIONS,
} from "@/constants/callConstants";

const FilterModal = ({ isOpen, onClose, onApply, currentFilters }) => {
  const { selectedShop } = useShopStore();

  // Local state for filters (before applying)
  const [localFilters, setLocalFilters] = useState({
    filterStatus: currentFilters.filterStatus || "",
    filterCustomerType: currentFilters.filterCustomerType || "",
    filterCallOutcome: currentFilters.filterCallOutcome || "",
    filterFinalAction: currentFilters.filterFinalAction || "",
    filterCallStage: currentFilters.filterCallStage || "",
    filterStartDate: currentFilters.filterStartDate || "",
    filterEndDate: currentFilters.filterEndDate || "",
  });

  const [dateRange, setDateRange] = useState([
    {
      startDate: currentFilters.filterStartDate
        ? new Date(currentFilters.filterStartDate)
        : currentFilters.baseStartDate
        ? new Date(currentFilters.baseStartDate)
        : new Date(),
      endDate: currentFilters.filterEndDate
        ? new Date(currentFilters.filterEndDate)
        : currentFilters.baseEndDate
        ? new Date(currentFilters.baseEndDate)
        : new Date(),
      key: "selection",
    },
  ]);

  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const datePickerRef = useRef(null);
  const dateInputRef = useRef(null);
  const prevDateRangeRef = useRef(null);
  const [popoverPosition, setPopoverPosition] = useState({ top: 0, left: 0 });
  const [popoverWidth, setPopoverWidth] = useState(360);
  const [useDateFilter, setUseDateFilter] = useState(
    Boolean(currentFilters.filterStartDate && currentFilters.filterEndDate)
  );

  // Update local filters when currentFilters change
  useEffect(() => {
    if (isOpen) {
      setLocalFilters({
        filterStatus: currentFilters.filterStatus || "",
        filterCustomerType: currentFilters.filterCustomerType || "",
        filterCallOutcome: currentFilters.filterCallOutcome || "",
        filterFinalAction: currentFilters.filterFinalAction || "",
        filterCallStage: currentFilters.filterCallStage || "",
        filterStartDate: currentFilters.filterStartDate || "",
        filterEndDate: currentFilters.filterEndDate || "",
      });

      setDateRange([
        {
          startDate: currentFilters.filterStartDate
            ? new Date(currentFilters.filterStartDate)
            : currentFilters.baseStartDate
            ? new Date(currentFilters.baseStartDate)
            : new Date(),
          endDate: currentFilters.filterEndDate
            ? new Date(currentFilters.filterEndDate)
            : currentFilters.baseEndDate
            ? new Date(currentFilters.baseEndDate)
            : new Date(),
          key: "selection",
        },
      ]);
    }
  }, [isOpen, currentFilters]);

  const handleDateRangeChange = (ranges) => {
    setDateRange([ranges.selection]);
    setUseDateFilter(true);
  };

  const handleFilterChange = (filterKey, value) => {
    setLocalFilters((prev) => ({
      ...prev,
      [filterKey]: value,
    }));
  };

  const handleApply = () => {
    const timezone = selectedShop?.iana_timezone || "America/New_York";
    const selection = dateRange[0];

    let filtersToApply = { ...localFilters };

    // Only include date filters if enabled and both dates are selected
    if (useDateFilter && selection.startDate && selection.endDate) {
      const startOfDayInShop = startOfDay(selection.startDate);
      const endOfDayInShop = endOfDay(selection.endDate);

      const startDateUTC = fromZonedTime(startOfDayInShop, timezone);
      const endDateUTC = fromZonedTime(endOfDayInShop, timezone);

      filtersToApply.filterStartDate = startDateUTC.toISOString();
      filtersToApply.filterEndDate = endDateUTC.toISOString();
    }

    onApply(filtersToApply);
    onClose();
  };

  const handleReset = () => {
    const resetFilters = {
      filterStatus: "",
      filterCustomerType: "",
      filterCallOutcome: "",
      filterFinalAction: "",
      filterCallStage: "",
      filterStartDate: "",
      filterEndDate: "",
    };
    setLocalFilters(resetFilters);
    // show base dates but do not apply as filters until user changes
    setDateRange([
      {
        startDate: currentFilters.baseStartDate
          ? new Date(currentFilters.baseStartDate)
          : new Date(),
        endDate: currentFilters.baseEndDate
          ? new Date(currentFilters.baseEndDate)
          : new Date(),
        key: "selection",
      },
    ]);
    setUseDateFilter(false);
    setIsDatePickerOpen(false);
    onApply(resetFilters);
    onClose();
  };

  // Format label helper
  const formatLabel = (value) => {
    return value.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  if (!isOpen) return null;

  // Combine all call outcomes
  const allCallOutcomes = {
    ...CALL_OUTCOMES_PICKED,
    ...CALL_OUTCOMES_NOT_PICKED,
  };

  // Dropdown option lists
  const statusOptions = [
    { value: "Abandoned", label: "Abandoned" },
    { value: "In Checkout", label: "In Checkout" },
    { value: "Not Qualified", label: "Not Qualified" },
    { value: "Converted", label: "Converted" },
  ];

  const customerTypeOptions = [
    { value: "NEW", label: "NEW" },
    { value: "RETURNING", label: "RETURNING" },
    { value: "VIP", label: "VIP" },
  ];

  const callStageOptions = [
    { value: "CALL COMPLETED", label: "Picked" },
    { value: "DNP", label: "Not Picked" },
    { value: "NOT STARTED", label: "Not Started" },
  ];

  const callOutcomeOptions = Object.values(allCallOutcomes).map((outcome) => ({
    value: outcome,
    label: formatLabel(outcome),
  }));

  const finalActionOptions = Object.values(FINAL_ACTIONS).map((action) => ({
    value: action,
    label: formatLabel(action),
  }));

  // Ensure dropdown menu doesn't get cut off by modal overflow
  const selectMenuPortalTarget =
    typeof window !== "undefined" ? document.body : undefined;

  const selectStyles = {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({ ...base, zIndex: 9999 }),
  };

  const formatDateRangeLabel = () => {
    const start = dateRange[0]?.startDate;
    const end = dateRange[0]?.endDate;
    if (!start || !end) return "Select date range";
    const sameDay = start.toDateString() === end.toDateString();
    const startStr = start.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
    const endStr = end.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
    return sameDay ? startStr : `${startStr} - ${endStr}`;
  };

  useEffect(() => {
    if (!isDatePickerOpen) return;
    const onClickOutside = (e) => {
      if (datePickerRef.current && !datePickerRef.current.contains(e.target)) {
        setIsDatePickerOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setIsDatePickerOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [isDatePickerOpen]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div
        className="relative bg-white rounded-lg shadow-2xl flex flex-col w-full max-w-3xl overflow-hidden"
        style={{ maxHeight: "85vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-6 border-b border-[#F2F4F7] flex-shrink-0">
          <h2 className="text-2xl font-semibold text-black">Filters</h2>
          <button
            onClick={onClose}
            className="text-[#404968] hover:text-gray-600 transition-colors p-1"
          >
            <FiX className="w-5 h-5 cursor-pointer" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 flex-1 overflow-y-auto space-y-6">
          {/* Date Range (as input with popup) */}
          <div>
            <label className="block text-sm font-semibold text-[#101828] mb-3">
              Date Range
            </label>
            <button
              type="button"
              ref={dateInputRef}
              onClick={() => {
                prevDateRangeRef.current = dateRange; // remember current to support cancel
                const viewportPadding = 16;
                const desiredWidth = Math.min(
                  720,
                  window.innerWidth - viewportPadding * 2
                );
                const left =
                  (window.scrollX || 0) +
                  (window.innerWidth - desiredWidth) / 2;
                const top =
                  (window.scrollY || 0) +
                  Math.max(80, Math.min(160, window.innerHeight * 0.15));
                setPopoverPosition({ top, left });
                setPopoverWidth(desiredWidth);
                setIsDatePickerOpen(true);
              }}
              className="w-full text-left px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-lg bg-white hover:border-[#6938EF]/50 focus:outline-none focus:ring-2 focus:ring-[#6938EF] focus:border-transparent cursor-pointer"
            >
              {formatDateRangeLabel()}
            </button>
            {isDatePickerOpen && (
              <div className="fixed bg-black/50 bg-opacity-50 inset-0 z-[9998]">
                <div className="absolute inset-0" />
                <div
                  ref={datePickerRef}
                  className="fixed bg-white flex flex-col border border-gray-200 rounded-lg shadow-lg p-4"
                  style={{
                    top: popoverPosition.top,
                    left: popoverPosition.left,
                    width: popoverWidth,
                    maxHeight: Math.max(320, window.innerHeight - 200),
                    overflowY: "auto",
                    overflowX: "hidden",
                  }}
                >
                  <DateRange
                    ranges={dateRange}
                    onChange={handleDateRangeChange}
                    showSelectionPreview={true}
                    moveRangeOnFirstSelection={false}
                    showMonthAndYearPickers={true}
                    months={2}
                    direction="horizontal"
                  />
                  {/* <div className="text-xs text-gray-500 mt-2 text-center">
                    Times shown in:{" "}
                    {selectedShop?.timezone || "America/New_York (GMT-05:00)"}
                  </div> */}
                  <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => {
                        // revert to previous selection and close
                        if (prevDateRangeRef.current) {
                          setDateRange(prevDateRangeRef.current);
                        }
                        setIsDatePickerOpen(false);
                      }}
                      className="px-3 py-2 text-sm cursor-pointer bg-white border border-[#D0D5DD] rounded text-[#101828] hover:text-gray-800"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => setIsDatePickerOpen(false)}
                      className="px-3 cursor-pointer py-2 text-sm border border-[#D0D5DD] bg-[#101828] text-white rounded hover:bg-[#101828]/80"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
          {/* Status Filter */}
          <div>
            <label className="block text-sm font-semibold text-[#101828] mb-3">
              Status
            </label>
            <Select
              options={statusOptions}
              value={statusOptions.find(
                (o) => o.value === localFilters.filterStatus
              )}
              onChange={(opt) =>
                handleFilterChange("filterStatus", opt ? opt.value : "")
              }
              placeholder="Select status"
              menuPortalTarget={selectMenuPortalTarget}
              styles={selectStyles}
              menuPosition="fixed"
              isClearable
              classNamePrefix="rs"
            />
          </div>

          {/* Customer Type Filter */}
          <div>
            <label className="block text-sm font-semibold text-[#101828] mb-3">
              Customer Type
            </label>
            <Select
              options={customerTypeOptions}
              value={customerTypeOptions.find(
                (o) => o.value === localFilters.filterCustomerType
              )}
              onChange={(opt) =>
                handleFilterChange("filterCustomerType", opt ? opt.value : "")
              }
              placeholder="Select customer type"
              menuPortalTarget={selectMenuPortalTarget}
              styles={selectStyles}
              menuPosition="fixed"
              isClearable
              classNamePrefix="rs"
            />
          </div>

          {/* Call Stage Filter */}
          <div>
            <label className="block text-sm font-semibold text-[#101828] mb-3">
              Call Stage
            </label>
            <Select
              options={callStageOptions}
              value={callStageOptions.find(
                (o) => o.value === localFilters.filterCallStage
              )}
              onChange={(opt) =>
                handleFilterChange("filterCallStage", opt ? opt.value : "")
              }
              placeholder="Select call stage"
              menuPortalTarget={selectMenuPortalTarget}
              styles={selectStyles}
              menuPosition="fixed"
              isClearable
              classNamePrefix="rs"
            />
          </div>

          {/* Call Outcome Filter */}
          <div>
            <label className="block text-sm font-semibold text-[#101828] mb-3">
              Call Outcome
            </label>
            <Select
              options={callOutcomeOptions}
              value={callOutcomeOptions.find(
                (o) => o.value === localFilters.filterCallOutcome
              )}
              onChange={(opt) =>
                handleFilterChange("filterCallOutcome", opt ? opt.value : "")
              }
              isClearable
              placeholder="All Outcomes"
              menuPortalTarget={selectMenuPortalTarget}
              styles={selectStyles}
              menuPosition="fixed"
              classNamePrefix="rs"
            />
          </div>

          {/* Final Action Filter */}
          <div>
            <label className="block text-sm font-semibold text-[#101828] mb-3">
              Final Action
            </label>
            <Select
              options={finalActionOptions}
              value={finalActionOptions.find(
                (o) => o.value === localFilters.filterFinalAction
              )}
              onChange={(opt) =>
                handleFilterChange("filterFinalAction", opt ? opt.value : "")
              }
              isClearable
              placeholder="All Actions"
              menuPortalTarget={selectMenuPortalTarget}
              styles={selectStyles}
              menuPosition="fixed"
              classNamePrefix="rs"
            />
          </div>

          {/* Date Range Filter removed: now handled by input above */}
        </div>

        {/* Footer */}
        <div className="flex justify-between px-6 py-4 border-t border-[#F2F4F7] bg-[#F2F4F7] flex-shrink-0 rounded-b-lg">
          <button
            onClick={handleReset}
            className="px-4 py-2 text-sm font-semibold text-[#475467] bg-white border border-[#E2E8F0] rounded hover:bg-gray-50 transition-colors cursor-pointer"
          >
            Reset All
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-[#101828] bg-white border border-[#D0D5DD] rounded hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              className="px-4 py-2 text-sm font-semibold bg-[#101828] text-white rounded hover:bg-[#1a1f2e] transition-colors cursor-pointer"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterModal;
