const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authenticate);

router.get('/admin', authorizeRoles('admin'), dashboardController.getAdminDashboard);
router.get('/employee', authorizeRoles('employee', 'admin', 'it_support'), dashboardController.getEmployeeDashboard);
router.get('/support', authorizeRoles('it_support', 'admin'), dashboardController.getSupportDashboard);
router.get('/reports', authorizeRoles('admin', 'it_support'), dashboardController.getReports);

module.exports = router;
