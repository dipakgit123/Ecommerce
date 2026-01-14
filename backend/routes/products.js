const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validation');
const ProductController = require('../controllers/productController');

const router = express.Router();

// Validation rules
const createProductValidation = [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('category').optional().trim(),
  body('description').optional().trim(),
  body('image_url').optional().trim().isURL().withMessage('Image URL must be valid')
];

const updateProductValidation = [
  body('name').optional().trim().notEmpty().withMessage('Product name cannot be empty'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('category').optional().trim(),
  body('description').optional().trim(),
  body('image_url').optional().trim().isURL().withMessage('Image URL must be valid'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean')
];

// Routes
router.get('/', ProductController.getAllProducts);
router.get('/categories', ProductController.getCategories);
router.get('/:id', ProductController.getProductById);
router.post('/', createProductValidation, validate, ProductController.createProduct);
router.put('/:id', updateProductValidation, validate, ProductController.updateProduct);
router.delete('/:id', ProductController.deleteProduct);

module.exports = router;
