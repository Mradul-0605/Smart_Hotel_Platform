import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getRoomsByFloor, createRoom, updateRoom, deleteRoom } from '../../api/rooms';
import toast from 'react-hot-toast';

export const fetchRoomsByFloor = createAsyncThunk('rooms/fetchByFloor', async (floorId, { rejectWithValue }) => {
  try {
    const res = await getRoomsByFloor(floorId);
    return { floorId, rooms: res.data.rooms };
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load rooms');
  }
});

export const addRoom = createAsyncThunk('rooms/add', async (data, { rejectWithValue }) => {
  try {
    const res = await createRoom(data);
    toast.success('Room created');
    return res.data.room;
  } catch (err) {
    const msg = err.response?.data?.error || 'Create failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const editRoom = createAsyncThunk('rooms/edit', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await updateRoom(id, data);
    toast.success('Room updated');
    return res.data.room;
  } catch (err) {
    const msg = err.response?.data?.error || 'Update failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const removeRoom = createAsyncThunk('rooms/remove', async (id, { rejectWithValue }) => {
  try {
    await deleteRoom(id);
    toast.success('Room deleted');
    return id;
  } catch (err) {
    const msg = err.response?.data?.error || 'Delete failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

const initialState = { byFloor: {}, isLoading: false, error: null };

const roomsSlice = createSlice({
  name: 'rooms',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoomsByFloor.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchRoomsByFloor.fulfilled, (state, action) => {
        state.isLoading = false;
        state.byFloor[action.payload.floorId] = action.payload.rooms;
      })
      .addCase(fetchRoomsByFloor.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(addRoom.fulfilled, (state, action) => {
        const room = action.payload;
        const floorId = room.floor_id;
        if (state.byFloor[floorId]) {
          state.byFloor[floorId].push(room);
        } else {
          state.byFloor[floorId] = [room];
        }
      })
      .addCase(editRoom.fulfilled, (state, action) => {
        const room = action.payload;
        const floorId = room.floor_id;
        if (state.byFloor[floorId]) {
          const idx = state.byFloor[floorId].findIndex(r => r.id === room.id);
          if (idx !== -1) state.byFloor[floorId][idx] = room;
        }
      })
      .addCase(removeRoom.fulfilled, (state, action) => {
        const id = action.payload;
        // find and remove from any floor
        for (const floorId in state.byFloor) {
          state.byFloor[floorId] = state.byFloor[floorId].filter(r => r.id !== id);
        }
      });
  },
});

export default roomsSlice.reducer;