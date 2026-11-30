// src/controllers/admin/StayController.js
const { Guest, ActiveStay, Room, GuestHistory, Notification } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');
const { getIO } = require('../../socket');
const { Op } = require('sequelize');

const sendOverdueNotifications = async (stay) => {
    const io = getIO();

    // Get guest and room details
    const guest = await Guest.findByPk(stay.guest_id);
    const room = await Room.findByPk(stay.room_id);

    // Notification for Receptionist
    await Notification.create({
        type: 'overdue_checkout',
        room_id: stay.room_id,
        guest_id: stay.guest_id,
        message: `⏰ Room ${room?.room_number || 'Unknown'} - Guest ${guest?.name || 'Unknown'} stay time is over! Checkout was at ${new Date(stay.check_out).toLocaleString()}`,
        is_read: false,
        is_active: true,
        metadata: {
            stayId: stay.id,
            roomId: stay.room_id,
            guestId: stay.guest_id,
            checkoutTime: stay.check_out
        }
    });

    // Notification for Guest
    await Notification.create({
        type: 'guest_overdue_checkout',
        room_id: stay.room_id,
        guest_id: stay.guest_id,
        message: `⏰ Your stay at Room ${room?.room_number || 'Unknown'} has ended. Please checkout at the reception.`,
        is_read: false,
        is_active: true,
        metadata: {
            stayId: stay.id,
            roomId: stay.room_id,
            checkoutTime: stay.check_out
        }
    });

    // Socket events
    io.to('reception').emit('overdue_checkout', {
        stayId: stay.id,
        roomNumber: room?.room_number,
        guestName: guest?.name,
        checkoutTime: stay.check_out
    });

    io.to(`guest_${stay.guest_id}`).emit('overdue_checkout', {
        message: 'Your stay time is over. Please checkout.',
        roomNumber: room?.room_number
    });
};

exports.checkIn = async (req, res, next) => {
    try {
        const { guestId, roomId, checkIn, checkOut, bookingReference } = req.body;
        const guest = await Guest.findByPk(guestId);
        if (!guest) {
            throw new AppError('Guest not found', 404);
        }
        const room = await Room.findByPk(roomId);
        if (!room) {
            throw new AppError('Room not found', 404);
        }
        if (room.status === 'maintenance') {
            throw new AppError('Room is under maintenance', 400);
        }
        const existingStay = await ActiveStay.findOne({
            where: { guest_id: guestId, is_active: true }
        });
        if (existingStay) {
            throw new AppError('Guest already has an active stay', 400);
        }
        const activeStay = await ActiveStay.create({
            guest_id: guestId,
            room_id: roomId,
            check_in: checkIn || new Date(),
            check_out: checkOut || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            booking_reference: bookingReference,
            is_active: true
        });
        if (room.status === 'available') {
            await room.update({ status: 'occupied' });
        }
        const io = getIO();
        io.to(`guest_${guestId}`).emit('guest:checked-in', {
            stayId: activeStay.id,
            roomId: roomId,
            roomNumber: room.room_number
        });
        io.emit('guest:checkin-update', {
            guestId: guestId,
            guestName: guest.name,
            roomId: roomId,
            roomNumber: room.room_number,
            stayId: activeStay.id
        });
        res.status(201).json({
            success: true,
            activeStay,
            message: `${guest.name} checked in successfully to Room ${room.room_number}`
        });
    } catch (error) {
        next(error);
    }
};

exports.checkOut = async (req, res, next) => {
    try {
        const { stayId } = req.params;
        const activeStay = await ActiveStay.findOne({
            where: { id: stayId, is_active: true },
            include: [{ model: Guest }, { model: Room }]
        });
        if (!activeStay) {
            throw new AppError('Active stay not found', 404);
        }
        const now = new Date();
        await GuestHistory.create({
            guest_id: activeStay.guest_id,
            room_id: activeStay.room_id,
            check_in: activeStay.check_in,
            check_out: now,
            booking_reference: activeStay.booking_reference
        });
        await activeStay.Room.update({ status: 'available' });
        await activeStay.update({ 
            is_active: false,
            checked_out_at: now
        });
        const io = getIO();
        io.to(`guest_${activeStay.guest_id}`).emit('guest:checked-out', {
            message: 'Checked out successfully'
        });
        io.emit('guest:checkout-update', {
            guestId: activeStay.guest_id,
            guestName: activeStay.Guest?.name,
            roomId: activeStay.room_id,
            roomNumber: activeStay.Room?.room_number,
            stayId: activeStay.id
        });
        res.json({
            success: true,
            message: `${activeStay.Guest?.name || 'Guest'} checked out successfully`
        });
    } catch (error) {
        next(error);
    }
};

exports.extendStay = async (req, res, next) => {
    try {
        const { stayId } = req.params;
        const { newCheckOut } = req.body;
        const activeStay = await ActiveStay.findOne({
            where: { id: stayId, is_active: true },
            include: [{ model: Guest }]
        });
        if (!activeStay) {
            throw new AppError('Active stay not found', 404);
        }
        if (new Date(newCheckOut) <= new Date()) {
            throw new AppError('Check-out date must be in the future', 400);
        }
        await activeStay.update({ check_out: newCheckOut });
        res.json({ success: true, activeStay, message: `Stay extended to ${new Date(newCheckOut).toLocaleDateString()}` });
    } catch (error) {
        next(error);
    }
};

exports.transferRoom = async (req, res, next) => {
    try {
        const { stayId } = req.params;
        const { newRoomId } = req.body;
        const activeStay = await ActiveStay.findOne({
            where: { id: stayId, is_active: true },
            include: [{ model: Guest }, { model: Room }]
        });
        if (!activeStay) {
            throw new AppError('Active stay not found', 404);
        }
        const newRoom = await Room.findByPk(newRoomId);
        if (!newRoom) {
            throw new AppError('New room not found', 404);
        }
        if (newRoom.status !== 'available') {
            throw new AppError('New room is not available', 400);
        }
        await activeStay.Room.update({ status: 'available' });
        const oldRoomId = activeStay.room_id;
        await activeStay.update({ room_id: newRoomId });
        await newRoom.update({ status: 'occupied' });
        const io = getIO();
        io.to(`guest_${activeStay.guest_id}`).emit('guest:room-transferred', {
            oldRoomId,
            newRoomId,
            roomNumber: newRoom.room_number
        });
        res.json({
            success: true,
            activeStay,
            message: `${activeStay.Guest.name} transferred to ${newRoom.room_number}`
        });
    } catch (error) {
        next(error);
    }
};

// ✅ Get all overdue stays
exports.getOverdueStays = async (req, res, next) => {
    try {
        const overdueStays = await ActiveStay.findAll({
            where: {
                is_active: true,
                is_overdue: true,
                check_out: {
                    [Op.lt]: new Date()
                }
            },
            include: [
                { model: Guest, attributes: ['id', 'name', 'email', 'phone'] },
                { model: Room, attributes: ['id', 'room_number', 'floor_id'] }
            ],
            order: [['check_out', 'ASC']]
        });

        res.json({
            success: true,
            stays: overdueStays,
            count: overdueStays.length
        });
    } catch (error) {
        next(error);
    }
};

exports.sendOverdueNotification = async (req, res, next) => {
    try {
        const { stayId } = req.params;
        
        const stay = await ActiveStay.findOne({
            where: { id: stayId, is_active: true },
            include: [
                { model: Guest },
                { model: Room }
            ]
        });

        if (!stay) {
            throw new AppError('Stay not found', 404);
        }

        // Send notification
        await sendOverdueNotifications(stay);
        
        await stay.update({
            overdue_notified_at: new Date(),
            guest_notified_at: new Date(),
            is_overdue: true
        });

        res.json({
            success: true,
            message: 'Overdue notification sent successfully',
            stay
        });
    } catch (error) {
        next(error);
    }
};