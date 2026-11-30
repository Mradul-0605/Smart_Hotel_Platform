// src/controllers/guest/ExperienceController.js
const { ActiveStay, Room, Experience, ExperienceAction, Device } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');
const { getProviderManager } = require('../../providers');
const { getIO } = require('../../socket');
const { Op } = require('sequelize');

exports.getRoomExperiences = async (req, res, next) => {
    try {
        const guest = req.guest;
        
        const activeStay = await ActiveStay.findOne({
            where: {
                guest_id: guest.id,
                is_active: true,
                check_in: { [Op.lte]: new Date() },
                check_out: { [Op.gte]: new Date() }
            },
            include: [{
                model: Room,
                include: [{
                    model: Experience,
                    include: [ExperienceAction],
                    where: { is_active: true }
                }]
            }]
        });
        
        if (!activeStay) {
            throw new AppError('No active stay found', 404);
        }
        
        res.json({
            success: true,
            experiences: activeStay.Room.Experiences || []
        });
    } catch (error) {
        next(error);
    }
};

exports.executeExperience = async (req, res, next) => {
    try {
        const guest = req.guest;
        const { experienceId } = req.params;
        
        const activeStay = await ActiveStay.findOne({
            where: {
                guest_id: guest.id,
                is_active: true,
                check_in: { [Op.lte]: new Date() },
                check_out: { [Op.gte]: new Date() }
            },
            include: [{
                model: Room,
                include: [{ model: Device, where: { is_visible: true } }]
            }]
        });
        
        if (!activeStay) {
            throw new AppError('No active stay found', 404);
        }
        
        const experience = await Experience.findByPk(experienceId, {
            include: [{
                model: ExperienceAction,
                order: [['order_index', 'ASC']]
            }]
        });
        
        if (!experience) {
            throw new AppError('Experience not found', 404);
        }
        
        const room = activeStay.Room;
        const devicesByCategory = {};
        room.Devices.forEach(device => {
            if (!devicesByCategory[device.category]) {
                devicesByCategory[device.category] = [];
            }
            devicesByCategory[device.category].push(device);
        });
        
        const results = [];
        const providerManager = getProviderManager();
        const io = getIO();
        
        for (const action of experience.ExperienceActions) {
            const categoryDevices = devicesByCategory[action.device_category] || [];
            
            for (const device of categoryDevices) {
                try {
                    const command = {
                        action: action.action_type,
                        ...action.action_data
                    };
                    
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
                        await device.update({ current_state: newState });
                    }
                    
                    results.push({
                        device_id: device.id,
                        device_name: device.name,
                        success: true
                    });
                    
                } catch (error) {
                    results.push({
                        device_id: device.id,
                        device_name: device.name,
                        success: false,
                        error: error.message
                    });
                }
            }
            
            if (action.delay_ms > 0) {
                await new Promise(resolve => setTimeout(resolve, action.delay_ms));
            }
        }
        
        io.to(`room_${room.id}`).emit('experience:executed', {
            experience_id: experience.id,
            experience_name: experience.name,
            results
        });
        
        res.json({
            success: true,
            experience: experience.name,
            results
        });
    } catch (error) {
        next(error);
    }
};