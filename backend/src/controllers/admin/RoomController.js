// src/controllers/admin/RoomController.js
const { Room, Floor, Section, Device } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');

exports.getRoomsByFloor = async (req, res, next) => {
    try {
        const { floor_id } = req.params;
        const rooms = await Room.findAll({
            where: { floor_id },
            include: [{ model: Section, include: [Device] }],
            order: [['room_number', 'ASC']]
        });
        res.json({ success: true, rooms });
    } catch (error) {
        next(error);
    }
};

exports.createRoom = async (req, res, next) => {
    try {
        const { floor_id, room_number, room_type, capacity, description } = req.body;
        const floor = await Floor.findByPk(floor_id);
        if (!floor) {
            throw new AppError('Floor not found', 404);
        }
        const room = await Room.create({
            floor_id,
            room_number,
            room_type,
            capacity: capacity || 2,
            description,
            status: 'available'
        });
        await Section.create({
            room_id: room.id,
            name: 'Main Room',
            display_order: 1
        });
        const roomWithSections = await Room.findByPk(room.id, {
            include: [{ model: Section, include: [Device] }]
        });
        res.status(201).json({ success: true, room: roomWithSections });
    } catch (error) {
        next(error);
    }
};

exports.updateRoom = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { room_number, room_type, capacity, description, status } = req.body;
        const room = await Room.findByPk(id);
        if (!room) {
            throw new AppError('Room not found', 404);
        }
        await room.update({ room_number, room_type, capacity, description, status });
        const updatedRoom = await Room.findByPk(id, {
            include: [{ model: Section, include: [Device] }]
        });
        res.json({ success: true, room: updatedRoom });
    } catch (error) {
        next(error);
    }
};

exports.deleteRoom = async (req, res, next) => {
    try {
        const { id } = req.params;
        const room = await Room.findByPk(id);
        if (!room) {
            throw new AppError('Room not found', 404);
        }
        await room.destroy();
        res.json({ success: true, message: 'Room deleted successfully' });
    } catch (error) {
        next(error);
    }
};