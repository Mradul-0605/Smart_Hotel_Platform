const { Device, Section, Room, Provider } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');
const { getProviderManager } = require('../../providers');
const { getIO } = require('../../socket');
const logger = require('../../utils/logger');

exports.getDevicesByRoom = async (req, res, next) => {
    try {
        const { roomId } = req.params;
        const devices = await Device.findAll({
            where: { room_id: roomId },
            include: [
                { model: Section, attributes: ['id', 'name'] },
                { model: Provider, as: 'provider', attributes: ['id', 'name', 'type', 'status'] }
            ],
            order: [['display_order', 'ASC']]
        });
        res.json({ success: true, devices });
    } catch (error) {
        next(error);
    }
};

exports.createDevice = async (req, res, next) => {
    try {
        const { 
            room_id, section_id, provider_id, provider_device_id,
            name, category, icon, display_order, capabilities 
        } = req.body;
        
        const provider = await Provider.findByPk(provider_id);
        if (!provider) {
            throw new AppError('Provider not found', 404);
        }
        
        const providerManager = getProviderManager();
        let current_state = {};
        try {
            const state = await providerManager.getDeviceState(provider_id, provider_device_id);
            if (state) current_state = state;
        } catch (error) {
            logger.warn(`Could not get initial state for device ${provider_device_id}: ${error.message}`);
        }
        
        const device = await Device.create({
            room_id,
            section_id,
            provider_id,
            provider_device_id,
            name,
            category,
            icon,
            display_order: display_order || 0,
            capabilities: capabilities || ['on_off'],
            current_state,
            is_visible: true
        });
        
        const createdDevice = await Device.findByPk(device.id, {
            include: [
                { model: Section, attributes: ['id', 'name'] },
                { model: Provider, as: 'provider', attributes: ['id', 'name', 'type', 'status'] }
            ]
        });
        
        res.status(201).json({ success: true, device: createdDevice });
    } catch (error) {
        next(error);
    }
};

exports.updateDevice = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, icon, display_order, is_visible, capabilities } = req.body;
        const device = await Device.findByPk(id);
        if (!device) {
            throw new AppError('Device not found', 404);
        }
        await device.update({ name, icon, display_order, is_visible, capabilities });
        const updatedDevice = await Device.findByPk(id, {
            include: [
                { model: Section, attributes: ['id', 'name'] },
                { model: Provider, as: 'provider', attributes: ['id', 'name', 'type', 'status'] }
            ]
        });
        res.json({ success: true, device: updatedDevice });
    } catch (error) {
        next(error);
    }
};

exports.deleteDevice = async (req, res, next) => {
    try {
        const { id } = req.params;
        const device = await Device.findByPk(id);
        if (!device) {
            throw new AppError('Device not found', 404);
        }
        await device.destroy();
        res.json({ success: true, message: 'Device deleted successfully' });
    } catch (error) {
        next(error);
    }
};

exports.controlDevice = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { action, value } = req.body;
        
        logger.info(`🎮 Control request: device=${id}, action=${action}, value=${value}`);
        
        const device = await Device.findByPk(id, {
            include: [{ model: Provider, as: 'provider' }]
        });
        
        if (!device) {
            throw new AppError('Device not found', 404);
        }

        const providerManager = getProviderManager();
        let result;
        
        try {
            result = await providerManager.controlDevice(
                device.provider_id,
                device.provider_device_id,
                { action, value }
            );
        } catch (error) {
            if (error.message.includes('not initialized')) {
                logger.info(`Provider ${device.provider_id} not initialized, reconnecting...`);
                await providerManager.reconnectProvider(device.provider_id);
                result = await providerManager.controlDevice(
                    device.provider_id,
                    device.provider_device_id,
                    { action, value }
                );
            } else {
                throw error;
            }
        }

        let newState = result?.state || null;
        
        if (!newState) {
            try {
                newState = await providerManager.getDeviceState(
                    device.provider_id,
                    device.provider_device_id
                );
            } catch (error) {
                logger.warn(`Could not get device state: ${error.message}`);
            }
        }

        // Update database
        if (newState) {
            const currentState = device.current_state || {};
            const updatedState = { ...currentState, ...newState };
            await device.update({ 
                current_state: updatedState,
                last_sync: new Date()
            });
            logger.info(`✅ Device ${id} updated:`, updatedState);
        }

        // Response
        res.json({
            success: true,
            state: newState || device.current_state || {},
            result: result,
            device: device
        });

    } catch (error) {
        logger.error(`Control device error:`, error);
        next(error);
    }
};

exports.syncDeviceState = async (req, res, next) => {
    try {
        const { id } = req.params;
        const device = await Device.findByPk(id, {
            include: [{ model: Provider, as: 'provider' }]
        });
        if (!device) {
            throw new AppError('Device not found', 404);
        }
        const providerManager = getProviderManager();
        let state;
        try {
            state = await providerManager.getDeviceState(
                device.provider_id,
                device.provider_device_id
            );
        } catch (error) {
            if (error.message.includes('not initialized')) {
                await providerManager.reconnectProvider(device.provider_id);
                state = await providerManager.getDeviceState(
                    device.provider_id,
                    device.provider_device_id
                );
            } else {
                throw error;
            }
        }
        if (state) {
            await device.update({ current_state: state, last_sync: new Date() });
        }
        res.json({ success: true, state });
    } catch (error) {
        logger.error(`Sync device error:`, error);
        next(error);
    }
};

exports.syncRoomDevices = async (req, res, next) => {
    try {
        const { roomId } = req.params;
        const devices = await Device.findAll({
            where: { room_id: roomId },
            include: [{ model: Provider, as: 'provider' }]
        });
        const results = [];
        const providerManager = getProviderManager();
        for (const device of devices) {
            try {
                let state;
                try {
                    state = await providerManager.getDeviceState(
                        device.provider_id,
                        device.provider_device_id
                    );
                } catch (error) {
                    if (error.message.includes('not initialized')) {
                        await providerManager.reconnectProvider(device.provider_id);
                        state = await providerManager.getDeviceState(
                            device.provider_id,
                            device.provider_device_id
                        );
                    } else {
                        throw error;
                    }
                }
                if (state) {
                    await device.update({ current_state: state, last_sync: new Date() });
                    results.push({ deviceId: device.id, success: true });
                }
            } catch (error) {
                results.push({ deviceId: device.id, success: false, error: error.message });
            }
        }
        res.json({ success: true, results });
    } catch (error) {
        logger.error(`Sync room devices error:`, error);
        next(error);
    }
};