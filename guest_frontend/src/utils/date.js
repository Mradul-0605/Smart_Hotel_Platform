
// src/utils/date.js

/**
 * Format an ISO date string into a readable date and time.
 * @param {string} isoString - ISO 8601 date string (e.g., "2026-08-26T14:30:00.000Z")
 * @returns {{ date: string, time: string }} Formatted date and time
 */
export const formatDateAndTime = (isoString) => {
  if (!isoString) return { date: '', time: '' };

  const dateObj = new Date(isoString);
  if (isNaN(dateObj.getTime())) return { date: isoString, time: '' };

  const dateOptions = { day: 'numeric', month: 'short', year: 'numeric' };
  const timeOptions = { hour: 'numeric', minute: '2-digit', hour12: true };

  const date = new Intl.DateTimeFormat('en-GB', dateOptions).format(dateObj);
  const time = new Intl.DateTimeFormat('en-GB', timeOptions).format(dateObj);

  return { date, time };
};

/**
 * Format date only.
 */
export const formatDate = (isoString) => {
  const { date } = formatDateAndTime(isoString);
  return date;
};

/**
 * Format time only.
 */
export const formatTime = (isoString) => {
  const { time } = formatDateAndTime(isoString);
  return time;
};