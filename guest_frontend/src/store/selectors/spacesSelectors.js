import { createSelector } from '@reduxjs/toolkit';
import { selectRoom, selectRoomSections } from '../slices/roomSlice';
import { selectAllDevices } from '../slices/deviceSlice';
import { selectUnreadCount } from '../slices/notificationSlice';

export const selectSpacesHeaderData = createSelector([selectRoom, selectUnreadCount], (room, notificationCount) => ({
  title: 'Spaces',
  subtitle: room?.roomNumber ? `Room ${room.roomNumber}` : '',
  avatarUrl: undefined,
  notificationCount
}));

// Each section's devices, temperature (from climate device), and count
export const selectSpacesSectionsWithDevices = createSelector(
  [selectRoomSections, selectAllDevices],
  (sections, allDevices) => {
    if (!sections) return [];
    return sections.map(section => {
      const sectionDevices = allDevices.filter(d => d.sectionId === section.id);
      const climateDevice = sectionDevices.find(d => d.category === 'climate');
      const temperature = climateDevice?.state?.temperature ?? null;
      return {
        id: section.id,
        name: section.name,
        display_order: section.display_order,
        deviceCount: sectionDevices.length,
        temperature,
      };
    });
  }
);

export const selectSpacesSections = createSelector(
  [selectSpacesSectionsWithDevices],
  sectionsWithDevices => sectionsWithDevices
);

export const selectSpacesRoomData = createSelector(
  [selectAllDevices],
  (allDevices) => {
    const activeDevices = allDevices.filter(d => d.state?.isOn === true).length;
    return { activeDevices };
  }
);