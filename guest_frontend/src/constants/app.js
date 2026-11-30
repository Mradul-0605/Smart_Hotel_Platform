export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';
export const SHOW_DEBUG_OTP = process.env.EXPO_PUBLIC_SHOW_DEBUG_OTP === 'true';
// LIVE_SYNC_INTERVAL_MS removed – no polling in Version 1