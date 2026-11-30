// src/middleware/rateLimiter.js
const { AppError } = require('./errorHandler');

const rateLimitStore = new Map();

const rateLimiter = (req, res, next) => {
    const key = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW) || 60000;
    const maxRequests = parseInt(process.env.RATE_LIMIT_MAX) || 500;

    const now = Date.now();
    const windowStart = now - windowMs;

    if (!rateLimitStore.has(key)) {
        rateLimitStore.set(key, []);
    }

    const requests = rateLimitStore.get(key).filter(time => time > windowStart);
    requests.push(now);
    rateLimitStore.set(key, requests);

    if (requests.length > maxRequests) {
        return next(new AppError('Too many requests, please try again later', 429));
    }

    next();
};

setInterval(() => {
    const now = Date.now();
    const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW) || 60000;
    for (const [key, times] of rateLimitStore) {
        const filtered = times.filter(time => time > now - windowMs);
        if (filtered.length === 0) {
            rateLimitStore.delete(key);
        } else {
            rateLimitStore.set(key, filtered);
        }
    }
}, 3600000);

module.exports = { rateLimiter };