import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestOtp, verifyOtp, resendOtp } from '../../api/auth';
import { getSession } from '../../api/guest';
import { STORAGE_KEYS } from '../../constants/storageKeys';
import { SHOW_DEBUG_OTP } from '../../constants/app';

const normalizeSessionData = (data) => {
  const guest = data.guest || {};
  const stay = data.stay || null;
  const hasActiveStay = data.hasActiveStay || false;
  return {
    guest: {
      id: guest.id ?? null,
      name: guest.name ?? null,
      phone: guest.phone ?? null,
      email: guest.email ?? null,
    },
    hasActiveStay,
    stay: stay ? {
      id: stay.id ?? null,
      roomId: stay.roomId ?? stay.room_id ?? null,
      roomNumber: stay.roomNumber ?? stay.room_number ?? null,
      floor: stay.floor ?? null,
      hotelName: stay.hotelName ?? null, // ✅ added
      checkIn: stay.checkIn ?? stay.check_in ?? null,
      checkOut: stay.checkOut ?? stay.check_out ?? null,
    } : null,
  };
};

const initialState = {
  token: null,
  isAuthenticated: false,
  phone: null,
  guestId: null,
  hasActiveStay: false,
  otpSent: false,
  debugOtp: null,
  loading: false,
  error: null,
  bootstrapped: false,
  sessionError: null,
  guest: null,
  stay: null,
};

export const restoreSession = createAsyncThunk(
  'auth/restoreSession',
  async (_, { rejectWithValue }) => {
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (!token) {
        return { token: null, isAuthenticated: false };
      }
      const response = await getSession();
      const data = response.data;

      if (data.status === 'NOT_AUTHENTICATED' || !data.guest || !data.guest.id) {
        await AsyncStorage.multiRemove([
          STORAGE_KEYS.AUTH_TOKEN,
          STORAGE_KEYS.GUEST_DATA,
          STORAGE_KEYS.ROOM_DATA,
        ]);
        return { token: null, isAuthenticated: false };
      }

      const normalized = normalizeSessionData(data);
      return {
        token,
        isAuthenticated: true,
        hasActiveStay: normalized.hasActiveStay,
        guest: normalized.guest,
        stay: normalized.stay,
      };
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        await AsyncStorage.multiRemove([
          STORAGE_KEYS.AUTH_TOKEN,
          STORAGE_KEYS.GUEST_DATA,
          STORAGE_KEYS.ROOM_DATA,
        ]);
        return { token: null, isAuthenticated: false };
      }
      return rejectWithValue(error.message || 'Session validation failed');
    }
  }
);

export const sendOtp = createAsyncThunk(
  'auth/sendOtp',
  async ({ phone, name }, { rejectWithValue }) => {
    try {
      const cleanPhone = phone.replace(/\D/g, '');
      const response = await requestOtp(cleanPhone, name || undefined);
      const data = response.data;
      return {
        phone: cleanPhone,
        guestId: data.guestId,
        debugOtp: SHOW_DEBUG_OTP ? data.debug_otp : null,
      };
    } catch (error) {
      const msg = error.response?.data?.error || 'Failed to send OTP';
      return rejectWithValue(msg);
    }
  }
);

export const confirmOtp = createAsyncThunk(
  'auth/confirmOtp',
  async ({ phone, otp }, { rejectWithValue }) => {
    try {
      const cleanPhone = phone.replace(/\D/g, '');
      const response = await verifyOtp(cleanPhone, otp);
      const data = response.data;
      const normalized = normalizeSessionData(data);

      await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, data.token);
      await AsyncStorage.setItem(STORAGE_KEYS.GUEST_DATA, JSON.stringify(normalized.guest));

      if (!normalized.hasActiveStay) {
        await AsyncStorage.removeItem(STORAGE_KEYS.ROOM_DATA);
      } else if (normalized.stay) {
        await AsyncStorage.setItem(STORAGE_KEYS.ROOM_DATA, JSON.stringify(normalized.stay));
      }

      return {
        token: data.token,
        isAuthenticated: true,
        hasActiveStay: normalized.hasActiveStay,
        guest: normalized.guest,
        stay: normalized.stay,
      };
    } catch (error) {
      const msg = error.response?.data?.error || 'Invalid OTP';
      return rejectWithValue(msg);
    }
  }
);

export const resendOtpCode = createAsyncThunk(
  'auth/resendOtp',
  async (phone, { rejectWithValue }) => {
    try {
      const cleanPhone = phone.replace(/\D/g, '');
      const response = await resendOtp(cleanPhone);
      const data = response.data;
      return {
        debugOtp: SHOW_DEBUG_OTP ? data.debug_otp : null,
      };
    } catch (error) {
      const msg = error.response?.data?.error || 'Failed to resend OTP';
      return rejectWithValue(msg);
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async () => {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.AUTH_TOKEN,
      STORAGE_KEYS.GUEST_DATA,
      STORAGE_KEYS.ROOM_DATA,
    ]);
    return null;
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
      state.sessionError = null;
    },
    resetOtpFlow: (state) => {
      state.otpSent = false;
      state.debugOtp = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.loading = true;
        state.sessionError = null;
        state.error = null;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.loading = false;
        state.bootstrapped = true;
        const { token, isAuthenticated, hasActiveStay, guest, stay } = action.payload;
        if (!isAuthenticated) {
          state.token = null;
          state.isAuthenticated = false;
          state.hasActiveStay = false;
          state.guest = null;
          state.stay = null;
          state.guestId = null;
          state.phone = null;
          state.sessionError = null;
        } else {
          state.token = token;
          state.isAuthenticated = true;
          state.hasActiveStay = hasActiveStay || false;
          state.guest = guest || null;
          state.stay = stay || null;
          if (guest) {
            state.guestId = guest.id;
            state.phone = guest.phone;
          }
        }
        state.sessionError = null;
      })
      .addCase(restoreSession.rejected, (state, action) => {
        state.loading = false;
        state.bootstrapped = true;
        state.sessionError = action.payload || 'Session validation failed';
        state.error = action.payload || 'Session validation failed';
      })
      .addCase(sendOtp.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sendOtp.fulfilled, (state, action) => {
        state.loading = false;
        state.otpSent = true;
        state.phone = action.payload.phone;
        state.guestId = action.payload.guestId;
        state.debugOtp = action.payload.debugOtp;
      })
      .addCase(sendOtp.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to send OTP';
      })
      .addCase(confirmOtp.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(confirmOtp.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.hasActiveStay = action.payload.hasActiveStay;
        state.guest = action.payload.guest;
        state.stay = action.payload.stay;
        if (action.payload.guest) {
          state.guestId = action.payload.guest.id;
          state.phone = action.payload.guest.phone;
        }
        state.otpSent = false;
        state.debugOtp = null;
        state.error = null;
      })
      .addCase(confirmOtp.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Verification failed';
      })
      .addCase(resendOtpCode.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resendOtpCode.fulfilled, (state, action) => {
        state.loading = false;
        state.debugOtp = action.payload.debugOtp;
      })
      .addCase(resendOtpCode.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to resend OTP';
      })
      .addCase(logout.fulfilled, (state) => {
        Object.assign(state, {
          token: null,
          isAuthenticated: false,
          phone: null,
          guestId: null,
          hasActiveStay: false,
          otpSent: false,
          debugOtp: null,
          loading: false,
          error: null,
          bootstrapped: true,
          sessionError: null,
          guest: null,
          stay: null,
        });
      });
  },
});

export const { clearError, resetOtpFlow } = authSlice.actions;
export const selectAuth = (state) => state.auth;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectHasActiveStay = (state) => state.auth.hasActiveStay;
export const selectAuthBootstrapped = (state) => state.auth.bootstrapped;
export const selectAuthLoading = (state) => state.auth.loading;
export const selectAuthError = (state) => state.auth.error;
export const selectDebugOtp = (state) => state.auth.debugOtp;
export const selectSessionError = (state) => state.auth.sessionError;
export const selectGuest = (state) => state.auth.guest;
export const selectStay = (state) => state.auth.stay;

export default authSlice.reducer;