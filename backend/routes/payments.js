const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validation');
const PaymentController = require('../controllers/paymentController');

const router = express.Router();

// Validation rules
const processPaymentValidation = [
  body('order_id').isInt({ min: 1 }).withMessage('Valid order_id is required'),
  body('payment_method')
    .isIn(['CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'NET_BANKING', 'COD'])
    .withMessage('Invalid payment method'),
  body('payment_details').optional().isObject().withMessage('Payment details must be an object')
];

// Routes
router.post('/process', processPaymentValidation, validate, PaymentController.processPayment);
router.get('/order/:order_id', PaymentController.getPaymentByOrderId);
router.post('/refund/:order_id', PaymentController.refundPayment);

module.exports = router;
