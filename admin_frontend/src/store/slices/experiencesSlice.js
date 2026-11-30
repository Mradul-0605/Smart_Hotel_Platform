import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getExperiences, getExperiencesByRoom, createExperience, updateExperience, deleteExperience, addAction, removeAction, assignExperience, unassignExperience, executeExperienceAdmin } from '../../api/experiences';
import toast from 'react-hot-toast';

export const fetchExperiences = createAsyncThunk('experiences/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await getExperiences();
    return res.data.experiences;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load experiences');
  }
});

export const fetchExperiencesByRoom = createAsyncThunk('experiences/fetchByRoom', async (roomId, { rejectWithValue }) => {
  try {
    const res = await getExperiencesByRoom(roomId);
    return { roomId, experiences: res.data.experiences };
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load room experiences');
  }
});

export const addExperience = createAsyncThunk('experiences/add', async (data, { rejectWithValue }) => {
  try {
    const res = await createExperience(data);
    toast.success('Experience created');
    return res.data.experience;
  } catch (err) {
    const msg = err.response?.data?.error || 'Create failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const editExperience = createAsyncThunk('experiences/edit', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await updateExperience(id, data);
    toast.success('Experience updated');
    return res.data.experience;
  } catch (err) {
    const msg = err.response?.data?.error || 'Update failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const removeExperience = createAsyncThunk('experiences/remove', async (id, { rejectWithValue }) => {
  try {
    await deleteExperience(id);
    toast.success('Experience deleted');
    return id;
  } catch (err) {
    const msg = err.response?.data?.error || 'Delete failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const addExperienceAction = createAsyncThunk('experiences/addAction', async ({ experienceId, data }, { rejectWithValue }) => {
  try {
    const res = await addAction(experienceId, data);
    toast.success('Action added');
    return { experienceId, action: res.data.action };
  } catch (err) {
    const msg = err.response?.data?.error || 'Add action failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const removeExperienceAction = createAsyncThunk('experiences/removeAction', async ({ experienceId, actionId }, { rejectWithValue }) => {
  try {
    await removeAction(experienceId, actionId);
    toast.success('Action removed');
    return { experienceId, actionId };
  } catch (err) {
    const msg = err.response?.data?.error || 'Remove action failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const assignExperienceToRoom = createAsyncThunk('experiences/assign', async ({ experienceId, roomId }, { rejectWithValue }) => {
  try {
    await assignExperience(experienceId, roomId);
    toast.success('Experience assigned to room');
    return { experienceId, roomId };
  } catch (err) {
    const msg = err.response?.data?.error || 'Assign failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const unassignExperienceFromRoom = createAsyncThunk('experiences/unassign', async ({ experienceId, roomId }, { rejectWithValue }) => {
  try {
    await unassignExperience(experienceId, roomId);
    toast.success('Experience unassigned from room');
    return { experienceId, roomId };
  } catch (err) {
    const msg = err.response?.data?.error || 'Unassign failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

export const executeExperienceInRoom = createAsyncThunk('experiences/execute', async ({ experienceId, roomId }, { rejectWithValue }) => {
  try {
    const res = await executeExperienceAdmin(experienceId, roomId);
    toast.success(`Executed: ${res.data.experience}`);
    return res.data;
  } catch (err) {
    const msg = err.response?.data?.error || 'Execution failed';
    toast.error(msg);
    return rejectWithValue(msg);
  }
});

const initialState = {
  list: [],
  byRoom: {},
  isLoading: false,
  error: null,
  executionResult: null,
};

const experiencesSlice = createSlice({
  name: 'experiences',
  initialState,
  reducers: {
    clearExecutionResult: (state) => { state.executionResult = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchExperiences.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(fetchExperiences.fulfilled, (state, action) => { state.isLoading = false; state.list = action.payload; })
      .addCase(fetchExperiences.rejected, (state, action) => { state.isLoading = false; state.error = action.payload; })
      .addCase(fetchExperiencesByRoom.fulfilled, (state, action) => {
        state.byRoom[action.payload.roomId] = action.payload.experiences;
      })
      .addCase(addExperience.fulfilled, (state, action) => { state.list.push(action.payload); })
      .addCase(editExperience.fulfilled, (state, action) => {
        const idx = state.list.findIndex(e => e.id === action.payload.id);
        if (idx !== -1) state.list[idx] = action.payload;
      })
      .addCase(removeExperience.fulfilled, (state, action) => {
        state.list = state.list.filter(e => e.id !== action.payload);
      })
      .addCase(addExperienceAction.fulfilled, (state, action) => {
        const exp = state.list.find(e => e.id === action.payload.experienceId);
        if (exp) {
          if (!exp.ExperienceActions) exp.ExperienceActions = [];
          exp.ExperienceActions.push(action.payload.action);
        }
      })
      .addCase(removeExperienceAction.fulfilled, (state, action) => {
        const exp = state.list.find(e => e.id === action.payload.experienceId);
        if (exp && exp.ExperienceActions) {
          exp.ExperienceActions = exp.ExperienceActions.filter(a => a.id !== action.payload.actionId);
        }
      })
      .addCase(executeExperienceInRoom.fulfilled, (state, action) => {
        state.executionResult = action.payload;
      });
  },
});

export const { clearExecutionResult } = experiencesSlice.actions;
export default experiencesSlice.reducer;