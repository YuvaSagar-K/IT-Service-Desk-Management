const express = require('express');
const router = express.Router();
const ticketController = require('../controllers/ticketController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  createTicketValidator,
  updateTicketValidator,
  assignTicketValidator,
  commentValidator,
} = require('../validators/ticketValidator');

router.use(authenticate);

router.get('/', ticketController.listTickets);
router.get('/:id', ticketController.getTicketById);
router.post('/', createTicketValidator, validateRequest, ticketController.createTicket);
router.patch('/:id', authorizeRoles('admin', 'it_support'), updateTicketValidator, validateRequest, ticketController.updateTicket);
router.post('/:id/assign', authorizeRoles('admin', 'it_support'), assignTicketValidator, validateRequest, ticketController.assignTicket);
router.post('/:id/comments', commentValidator, validateRequest, ticketController.addComment);

module.exports = router;
