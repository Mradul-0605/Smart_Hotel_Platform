// src/controllers/guest/SessionController.js
const { Guest, ActiveStay, Room, Floor, Hotel } = require('../../models');
const { Op } = require('sequelize');

exports.getSession = async (req, res, next) => {
    try {
        if (!req.guest) {
            return res.json({
                success: true,
                hasActiveStay: false,
                guest: null,
                status: 'NOT_AUTHENTICATED'
            });
        }

        const guest = req.guest;
        const activeStay = await ActiveStay.findOne({
            where: {
                guest_id: guest.id,
                is_active: true,
            },
            include: [{
                model: Room,
                include: [{
                    model: Floor,
                    include: [{ model: Hotel }] // ✅ include Hotel
                }]
            }]
        });

        if (!activeStay) {
            return res.json({
                success: true,
                hasActiveStay: false,
                guest: {
                    id: guest.id,
                    name: guest.name,
                    phone: guest.phone
                },
                status: 'WAITING_FOR_CHECKIN'
            });
        }

        res.json({
            success: true,
            hasActiveStay: true,
            guest: {
                id: guest.id,
                name: guest.name,
                phone: guest.phone
            },
            stay: {
                id: activeStay.id,
                room_id: activeStay.room_id,
                room_number: activeStay.Room?.room_number,
                floor: activeStay.Room?.Floor?.floor_number,
                hotelName: activeStay.Room?.Floor?.Hotel?.name || null, // ✅ added
                check_in: activeStay.check_in,
                check_out: activeStay.check_out,
                booking_reference: activeStay.booking_reference
            },
            status: 'ACTIVE'
        });
    } catch (error) {
        next(error);
    }
};