// src/controllers/guest/DeviceController.js
const { Device, ActiveStay, Provider } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');
const { getProviderManager } = require('../../providers');
const { getIO } = require('../../socket');

exports.controlDevice = async (req, res, next) => {
    try {
        const guest = req.guest;
        const { deviceId } = req.params;
        const { action, value } = req.body;
        
        // Get device with provider
        const device = await Device.findByPk(deviceId, {
            include: [{ model: Provider, as: 'provider' }]
        });
        
        if (!device) {
            throw new AppError('Device not found', 404);
        }
        
        // Check if device belongs to guest's active stay room
        const stay = await ActiveStay.findOne({
            where: {
                guest_id: guest.id,
                room_id: device.room_id,
                is_active: true
            }
        });
        
        if (!stay) {
            throw new AppError('Device not in your room or no active stay', 403);
        }
        
        const providerManager = getProviderManager();
        const command = { action };
        if (value !== undefined) {
            command.value = value;
        }
        
        await providerManager.controlDevice(
            device.provider_id,
            device.provider_device_id,
            command
        );
        
        const newState = await providerManager.getDeviceState(
            device.provider_id,
            device.provider_device_id
        );
        
        if (newState) {
            await device.update({ 
                current_state: newState,
                last_sync: new Date()
            });
        }
        
        const io = getIO();
        io.to(`room_${device.room_id}`).emit('device:state-update', {
            deviceId: device.id,
            state: newState || {}
        });
        
        res.json({
            success: true,
            state: newState
        });
    } catch (error) {
        next(error);
    }
};