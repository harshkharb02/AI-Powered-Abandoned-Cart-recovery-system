/**
 * Utility functions for time formatting and manipulation
 */

import { fromZonedTime, toZonedTime, format } from "date-fns-tz";
import { addDays, startOfDay, setHours, setMinutes } from "date-fns";

/**
 * Format a date to a readable string with local time
 * Example: "2025-09-10 15:30:45 (UTC+5:30)"
 */
export function formatReadableTime(date) {
  if (!date) return "N/A";

  const d = new Date(date);

  // Get local date/time components
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");

  // Get timezone offset
  const timezoneOffset = d.getTimezoneOffset();
  const offsetHours = Math.floor(Math.abs(timezoneOffset) / 60);
  const offsetMinutes = Math.abs(timezoneOffset) % 60;
  const offsetSign = timezoneOffset <= 0 ? "+" : "-";
  const timezone = `UTC${offsetSign}${String(offsetHours).padStart(
    2,
    "0"
  )}:${String(offsetMinutes).padStart(2, "0")}`;

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} (${timezone})`;
}

/**
 * Format a date to a compact readable string
 * Example: "09/10 15:30:45"
 */
export function formatCompactTime(date) {
  if (!date) return "N/A";

  const d = new Date(date);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");

  return `${month}/${day} ${hours}:${minutes}:${seconds}`;
}

/**
 * Format a date to time only
 * Example: "15:30:45"
 */
export function formatTimeOnly(date) {
  if (!date) return "N/A";

  const d = new Date(date);
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");

  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Check if current time is within calling hours for a given timezone
 * @param {string} timezone - IANA timezone (e.g., 'America/New_York')
 * @param {string} callTimeStart - Start time in HH:MM format (e.g., '09:00')
 * @param {string} callTimeEnd - End time in HH:MM format (e.g., '18:00')
 * @param {boolean} weekendCalling - Whether calling is allowed on weekends
 * @returns {Object} - { isWithinHours: boolean, nextCallTime: Date | null }
 */
export function checkCallingHours(
  timezone,
  callTimeStart,
  callTimeEnd,
  weekendCalling = false
) {
  const now = new Date();
  const shopTime = toZonedTime(now, timezone);

  // Check if it's weekend
  const dayOfWeek = shopTime.getDay(); // 0 = Sunday, 6 = Saturday
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  if (isWeekend && !weekendCalling) {
    // Find next Monday at callTimeStart
    const nextMonday = addDays(shopTime, (8 - dayOfWeek) % 7);
    const nextCallTime = setTimeForDay(nextMonday, callTimeStart, timezone);
    return {
      isWithinHours: false,
      nextCallTime: nextCallTime,
      reason: "Weekend calling disabled",
    };
  }

  // Parse start and end times
  const [startHour, startMinute] = callTimeStart.split(":").map(Number);
  const [endHour, endMinute] = callTimeEnd.split(":").map(Number);

  const currentHour = shopTime.getHours();
  const currentMinute = shopTime.getMinutes();
  const currentTimeInMinutes = currentHour * 60 + currentMinute;
  const startTimeInMinutes = startHour * 60 + startMinute;
  const endTimeInMinutes = endHour * 60 + endMinute;

  // Check if current time is within calling hours
  if (
    currentTimeInMinutes >= startTimeInMinutes &&
    currentTimeInMinutes <= endTimeInMinutes
  ) {
    return {
      isWithinHours: true,
      nextCallTime: null,
      reason: null,
    };
  }

  // Calculate next call time
  let nextCallTime;
  if (currentTimeInMinutes < startTimeInMinutes) {
    // Same day, but before calling hours start
    nextCallTime = setTimeForDay(shopTime, callTimeStart, timezone);
  } else {
    // After calling hours end, schedule for next day
    const nextDay = addDays(shopTime, 1);
    nextCallTime = setTimeForDay(nextDay, callTimeStart, timezone);
  }

  return {
    isWithinHours: false,
    nextCallTime: nextCallTime,
    reason: "Outside calling hours",
  };
}

/**
 * Set time for a specific day in a given timezone
 * @param {Date} date - The date to set time for
 * @param {string} timeString - Time in HH:MM format
 * @param {string} timezone - IANA timezone
 * @returns {Date} - Date with time set in UTC
 */
function setTimeForDay(date, timeString, timezone) {
  const [hours, minutes] = timeString.split(":").map(Number);

  // Create a new date with the time set in the shop's timezone
  const dateWithTime = setMinutes(setHours(startOfDay(date), hours), minutes);

  // Convert from shop timezone to UTC
  return fromZonedTime(dateWithTime, timezone);
}

/**
 * Format time for display in shop's timezone
 * @param {Date} date - UTC date
 * @param {string} timezone - IANA timezone
 * @param {string} formatString - Date-fns format string
 * @returns {string} - Formatted time string
 */
export function formatTimeInTimezone(
  date,
  timezone,
  formatString = "MMM d, h:mm a"
) {
  if (!date) return "N/A";

  const shopTime = toZonedTime(date, timezone);
  return format(shopTime, formatString, { timeZone: timezone });
}
