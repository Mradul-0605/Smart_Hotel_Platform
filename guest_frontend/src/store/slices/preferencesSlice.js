import { createSlice } from '@reduxjs/toolkit';
const initialState = {
  notificationsEnabled: true,
  accessibilityEnabled: false,
  selectedLanguage: 'English',
  loading: false,
  error: null
};
const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    toggleNotifications: state => {
      state.notificationsEnabled = !state.notificationsEnabled;
    },
    toggleAccessibility: state => {
      state.accessibilityEnabled = !state.accessibilityEnabled;
    },
    setLanguage: (state, action) => {
      state.selectedLanguage = action.payload;
    }
  }
});
export const {
  toggleNotifications,
  toggleAccessibility,
  setLanguage
} = preferencesSlice.actions;
export const selectPreferences = state => state.preferences;
export const selectNotificationsEnabled = state => state.preferences.notificationsEnabled;
export const selectAccessibilityEnabled = state => state.preferences.accessibilityEnabled;
export const selectSelectedLanguage = state => state.preferences.selectedLanguage;
export default preferencesSlice.reducer;
