// src/controllers/admin/SectionController.js
const { Section, Device } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');

exports.getSections = async (req, res, next) => {
    try {
        const { roomId } = req.params;
        const sections = await Section.findAll({
            where: { room_id: roomId },
            include: [{ model: Device }],
            order: [['display_order', 'ASC']]
        });
        res.json({ success: true, sections });
    } catch (error) {
        next(error);
    }
};

exports.addSection = async (req, res, next) => {
    try {
        const { room_id, name, display_order } = req.body;
        const section = await Section.create({
            room_id,
            name,
            display_order: display_order || 0
        });
        res.status(201).json({ success: true, section });
    } catch (error) {
        next(error);
    }
};

exports.updateSection = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, display_order } = req.body;
        const section = await Section.findByPk(id);
        if (!section) {
            throw new AppError('Section not found', 404);
        }
        await section.update({ name, display_order });
        res.json({ success: true, section });
    } catch (error) {
        next(error);
    }
};

exports.deleteSection = async (req, res, next) => {
    try {
        const { id } = req.params;
        const section = await Section.findByPk(id, {
            include: [{ model: Device }]
        });
        if (!section) {
            throw new AppError('Section not found', 404);
        }
        if (section.Devices && section.Devices.length > 0) {
            throw new AppError('Cannot delete section with devices. Remove devices first.', 400);
        }
        await section.destroy();
        res.json({ success: true, message: 'Section deleted successfully' });
    } catch (error) {
        next(error);
    }
};