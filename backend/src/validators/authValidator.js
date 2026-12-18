const { body } = require('express-validator');

const loginValidator = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const updateProfileValidator = [
  body('full_name').optional().trim().isLength({ min: 2, max: 150 }).withMessage('Full name must be 2-150 characters'),
  body('phone').optional({ nullable: true }).trim().isLength({ max: 40 }).withMessage('Phone must be at most 40 characters'),
];

module.exports = { loginValidator, updateProfileValidator };
