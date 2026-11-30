// src/controllers/admin/NotificationController.js
const NotificationService = require('../../services/notification/NotificationService');
const { AppError } = require('../../middleware/errorHandler');
const { Notification, Guest, Room } = require('../../models');

exports.getNotifications = async (req, res, next) => {
    try {
        const { type, is_read } = req.query;
        const filters = {};
        if (type) filters.type = type;
        if (is_read !== undefined) filters.is_read = is_read === 'true';
        const notifications = await NotificationService.getNotifications(filters);
        res.json({
            success: true,
            notifications,
            count: notifications.length,
            unreadCount: await NotificationService.getUnreadCount()
        });
    } catch (error) {
        next(error);
    }
};

exports.createNotification = async (req, res, next) => {
    try {
        const { type, roomId, guestId, message } = req.body;
        if (!type || !roomId || !guestId || !message) {
            throw new AppError('Type, roomId, guestId, and message are required', 400);
        }
        const notification = await NotificationService.createNotification(
            type,
            roomId,
            guestId,
            message
        );
        res.status(201).json({ success: true, notification });
    } catch (error) {
        next(error);
    }
};

exports.markAsRead = async (req, res, next) => {
    try {
        const { id } = req.params;
        const notification = await NotificationService.markAsRead(id);
        res.json({ success: true, notification });
    } catch (error) {
        next(error);
    }
};

exports.markAllAsRead = async (req, res, next) => {
    try {
        const result = await NotificationService.markAllAsRead();
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
};

exports.deleteNotification = async (req, res, next) => {
    try {
        const { id } = req.params;
        const result = await NotificationService.deleteNotification(id);
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
};

exports.getUnreadCount = async (req, res, next) => {
    try {
        const count = await NotificationService.getUnreadCount();
        res.json({ success: true, unreadCount: count });
    } catch (error) {
        next(error);
    }
};

// ✅ Get overdue notifications for receptionist
exports.getOverdueNotifications = async (req, res, next) => {
    try {
        const notifications = await Notification.findAll({
            where: {
                type: 'overdue_checkout',
                is_read: false,
                is_active: true
            },
            include: [
                { model: Guest, attributes: ['id', 'name', 'email', 'phone'] },
                { model: Room, attributes: ['id', 'room_number'] }
            ],
            order: [['created_at', 'DESC']]
        });

        res.json({
            success: true,
            notifications,
            count: notifications.length
        });
    } catch (error) {
        next(error);
    }
};

// ✅ Get guest overdue notifications
exports.getGuestOverdueNotifications = async (req, res, next) => {
    try {
        const { guestId } = req.params;
        
        const notifications = await Notification.findAll({
            where: {
                guest_id: guestId,
                type: 'guest_overdue_checkout',
                is_read: false,
                is_active: true
            },
            include: [
                { model: Room, attributes: ['id', 'room_number'] }
            ],
            order: [['created_at', 'DESC']]
        });

        res.json({
            success: true,
            notifications,
            count: notifications.length
        });
    } catch (error) {
        next(error);
    }
};

// ✅ Mark overdue notification as read
exports.markOverdueAsRead = async (req, res, next) => {
    try {
        const { id } = req.params;
        
        const notification = await Notification.findOne({
            where: {
                id: id,
                type: ['overdue_checkout', 'guest_overdue_checkout']
            }
        });

        if (!notification) {
            throw new AppError('Notification not found', 404);
        }

        notification.is_read = true;
        await notification.save();

        res.json({
            success: true,
            message: 'Notification marked as read',
            notification
        });
    } catch (error) {
        next(error);
    }
};