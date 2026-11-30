// src/middleware/auth.js
const jwt = require('jsonwebtoken');
const { Admin, Guest } = require('../models');
const { AppError } = require('./errorHandler');

const generateToken = (user, type = 'admin') => {
    const payload = {
        id: user.id,
        email: user.email || user.phone,
        type: type
    };
    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });
};

const verifyToken = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return null;
    }
};

const adminAuth = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            throw new AppError('Authentication required', 401);
        }

        const decoded = verifyToken(token);
        if (!decoded || decoded.type !== 'admin') {
            throw new AppError('Invalid or expired token', 401);
        }

        const admin = await Admin.findByPk(decoded.id);
        if (!admin) {
            throw new AppError('Admin not found', 401);
        }

        req.admin = admin;
        next();
    } catch (error) {
        next(error);
    }
};

const guestAuth = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            throw new AppError('Authentication required', 401);
        }

        const decoded = verifyToken(token);
        if (!decoded || decoded.type !== 'guest') {
            throw new AppError('Invalid or expired token', 401);
        }

        const guest = await Guest.findByPk(decoded.id);
        if (!guest) {
            throw new AppError('Guest not found', 401);
        }

        req.guest = guest;
        next();
    } catch (error) {
        next(error);
    }
};

const optionalGuestAuth = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (token) {
            const decoded = verifyToken(token);
            if (decoded && decoded.type === 'guest') {
                const guest = await Guest.findByPk(decoded.id);
                if (guest) {
                    req.guest = guest;
                }
            }
        }
        next();
    } catch (error) {
        next();
    }
};

const espAuth = (req, res, next) => {
    const authToken = req.headers.authorization;

    const expectedToken = process.env.ESP_DEVICE_KEY;

    // Check if ESP_DEVICE_KEY is configured
    if (!expectedToken) {
        console.error('ESP_DEVICE_KEY not configured in environment variables');
        return res.status(500).json({
            success: false,
            message: 'Server configuration error'
        });
    }

    if (!authToken) {
        return res.status(401).json({
            success: false,
            message: 'Authorization token required'
        });
    }

    if (authToken !== expectedToken) {
        return res.status(401).json({
            success: false,
            message: 'Invalid authorization token'
        });
    }

    next();
};

module.exports = {
    generateToken,
    verifyToken,
    adminAuth,
    guestAuth,
    optionalGuestAuth,
    espAuth
};