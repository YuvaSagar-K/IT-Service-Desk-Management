const { body, param } = require('express-validator');

const createEmployeeValidator = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('employee_code').trim().notEmpty().withMessage('Employee ID/code is required').isLength({ max: 50 }),
  body('full_name').trim().isLength({ min: 2, max: 150 }).withMessage('Full name is required'),
  body('phone').optional({ nullable: true }).trim().isLength({ max: 40 }),
  body('department_id').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Valid department is required'),
  body('designation').trim().notEmpty().withMessage('Designation is required').isLength({ max: 120 }),
  body('joining_date').optional({ nullable: true }).isISO8601().withMessage('Valid joining date is required'),
  body('role').optional().isIn(['admin', 'employee', 'it_support']).withMessage('Invalid role'),
  body('support_categories').optional().isArray().withMessage('Support categories must be an array'),
];

const updateEmployeeValidator = [
  param('id').isInt({ min: 1 }).withMessage('Invalid employee ID'),
  body('full_name').optional().trim().isLength({ min: 2, max: 150 }),
  body('phone').optional({ nullable: true }).trim().isLength({ max: 40 }),
  body('department_id').optional({ nullable: true }).isInt({ min: 1 }),
  body('designation').optional().trim().notEmpty().isLength({ max: 120 }),
  body('joining_date').optional({ nullable: true }).isISO8601(),
  body('role').optional().isIn(['admin', 'employee', 'it_support']),
  body('support_categories').optional().isArray(),
];

module.exports = { createEmployeeValidator, updateEmployeeValidator };
