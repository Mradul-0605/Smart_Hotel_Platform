import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getActiveGuests, searchGuests, createGuest, deleteGuest, getGuestHistory } from '../../api/guests';
import toast from 'react-hot-toast';

export const fetchActiveGuests = createAsyncThunk('guests/fetchActive', async (_, { rejectWithValue }) => {
  try {
    const res = await getActiveGuests();
    return res.data.activeStays;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load active guests');
  }
});

export const searchGuestList = createAsyncThunk('guests/search', async (query, { rejectWithValue }) => {
  try {
    const res = await searchGuests(query);
    return res.data.guests;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Search failed');
  }
});

export const addGuest = createAsyncThunk('guests/add', async (data, { rejectWithValue }) => {
  try {
    const res = await createGuest(data);
    toast.success('Guest created');
    return res.data.guest;
  } catch (err) {
    const msg = err.response?.data?.error || 'Create failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const removeGuest = createAsyncThunk('guests/remove', async ({ id, force }, { rejectWithValue }) => {
  try {
    await deleteGuest(id, force);
    toast.success('Guest deleted');
    return id;
  } catch (err) {
    const msg = err.response?.data?.error || 'Delete failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const fetchGuestHistory = createAsyncThunk('guests/fetchHistory', async (guestId, { rejectWithValue }) => {
  try {
    const res = await getGuestHistory(guestId);
    return { guestId, history: res.data.history };
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load history');
  }
});

const initialState = {
  activeStays: [],
  searchResults: [],
  history: {},
  isLoading: false,
  error: null,
};

const guestsSlice = createSlice({
  name: 'guests',
  initialState,
  reducers: {
    clearSearch: (state) => { state.searchResults = []; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchActiveGuests.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchActiveGuests.fulfilled, (state, action) => { state.isLoading = false; state.activeStays = action.payload; })
      .addCase(fetchActiveGuests.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(searchGuestList.fulfilled, (state, action) => { state.searchResults = action.payload; })
      .addCase(addGuest.fulfilled, (state, action) => {
        // Optionally update active stays if guest checked in? Not needed.
      })
      .addCase(removeGuest.fulfilled, (state, action) => {
        // remove from active stays if present
        state.activeStays = state.activeStays.filter(s => s.guest_id !== action.payload);
      })
      .addCase(fetchGuestHistory.fulfilled, (state, action) => {
        state.history[action.payload.guestId] = action.payload.history;
      });
  },
});

export const { clearSearch } = guestsSlice.actions;
export default guestsSlice.reducer;