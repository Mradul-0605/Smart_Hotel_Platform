import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getSectionsByRoom, createSection, updateSection, deleteSection } from '../../api/sections';
import toast from 'react-hot-toast';

export const fetchSectionsByRoom = createAsyncThunk('sections/fetchByRoom', async (roomId, { rejectWithValue }) => {
  try {
    const res = await getSectionsByRoom(roomId);
    return { roomId, sections: res.data.sections };
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load sections');
  }
});

export const addSection = createAsyncThunk('sections/add', async (data, { rejectWithValue }) => {
  try {
    const res = await createSection(data);
    toast.success('Section created');
    return res.data.section;
  } catch (err) {
    const msg = err.response?.data?.error || 'Create failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const editSection = createAsyncThunk('sections/edit', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await updateSection(id, data);
    toast.success('Section updated');
    return res.data.section;
  } catch (err) {
    const msg = err.response?.data?.error || 'Update failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const removeSection = createAsyncThunk('sections/remove', async (id, { rejectWithValue }) => {
  try {
    await deleteSection(id);
    toast.success('Section deleted');
    return id;
  } catch (err) {
    const msg = err.response?.data?.error || 'Delete failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

const initialState = { byRoom: {}, isLoading: false, error: null };

const sectionsSlice = createSlice({
  name: 'sections',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSectionsByRoom.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchSectionsByRoom.fulfilled, (state, action) => {
        state.isLoading = false;
        state.byRoom[action.payload.roomId] = action.payload.sections;
      })
      .addCase(fetchSectionsByRoom.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(addSection.fulfilled, (state, action) => {
        const section = action.payload;
        const roomId = section.room_id;
        if (state.byRoom[roomId]) {
          state.byRoom[roomId].push(section);
        } else {
          state.byRoom[roomId] = [section];
        }
      })
      .addCase(editSection.fulfilled, (state, action) => {
        const section = action.payload;
        const roomId = section.room_id;
        if (state.byRoom[roomId]) {
          const idx = state.byRoom[roomId].findIndex(s => s.id === section.id);
          if (idx !== -1) state.byRoom[roomId][idx] = section;
        }
      })
      .addCase(removeSection.fulfilled, (state, action) => {
        const id = action.payload;
        for (const roomId in state.byRoom) {
          state.byRoom[roomId] = state.byRoom[roomId].filter(s => s.id !== id);
        }
      });
  },
});

export default sectionsSlice.reducer;