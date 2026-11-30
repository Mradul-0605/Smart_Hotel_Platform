import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getSession } from '../../api/guest';
import { logout } from './authSlice';

const initialState = {
  id: null,
  name: null,
  username: null,
  email: null,
  phone: null,
  avatarUrl: null,
  hasActiveStay: false,
  activeStay: {
    roomId: null,
    checkIn: null,
    checkOut: null,
  },
  loading: false,
  error: null,
};

export const fetchGuestProfile = createAsyncThunk(
  'guest/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      const res = await getSession();
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to load profile');
    }
  }
);

const guestSlice = createSlice({
  name: 'guest',
  initialState,
  reducers: {
    clearGuest: (state) => {
      Object.assign(state, { ...initialState });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGuestProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGuestProfile.fulfilled, (state, action) => {
        state.loading = false;
        const { guest, hasActiveStay, stay } = action.payload;
        if (guest) {
          state.id = guest.id;
          state.name = guest.name;
          state.username = guest.name;
          state.email = guest.email;
          state.phone = guest.phone;
        }
        state.hasActiveStay = !!hasActiveStay;
        if (stay) {
          state.activeStay = {
            roomId: stay.room_id,
            roomNumber: stay.room_number,
            checkIn: stay.check_in,
            checkOut: stay.check_out,
          };
        }
      })
      .addCase(fetchGuestProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch profile';
      })
      .addCase(logout.fulfilled, (state) => {
        Object.assign(state, initialState);
      })
      .addMatcher(
        (action) => action.type === 'auth/confirmOtp/fulfilled' || action.type === 'auth/restoreSession/fulfilled',
        (state, action) => {
          const payload = action.payload;
          if (!payload.isAuthenticated) {
            Object.assign(state, initialState);
            return;
          }
          if (payload.guest) {
            const g = payload.guest;
            state.id = g.id;
            state.name = g.name;
            state.username = g.name;
            state.email = g.email;
            state.phone = g.phone;
          }
          state.hasActiveStay = payload.hasActiveStay || false;
          if (payload.stay) {
            state.activeStay = {
              roomId: payload.stay.roomId,
              roomNumber: payload.stay.roomNumber,
              checkIn: payload.stay.checkIn,
              checkOut: payload.stay.checkOut,
            };
          } else {
            state.activeStay = { roomId: null, checkIn: null, checkOut: null };
          }
        }
      )
  },
});

export const { clearGuest } = guestSlice.actions;
export const selectGuest = (state) => state.guest;
export const selectGuestName = (state) => state.guest.name;
export const selectGuestUsername = (state) => state.guest.username;
export const selectGuestAvatar = (state) => state.guest.avatarUrl;
export const selectHasActiveStay = (state) => state.guest.hasActiveStay;
export const selectActiveStay = (state) => state.guest.activeStay;

export default guestSlice.reducer;