// src/controllers/auth/GuestAuthController.js
const bcrypt = require('bcryptjs');
const { Guest } = require('../../models');
const { generateToken } = require('../../middleware/auth');
const { AppError } = require('../../middleware/errorHandler');
const OTPService = require('../../services/otp/OTPService');
const logger = require('../../utils/logger');

exports.requestOTP = async (req, res, next) => {
    try {
        const { phone, name } = req.body;

        if (!phone) {
            throw new AppError('Phone number is required', 400);
        }

        const cleanPhone = phone.replace(/[^0-9]/g, '');
        
        let guest = await Guest.findOne({ where: { phone: cleanPhone } });

        if (!guest) {
            if (!name) {
                throw new AppError('Name is required for new guests', 400);
            }
            
            const hashedPassword = await bcrypt.hash('temp_' + Date.now(), 10);
            guest = await Guest.create({
                name: name.trim(),
                email: `${cleanPhone}@temp.com`,
                phone: cleanPhone,
                password_hash: hashedPassword
            });
            logger.info(`✅ New guest created: ${guest.name} (${guest.phone})`);
        }

        const otp = await OTPService.generateOTP(cleanPhone);
        
        if (process.env.NODE_ENV === 'development') {
            logger.info(`📱 OTP for ${cleanPhone}: ${otp}`);
        }

        res.json({
            success: true,
            message: 'OTP sent successfully',
            guestId: guest.id,
            ...(process.env.NODE_ENV === 'development' && { debug_otp: otp })
        });
    } catch (error) {
        next(error);
    }
};

exports.verifyOTP = async (req, res, next) => {
    try {
        const { phone, otp } = req.body;

        if (!phone || !otp) {
            throw new AppError('Phone and OTP are required', 400);
        }

        const cleanPhone = phone.replace(/[^0-9]/g, '');

        await OTPService.verifyOTP(cleanPhone, otp);

        const guest = await Guest.findOne({ where: { phone: cleanPhone } });

        if (!guest) {
            throw new AppError('Guest not found', 404);
        }

        const token = generateToken(guest, 'guest');

        const { ActiveStay, Room } = require('../../models');
        const activeStay = await ActiveStay.findOne({
            where: {
                guest_id: guest.id,
                is_active: true
            },
            include: [{ model: Room }]
        });

        await OTPService.clearOTP(cleanPhone);

        res.json({
            success: true,
            token,
            guest: {
                id: guest.id,
                name: guest.name,
                phone: guest.phone
            },
            hasActiveStay: !!activeStay,
            stay: activeStay ? {
                id: activeStay.id,
                roomId: activeStay.room_id,
                roomNumber: activeStay.Room?.room_number,
                checkIn: activeStay.check_in,
                checkOut: activeStay.check_out
            } : null,
            status: activeStay ? 'ACTIVE' : 'WAITING_FOR_CHECKIN'
        });
    } catch (error) {
        next(error);
    }
};

exports.resendOTP = async (req, res, next) => {
    try {
        const { phone } = req.body;

        if (!phone) {
            throw new AppError('Phone number is required', 400);
        }

        const cleanPhone = phone.replace(/[^0-9]/g, '');

        const guest = await Guest.findOne({ where: { phone: cleanPhone } });

        if (!guest) {
            throw new AppError('Guest not found. Please register first.', 404);
        }

        const otp = await OTPService.generateOTP(cleanPhone);

        if (process.env.NODE_ENV === 'development') {
            logger.info(`📱 New OTP for ${cleanPhone}: ${otp}`);
        }

        res.json({
            success: true,
            message: 'OTP resent successfully',
            ...(process.env.NODE_ENV === 'development' && { debug_otp: otp })
        });
    } catch (error) {
        next(error);
    }
};