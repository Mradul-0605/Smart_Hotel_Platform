// src/services/notification/NotificationService.js
const { Notification, Room, Guest } = require('../../models');
const { getIO } = require('../../socket');
const logger = require('../../utils/logger');
const { AppError } = require('../../middleware/errorHandler');

class NotificationService {
    async createNotification(type, roomId, guestId, message) {
        const notification = await Notification.create({
            type,
            room_id: roomId,
            guest_id: guestId,
            message,
            is_read: false,
            is_active: true
        });

        // Get room and guest details for the notification
        const room = await Room.findByPk(roomId);
        const guest = await Guest.findByPk(guestId);

        const io = getIO();
        const notificationData = {
            id: notification.id,
            type: notification.type,
            roomId: notification.room_id,
            roomNumber: room?.room_number || 'Unknown',
            guestName: guest?.name || 'Guest',
            message: notification.message,
            time: notification.created_at,
            isRead: notification.is_read
        };

        // Broadcast to admin panel
        io.emit('notification:new', notificationData);

        logger.info(`📢 New notification: ${type} from Room ${room?.room_number || 'Unknown'}`);

        return notificationData;
    }

    async getNotifications(filters = {}) {
        const where = { is_active: true };
        
        if (filters.is_read !== undefined) {
            where.is_read = filters.is_read;
        }
        if (filters.type) {
            where.type = filters.type;
        }

        const notifications = await Notification.findAll({
            where,
            include: [
                { model: Room, attributes: ['id', 'room_number'] },
                { model: Guest, attributes: ['id', 'name'] }
            ],
            order: [['created_at', 'DESC']]
        });

        return notifications.map(n => ({
            id: n.id,
            type: n.type,
            roomId: n.room_id,
            roomNumber: n.Room?.room_number || 'Unknown',
            guestName: n.Guest?.name || 'Guest',
            message: n.message,
            time: n.created_at,
            isRead: n.is_read
        }));
    }

    async markAsRead(notificationId) {
        const notification = await Notification.findByPk(notificationId);
        if (!notification) {
            throw new AppError('Notification not found', 404);
        }

        await notification.update({ is_read: true });

        const io = getIO();
        io.emit('notification:read', { id: notificationId });

        return notification;
    }

    async markAllAsRead() {
        await Notification.update(
            { is_read: true },
            { where: { is_active: true, is_read: false } }
        );

        const io = getIO();
        io.emit('notification:all-read');

        return { success: true };
    }

    async deleteNotification(notificationId) {
        const notification = await Notification.findByPk(notificationId);
        if (!notification) {
            throw new AppError('Notification not found', 404);
        }

        await notification.update({ is_active: false });

        const io = getIO();
        io.emit('notification:deleted', { id: notificationId });

        return { success: true };
    }

    async getUnreadCount() {
        const count = await Notification.count({
            where: { is_active: true, is_read: false }
        });
        return count;
    }
}

module.exports = new NotificationService();