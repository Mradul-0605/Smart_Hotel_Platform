import apiClient from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const requestOtp = (phone, name) =>
  apiClient.post(ENDPOINTS.AUTH.REQUEST_OTP, { phone, name });

export const verifyOtp = (phone, otp) =>
  apiClient.post(ENDPOINTS.AUTH.VERIFY_OTP, { phone, otp });

export const resendOtp = (phone) =>
  apiClient.post(ENDPOINTS.AUTH.RESEND_OTP, { phone });