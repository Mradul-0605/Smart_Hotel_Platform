import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getProviders, createProvider, updateProvider, deleteProvider, discoverProvider, healthCheck, reconnectProvider, reinitializeAll, autoDiscoverAll } from '../../api/providers';
import toast from 'react-hot-toast';

export const fetchProviders = createAsyncThunk('providers/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await getProviders();
    return res.data.providers;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load providers');
  }
});

export const addProvider = createAsyncThunk('providers/add', async (data, { rejectWithValue }) => {
  try {
    const res = await createProvider(data);
    toast.success('Provider created');
    return res.data.provider;
  } catch (err) {
    const msg = err.response?.data?.error || 'Create failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const editProvider = createAsyncThunk('providers/edit', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await updateProvider(id, data);
    toast.success('Provider updated');
    return res.data.provider;
  } catch (err) {
    const msg = err.response?.data?.error || 'Update failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const removeProvider = createAsyncThunk('providers/remove', async (id, { rejectWithValue }) => {
  try {
    await deleteProvider(id);
    toast.success('Provider deleted');
    return id;
  } catch (err) {
    const msg = err.response?.data?.error || 'Delete failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const discoverProviderDevices = createAsyncThunk('providers/discover', async (id, { rejectWithValue }) => {
  try {
    const res = await discoverProvider(id);
    toast.success('Discovery completed');
    return { providerId: id, devices: res.data.devices };
  } catch (err) {
    const msg = err.response?.data?.error || 'Discovery failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const checkProviderHealth = createAsyncThunk('providers/health', async (id, { rejectWithValue }) => {
  try {
    const res = await healthCheck(id);
    return { providerId: id, healthy: res.data.healthy };
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Health check failed');
  }
});

export const reconnectProviderAction = createAsyncThunk('providers/reconnect', async (id, { rejectWithValue }) => {
  try {
    const res = await reconnectProvider(id);
    toast.success('Provider reconnected');
    return res.data.provider;
  } catch (err) {
    const msg = err.response?.data?.error || 'Reconnect failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const reinitializeAllProviders = createAsyncThunk('providers/reinitializeAll', async (_, { rejectWithValue }) => {
  try {
    const res = await reinitializeAll();
    toast.success('All providers reinitialized');
    return res.data.providers;
  } catch (err) {
    const msg = err.response?.data?.error || 'Reinitialize failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const autoDiscoverAllProviders = createAsyncThunk('providers/autoDiscover', async (_, { rejectWithValue }) => {
  try {
    const res = await autoDiscoverAll();
    toast.success(`Auto-discovery completed: ${res.data.totalDevices} devices found`);
    return res.data;
  } catch (err) {
    const msg = err.response?.data?.error || 'Auto-discovery failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

const initialState = { data: [], isLoading: false, error: null, discovered: {} };

const providersSlice = createSlice({
  name: 'providers',
  initialState,
  reducers: {
    clearDiscovered: (state) => { state.discovered = {}; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProviders.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchProviders.fulfilled, (state, action) => { state.isLoading = false; state.data = action.payload; })
      .addCase(fetchProviders.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(addProvider.fulfilled, (state, action) => { state.data.push(action.payload); })
      .addCase(editProvider.fulfilled, (state, action) => {
        const idx = state.data.findIndex(p => p.id === action.payload.id);
        if (idx !== -1) state.data[idx] = action.payload;
      })
      .addCase(removeProvider.fulfilled, (state, action) => {
        state.data = state.data.filter(p => p.id !== action.payload);
      })
      .addCase(discoverProviderDevices.fulfilled, (state, action) => {
        state.discovered[action.payload.providerId] = action.payload.devices;
      })
      .addCase(reconnectProviderAction.fulfilled, (state, action) => {
        const idx = state.data.findIndex(p => p.id === action.payload.id);
        if (idx !== -1) state.data[idx] = action.payload;
      })
      .addCase(reinitializeAllProviders.fulfilled, (state, action) => {
        state.data = action.payload;
      });
  },
});

export const { clearDiscovered } = providersSlice.actions;
export default providersSlice.reducer;