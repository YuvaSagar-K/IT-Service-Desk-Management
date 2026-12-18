const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { createEmployeeValidator, updateEmployeeValidator } = require('../validators/employeeValidator');

router.use(authenticate);

router.get('/departments', employeeController.listDepartments);
router.get('/support-staff', authorizeRoles('admin', 'it_support'), employeeController.listSupportStaff);
router.get('/', authorizeRoles('admin', 'it_support'), employeeController.listEmployees);
router.get('/:id', authorizeRoles('admin', 'it_support'), employeeController.getEmployeeById);
router.post('/', authorizeRoles('admin'), createEmployeeValidator, validateRequest, employeeController.createEmployee);
router.patch('/:id', authorizeRoles('admin'), updateEmployeeValidator, validateRequest, employeeController.updateEmployee);
router.patch('/:id/status', authorizeRoles('admin'), employeeController.toggleEmployeeStatus);

module.exports = router;
