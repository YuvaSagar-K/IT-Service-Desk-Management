const { body, param } = require('express-validator');

const ASSET_CATEGORIES = ['Laptop', 'Desktop', 'Monitor', 'Keyboard', 'Mouse', 'Printer', 'Router', 'Other'];
const ASSET_CONDITIONS = ['New', 'Good', 'Fair', 'Damaged', 'Needs Repair'];
const ASSET_STATUSES = ['Available', 'Allocated', 'Under Maintenance', 'Retired'];

const createAssetValidator = [
  body('asset_code').trim().notEmpty().withMessage('Asset ID/code is required').isLength({ max: 50 }),
  body('asset_name').trim().notEmpty().withMessage('Asset name is required').isLength({ max: 150 }),
  body('category').isIn(ASSET_CATEGORIES).withMessage('Invalid asset category'),
  body('brand').trim().notEmpty().withMessage('Brand is required').isLength({ max: 100 }),
  body('model').trim().notEmpty().withMessage('Model is required').isLength({ max: 120 }),
  body('serial_number').trim().notEmpty().withMessage('Serial number is required').isLength({ max: 120 }),
  body('purchase_date').optional({ nullable: true }).isISO8601(),
  body('warranty_expiry').optional({ nullable: true }).isISO8601(),
  body('condition').optional().isIn(ASSET_CONDITIONS),
  body('status').optional().isIn(ASSET_STATUSES),
];

const updateAssetValidator = [
  param('id').isInt({ min: 1 }),
  body('asset_name').optional().trim().notEmpty().isLength({ max: 150 }),
  body('category').optional().isIn(ASSET_CATEGORIES),
  body('brand').optional().trim().notEmpty().isLength({ max: 100 }),
  body('model').optional().trim().notEmpty().isLength({ max: 120 }),
  body('purchase_date').optional({ nullable: true }).isISO8601(),
  body('warranty_expiry').optional({ nullable: true }).isISO8601(),
  body('condition').optional().isIn(ASSET_CONDITIONS),
  body('status').optional().isIn(ASSET_STATUSES),
];

const allocateAssetValidator = [
  param('id').isInt({ min: 1 }),
  body('employee_id').isInt({ min: 1 }).withMessage('Valid employee is required'),
  body('allocation_date').optional({ nullable: true }).isISO8601(),
  body('expected_return_date').optional({ nullable: true }).isISO8601(),
  body('condition_on_issue').optional().isIn(ASSET_CONDITIONS),
];

const returnAssetValidator = [
  param('allocationId').isInt({ min: 1 }),
  body('actual_return_date').optional({ nullable: true }).isISO8601(),
  body('condition_on_return').optional().isIn(ASSET_CONDITIONS),
];

module.exports = {
  createAssetValidator,
  updateAssetValidator,
  allocateAssetValidator,
  returnAssetValidator,
};
