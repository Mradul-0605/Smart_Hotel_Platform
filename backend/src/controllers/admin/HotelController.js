// src/controllers/admin/HotelController.js
const { Hotel } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');

exports.getHotel = async (req, res, next) => {
    try {
        const hotel = await Hotel.findOne();
        if (!hotel) {
            throw new AppError('Hotel not found', 404);
        }
        res.json({ success: true, hotel });
    } catch (error) {
        next(error);
    }
};

exports.updateHotel = async (req, res, next) => {
    try {
        const { name, address, contact_number, email, timezone } = req.body;
        const hotel = await Hotel.findOne();
        if (!hotel) {
            throw new AppError('Hotel not found', 404);
        }
        await hotel.update({ name, address, contact_number, email, timezone });
        res.json({ success: true, hotel });
    } catch (error) {
        next(error);
    }
};