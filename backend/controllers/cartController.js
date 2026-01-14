const db = require('../config/database');
const StockManager = require('../utils/stockManager');

class CartController {
  // Get or create cart for user/session
  static async getOrCreateCart(userId, sessionId) {
    let result;

    if (userId) {
      result = await db.query(
        'SELECT id FROM carts WHERE user_id = $1',
        [userId]
      );
    } else {
      result = await db.query(
        'SELECT id FROM carts WHERE session_id = $1',
        [sessionId]
      );
    }

    if (result.rows.length > 0) {
      return result.rows[0].id;
    }

    // Create new cart
    const insertResult = await db.query(
      'INSERT INTO carts (user_id, session_id) VALUES ($1, $2) RETURNING id',
      [userId, sessionId]
    );

    return insertResult.rows[0].id;
  }

  // Get cart with items
  static async getCart(req, res, next) {
    try {
      const userId = req.user?.id;
      const sessionId = req.headers['x-session-id'] || req.sessionID;

      const cartId = await CartController.getOrCreateCart(userId, sessionId);

      const result = await db.query(
        `SELECT ci.id, ci.product_id, ci.quantity,
                p.name, p.description, p.price, p.image_url,
                (p.stock - p.reserved_stock) as available_stock,
                (ci.quantity * p.price) as subtotal
         FROM cart_items ci
         JOIN products p ON ci.product_id = p.id
         WHERE ci.cart_id = $1 AND p.is_active = true
         ORDER BY ci.created_at DESC`,
        [cartId]
      );

      const items = result.rows;
      const total = items.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);

      // Check availability for all items
      const availability = await StockManager.checkAvailability(
        items.map(item => ({ product_id: item.product_id, quantity: item.quantity }))
      );

      // Merge availability info
      const itemsWithAvailability = items.map(item => {
        const avail = availability.find(a => a.product_id === item.product_id);
        return { ...item, availability: avail };
      });

      res.json({
        cart_id: cartId,
        items: itemsWithAvailability,
        total: total.toFixed(2),
        item_count: items.length
      });
    } catch (error) {
      next(error);
    }
  }

  // Add item to cart
  static async addToCart(req, res, next) {
    try {
      const { product_id, quantity } = req.body;
      const userId = req.user?.id;
      const sessionId = req.headers['x-session-id'] || req.sessionID;

      // Validate quantity
      if (!quantity || quantity < 1) {
        return res.status(400).json({ error: 'Quantity must be at least 1' });
      }

      // Check product availability
      const availability = await StockManager.checkAvailability([{ product_id, quantity }]);
      
      if (!availability[0].available) {
        return res.status(400).json({ 
          error: 'Product not available',
          reason: availability[0].reason 
        });
      }

      const cartId = await CartController.getOrCreateCart(userId, sessionId);

      // Check if item already in cart
      const existing = await db.query(
        'SELECT id, quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2',
        [cartId, product_id]
      );

      if (existing.rows.length > 0) {
        // Update quantity
        const newQuantity = existing.rows[0].quantity + quantity;
        
        // Check if new quantity is available
        const newAvailability = await StockManager.checkAvailability([{ product_id, quantity: newQuantity }]);
        
        if (!newAvailability[0].available) {
          return res.status(400).json({ 
            error: 'Insufficient stock',
            reason: newAvailability[0].reason 
          });
        }

        await db.query(
          'UPDATE cart_items SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [newQuantity, existing.rows[0].id]
        );
      } else {
        // Add new item
        await db.query(
          'INSERT INTO cart_items (cart_id, product_id, quantity) VALUES ($1, $2, $3)',
          [cartId, product_id, quantity]
        );
      }

      res.status(201).json({ message: 'Item added to cart successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Update cart item quantity
  static async updateCartItem(req, res, next) {
    try {
      const { id } = req.params;
      const { quantity } = req.body;

      if (!quantity || quantity < 1) {
        return res.status(400).json({ error: 'Quantity must be at least 1' });
      }

      // Get cart item
      const item = await db.query(
        'SELECT product_id FROM cart_items WHERE id = $1',
        [id]
      );

      if (item.rows.length === 0) {
        return res.status(404).json({ error: 'Cart item not found' });
      }

      // Check availability
      const availability = await StockManager.checkAvailability([
        { product_id: item.rows[0].product_id, quantity }
      ]);

      if (!availability[0].available) {
        return res.status(400).json({ 
          error: 'Insufficient stock',
          reason: availability[0].reason 
        });
      }

      await db.query(
        'UPDATE cart_items SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [quantity, id]
      );

      res.json({ message: 'Cart updated successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Remove item from cart
  static async removeFromCart(req, res, next) {
    try {
      const { id } = req.params;

      const result = await db.query(
        'DELETE FROM cart_items WHERE id = $1 RETURNING id',
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Cart item not found' });
      }

      res.json({ message: 'Item removed from cart' });
    } catch (error) {
      next(error);
    }
  }

  // Clear cart
  static async clearCart(req, res, next) {
    try {
      const userId = req.user?.id;
      const sessionId = req.headers['x-session-id'] || req.sessionID;

      const cartId = await CartController.getOrCreateCart(userId, sessionId);

      await db.query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);

      res.json({ message: 'Cart cleared successfully' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = CartController;
