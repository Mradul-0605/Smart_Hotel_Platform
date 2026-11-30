// src/services/device/MasterControlService.js
const { Device, ActiveStay } = require('../../models');
const { getProviderManager } = require('../../providers');
const { getIO } = require('../../socket');
const logger = require('../../utils/logger');
const { AppError } = require('../../middleware/errorHandler');
const { MASTER_ACTIONS } = require('../../config/constants');

class MasterControlService {
    async executeMasterControl(guestId, roomId, action, value = null) {
        const stay = await ActiveStay.findOne({
            where: { guest_id: guestId, room_id: roomId, is_active: true }
        });
        if (!stay) {
            throw new AppError('No active stay found for this room', 403);
        }
        const devices = await Device.findAll({
            where: { room_id: roomId, is_visible: true },
            include: ['provider']
        });
        if (devices.length === 0) {
            throw new AppError('No devices found in this room', 404);
        }
        const targetDevices = this._getTargetDevices(devices, action);
        if (targetDevices.length === 0) {
            throw new AppError(`No devices found for action: ${action}`, 404);
        }
        const providerManager = getProviderManager();
        const results = [];
        const io = getIO();
        const promises = targetDevices.map(async (device) => {
            try {
                const command = this._buildCommand(action, value, device);
                const controlResult = await providerManager.controlDevice(
                    device.provider_id,
                    device.provider_device_id,
                    command
                );
                const newState = await providerManager.getDeviceState(
                    device.provider_id,
                    device.provider_device_id
                );
                if (newState) {
                    await device.update({ current_state: newState });
                }
                io.to(`room_${roomId}`).emit('device:state-update', {
                    deviceId: device.id,
                    deviceName: device.name,
                    state: newState || {}
                });
                results.push({
                    deviceId: device.id,
                    deviceName: device.name,
                    success: true,
                    state: newState,
                    gatewayResponse: (controlResult && controlResult.gatewayResponse) || {}
                });
                return { success: true };
            } catch (error) {
                logger.error(`Failed to control device ${device.id}:`, error);
                results.push({ deviceId: device.id, deviceName: device.name, success: false, error: error.message });
                return { success: false, error: error.message };
            }
        });
        await Promise.all(promises);
        io.to(`room_${roomId}`).emit('master-control:completed', {
            action, value, results, timestamp: new Date()
        });
        return {
            action,
            value,
            totalDevices: targetDevices.length,
            successCount: results.filter(r => r.success).length,
            failureCount: results.filter(r => !r.success).length,
            results
        };
    }

    _getTargetDevices(devices, action) {
        const actionMap = {
            [MASTER_ACTIONS.ALL_LIGHTS_ON]: (d) => d.category === 'light',
            [MASTER_ACTIONS.ALL_LIGHTS_OFF]: (d) => d.category === 'light',
            [MASTER_ACTIONS.SET_BRIGHTNESS]: (d) => d.category === 'light' && d.capabilities?.includes('brightness'),
            [MASTER_ACTIONS.SET_COLOR_TEMPERATURE]: (d) => d.category === 'light' && d.capabilities?.includes('color_temperature'),
            [MASTER_ACTIONS.ALL_FANS_ON]: (d) => d.category === 'fan',
            [MASTER_ACTIONS.ALL_FANS_OFF]: (d) => d.category === 'fan',
            [MASTER_ACTIONS.SET_FAN_SPEED]: (d) => d.category === 'fan' && d.capabilities?.includes('speed'),
            [MASTER_ACTIONS.ALL_AC_ON]: (d) => d.category === 'climate',
            [MASTER_ACTIONS.ALL_AC_OFF]: (d) => d.category === 'climate',
            [MASTER_ACTIONS.SET_TEMPERATURE]: (d) => d.category === 'climate' && d.capabilities?.includes('temperature'),
            [MASTER_ACTIONS.SET_AC_MODE]: (d) => d.category === 'climate' && d.capabilities?.includes('mode'),
            [MASTER_ACTIONS.ALL_CURTAINS_OPEN]: (d) => d.category === 'cover',
            [MASTER_ACTIONS.ALL_CURTAINS_CLOSE]: (d) => d.category === 'cover',
            [MASTER_ACTIONS.SET_CURTAIN_POSITION]: (d) => d.category === 'cover' && d.capabilities?.includes('position'),
            [MASTER_ACTIONS.ALL_TV_ON]: (d) => d.category === 'media_player',
            [MASTER_ACTIONS.ALL_TV_OFF]: (d) => d.category === 'media_player',
            [MASTER_ACTIONS.SET_VOLUME]: (d) => d.category === 'media_player' && d.capabilities?.includes('volume'),
            [MASTER_ACTIONS.ALL_ON]: (d) => true,
            [MASTER_ACTIONS.ALL_OFF]: (d) => true,
        };
        const filterFn = actionMap[action];
        if (!filterFn) {
            throw new AppError(`Unknown master action: ${action}`, 400);
        }
        return devices.filter(filterFn);
    }

    _buildCommand(action, value, device) {
        const commands = {
            [MASTER_ACTIONS.ALL_LIGHTS_ON]: { action: 'turn_on' },
            [MASTER_ACTIONS.ALL_LIGHTS_OFF]: { action: 'turn_off' },
            [MASTER_ACTIONS.SET_BRIGHTNESS]: { action: 'set_brightness', value: value },
            [MASTER_ACTIONS.SET_COLOR_TEMPERATURE]: { action: 'set_color_temperature', value: value },
            [MASTER_ACTIONS.ALL_FANS_ON]: { action: 'turn_on' },
            [MASTER_ACTIONS.ALL_FANS_OFF]: { action: 'turn_off' },
            [MASTER_ACTIONS.SET_FAN_SPEED]: { action: 'set_speed', value: value },
            [MASTER_ACTIONS.ALL_AC_ON]: { action: 'turn_on' },
            [MASTER_ACTIONS.ALL_AC_OFF]: { action: 'turn_off' },
            [MASTER_ACTIONS.SET_TEMPERATURE]: { action: 'set_temperature', value: value },
            [MASTER_ACTIONS.SET_AC_MODE]: { action: 'set_mode', value: value },
            [MASTER_ACTIONS.ALL_CURTAINS_OPEN]: { action: 'open' },
            [MASTER_ACTIONS.ALL_CURTAINS_CLOSE]: { action: 'close' },
            [MASTER_ACTIONS.SET_CURTAIN_POSITION]: { action: 'set_position', value: value },
            [MASTER_ACTIONS.ALL_TV_ON]: { action: 'turn_on' },
            [MASTER_ACTIONS.ALL_TV_OFF]: { action: 'turn_off' },
            [MASTER_ACTIONS.SET_VOLUME]: { action: 'set_volume', value: value },
            [MASTER_ACTIONS.ALL_ON]: { action: 'turn_on' },
            [MASTER_ACTIONS.ALL_OFF]: { action: 'turn_off' },
        };
        const command = commands[action];
        if (!command) {
            throw new AppError(`Unknown master action: ${action}`, 400);
        }
        return command;
    }

    async getRoomCapabilities(roomId) {
        const devices = await Device.findAll({
            where: { room_id: roomId, is_visible: true }
        });
        return {
            lights: {
                count: devices.filter(d => d.category === 'light').length,
                hasBrightness: devices.some(d => d.category === 'light' && d.capabilities?.includes('brightness')),
                hasColorTemp: devices.some(d => d.category === 'light' && d.capabilities?.includes('color_temperature'))
            },
            fans: {
                count: devices.filter(d => d.category === 'fan').length,
                hasSpeed: devices.some(d => d.category === 'fan' && d.capabilities?.includes('speed'))
            },
            ac: {
                count: devices.filter(d => d.category === 'climate').length,
                hasTemperature: devices.some(d => d.category === 'climate' && d.capabilities?.includes('temperature')),
                hasMode: devices.some(d => d.category === 'climate' && d.capabilities?.includes('mode'))
            },
            curtains: {
                count: devices.filter(d => d.category === 'cover').length,
                hasPosition: devices.some(d => d.category === 'cover' && d.capabilities?.includes('position'))
            },
            tvs: {
                count: devices.filter(d => d.category === 'media_player').length,
                hasVolume: devices.some(d => d.category === 'media_player' && d.capabilities?.includes('volume'))
            },
            total: devices.length
        };
    }
}

module.exports = new MasterControlService();