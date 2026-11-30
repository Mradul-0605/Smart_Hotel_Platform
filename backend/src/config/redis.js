// src/config/redis.js
const redis = require('redis');
const logger = require('../utils/logger');

let client = null;
let isConnected = false;
let connectionAttempts = 0;
const maxAttempts = 3;

const getRedisClient = () => {
    if (client) return client;

    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    
    client = redis.createClient({
        url: redisUrl,
        socket: {
            reconnectStrategy: (retries) => {
                if (retries > 3) {
                    logger.warn('Redis max reconnection attempts reached, using memory fallback');
                    return false; // Stop trying
                }
                return Math.min(retries * 100, 1000);
            }
        }
    });

    client.on('connect', () => {
        isConnected = true;
        logger.info('✅ Redis connected');
    });

    client.on('error', (err) => {
        if (!isConnected) {
            // Silent fail - we'll use memory fallback
            isConnected = false;
        }
    });

    client.on('end', () => {
        isConnected = false;
    });

    // Try to connect silently
    client.connect().catch(() => {
        // Silently fail - memory fallback will be used
    });

    return client;
};

const getRedisStatus = () => isConnected;

module.exports = {
    getRedisClient,
    getRedisStatus
};