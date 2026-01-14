const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validation');
const { optionalAuth } = require('../middleware/auth');
const CartController = require('../controllers/cartController');

const router = express.Router();

// Validation rules
const addToCartValidation = [
  body('product_id').isInt({ min: 1 }).withMessage('Valid product_id is required'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
];

const updateCartValidation = [
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
];

// Routes - use optional auth to support both logged in and guest users
router.get('/', optionalAuth, CartController.getCart);
router.post('/items', optionalAuth, addToCartValidation, validate, CartController.addToCart);
router.put('/items/:id', optionalAuth, updateCartValidation, validate, CartController.updateCartItem);
router.delete('/items/:id', optionalAuth, CartController.removeFromCart);
router.delete('/', optionalAuth, CartController.clearCart);

module.exports = router;
