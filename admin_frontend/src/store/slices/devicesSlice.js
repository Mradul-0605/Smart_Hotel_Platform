import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getDevicesByRoom, createDevice, updateDevice, deleteDevice, controlDevice, syncDevice, syncRoomDevices } from '../../api/devices';
import toast from 'react-hot-toast';

const extractErrorMessage = (err, fallback) => {
  const data = err.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  const fromData = data?.error || data?.message || data?.detail || data?.msg;
  if (fromData) return fromData;
  if (err.response?.status) return `Request failed (${err.response.status} ${err.response.statusText || ''})`.trim();
  if (err.message) return err.message;
  return fallback;
};

export const fetchDevicesByRoom = createAsyncThunk('devices/fetchByRoom', async (roomId, { rejectWithValue }) => {
  try {
    const res = await getDevicesByRoom(roomId);
    return { roomId, devices: res.data.devices };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Failed to load devices'));
  }
});

export const addDevice = createAsyncThunk('devices/add', async (data, { rejectWithValue }) => {
  try {
    const res = await createDevice(data);
    toast.success('Device created');
    return res.data.device;
  } catch (err) {
    const msg = extractErrorMessage(err, 'Create failed');
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const editDevice = createAsyncThunk('devices/edit', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await updateDevice(id, data);
    toast.success('Device updated');
    return res.data.device;
  } catch (err) {
    const msg = extractErrorMessage(err, 'Update failed');
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const removeDevice = createAsyncThunk('devices/remove', async (id, { rejectWithValue }) => {
  try {
    await deleteDevice(id);
    toast.success('Device deleted');
    return id;
  } catch (err) {
    const msg = extractErrorMessage(err, 'Delete failed');
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

/**
 * ✅ FIXED: Control device with proper state update
 */
export const controlDeviceAction = createAsyncThunk(
  'devices/control',
  async ({ id, action, value }, { rejectWithValue }) => {
    try {
      const res = await controlDevice(id, action, value);
      toast.success('Command sent');
      
      // ✅ Log the response
      console.log('📥 Control response:', res.data);
      
      return { 
        id, 
        state: res.data.state || {},
        result: res.data.result || {},
        device: res.data.device || {}
      };
    } catch (err) {
      const msg = extractErrorMessage(err, 'Control failed');
      toast.error(msg);
      return rejectWithValue({ id, error: msg });
    }
  }
);

export const syncDeviceState = createAsyncThunk('devices/sync', async (id, { rejectWithValue }) => {
  try {
    const res = await syncDevice(id);
    toast.success('Device synced');
    return { id, state: res.data.state };
  } catch (err) {
    const msg = extractErrorMessage(err, 'Sync failed');
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const syncAllRoomDevices = createAsyncThunk('devices/syncRoom', async (roomId, { rejectWithValue }) => {
  try {
    const res = await syncRoomDevices(roomId);
    toast.success('Room devices synced');
    return { roomId, results: res.data.results };
  } catch (err) {
    const msg = extractErrorMessage(err, 'Sync room failed');
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

const initialState = { byRoom: {}, isLoading: false, error: null };

const devicesSlice = createSlice({
  name: 'devices',
  initialState,
  reducers: {
    updateDeviceState: (state, action) => {
      const { deviceId, newState } = action.payload;
      console.log('🔄 updateDeviceState:', { deviceId, newState });
      for (const roomId in state.byRoom) {
        const dev = state.byRoom[roomId].find(d => d.id === deviceId);
        if (dev) {
          dev.current_state = { ...dev.current_state, ...newState };
          console.log('✅ Device updated in Redux:', dev.current_state);
          break;
        }
      }
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDevicesByRoom.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchDevicesByRoom.fulfilled, (state, action) => {
        state.isLoading = false;
        state.byRoom[action.payload.roomId] = action.payload.devices;
      })
      .addCase(fetchDevicesByRoom.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(addDevice.fulfilled, (state, action) => {
        const device = action.payload;
        const roomId = device.room_id;
        if (state.byRoom[roomId]) {
          state.byRoom[roomId].push(device);
        } else {
          state.byRoom[roomId] = [device];
        }
      })
      .addCase(editDevice.fulfilled, (state, action) => {
        const device = action.payload;
        const roomId = device.room_id;
        if (state.byRoom[roomId]) {
          const idx = state.byRoom[roomId].findIndex(d => d.id === device.id);
          if (idx !== -1) state.byRoom[roomId][idx] = device;
        }
      })
      .addCase(removeDevice.fulfilled, (state, action) => {
        const id = action.payload;
        for (const roomId in state.byRoom) {
          state.byRoom[roomId] = state.byRoom[roomId].filter(d => d.id !== id);
        }
      })
      // ✅ FIXED: Proper state update
      .addCase(controlDeviceAction.fulfilled, (state, action) => {
        const { id, state: newState } = action.payload;
        for (const roomId in state.byRoom) {
          const dev = state.byRoom[roomId].find(d => d.id === id);
          if (dev) {
            dev.current_state = { ...dev.current_state, ...newState };
            break;
          }
        }
      })
      .addCase(syncDeviceState.fulfilled, (state, action) => {
        const { id, state: newState } = action.payload;
        for (const roomId in state.byRoom) {
          const dev = state.byRoom[roomId].find(d => d.id === id);
          if (dev) {
            dev.current_state = newState;
            break;
          }
        }
      });
  },
});

export const { updateDeviceState } = devicesSlice.actions;
export default devicesSlice.reducer;