import apiClient from './apiClient';

// POST /api/guest/devices/:deviceId/control -- action/value as documented
// (turn_on, turn_off, set_brightness, set_temperature, set_position, set_state,
// or a raw "domain.service" string). The backend re-checks that deviceId
// belongs to the guest's current room on every call -- this is enforced
// server-side (guestController.controlDevice), not just hidden in the UI.
export const controlDevice = (deviceId, action, value) =>
  apiClient.post(`/guest/devices/${deviceId}/control`, { action, value });
