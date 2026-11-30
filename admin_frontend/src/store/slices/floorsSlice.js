import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getFloors, createFloor, updateFloor, deleteFloor } from '../../api/floors';
import toast from 'react-hot-toast';

export const fetchFloors = createAsyncThunk('floors/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await getFloors();
    return res.data.floors;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load floors');
  }
});

export const addFloor = createAsyncThunk('floors/add', async (data, { rejectWithValue }) => {
  try {
    const res = await createFloor(data);
    toast.success('Floor created');
    return res.data.floor;
  } catch (err) {
    const msg = err.response?.data?.error || 'Create failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const editFloor = createAsyncThunk('floors/edit', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await updateFloor(id, data);
    toast.success('Floor updated');
    return res.data.floor;
  } catch (err) {
    const msg = err.response?.data?.error || 'Update failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const removeFloor = createAsyncThunk('floors/remove', async (id, { rejectWithValue }) => {
  try {
    await deleteFloor(id);
    toast.success('Floor deleted');
    return id;
  } catch (err) {
    const msg = err.response?.data?.error || 'Delete failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

const initialState = { data: [], isLoading: false, error: null };

const floorsSlice = createSlice({
  name: 'floors',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFloors.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchFloors.fulfilled, (state, action) => { state.isLoading = false; state.data = action.payload; })
      .addCase(fetchFloors.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(addFloor.fulfilled, (state, action) => { state.data.push(action.payload); })
      .addCase(editFloor.fulfilled, (state, action) => {
        const idx = state.data.findIndex(f => f.id === action.payload.id);
        if (idx !== -1) state.data[idx] = action.payload;
      })
      .addCase(removeFloor.fulfilled, (state, action) => {
        state.data = state.data.filter(f => f.id !== action.payload);
      });
  },
});

export default floorsSlice.reducer;