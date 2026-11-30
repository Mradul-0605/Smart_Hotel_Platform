// src/routes/adminRoutes.js
const express = require('express');
const { adminAuth } = require('../middleware/auth');
const { auditLogger } = require('../middleware/audit');
const { validate } = require('../middleware/validation');
const { hotelSchemas, deviceSchemas, staySchemas, providerSchemas, experienceSchemas, notificationSchemas } = require('../middleware/validation');

// Controllers
const HotelController = require('../controllers/admin/HotelController');
const FloorController = require('../controllers/admin/FloorController');
const RoomController = require('../controllers/admin/RoomController');
const SectionController = require('../controllers/admin/SectionController');
const DeviceController = require('../controllers/admin/DeviceController');
const ProviderController = require('../controllers/admin/ProviderController');
const ExperienceController = require('../controllers/admin/ExperienceController');
const GuestController = require('../controllers/admin/GuestController');
const StayController = require('../controllers/admin/StayController');
const NotificationController = require('../controllers/admin/NotificationController');
const slbusRoutes = require('./slbusRoutes');

const router = express.Router();

router.use(adminAuth);

// Hotel routes
router.get('/hotel', HotelController.getHotel);
router.put('/hotel', auditLogger('update_hotel'), HotelController.updateHotel);

// Floor routes
router.get('/floors', FloorController.getFloors);
router.post('/floors', auditLogger('create_floor'), validate(hotelSchemas.createFloor), FloorController.createFloor);
router.put('/floors/:id', auditLogger('update_floor'), FloorController.updateFloor);
router.delete('/floors/:id', auditLogger('delete_floor'), FloorController.deleteFloor);

// Room routes
router.get('/rooms/floor/:floor_id', RoomController.getRoomsByFloor);
router.post('/rooms', auditLogger('create_room'), validate(hotelSchemas.createRoom), RoomController.createRoom);
router.put('/rooms/:id', auditLogger('update_room'), RoomController.updateRoom);
router.delete('/rooms/:id', auditLogger('delete_room'), RoomController.deleteRoom);

// Section routes
router.get('/sections/room/:roomId', SectionController.getSections);
router.post('/sections', auditLogger('create_section'), validate(hotelSchemas.createSection), SectionController.addSection);
router.put('/sections/:id', auditLogger('update_section'), SectionController.updateSection);
router.delete('/sections/:id', auditLogger('delete_section'), SectionController.deleteSection);

// Device routes
router.get('/devices/room/:roomId', DeviceController.getDevicesByRoom);
router.post('/devices', auditLogger('create_device'), validate(deviceSchemas.createDevice), DeviceController.createDevice);
router.put('/devices/:id', auditLogger('update_device'), DeviceController.updateDevice);
router.delete('/devices/:id', auditLogger('delete_device'), DeviceController.deleteDevice);
router.post('/devices/:id/control', auditLogger('control_device'), validate(deviceSchemas.controlDevice), DeviceController.controlDevice);
router.post('/devices/:id/sync', auditLogger('sync_device'), DeviceController.syncDeviceState);
router.post('/devices/sync/room/:roomId', auditLogger('sync_room'), DeviceController.syncRoomDevices);

// Provider routes
router.get('/providers', ProviderController.getProviders);
router.post('/providers', auditLogger('create_provider'), ProviderController.createProvider);
router.put('/providers/:id', auditLogger('update_provider'), ProviderController.updateProvider);
router.delete('/providers/:id', auditLogger('delete_provider'), ProviderController.deleteProvider);
router.post('/providers/:id/discover', auditLogger('discover_devices'), ProviderController.discoverDevices);
router.post('/providers/:id/health', ProviderController.checkHealth);
router.post('/providers/:id/reconnect', auditLogger('reconnect_provider'), ProviderController.reconnectProvider);
router.post('/providers/reinitialize', auditLogger('reinitialize_providers'), ProviderController.reinitializeAll);
router.post('/providers/auto-discover', auditLogger('auto_discover'), ProviderController.autoDiscoverAll);

// Experience routes
router.get('/experiences', ExperienceController.getExperiences);
router.get('/experiences/room/:roomId', ExperienceController.getRoomExperiences);
router.post('/experiences', auditLogger('create_experience'), validate(experienceSchemas.createExperience), ExperienceController.createExperience);
router.put('/experiences/:id', auditLogger('update_experience'), ExperienceController.updateExperience);
router.delete('/experiences/:id', auditLogger('delete_experience'), ExperienceController.deleteExperience);
router.post('/experiences/:id/actions', auditLogger('add_action'), ExperienceController.addAction);
router.delete('/experiences/:id/actions/:actionId', auditLogger('remove_action'), ExperienceController.removeAction);
router.post('/experiences/:id/assign', auditLogger('assign_experience'), ExperienceController.assignToRoom);
router.delete('/experiences/:id/unassign/:roomId', auditLogger('unassign_experience'), ExperienceController.unassignFromRoom);
router.post('/experiences/:id/execute/:roomId', auditLogger('execute_experience'), ExperienceController.executeExperience);

// Guest management routes
router.get('/guests/active', GuestController.getActiveGuests);
router.get('/guests/search', GuestController.searchGuests);
router.post('/guests', auditLogger('create_guest'), GuestController.createGuest);
router.delete('/guests/:id', auditLogger('delete_guest'), GuestController.deleteGuest);
router.get('/guests/history/:guestId', GuestController.getGuestHistory);

// Stay management routes
router.post('/guests/checkin', auditLogger('checkin'), validate(staySchemas.checkIn), StayController.checkIn);
router.post('/guests/checkout/:stayId', auditLogger('checkout'), StayController.checkOut);
router.post('/guests/extend/:stayId', auditLogger('extend_stay'), validate(staySchemas.extendStay), StayController.extendStay);
router.post('/guests/transfer/:stayId', auditLogger('transfer_room'), validate(staySchemas.transferRoom), StayController.transferRoom);
router.get('/stays/overdue', StayController.getOverdueStays);
router.post('/stays/:stayId/notify-overdue', StayController.sendOverdueNotification);

// Notification routes
router.get('/notifications', NotificationController.getNotifications);
router.post('/notifications', auditLogger('create_notification'), validate(notificationSchemas.createNotification), NotificationController.createNotification);
router.put('/notifications/:id/read', auditLogger('mark_notification_read'), NotificationController.markAsRead);
router.put('/notifications/read-all', auditLogger('mark_all_notifications_read'), NotificationController.markAllAsRead);
router.delete('/notifications/:id', auditLogger('delete_notification'), NotificationController.deleteNotification);
router.get('/notifications/unread-count', NotificationController.getUnreadCount);
router.get('/notifications/overdue', NotificationController.getOverdueNotifications);
router.get('/notifications/guest/:guestId/overdue', NotificationController.getGuestOverdueNotifications);
router.put('/notifications/overdue/:id/read', NotificationController.markOverdueAsRead);

// SL Bus routes
router.use('/slbus', slbusRoutes);


module.exports = router;