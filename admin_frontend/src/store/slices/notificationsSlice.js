import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getNotifications, createNotification, markRead, markAllRead, deleteNotification, getUnreadCount } from '../../api/notifications';
import toast from 'react-hot-toast';

export const fetchNotifications = createAsyncThunk('notifications/fetch', async (params, { rejectWithValue }) => {
  try {
    // BUG FIX: the filter UI always passed { type: '', is_read: '' } for "All", which
    // axios serialized as literal empty query params (?type=&is_read=) — the doc's
    // filters are optional and meant to be omitted entirely when not set.
    const cleanParams = Object.fromEntries(
      Object.entries(params || {}).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const res = await getNotifications(cleanParams);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load notifications');
  }
});

export const fetchUnreadCount = createAsyncThunk('notifications/unreadCount', async (_, { rejectWithValue }) => {
  try {
    const res = await getUnreadCount();
    return res.data.unreadCount;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to get unread count');
  }
});

export const addNotification = createAsyncThunk('notifications/add', async (data, { rejectWithValue }) => {
  try {
    const res = await createNotification(data);
    toast.success('Notification created');
    return res.data.notification;
  } catch (err) {
    const msg = err.response?.data?.error || 'Create failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const markNotificationRead = createAsyncThunk('notifications/markRead', async (id, { rejectWithValue, dispatch }) => {
  try {
    await markRead(id);
    dispatch(fetchUnreadCount());
    return id;
  } catch (err) {
    const msg = err.response?.data?.error || 'Mark read failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const markAllNotificationsRead = createAsyncThunk('notifications/markAllRead', async (_, { rejectWithValue, dispatch }) => {
  try {
    await markAllRead();
    toast.success('All notifications marked as read');
    dispatch(fetchUnreadCount());
    return true;
  } catch (err) {
    const msg = err.response?.data?.error || 'Mark all read failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const removeNotification = createAsyncThunk('notifications/remove', async (id, { rejectWithValue, dispatch }) => {
  try {
    await deleteNotification(id);
    toast.success('Notification deleted');
    dispatch(fetchUnreadCount());
    return id;
  } catch (err) {
    const msg = err.response?.data?.error || 'Delete failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

const initialState = {
  list: [],
  unreadCount: 0,
  total: 0,
  isLoading: false,
  error: null,
};

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.list = action.payload.notifications || [];
        state.total = action.payload.count || 0;
        state.unreadCount = action.payload.unreadCount || 0;
      })
      .addCase(fetchNotifications.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(fetchUnreadCount.fulfilled, (state, action) => { state.unreadCount = action.payload; })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const id = action.payload;
        const notif = state.list.find(n => n.id === id);
        if (notif) notif.isRead = true;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.list.forEach(n => n.isRead = true);
        state.unreadCount = 0;
      })
      .addCase(removeNotification.fulfilled, (state, action) => {
        state.list = state.list.filter(n => n.id !== action.payload);
        state.total = state.list.length;
      });
  },
});

export default notificationsSlice.reducer;