// src/routes/index.js
const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const adminRoutes = require('./adminRoutes');
const guestRoutes = require('./guestRoutes');
const espRoutes = require('./espRoutes');

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/guest', guestRoutes);
router.use('/esp', espRoutes);

module.exports = router;