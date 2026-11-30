// src/middleware/validation.js
const Joi = require('joi');
const { AppError } = require('./errorHandler');

const validate = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body, { abortEarly: false });
        if (error) {
            const errors = error.details.map(detail => detail.message);
            return next(new AppError(errors.join(', '), 400));
        }
        next();
    };
};

const authSchemas = {
    adminLogin: Joi.object({
        email: Joi.string().email().required(),
        password: Joi.string().min(6).required()
    }),
    guestOTPRequest: Joi.object({
        phone: Joi.string().min(10).max(15).required(),
        name: Joi.string().min(2).max(100)
    }),
    guestOTPVerify: Joi.object({
        phone: Joi.string().min(10).max(15).required(),
        otp: Joi.string().length(6).required()
    })
};

const hotelSchemas = {
    createHotel: Joi.object({
        name: Joi.string().min(2).max(100).required(),
        address: Joi.string().required(),
        contact_number: Joi.string().min(10).max(20).required(),
        email: Joi.string().email().required(),
        timezone: Joi.string()
    }),
    createFloor: Joi.object({
        floor_number: Joi.number().integer().min(0).required(),
        name: Joi.string().max(50)
    }),
    createRoom: Joi.object({
        floor_id: Joi.number().integer().required(),
        room_number: Joi.string().max(20).required(),
        room_type: Joi.string().max(50).required(),
        capacity: Joi.number().integer().min(1).default(2),
        description: Joi.string()
    }),
    createSection: Joi.object({
        room_id: Joi.number().integer().required(),
        name: Joi.string().max(50).required(),
        display_order: Joi.number().integer().default(0)
    })
};

const deviceSchemas = {
    createDevice: Joi.object({
        room_id: Joi.number().integer().required(),
        section_id: Joi.number().integer().required(),
        provider_id: Joi.number().integer().required(),
        provider_device_id: Joi.string().required(),
        name: Joi.string().max(100).required(),
        category: Joi.string().max(50).required(),
        icon: Joi.string().max(50),
        display_order: Joi.number().integer().default(0),
        capabilities: Joi.array().items(Joi.string())
    }),
    controlDevice: Joi.object({
        action: Joi.string().required(),
        value: Joi.alternatives().try(
            Joi.number(),
            Joi.boolean(),
            Joi.object()
        )
    }),
    masterControl: Joi.object({
        action: Joi.string().required(),
        value: Joi.alternatives().try(
            Joi.number(),
            Joi.boolean(),
            Joi.string()
        )
    })
};

const staySchemas = {
    checkIn: Joi.object({
        guestId: Joi.number().integer().required(),
        roomId: Joi.number().integer().required(),
        checkIn: Joi.date(),
        checkOut: Joi.date(),
        bookingReference: Joi.string().max(50)
    }),
    checkOut: Joi.object({
        stayId: Joi.number().integer().required()
    }),
    extendStay: Joi.object({
        newCheckOut: Joi.date().required()
    }),
    transferRoom: Joi.object({
        newRoomId: Joi.number().integer().required()
    })
};

const providerSchemas = {
    createProvider: Joi.object({
        type: Joi.string().valid('sl_bus', 'home_assistant', 'atomberg').required(),
        name: Joi.string().max(100).required(),
        config: Joi.object().required()
    })
};

const experienceSchemas = {
    createExperience: Joi.object({
        name: Joi.string().max(50).required(),
        description: Joi.string(),
        icon: Joi.string().max(50),
        display_order: Joi.number().integer().default(0),
        actions: Joi.array().items(
            Joi.object({
                device_category: Joi.string().max(50),
                action_type: Joi.string().max(50).required(),
                action_data: Joi.object(),
                delay_ms: Joi.number().integer().min(0).default(0),
                order_index: Joi.number().integer().default(0)
            })
        )
    })
};

const notificationSchemas = {
    createNotification: Joi.object({
        type: Joi.string().valid('reception', 'maintenance', 'housekeeping').required(),
        roomId: Joi.number().integer().required(),
        guestId: Joi.number().integer().required(),
        message: Joi.string().required()
    })
};

module.exports = {
    validate,
    authSchemas,
    hotelSchemas,
    deviceSchemas,
    staySchemas,
    providerSchemas,
    experienceSchemas,
    notificationSchemas
};