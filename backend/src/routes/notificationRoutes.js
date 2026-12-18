const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authenticate);

router.get('/notifications', notificationController.listMyNotifications);
router.patch('/notifications/read-all', notificationController.markAllRead);
router.patch('/notifications/:id/read', notificationController.markNotificationRead);
router.get('/audit-logs', authorizeRoles('admin'), notificationController.listAuditLogs);

module.exports = router;
