const { body, param } = require('express-validator');

const CATEGORIES = ['Hardware', 'Software', 'Network', 'Email', 'Account Access', 'Printer', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Assigned', 'In Progress', 'Pending', 'Resolved', 'Closed'];

const createTicketValidator = [
  body('title').trim().isLength({ min: 4, max: 200 }).withMessage('Title must be 4-200 characters'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('category').isIn(CATEGORIES).withMessage('Invalid ticket category'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Invalid ticket priority'),
  body('issue_type').optional().trim().isLength({ min: 2, max: 80 }),
  body('asset_id').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Invalid asset reference'),
];

const updateTicketValidator = [
  param('id').isInt({ min: 1 }),
  body('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
  body('resolution_notes').optional({ nullable: true }).trim(),
  body('note').optional({ nullable: true }).trim(),
];

const assignTicketValidator = [
  param('id').isInt({ min: 1 }),
  body('technician_id').isInt({ min: 1 }).withMessage('Valid technician user ID is required'),
];

const commentValidator = [
  param('id').isInt({ min: 1 }),
  body('body').trim().notEmpty().withMessage('Comment cannot be empty'),
  body('is_internal').optional().isBoolean(),
];

module.exports = {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  createTicketValidator,
  updateTicketValidator,
  assignTicketValidator,
  commentValidator,
};
