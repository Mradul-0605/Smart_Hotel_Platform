// src/controllers/admin/ExperienceController.js
const { Experience, ExperienceAction, Room, Device } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');
const { getProviderManager } = require('../../providers');
const { getIO } = require('../../socket');
const logger = require('../../utils/logger');

exports.getExperiences = async (req, res, next) => {
    try {
        const experiences = await Experience.findAll({
            include: [{ model: ExperienceAction }],
            order: [['display_order', 'ASC']]
        });
        res.json({ success: true, experiences });
    } catch (error) {
        next(error);
    }
};

exports.getRoomExperiences = async (req, res, next) => {
    try {
        const { roomId } = req.params;
        const room = await Room.findByPk(roomId, {
            include: [{ model: Experience, include: [ExperienceAction] }]
        });
        if (!room) {
            throw new AppError('Room not found', 404);
        }
        res.json({ success: true, experiences: room.Experiences || [] });
    } catch (error) {
        next(error);
    }
};

exports.createExperience = async (req, res, next) => {
    try {
        const { name, description, icon, display_order, actions } = req.body;
        const experience = await Experience.create({
            name, description, icon,
            display_order: display_order || 0,
            is_active: true
        });
        if (actions && actions.length > 0) {
            const actionPromises = actions.map(action => 
                ExperienceAction.create({
                    experience_id: experience.id,
                    device_category: action.device_category,
                    action_type: action.action_type,
                    action_data: action.action_data || {},
                    delay_ms: action.delay_ms || 0,
                    order_index: action.order_index || 0
                })
            );
            await Promise.all(actionPromises);
        }
        const result = await Experience.findByPk(experience.id, {
            include: [ExperienceAction]
        });
        res.status(201).json({ success: true, experience: result });
    } catch (error) {
        next(error);
    }
};

exports.updateExperience = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description, icon, display_order, is_active } = req.body;
        const experience = await Experience.findByPk(id);
        if (!experience) {
            throw new AppError('Experience not found', 404);
        }
        await experience.update({ name, description, icon, display_order, is_active });
        res.json({ success: true, experience });
    } catch (error) {
        next(error);
    }
};

exports.deleteExperience = async (req, res, next) => {
    try {
        const { id } = req.params;
        const experience = await Experience.findByPk(id);
        if (!experience) {
            throw new AppError('Experience not found', 404);
        }
        await experience.destroy();
        res.json({ success: true, message: 'Experience deleted successfully' });
    } catch (error) {
        next(error);
    }
};

exports.addAction = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { device_category, action_type, action_data, delay_ms, order_index } = req.body;
        const experience = await Experience.findByPk(id);
        if (!experience) {
            throw new AppError('Experience not found', 404);
        }
        const action = await ExperienceAction.create({
            experience_id: id,
            device_category,
            action_type,
            action_data: action_data || {},
            delay_ms: delay_ms || 0,
            order_index: order_index || 0
        });
        res.status(201).json({ success: true, action });
    } catch (error) {
        next(error);
    }
};

exports.removeAction = async (req, res, next) => {
    try {
        const { id, actionId } = req.params;
        const action = await ExperienceAction.findOne({
            where: { id: actionId, experience_id: id }
        });
        if (!action) {
            throw new AppError('Action not found', 404);
        }
        await action.destroy();
        res.json({ success: true, message: 'Action removed successfully' });
    } catch (error) {
        next(error);
    }
};

exports.assignToRoom = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { roomId } = req.body;
        const experience = await Experience.findByPk(id);
        if (!experience) {
            throw new AppError('Experience not found', 404);
        }
        const room = await Room.findByPk(roomId);
        if (!room) {
            throw new AppError('Room not found', 404);
        }
        await room.addExperience(experience);
        res.json({ success: true, message: 'Experience assigned to room' });
    } catch (error) {
        next(error);
    }
};

exports.unassignFromRoom = async (req, res, next) => {
    try {
        const { id, roomId } = req.params;
        const experience = await Experience.findByPk(id);
        if (!experience) {
            throw new AppError('Experience not found', 404);
        }
        const room = await Room.findByPk(roomId);
        if (!room) {
            throw new AppError('Room not found', 404);
        }
        await room.removeExperience(experience);
        res.json({ success: true, message: 'Experience unassigned from room' });
    } catch (error) {
        next(error);
    }
};

exports.executeExperience = async (req, res, next) => {
    try {
        const { id, roomId } = req.params;
        const experience = await Experience.findByPk(id, {
            include: [{ model: ExperienceAction, order: [['order_index', 'ASC']] }]
        });
        if (!experience) {
            throw new AppError('Experience not found', 404);
        }
        const room = await Room.findByPk(roomId, {
            include: [{ model: Device, where: { is_visible: true } }]
        });
        if (!room) {
            throw new AppError('Room not found', 404);
        }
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
                    const command = { action: action.action_type, ...action.action_data };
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
                    results.push({ device_id: device.id, device_name: device.name, success: true });
                } catch (error) {
                    logger.error(`Failed to control device ${device.id}:`, error);
                    results.push({ device_id: device.id, device_name: device.name, success: false, error: error.message });
                }
            }
            if (action.delay_ms > 0) {
                await new Promise(resolve => setTimeout(resolve, action.delay_ms));
            }
        }
        io.to(`room_${roomId}`).emit('experience:executed', {
            experience_id: id,
            experience_name: experience.name,
            results
        });
        res.json({ success: true, experience: experience.name, results });
    } catch (error) {
        next(error);
    }
};