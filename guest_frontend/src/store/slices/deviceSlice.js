import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { controlDevice as controlDeviceApi } from '../../api/devices';
import { lightingMasterControl as lightingMasterControlApi } from '../../api/guest';
import { fetchRoomData } from './roomSlice';

const initialState = {
  devices: [],
  loading: false,
  error: null,
  loadingDevices: {}, // deviceId -> true/false
};

const mapCategory = (backendCategory, name = '') => {
  const lower = name.toLowerCase();
  switch (backendCategory) {
    case 'light':
    case 'switch':
    case 'outlet':
      return 'lighting';
    case 'climate':
      return 'climate';
    case 'fan':
      return 'fan';
    case 'cover':
      return 'curtain';
    case 'media_player':
      return lower.includes('tv') || lower.includes('television') ? 'tv' : 'music';
    default:
      return 'other';
  }
};

const mapState = (category, currentState = {}) => {
  const attrs = currentState.attributes || {};
  const isOn = currentState.state === 'on' || currentState.power === true;
  switch (category) {
    case 'lighting':
      return {
        isOn,
        experience: attrs.experience,
        brightness: currentState.brightness ?? attrs.brightness ?? null,
        colorTemperature:
        currentState.temperature ??
        currentState.color_temperature ??
        attrs.color_temperature ??
        null,
      };
    case 'climate':
      return {
        isOn,
        temperature: attrs.current_temperature ?? currentState.temperature ?? null,
        targetTemperature: attrs.temperature ?? currentState.targetTemperature ?? null,
      };
    case 'fan':
      return {
        isOn,
        speed: currentState.speed ?? null,
        sleep: currentState.sleep ?? false,
        timer: currentState.timer ?? 0,
      };
    case 'curtain': {
      const position = attrs.current_position ?? currentState.position ?? 0;
      return { isOpen: position > 0, position };
    }
    case 'tv':
      return {
        isOn,
        channel: attrs.source ?? currentState.channel ?? null,
        volume: attrs.volume_level != null ? Math.round(attrs.volume_level * 100) : currentState.volume ?? null,
      };
    case 'music':
      return {
        isOn,
        isPlaying: currentState.state === 'playing',
        trackName: attrs.media_title ?? null,
        artistName: attrs.media_artist ?? null,
        volume: currentState.volume ?? null,
      };
    default:
      return { isOn };
  }
};

// Individual device control (unchanged)
export const controlDevice = createAsyncThunk(
  'device/control',
  async ({ deviceId, action, value, previousState }, { rejectWithValue }) => {
    try {
      await controlDeviceApi(deviceId, action, value);
      return { deviceId };
    } catch (err) {
      const msg = err.response?.data?.error || 'Command failed';
      return rejectWithValue({ deviceId, msg, previousState });
    }
  }
);

// Lighting master control – affects ALL lights in the room
export const lightingMasterControl = createAsyncThunk(
  'device/lightingMasterControl',
  async ({ action, value, previousState }, { rejectWithValue }) => {
    try {
      await lightingMasterControlApi(action, value);
      return { action, value };
    } catch (err) {
      const msg = err.response?.data?.error || 'Lighting command failed';
      return rejectWithValue({ action, value, previousState, msg });
    }
  }
);

const deviceSlice = createSlice({
  name: 'device',
  initialState,
  reducers: {
    updateDeviceState: (state, action) => {
      const device = state.devices.find((d) => d.id === action.payload.id);
      if (device) {
        device.state = { ...device.state, ...action.payload.state };
      }
    },
    // Used for optimistic update of all lights
    updateDevicesState: (state, action) => {
  const updates = action.payload;

  if (!Array.isArray(updates)) {
    return;
  }

  updates.forEach(({ id, state: deviceState }) => {
    const device = state.devices.find((d) => d.id === id);

    if (device) {
      device.state = {
        ...device.state,
        ...deviceState,
      };
    }
  });
},
    setAllDevicesPower: (state, action) => {
      const value = action.payload;
      state.devices.forEach((device) => {
        if ('isOn' in device.state) {
          device.state.isOn = value;
        }
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoomData.fulfilled, (state, action) => {
        const { sections } = action.payload;
        const allDevices = (sections || []).flatMap((s) => s.devices || []);
        state.devices = allDevices.map((d) => {
          const frontendCategory = mapCategory(d.category, d.name);
          return {
            id: d.id,
            name: d.name,
            category: frontendCategory,
            backendCategory: d.category,
            icon: d.icon,
            capabilities: d.capabilities || [],
            current_state: d.current_state || {},
            provider: d.provider || null,
            sectionId: d.sectionId,
            display_order: d.display_order || 0,
            state: mapState(frontendCategory, d.current_state),
          };
        });
        state.error = null;
      })
      .addCase(fetchRoomData.rejected, (state) => {
        // keep existing devices
      })
      .addCase(controlDevice.pending, (state, action) => {
        const { deviceId } = action.meta.arg;
        state.loadingDevices[deviceId] = true;
      })
      .addCase(controlDevice.fulfilled, (state, action) => {
        const { deviceId } = action.payload;
        delete state.loadingDevices[deviceId];
      })
      .addCase(controlDevice.rejected, (state, action) => {
        const { deviceId, previousState } = action.payload || {};
        delete state.loadingDevices[deviceId];
        if (previousState && deviceId) {
          const device = state.devices.find((d) => d.id === deviceId);
          if (device) {
            device.state = previousState;
          }
        }
      })
      .addCase(lightingMasterControl.pending, (state, action) => {
        // We don't use per‑device loading for master; handled in component
      })
      .addCase(lightingMasterControl.fulfilled, (state, action) => {
        // Optimistic update was applied; we keep it and fetch room data later
      })
      .addCase(lightingMasterControl.rejected, (state, action) => {
        const { previousState } = action.payload || {};
        if (previousState && Array.isArray(previousState)) {
          // Restore each device's state from the captured snapshot
          previousState.forEach((deviceState) => {
            const device = state.devices.find((d) => d.id === deviceState.id);
            if (device) {
              device.state = deviceState.state;
            }
          });
        }
      })
      .addCase('auth/restoreSession/fulfilled', (state, action) => {
        if (!action.payload.isAuthenticated) {
          Object.assign(state, initialState);
        }
      })
      .addCase('auth/logout/fulfilled', (state) => {
        Object.assign(state, initialState);
      });
  },
});

export const { updateDeviceState, updateDevicesState, setAllDevicesPower } = deviceSlice.actions;

export const selectAllDevices = (state) => state.device.devices;
export const selectDeviceByCategory = (category) => (state) =>
  state.device.devices.filter((device) => device.category === category);
export const selectDeviceById = (id) => (state) =>
  state.device.devices.find((device) => device.id === id);
export const selectDeviceLoadingMap = (state) => state.device.loadingDevices;

export default deviceSlice.reducer;