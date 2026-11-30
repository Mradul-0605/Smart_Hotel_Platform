import { createSelector } from '@reduxjs/toolkit';
import { selectPreferences } from '../slices/preferencesSlice';
export const selectPreferencesData = createSelector([selectPreferences], prefs => ({
  notificationsEnabled: prefs.notificationsEnabled,
  accessibilityEnabled: prefs.accessibilityEnabled,
  selectedLanguage: prefs.selectedLanguage
}));
