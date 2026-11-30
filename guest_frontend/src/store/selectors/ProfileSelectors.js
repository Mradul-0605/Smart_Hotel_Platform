import { createSelector } from '@reduxjs/toolkit';
import { selectGuestName, selectGuestUsername, selectGuestAvatar } from '../slices/guestSlice';
import { selectRoom, selectWifiNetwork, selectWifiPassword } from '../slices/roomSlice';
import { selectUnreadCount } from '../slices/notificationSlice';
import { formatDateAndTime } from '../../utils/date';
import { selectStay } from '../slices/authSlice';
import { WIFI_CONFIG } from '../../constants/wifi';

export const selectProfileHeaderData = createSelector(
  [selectGuestName, selectGuestUsername, selectGuestAvatar, selectUnreadCount],
  (name, username, avatarUrl, notificationCount) => ({
    name: name || 'User',
    username: username || '',
    avatarUrl: avatarUrl ?? undefined,
    notificationCount
  })
);

export const selectProfileStayInfo = createSelector(
  [selectRoom, selectStay],
  (room, stay) => {
    const checkInFormatted = stay?.checkIn ? formatDateAndTime(stay.checkIn) : { date: '', time: '' };
    const checkOutFormatted = stay?.checkOut ? formatDateAndTime(stay.checkOut) : { date: '', time: '' };
    let duration = '';
    if (stay?.checkIn && stay?.checkOut) {
      const diff = new Date(stay.checkOut) - new Date(stay.checkIn);
      const nights = Math.ceil(diff / (1000 * 60 * 60 * 24));
      duration = nights > 0 ? `${nights} Night${nights > 1 ? 's' : ''}` : 'Same day';
    }
    return {
      room: room?.roomNumber ? `Room ${room.roomNumber}` : '',
      floor: stay?.floor != null ? `${stay.floor}` : '',
      guests: 'Two Guests',
      checkIn: checkInFormatted,
      duration: duration || '—',
      checkOut: checkOutFormatted,
    };
  }
);

export const selectProfileWifiData = createSelector(
  [selectWifiNetwork, selectWifiPassword],
  (networkName, password) => ({
    networkName: networkName || WIFI_CONFIG.networkName,
    password: password || WIFI_CONFIG.password,
  })
);

// Static selector – no memoization needed, data never changes
export const selectProfileSettingsItems = () => [{
  id: 'preferences',
  title: 'Preferences',
  subtitle: 'Notifications, Language, Accessibility'
}, {
  id: 'security',
  title: 'Account Security',
  subtitle: 'Password and security settings'
}, {
  id: 'support',
  title: 'Support',
  subtitle: 'Help center and contact options'
}];