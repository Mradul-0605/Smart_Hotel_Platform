// src/controllers/guest/MasterControlController.js
const MasterControlService = require('../../services/device/MasterControlService');
const slbusController = require('../admin/SLBusController');
const { ActiveStay } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');

exports.executeMasterControl = async (req, res, next) => {
    try {
        const guest = req.guest;

        const stay = await ActiveStay.findOne({
            where: {
                guest_id: guest.id,
                is_active: true
            }
        });

        if (!stay) {
            throw new AppError('No active stay found', 403);
        }

        // Use the guest's assigned room
        req.params.roomId = stay.room_id;

        // Use the EXACT SAME execution as admin
        return slbusController.masterControl(req, res, next);

    } catch (error) {
        next(error);
    }
};

exports.getRoomCapabilities = async (req, res, next) => {
    try {
        const guest = req.guest;

        const stay = await ActiveStay.findOne({
            where: {
                guest_id: guest.id,
                is_active: true
            }
        });

        if (!stay) {
            throw new AppError('No active stay found', 403);
        }

        const capabilities = await MasterControlService.getRoomCapabilities(
            stay.room_id
        );

        res.json({
            success: true,
            roomId: stay.room_id,
            capabilities
        });
    } catch (error) {
        next(error);
    }
};