import axios from 'axios';
import { OTPResponse } from '../types';

// For development with Expo Go on a real device, use your machine's LAN IP.
// Your phone can reach http://10.1.34.81:5000/health, so we use the same host here.
function resolveBaseUrl(): string {
  return 'http://10.1.34.81:5000/api';
}

const baseURL = resolveBaseUrl();
console.log('[API] Using base URL:', baseURL);

const api = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const otpService = {
  sendOTP: async (aadhaarNumber: string): Promise<OTPResponse> => {
    try {
      const response = await api.post('/otp/send', { aadhaarNumber });
      return response.data;
    } catch (error: any) {
      console.log('[API] sendOTP error:', {
        message: error?.message,
        code: error?.code,
        url: `${baseURL}/otp/send`,
      });
      if (error.response?.data) {
        return error.response.data;
      }
      throw new Error('Network error occurred');
    }
  },

  verifyOTP: async (aadhaarNumber: string, otp: string): Promise<OTPResponse> => {
    try {
      const response = await api.post('/otp/verify', { aadhaarNumber, otp });
      return response.data;
    } catch (error: any) {
      console.log('[API] verifyOTP error:', {
        message: error?.message,
        code: error?.code,
        url: `${baseURL}/otp/verify`,
      });
      if (error.response?.data) {
        return error.response.data;
      }
      throw new Error('Network error occurred');
    }
  },

  resendOTP: async (aadhaarNumber: string): Promise<OTPResponse> => {
    try {
      const response = await api.post('/otp/resend', { aadhaarNumber });
      return response.data;
    } catch (error: any) {
      console.log('[API] resendOTP error:', {
        message: error?.message,
        code: error?.code,
        url: `${baseURL}/otp/resend`,
      });
      if (error.response?.data) {
        return error.response.data;
      }
      throw new Error('Network error occurred');
    }
  },
};

export default api;
