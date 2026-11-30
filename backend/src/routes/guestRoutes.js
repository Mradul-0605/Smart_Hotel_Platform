// src/routes/guestRoutes.js
const express = require('express');
const { guestAuth, optionalGuestAuth } = require('../middleware/auth');
const { checkActiveStay, checkRoomAccess, checkDeviceAccess } = require('../middleware/permissions');
const { auditLogger } = require('../middleware/audit');
const { validate } = require('../middleware/validation');
const { deviceSchemas } = require('../middleware/validation');

const SessionController = require('../controllers/guest/SessionController');
const RoomController = require('../controllers/guest/RoomController');
const DeviceController = require('../controllers/guest/DeviceController');
const ExperienceController = require('../controllers/guest/ExperienceController');
const MasterControlController = require('../controllers/guest/MasterControlController');
const NotificationController = require('../controllers/guest/NotificationController');


const router = express.Router();

router.get('/session', optionalGuestAuth, SessionController.getSession);

router.use(guestAuth);
router.use(checkActiveStay);

router.get('/layout', RoomController.getRoomLayout);
router.get('/capabilities', MasterControlController.getRoomCapabilities);

router.post('/devices/:deviceId/control', 
    checkDeviceAccess,
    auditLogger('guest_control_device'),
    validate(deviceSchemas.controlDevice),
    DeviceController.controlDevice
);

router.post('/slbus/master-control', 
    auditLogger('guest_master_control'),
    validate(deviceSchemas.masterControl),
    MasterControlController.executeMasterControl
);

router.post('/notification', 
    auditLogger('guest_send_notification'),
    NotificationController.sendNotification
);

router.get('/experiences', ExperienceController.getRoomExperiences);
router.post('/experiences/:experienceId/execute', 
    auditLogger('guest_execute_experience'),
    ExperienceController.executeExperience
);

module.exports = router;