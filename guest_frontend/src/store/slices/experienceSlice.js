import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getExperiences } from '../../api/guest';
import { executeExperience as executeExperienceApi } from '../../api/experiences';
import { fetchRoomData } from './roomSlice';

const initialState = {
  experiences: [],
  selectedExperienceId: null,
  loading: false,
  error: null,
};

export const fetchExperiences = createAsyncThunk('experience/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const res = await getExperiences();
    return res.data.experiences || [];
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to load experiences');
  }
});

export const selectExperience = createAsyncThunk(
  'experience/select',
  async (id, { dispatch, rejectWithValue }) => {
    // Frontend-only Custom experience – no backend call
    if (id === 'custom') {
      return id;
    }

    try {
      await executeExperienceApi(id);
      // Wait for room data to be fully refreshed before resolving
      await dispatch(fetchRoomData()).unwrap();
      return id;
    } catch (err) {
      const msg = err.response?.data?.error || 'Could not run this experience';
      return rejectWithValue(msg);
    }
  }
);

const experienceSlice = createSlice({
  name: 'experience',
  initialState,
  reducers: {
    setSelectedExperience: (state, action) => {
      state.selectedExperienceId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchExperiences.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExperiences.fulfilled, (state, action) => {
        state.loading = false;
        state.experiences = action.payload.map((exp) => ({
          id: exp.id,
          title: exp.name,
          icon: exp.icon || 'SparklesIcon',
          disabled: false,
        }));
      })
      .addCase(fetchExperiences.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch experiences';
      })
      .addCase(selectExperience.fulfilled, (state, action) => {
        state.selectedExperienceId = action.payload;
      });
  },
});

export const { setSelectedExperience } = experienceSlice.actions;
export const selectExperiences = (state) => state.experience.experiences;
export const selectSelectedExperienceId = (state) => state.experience.selectedExperienceId;
export default experienceSlice.reducer;