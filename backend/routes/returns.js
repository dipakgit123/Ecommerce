const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validation');
const { optionalAuth } = require('../middleware/auth');
const ReturnController = require('../controllers/returnController');

const router = express.Router();

// Validation rules
const createReturnValidation = [
  body('order_id').isInt({ min: 1 }).withMessage('Valid order_id is required'),
  body('reason').trim().isLength({ min: 10 }).withMessage('Reason must be at least 10 characters')
];

const updateReturnValidation = [
  body('status')
    .isIn(['REQUESTED', 'APPROVED', 'REJECTED', 'REFUNDED'])
    .withMessage('Invalid status'),
  body('admin_notes').optional().trim()
];

// Routes
router.post('/', optionalAuth, createReturnValidation, validate, ReturnController.createReturn);
router.get('/', optionalAuth, ReturnController.getReturns);
router.get('/:id', optionalAuth, ReturnController.getReturnById);
router.put('/:id/status', updateReturnValidation, validate, ReturnController.updateReturnStatus);

module.exports = router;
