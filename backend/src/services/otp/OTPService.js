// src/services/otp/OTPService.js
const { getRedisClient } = require('../../config/redis');
const logger = require('../../utils/logger');
const smsService = require('../../utils/sms');
const { AppError } = require('../../middleware/errorHandler');

class OTPService {
    constructor() {
        this.otpStore = new Map();
        this.maxAttempts = 3;
        this.expiryMinutes = 5;
    }

    async generateOTP(phone) {
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresIn = this.expiryMinutes * 60;

        logger.info(`🔑 Generating OTP for ${phone}: ${otp}`);

        try {
            const redis = getRedisClient();
            const otpData = { otp, attempts: 0, createdAt: Date.now() };

            if (redis && redis.connected) {
                await redis.setEx(`otp:${phone}`, expiresIn, JSON.stringify(otpData));
            } else {
                this.otpStore.set(phone, {
                    ...otpData,
                    expiresAt: Date.now() + (this.expiryMinutes * 60 * 1000)
                });
            }
        } catch (error) {
            this.otpStore.set(phone, {
                otp,
                attempts: 0,
                expiresAt: Date.now() + (this.expiryMinutes * 60 * 1000)
            });
        }

        await smsService.sendOTP(phone, otp);
        return otp;
    }

    async verifyOTP(phone, otp) {
        let stored = null;
        let isRedis = false;

        try {
            const redis = getRedisClient();
            if (redis && redis.connected) {
                const data = await redis.get(`otp:${phone}`);
                if (data) {
                    stored = JSON.parse(data);
                    isRedis = true;
                    await redis.del(`otp:${phone}`);
                }
            }
        } catch (error) {
            // Fallback to memory
        }

        if (!stored && this.otpStore.has(phone)) {
            stored = this.otpStore.get(phone);
            this.otpStore.delete(phone);
        }

        if (!stored) {
            throw new AppError('OTP expired or not found. Please request a new OTP.', 400);
        }

        if (stored.attempts >= this.maxAttempts) {
            throw new AppError('Too many attempts. Please request a new OTP.', 400);
        }

        if (stored.expiresAt && Date.now() > stored.expiresAt) {
            throw new AppError('OTP expired. Please request a new OTP.', 400);
        }

        if (stored.otp !== otp) {
            stored.attempts += 1;
            
            if (isRedis) {
                try {
                    const redis = getRedisClient();
                    if (redis && redis.connected) {
                        await redis.setEx(`otp:${phone}`, this.expiryMinutes * 60, JSON.stringify(stored));
                    }
                } catch (error) {
                    this.otpStore.set(phone, stored);
                }
            } else {
                this.otpStore.set(phone, stored);
            }
            
            throw new AppError(`Invalid OTP. ${this.maxAttempts - stored.attempts} attempts remaining.`, 400);
        }

        return true;
    }

    async clearOTP(phone) {
        try {
            const redis = getRedisClient();
            if (redis && redis.connected) {
                await redis.del(`otp:${phone}`);
            }
        } catch (error) {}
        this.otpStore.delete(phone);
    }
}

module.exports = new OTPService();