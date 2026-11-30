import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getLayout } from '../../api/guest';
import { logout } from './authSlice';

const initialState = {
  currentRoom: null,
  sections: [],
  hotelName: '',
  connectionStatus: 'online',
  wifiNetwork: '',
  wifiPassword: '',
  loading: false,
  error: null,
};

export const fetchRoomData = createAsyncThunk(
  'room/fetchData',
  async (_, { getState, rejectWithValue }) => {
    const state = getState();
    if (!state.auth.isAuthenticated || !state.auth.hasActiveStay) {
      return { room: null, sections: [] };
    }

    try {
      const res = await getLayout();
      const data = res.data;
      const room = data.room || {};
      const sections = data.sections || [];
      const sortedSections = sections
        .filter(s => s && typeof s === 'object')
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
        .map(s => ({
          id: s.id,
          name: s.name,
          display_order: s.display_order || 0,
          devices: (s.devices || [])
            .filter(d => d && typeof d === 'object')
            .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
            .map(d => ({
              id: d.id,
              name: d.name,
              category: d.category,
              icon: d.icon,
              capabilities: d.capabilities || [],
              current_state: d.current_state || {},
              display_order: d.display_order || 0,
              provider: d.provider || null,
              sectionId: s.id,
            })),
        }));

      return {
        room: {
          id: room.id,
          roomNumber: room.room_number,
          roomType: room.room_type,
          capacity: room.capacity,
          status: room.status,
        },
        sections: sortedSections,
      };
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to load room');
    }
  }
);

const roomSlice = createSlice({
  name: 'room',
  initialState,
  reducers: {
    // temperature and activeDevices are now derived, so no reducers needed
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoomData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoomData.fulfilled, (state, action) => {
        state.loading = false;
        const { room, sections } = action.payload;
        if (room) {
          state.currentRoom = {
            id: room.id,
            roomNumber: room.roomNumber,
            roomType: room.roomType,
            capacity: room.capacity,
            status: room.status,
          };
        } else {
          state.currentRoom = null;
        }
        state.sections = sections || [];
        state.error = null;
      })
      .addCase(fetchRoomData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch room data';
      })
      .addCase('auth/restoreSession/fulfilled', (state, action) => {
        if (!action.payload.isAuthenticated) {
          Object.assign(state, initialState);
        }
      })
      .addCase(logout.fulfilled, (state) => {
        Object.assign(state, initialState);
      });
  },
});

export const { /* no reducers */ } = roomSlice.actions;
export const selectRoom = (state) => state.room.currentRoom;
export const selectRoomSections = (state) => state.room.sections;
export const selectHotelName = (state) => state.room.hotelName;
export const selectConnectionStatus = (state) => state.room.connectionStatus;
export const selectWifiNetwork = (state) => state.room.wifiNetwork;
export const selectWifiPassword = (state) => state.room.wifiPassword;
export const selectRoomLoading = (state) => state.room.loading;
export const selectRoomError = (state) => state.room.error;

export default roomSlice.reducer;