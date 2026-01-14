const db = require('../config/database');

class ProductController {
  // Get all products with optional filtering
  static async getAllProducts(req, res, next) {
    try {
      const { category, search, sort = 'created_at', order = 'DESC', limit = 50, offset = 0 } = req.query;

      let query = `
        SELECT id, name, description, price, stock, reserved_stock, 
               (stock - reserved_stock) as available_stock,
               category, image_url, is_active, created_at
        FROM products 
        WHERE is_active = true
      `;
      const params = [];
      let paramCount = 0;

      if (category) {
        paramCount++;
        query += ` AND category = $${paramCount}`;
        params.push(category);
      }

      if (search) {
        paramCount++;
        query += ` AND (name ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
        params.push(`%${search}%`);
      }

      // Validate sort column
      const validSorts = ['name', 'price', 'created_at', 'stock'];
      const sortColumn = validSorts.includes(sort) ? sort : 'created_at';
      const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

      query += ` ORDER BY ${sortColumn} ${sortOrder}`;
      
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      params.push(limit);
      
      paramCount++;
      query += ` OFFSET $${paramCount}`;
      params.push(offset);

      const result = await db.query(query, params);

      // Get total count
      let countQuery = 'SELECT COUNT(*) FROM products WHERE is_active = true';
      const countParams = [];
      if (category) {
        countQuery += ' AND category = $1';
        countParams.push(category);
      }
      if (search) {
        countQuery += ` AND (name ILIKE $${countParams.length + 1} OR description ILIKE $${countParams.length + 1})`;
        countParams.push(`%${search}%`);
      }

      const countResult = await db.query(countQuery, countParams);
      const total = parseInt(countResult.rows[0].count);

      res.json({
        products: result.rows,
        pagination: {
          total,
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: parseInt(offset) + result.rows.length < total
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Get single product by ID
  static async getProductById(req, res, next) {
    try {
      const { id } = req.params;

      const result = await db.query(
        `SELECT id, name, description, price, stock, reserved_stock,
                (stock - reserved_stock) as available_stock,
                category, image_url, is_active, created_at, updated_at
         FROM products 
         WHERE id = $1 AND is_active = true`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }

  // Create new product (Admin)
  static async createProduct(req, res, next) {
    try {
      const { name, description, price, stock, category, image_url } = req.body;

      const result = await db.query(
        `INSERT INTO products (name, description, price, stock, category, image_url)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [name, description, price, stock, category, image_url]
      );

      res.status(201).json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }

  // Update product (Admin)
  static async updateProduct(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description, price, stock, category, image_url, is_active } = req.body;

      const result = await db.query(
        `UPDATE products 
         SET name = COALESCE($1, name),
             description = COALESCE($2, description),
             price = COALESCE($3, price),
             stock = COALESCE($4, stock),
             category = COALESCE($5, category),
             image_url = COALESCE($6, image_url),
             is_active = COALESCE($7, is_active),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $8
         RETURNING *`,
        [name, description, price, stock, category, image_url, is_active, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }

  // Delete product (Admin)
  static async deleteProduct(req, res, next) {
    try {
      const { id } = req.params;

      // Soft delete by setting is_active to false
      const result = await db.query(
        `UPDATE products 
         SET is_active = false, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING id`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      res.json({ message: 'Product deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Get all categories
  static async getCategories(req, res, next) {
    try {
      const result = await db.query(
        `SELECT DISTINCT category, COUNT(*) as product_count
         FROM products 
         WHERE is_active = true AND category IS NOT NULL
         GROUP BY category
         ORDER BY category`
      );

      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ProductController;
