const express = require('express');
const { espAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validation');        // ✅ ADD THIS
const { deviceSchemas } = require('../middleware/validation');   // ✅ ADD THIS
const DeviceController = require('../controllers/guest/DeviceController'); // ✅ ADD THIS
const slbusController = require('../controllers/admin/SLBusController');

const router = express.Router();

router.post(
    '/rooms/:roomId/master-control',
    espAuth,
    slbusController.masterControl
);

router.post(
    '/devices/:deviceId/control',
    espAuth,
    validate(deviceSchemas.controlDevice),
    DeviceController.controlDevice
);

module.exports = router;