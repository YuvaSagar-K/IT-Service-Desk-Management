const express = require('express');
const router = express.Router();
const assetController = require('../controllers/assetController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  createAssetValidator,
  updateAssetValidator,
  allocateAssetValidator,
  returnAssetValidator,
} = require('../validators/assetValidator');

router.use(authenticate);

router.get('/my-assets', assetController.getMyAssets);
router.get('/allocations', authorizeRoles('admin', 'it_support'), assetController.listAllocations);
router.post('/allocations/:allocationId/return', authorizeRoles('admin', 'it_support'), returnAssetValidator, validateRequest, assetController.returnAsset);

router.get('/', authorizeRoles('admin', 'it_support'), assetController.listAssets);
router.get('/:id', authorizeRoles('admin', 'it_support'), assetController.getAssetById);
router.post('/', authorizeRoles('admin', 'it_support'), createAssetValidator, validateRequest, assetController.createAsset);
router.patch('/:id', authorizeRoles('admin', 'it_support'), updateAssetValidator, validateRequest, assetController.updateAsset);
router.post('/:id/allocate', authorizeRoles('admin', 'it_support'), allocateAssetValidator, validateRequest, assetController.allocateAsset);

module.exports = router;
