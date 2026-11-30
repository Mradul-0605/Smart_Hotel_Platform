// src/controllers/admin/FloorController.js
const { Floor, Room, Hotel } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');

exports.getFloors = async (req, res, next) => {
    try {
        const floors = await Floor.findAll({
            include: [{ model: Room }],
            order: [['floor_number', 'ASC']]
        });
        res.json({ success: true, floors });
    } catch (error) {
        next(error);
    }
};

exports.createFloor = async (req, res, next) => {
    try {
        const { floor_number, name } = req.body;
        const hotel = await Hotel.findOne();
        if (!hotel) {
            throw new AppError('Hotel not found. Please create hotel first.', 404);
        }
        const floor = await Floor.create({
            hotel_id: hotel.id,
            floor_number,
            name: name || `Floor ${floor_number}`
        });
        res.status(201).json({ success: true, floor });
    } catch (error) {
        next(error);
    }
};

exports.updateFloor = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, floor_number } = req.body;
        const floor = await Floor.findByPk(id);
        if (!floor) {
            throw new AppError('Floor not found', 404);
        }
        await floor.update({ name, floor_number });
        res.json({ success: true, floor });
    } catch (error) {
        next(error);
    }
};

exports.deleteFloor = async (req, res, next) => {
    try {
        const { id } = req.params;
        const floor = await Floor.findByPk(id, {
            include: [{ model: Room }]
        });
        if (!floor) {
            throw new AppError('Floor not found', 404);
        }
        if (floor.Rooms && floor.Rooms.length > 0) {
            throw new AppError('Cannot delete floor with rooms', 400);
        }
        await floor.destroy();
        res.json({ success: true, message: 'Floor deleted successfully' });
    } catch (error) {
        next(error);
    }
};