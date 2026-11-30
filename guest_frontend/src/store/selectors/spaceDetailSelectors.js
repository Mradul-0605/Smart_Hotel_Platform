import { createSelector } from '@reduxjs/toolkit';
import { selectRoom } from '../slices/roomSlice';
import { selectDeviceByCategory } from '../slices/deviceSlice';

export const selectSpaceDetailHeader = createSelector([selectRoom], room => ({
  title: room?.roomNumber ? `Room ${room.roomNumber}` : '',
  subtitle: 'Personalize your stay'
}));

const getDevicesForSection = (devices, sectionId) => {
  if (!devices || !sectionId) return [];
  const sectionIdStr = String(sectionId);
  return devices.filter(d => String(d.sectionId) === sectionIdStr);
};

// Aggregated lighting card per section
export const selectLightingCards = (sectionId) => createSelector(
  [selectDeviceByCategory('lighting')],
  (devices) => {
    const filtered = getDevicesForSection(devices, sectionId);
    if (filtered.length === 0) return [];

    // Compute aggregated properties
    const anyOn = filtered.some(d => d.state.isOn === true);

    // Brightness: all same value? else null
    const brightnessValues = filtered.map(d => d.state.brightness).filter(v => v !== null && v !== undefined);
    const brightness = brightnessValues.length === filtered.length && brightnessValues.every(v => v === brightnessValues[0])
      ? brightnessValues[0]
      : null;

    // Color temperature: all same value? else null
    const colorTempValues = filtered.map(d => d.state.colorTemperature).filter(v => v !== null && v !== undefined);
    const colorTemperature = colorTempValues.length === filtered.length && colorTempValues.every(v => v === colorTempValues[0])
      ? colorTempValues[0]
      : null;

    // Experience: all same non‑null experience? else "Custom"
    const expValues = filtered.map(d => d.state.experience).filter(v => v && v !== null && v !== undefined);
    const experience = expValues.length === filtered.length && expValues.every(v => v === expValues[0])
      ? expValues[0]
      : 'Custom';

    // Merge capabilities (OR)
    const capabilities = filtered.reduce((acc, d) => {
      (d.capabilities || []).forEach(cap => {
        if (!acc.includes(cap)) acc.push(cap);
      });
      return acc;
    }, []);

    return [{
      id: filtered[0].id, // use first device id as key (all lights share the same card)
      title: 'Lighting',
      currentExperience: experience,
      isOn: anyOn,
      brightness,
      colorTemperature,
      capabilities,
    }];
  }
);

// Other category selectors remain unchanged
export const selectClimateCards = (sectionId) => createSelector(
  [selectDeviceByCategory('climate')],
  (devices) => {
    const filtered = getDevicesForSection(devices, sectionId);
    return filtered.map(d => ({
      id: d.id,
      isOn: d.state.isOn ?? false,
      currentTemperature: d.state.temperature ?? null,
      targetTemperature: d.state.targetTemperature ?? null
    }));
  }
);

export const selectFanCards = (sectionId) => createSelector(
  [selectDeviceByCategory('fan')],
  (devices) => {
    const filtered = getDevicesForSection(devices, sectionId);
    return filtered.map(d => ({
      id: d.id,
      isOn: d.state.isOn ?? false,
      speed: d.state.speed ?? null,
      sleep: d.state.sleep ?? false,
      timer: d.state.timer ?? 0,
    }));
  }
);

export const selectCurtainCards = (sectionId) => createSelector(
  [selectDeviceByCategory('curtain')],
  (devices) => {
    const filtered = getDevicesForSection(devices, sectionId);
    return filtered.map(d => ({
      id: d.id,
      isOpen: d.state.isOpen ?? false,
      position: d.state.position ?? null
    }));
  }
);