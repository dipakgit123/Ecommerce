const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validation');
const { optionalAuth } = require('../middleware/auth');
const OrderController = require('../controllers/orderController');

const router = express.Router();

// Validation rules
const createOrderValidation = [
  body('shipping_address').trim().notEmpty().withMessage('Shipping address is required'),
  body('phone').trim().notEmpty().matches(/^[0-9]{10}$/).withMessage('Valid 10-digit phone number is required'),
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('notes').optional().trim()
];

const updateStatusValidation = [
  body('status')
    .isIn(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
    .withMessage('Invalid status')
];

// Routes
router.post('/', optionalAuth, createOrderValidation, validate, OrderController.createOrder);
router.get('/', optionalAuth, OrderController.getOrders);
router.get('/:id', optionalAuth, OrderController.getOrderById);
router.put('/:id/status', updateStatusValidation, validate, OrderController.updateOrderStatus);
router.post('/:id/cancel', optionalAuth, OrderController.cancelOrder);

module.exports = router;
