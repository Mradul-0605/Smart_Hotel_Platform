// src/middleware/permissions.js
const { ActiveStay, Device } = require('../models');
const { AppError } = require('./errorHandler');

const checkActiveStay = async (req, res, next) => {
    try {
        if (!req.guest) {
            return next(new AppError('Guest not authenticated', 401));
        }

        const stay = await ActiveStay.findOne({
            where: {
                guest_id: req.guest.id,
                is_active: true
            }
        });

        if (!stay) {
            return next(new AppError('No active stay. Please check-in.', 403));
        }

        req.activeStay = stay;
        next();
    } catch (error) {
        next(error);
    }
};

const checkRoomAccess = async (req, res, next) => {
    try {
        const roomId = req.params.roomId || req.body.roomId;
        if (!req.activeStay) {
            return next(new AppError('No active stay found', 403));
        }
        if (req.activeStay.room_id !== parseInt(roomId)) {
            return next(new AppError('Access denied to this room', 403));
        }
        next();
    } catch (error) {
        next(error);
    }
};

const checkDeviceAccess = async (req, res, next) => {
    try {
        const deviceId = req.params.deviceId || req.params.id;
        if (!req.activeStay) {
            return next(new AppError('No active stay found', 403));
        }
        const device = await Device.findByPk(deviceId);
        if (!device) {
            return next(new AppError('Device not found', 404));
        }
        if (device.room_id !== req.activeStay.room_id) {
            return next(new AppError('Device not in your room', 403));
        }
        req.device = device;
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = {
    checkActiveStay,
    checkRoomAccess,
    checkDeviceAccess
};