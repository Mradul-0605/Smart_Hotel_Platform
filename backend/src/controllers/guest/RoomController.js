// src/controllers/guest/RoomController.js
const { ActiveStay, Room, Section, Device, Provider } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');
const { getProviderManager } = require('../../providers');
const { Op } = require('sequelize');

exports.getRoomLayout = async (req, res, next) => {
    try {
        const guest = req.guest;
        
        if (!guest) {
            return res.json({
                success: false,
                error: 'Guest not authenticated'
            });
        }
        
        const activeStay = await ActiveStay.findOne({
            where: {
                guest_id: guest.id,
                is_active: true,
            },
            include: [{
                model: Room,
                include: [{
                    model: Section,
                    include: [{
                        model: Device,
                        where: { is_visible: true },
                        order: [['display_order', 'ASC']],
                        include: [{ model: Provider, as: 'provider' }]
                    }]
                }]
            }]
        });
        
        if (!activeStay) {
            return res.json({
                success: true,
                hasActiveStay: false,
                message: 'No active stay found',
                room: null,
                sections: []
            });
        }
        
        const room = activeStay.Room;
        const providerManager = getProviderManager();
        
        const sections = [];
        for (const section of room.Sections) {
            const devices = [];
            for (const device of section.Devices) {
                let currentState = device.current_state || {};
                try {
                    const state = await providerManager.getDeviceState(
                        device.provider_id,
                        device.provider_device_id
                    );
                    if (state) {
                        currentState = state;
                        await device.update({ current_state: state, last_sync: new Date() });
                    }
                } catch (error) {
                    // Use cached state
                }
                
                devices.push({
                    id: device.id,
                    name: device.name,
                    category: device.category,
                    icon: device.icon,
                    capabilities: device.capabilities || ['on_off'],
                    current_state: currentState,
                    display_order: device.display_order,
                    provider: {
                        id: device.provider?.id,
                        name: device.provider?.name,
                        type: device.provider?.type
                    }
                });
            }
            
            sections.push({
                id: section.id,
                name: section.name,
                display_order: section.display_order,
                devices
            });
        }
        
        res.json({
            success: true,
            hasActiveStay: true,
            room: {
                id: room.id,
                room_number: room.room_number,
                room_type: room.room_type,
                capacity: room.capacity
            },
            sections
        });
    } catch (error) {
        next(error);
    }
};