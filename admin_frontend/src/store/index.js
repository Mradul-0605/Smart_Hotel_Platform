import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import hotelReducer from './slices/hotelSlice';
import floorsReducer from './slices/floorsSlice';
import roomsReducer from './slices/roomsSlice';
import sectionsReducer from './slices/sectionsSlice';
import devicesReducer from './slices/devicesSlice';
import providersReducer from './slices/providersSlice';
import guestsReducer from './slices/guestsSlice';
import staysReducer from './slices/staysSlice';
import experiencesReducer from './slices/experiencesSlice';
import notificationsReducer from './slices/notificationsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    hotel: hotelReducer,
    floors: floorsReducer,
    rooms: roomsReducer,
    sections: sectionsReducer,
    devices: devicesReducer,
    providers: providersReducer,
    guests: guestsReducer,
    stays: staysReducer,
    experiences: experiencesReducer,
    notifications: notificationsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});