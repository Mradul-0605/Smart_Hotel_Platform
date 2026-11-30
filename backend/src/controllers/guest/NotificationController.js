// src/controllers/guest/NotificationController.js
const NotificationService = require('../../services/notification/NotificationService');
const { ActiveStay } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');

exports.sendNotification = async (req, res, next) => {
    try {
        const guest = req.guest;
        const { type, message } = req.body;

        if (!type || !message) {
            throw new AppError('Type and message are required', 400);
        }

        // Get guest's active stay
        const stay = await ActiveStay.findOne({
            where: {
                guest_id: guest.id,
                is_active: true
            }
        });

        if (!stay) {
            throw new AppError('No active stay found', 403);
        }

        // Create notification using NotificationService
        const notification = await NotificationService.createNotification(
            type,
            stay.room_id,
            guest.id,
            message
        );

        res.status(201).json({
            success: true,
            message: 'Notification sent successfully',
            notification
        });
    } catch (error) {
        next(error);
    }
};