// src/controllers/auth/AdminAuthController.js
const bcrypt = require('bcryptjs');
const { Admin } = require('../../models');
const { generateToken } = require('../../middleware/auth');
const { AppError } = require('../../middleware/errorHandler');

exports.adminLogin = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const admin = await Admin.findOne({ where: { email } });
        if (!admin) {
            throw new AppError('Invalid credentials', 401);
        }

        const isValid = await bcrypt.compare(password, admin.password_hash);
        if (!isValid) {
            throw new AppError('Invalid credentials', 401);
        }

        const token = generateToken(admin, 'admin');

        res.json({
            success: true,
            token,
            admin: {
                id: admin.id,
                name: admin.name,
                email: admin.email
            }
        });
    } catch (error) {
        next(error);
    }
};