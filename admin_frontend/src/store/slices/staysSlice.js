import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { checkin, checkout, extendStay, transferRoom } from '../../api/stays';
import { fetchActiveGuests } from './guestsSlice';
import { fetchFloors } from './floorsSlice';
import toast from 'react-hot-toast';

// BUG FIX (Issue 1-4: room status / dashboard counts stuck stale after check-in
// or check-out): the backend already flips Room.status to 'occupied'/'available'
// as part of the checkin/checkout transaction (see stayController.js) — that part
// was never broken. What was broken is that these thunks only re-fetched active
// guests afterwards, never the floors/rooms tree that the Dashboard cards and the
// Room Status table are built from. So the *only* place status actually changes
// (Room.status, returned by GET /admin/floors) never got refreshed in the UI, and
// admins had to hit refresh to see it. Re-fetching floors here — in the same place
// every check-in/check-out/transfer already funnels through — fixes the dashboard,
// the room table, and every other screen that reads from the floors slice, with a
// single source of truth (the backend response) and no client-side status guessing.
export const checkinGuest = createAsyncThunk('stays/checkin', async (data, { rejectWithValue, dispatch }) => {
  try {
    const res = await checkin(data);
    toast.success(res.data.message || 'Checked in successfully');
    await Promise.all([dispatch(fetchActiveGuests()), dispatch(fetchFloors())]);
    return res.data.activeStay;
  } catch (err) {
    const msg = err.response?.data?.error || 'Check-in failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const checkoutGuest = createAsyncThunk('stays/checkout', async (stayId, { rejectWithValue, dispatch }) => {
  try {
    const res = await checkout(stayId);
    toast.success(res.data.message || 'Checked out');
    await Promise.all([dispatch(fetchActiveGuests()), dispatch(fetchFloors())]);
    return stayId;
  } catch (err) {
    const msg = err.response?.data?.error || 'Checkout failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const extendGuestStay = createAsyncThunk('stays/extend', async ({ stayId, newCheckOut }, { rejectWithValue, dispatch }) => {
  try {
    const res = await extendStay(stayId, newCheckOut);
    toast.success(res.data.message || 'Stay extended');
    dispatch(fetchActiveGuests());
    return res.data.activeStay;
  } catch (err) {
    const msg = err.response?.data?.error || 'Extend failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const transferGuestRoom = createAsyncThunk('stays/transfer', async ({ stayId, newRoomId }, { rejectWithValue, dispatch }) => {
  try {
    const res = await transferRoom(stayId, newRoomId);
    toast.success(res.data.message || 'Room transferred');
    await Promise.all([dispatch(fetchActiveGuests()), dispatch(fetchFloors())]);
    return res.data.activeStay;
  } catch (err) {
    const msg = err.response?.data?.error || 'Transfer failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

const initialState = {
  isLoading: false,
  error: null,
};

const staysSlice = createSlice({
  name: 'stays',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(checkinGuest.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(checkinGuest.fulfilled, (state) => { state.isLoading = false; })
      .addCase(checkinGuest.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(checkoutGuest.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(checkoutGuest.fulfilled, (state) => { state.isLoading = false; })
      .addCase(checkoutGuest.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(extendGuestStay.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(extendGuestStay.fulfilled, (state) => { state.isLoading = false; })
      .addCase(extendGuestStay.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(transferGuestRoom.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(transferGuestRoom.fulfilled, (state) => { state.isLoading = false; })
      .addCase(transferGuestRoom.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; });
  },
});

export default staysSlice.reducer;