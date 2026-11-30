// src/routes/authRoutes.js
const express = require('express');
const { adminLogin } = require('../controllers/auth/AdminAuthController');
const { 
    requestOTP, 
    verifyOTP, 
    resendOTP 
} = require('../controllers/auth/GuestAuthController');

const router = express.Router();

router.post('/admin/login', adminLogin);
router.post('/guest/otp/request', requestOTP);
router.post('/guest/otp/verify', verifyOTP);
router.post('/guest/otp/resend', resendOTP);

module.exports = router;