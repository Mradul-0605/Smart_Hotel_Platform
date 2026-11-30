import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { sendNotification as sendNotificationApi } from '../../api/guest';

const initialState = {
  sending: false,
  error: null,
  notifications: [],
  unreadCount: 0,
};

export const sendNotification = createAsyncThunk(
  'notification/send',
  async ({ type, message }, { rejectWithValue }) => {
    try {
      const response = await sendNotificationApi(type, message);
      // Backend returns { success: true, message: ..., notification: {...} }
      // The notification object contains: id, type, roomId, roomNumber, guestName, message, time, isRead
      return response.data.notification;
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to send notification';
      return rejectWithValue(msg);
    }
  }
);

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    // Local mark as read (UI only – does not sync to backend)
    markNotificationAsRead: (state, action) => {
      const id = action.payload;
      const notif = state.notifications.find(n => n.id === id);
      if (notif && !notif.isRead) {
        notif.isRead = true;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    },
    // For future use: when backend supports fetching, we can replace local list
    setNotifications: (state, action) => {
      state.notifications = action.payload;
      state.unreadCount = action.payload.filter(n => !n.isRead).length;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendNotification.pending, (state) => {
        state.sending = true;
        state.error = null;
      })
      .addCase(sendNotification.fulfilled, (state, action) => {
        state.sending = false;
        const notif = {
          id: action.payload.id || Date.now().toString(),
          type: action.payload.type || 'reception',
          message: action.payload.message || '',
          roomNumber: action.payload.roomNumber || 'Unknown',
          guestName: action.payload.guestName || 'You',
          time: action.payload.time || new Date().toISOString(),
          isRead: action.payload.isRead || false,
        };
        // Prevent duplicate if the same notification already exists
        const existing = state.notifications.find(n => n.id === notif.id);
        if (!existing) {
          state.notifications.unshift(notif);
          state.unreadCount += 1;
        }
      })
      .addCase(sendNotification.rejected, (state, action) => {
        state.sending = false;
        state.error = action.payload || 'Failed to send notification';
      });
  },
});

export const { clearError, markNotificationAsRead, setNotifications } = notificationSlice.actions;

export const selectNotifications = (state) => state.notification.notifications;
export const selectUnreadCount = (state) => state.notification.unreadCount;
export const selectNotificationSending = (state) => state.notification.sending;
export const selectNotificationError = (state) => state.notification.error;

export default notificationSlice.reducer;