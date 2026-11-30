import { createSelector } from '@reduxjs/toolkit';
import { selectGuestName, selectGuestAvatar } from '../slices/guestSlice';
import { selectRoom, selectConnectionStatus } from '../slices/roomSlice'; // removed selectHotelName
import { selectDeviceByCategory, selectAllDevices } from '../slices/deviceSlice';
import { selectExperiences, selectSelectedExperienceId } from '../slices/experienceSlice';
import { selectUnreadCount } from '../slices/notificationSlice';
import { selectAllExperiencesWithCustom } from './experienceSelectors';
import { formatDateAndTime } from '../../utils/date';
import { selectStay } from '../slices/authSlice';

export const selectHomeHeaderData = createSelector(
  [selectGuestName, selectGuestAvatar, selectUnreadCount],
  (name, avatarUrl, notificationCount) => ({
    name: name || 'User',
    avatarUrl: avatarUrl ?? undefined,
    notificationCount,
  })
);

export const selectHomeStayData = createSelector(
  [selectRoom, selectStay, selectConnectionStatus], // removed selectHotelName
  (room, stay, connectionStatus) => {
    const checkInFormatted = stay?.checkIn ? formatDateAndTime(stay.checkIn) : { date: '', time: '' };
    const checkOutFormatted = stay?.checkOut ? formatDateAndTime(stay.checkOut) : { date: '', time: '' };
    return {
      hotelName: stay?.hotelName || '', // ✅ now from stay
      roomName: room?.roomNumber ? `Room ${room.roomNumber}` : '',
      floor: stay?.floor ?? null,
      connectionStatus: connectionStatus || 'online',
      checkIn: checkInFormatted,
      checkOut: checkOutFormatted,
      stayProgress: 0,
    };
  }
);

export const selectHomeExperienceData = createSelector(
  [selectExperiences, selectSelectedExperienceId],
  (experiences, selectedExperienceId) => ({
    experiences,
    selectedExperienceId,
  })
);

export const selectHomeExperienceItems = createSelector(
  [selectAllExperiencesWithCustom],
  (experiences) =>
    experiences.map((exp) => ({
      id: exp.id,
      title: exp.title,
      iconName: exp.iconName,
      selected: exp.selected,
      disabled: exp.disabled || false,
    }))
);

export const selectHomeClimateDevice = createSelector(
  [selectDeviceByCategory('climate')],
  (devices) => (devices.length > 0 ? devices[0] : null)
);

export const selectHomeFanDevice = createSelector(
  [selectDeviceByCategory('fan')],
  (devices) => (devices.length > 0 ? devices[0] : null)
);

export const selectHomeClimateCardProps = createSelector(
  [selectHomeClimateDevice],
  (device) => {
    if (!device) return null;
    const { state } = device;
    return {
      isOn: state.isOn ?? false,
      currentTemperature: state.temperature ?? null,
      targetTemperature: state.targetTemperature ?? null,
    };
  }
);

export const selectHomeFanCardProps = createSelector(
  [selectHomeFanDevice],
  (device) => {
    if (!device) return null;
    return {
      isOn: device.state.isOn ?? false,
      speed: device.state.speed ?? null,
    };
  }
);

export const selectHomeDeviceCount = createSelector(
  [selectAllDevices],
  (devices) => devices.length
);