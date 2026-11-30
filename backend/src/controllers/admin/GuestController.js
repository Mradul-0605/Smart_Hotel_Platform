// src/controllers/admin/GuestController.js
const { Guest, ActiveStay, Room, GuestHistory, Floor } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');
const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');

exports.getActiveGuests = async (req, res, next) => {
    try {
        const activeStays = await ActiveStay.findAll({
            where: { is_active: true },
            include: [
                { model: Guest, attributes: ['id', 'name', 'email', 'phone'] },
                { model: Room, attributes: ['id', 'room_number', 'status'] }
            ],
            order: [['check_in', 'DESC']]
        });
        res.json({ success: true, activeStays });
    } catch (error) {
        next(error);
    }
};

exports.searchGuests = async (req, res, next) => {
    try {
        const { query } = req.query;
        if (!query || query.length === 0) {
            const guests = await Guest.findAll({
                limit: 50,
                order: [['name', 'ASC']]
            });
            return res.json({ success: true, guests });
        }
        const guests = await Guest.findAll({
            where: {
                [Op.or]: [
                    { name: { [Op.like]: `%${query}%` } },
                    { email: { [Op.like]: `%${query}%` } },
                    { phone: { [Op.like]: `%${query}%` } }
                ]
            },
            limit: 20,
            order: [['name', 'ASC']]
        });
        res.json({ success: true, guests });
    } catch (error) {
        next(error);
    }
};

exports.createGuest = async (req, res, next) => {
    try {
        const { name, email, phone, password } = req.body;
        const existing = await Guest.findOne({
            where: {
                [Op.or]: [
                    { email: email.toLowerCase().trim() },
                    { phone: phone.trim() }
                ]
            }
        });
        if (existing) {
            throw new AppError('Guest with this email or phone already exists', 400);
        }
        const hashedPassword = await bcrypt.hash(password || 'guest123', 10);
        const guest = await Guest.create({
            name,
            email: email.toLowerCase().trim(),
            phone: phone.trim(),
            password_hash: hashedPassword
        });
        res.status(201).json({
            success: true,
            guest: { id: guest.id, name: guest.name, email: guest.email, phone: guest.phone }
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteGuest = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { force } = req.query;
        const activeStay = await ActiveStay.findOne({
            where: { guest_id: id, is_active: true },
            include: [{ model: Room }]
        });
        if (activeStay) {
            if (force === 'true') {
                if (activeStay.Room) {
                    await activeStay.Room.update({ status: 'available' });
                }
                await activeStay.update({ is_active: false });
            } else {
                throw new AppError('Cannot delete guest with active stay. Use force=true to override.', 400);
            }
        }
        await GuestHistory.destroy({ where: { guest_id: id } });
        const guest = await Guest.findByPk(id);
        if (!guest) {
            throw new AppError('Guest not found', 404);
        }
        await guest.destroy();
        res.json({ success: true, message: 'Guest deleted successfully' });
    } catch (error) {
        next(error);
    }
};

exports.getGuestHistory = async (req, res, next) => {
    try {
        const { guestId } = req.params;
        const history = await GuestHistory.findAll({
            where: { guest_id: guestId },
            include: [{ model: Room, include: [{ model: Floor }] }],
            order: [['check_out', 'DESC']]
        });
        res.json({ success: true, history });
    } catch (error) {
        next(error);
    }
};