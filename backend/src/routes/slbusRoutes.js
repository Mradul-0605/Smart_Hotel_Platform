const express = require('express');
const { adminAuth , espAuth } = require('../middleware/auth');
const slbusController = require('../controllers/admin/SLBusController');
const router = express.Router();

// ============ NODE DISCOVERY ============
router.get('/nodes', adminAuth, slbusController.getNodes);
router.get('/nodes/unassigned', adminAuth, slbusController.getUnassignedNodes);
router.post('/nodes/scan', adminAuth, slbusController.scanForDevices);  // ← ADD THIS
router.post('/nodes/refresh', adminAuth, slbusController.refreshNodes);

// ============ NODE ASSIGNMENT ============
router.post('/nodes/:node/:groupId/assign', adminAuth, slbusController.assignNode);
router.delete('/nodes/:node/:groupId/unassign', adminAuth, slbusController.unassignNode);

// ============ NODE CONTROL ============
router.post('/nodes/:node/:groupId/control', adminAuth, slbusController.controlNode);

// ============ MASTER CONTROL ============
router.post('/rooms/:roomId/master-control', adminAuth, slbusController.masterControl);

// ============ GATEWAY STATUS ============
router.get('/status', adminAuth, slbusController.getStatus);


module.exports = router;