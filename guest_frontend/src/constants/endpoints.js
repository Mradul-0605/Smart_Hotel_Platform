export const ENDPOINTS = {
  AUTH: {
    REQUEST_OTP: '/auth/guest/otp/request',
    VERIFY_OTP: '/auth/guest/otp/verify',
    RESEND_OTP: '/auth/guest/otp/resend',
  },
  GUEST: {
    SESSION: '/guest/session',
    LAYOUT: '/guest/layout',
    EXPERIENCES: '/guest/experiences',
    EXECUTE_EXPERIENCE: id => `/guest/experiences/${id}/execute`,
    CONTROL_DEVICE: id => `/guest/devices/${id}/control`,
    NOTIFICATION: '/guest/notification',
  },
  LIGHTING_MASTER_CONTROL: '/guest/slbus/master-control',
};