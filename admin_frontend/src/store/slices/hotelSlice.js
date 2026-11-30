import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getHotel, updateHotel } from '../../api/hotel';
import toast from 'react-hot-toast';

export const fetchHotel = createAsyncThunk('hotel/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await getHotel();
    return res.data.hotel;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load hotel');
  }
});

export const updateHotelInfo = createAsyncThunk('hotel/update', async (data, { rejectWithValue }) => {
  try {
    const res = await updateHotel(data);
    toast.success('Hotel updated');
    return res.data.hotel;
  } catch (err) {
    const msg = err.response?.data?.error || 'Update failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

const initialState = { data: null, isLoading: false, error: null };

const hotelSlice = createSlice({
  name: 'hotel',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchHotel.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchHotel.fulfilled, (state, action) => { state.isLoading = false; state.data = action.payload; })
      .addCase(fetchHotel.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(updateHotelInfo.fulfilled, (state, action) => { state.data = action.payload; });
  },
});

export default hotelSlice.reducer;