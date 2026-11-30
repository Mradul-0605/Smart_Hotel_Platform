import { configureStore, combineReducers } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import guestReducer from './slices/guestSlice';
import roomReducer from './slices/roomSlice';
import deviceReducer from './slices/deviceSlice';
import experienceReducer from './slices/experienceSlice';
import notificationReducer from './slices/notificationSlice';
import preferencesReducer from './slices/preferencesSlice';
const rootReducer = combineReducers({
  auth: authReducer,
  guest: guestReducer,
  room: roomReducer,
  device: deviceReducer,
  experience: experienceReducer,
  notification: notificationReducer,
  preferences: preferencesReducer
});
export const store = configureStore({
  reducer: rootReducer,
  middleware: getDefaultMiddleware => getDefaultMiddleware({
    serializableCheck: false
  })
});
