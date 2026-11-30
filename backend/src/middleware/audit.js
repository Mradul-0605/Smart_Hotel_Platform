// src/middleware/audit.js
const { AuditLog } = require('../models');

const auditLogger = (action) => {
    return async (req, res, next) => {
        const startTime = Date.now();
        const originalSend = res.json;
        
        res.json = function(data) {
            const status = res.statusCode >= 400 ? 'failed' : 'success';
            AuditLog.create({
                user_id: req.admin?.id || req.guest?.id || null,
                user_type: req.admin ? 'admin' : req.guest ? 'guest' : 'system',
                action: action,
                details: {
                    body: req.body,
                    params: req.params,
                    query: req.query,
                    response: data,
                    duration: Date.now() - startTime
                },
                ip_address: req.ip || req.headers['x-forwarded-for'],
                user_agent: req.headers['user-agent'],
                status: status
            }).catch(err => console.error('Audit log error:', err));
            originalSend.call(this, data);
        };
        next();
    };
};

module.exports = { auditLogger };