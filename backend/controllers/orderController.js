const db = require('../config/database');
const StockManager = require('../utils/stockManager');

class OrderController {
  // Create order from cart (Checkout)
  static async createOrder(req, res, next) {
    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      const { shipping_address, phone, email, notes } = req.body;
      const userId = req.user?.id;
      const sessionId = req.headers['x-session-id'] || req.sessionID;

      // Validate required fields
      if (!shipping_address || !phone || !email) {
        throw new Error('Shipping address, phone, and email are required');
      }

      // Get cart items
      let cartResult;
      if (userId) {
        cartResult = await client.query(
          `SELECT ci.cart_id, ci.product_id, ci.quantity, p.name, p.price
           FROM cart_items ci
           JOIN products p ON ci.product_id = p.id
           JOIN carts c ON ci.cart_id = c.id
           WHERE c.user_id = $1 AND p.is_active = true`,
          [userId]
        );
      } else {
        cartResult = await client.query(
          `SELECT ci.cart_id, ci.product_id, ci.quantity, p.name, p.price
           FROM cart_items ci
           JOIN products p ON ci.product_id = p.id
           JOIN carts c ON ci.cart_id = c.id
           WHERE c.session_id = $1 AND p.is_active = true`,
          [sessionId]
        );
      }

      if (cartResult.rows.length === 0) {
        throw new Error('Cart is empty');
      }

      const cartItems = cartResult.rows;
      const cartId = cartItems[0].cart_id;

      // Reserve stock with row-level locking
      const items = cartItems.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        name: item.name,
        price: item.price
      }));

      await StockManager.reserveStock(items, client);

      // Calculate total
      const totalAmount = cartItems.reduce(
        (sum, item) => sum + parseFloat(item.price) * item.quantity,
        0
      );

      // Create order
      const orderResult = await client.query(
        `INSERT INTO orders (user_id, session_id, total_amount, status, payment_status, 
                             shipping_address, phone, email, notes)
         VALUES ($1, $2, $3, 'PENDING', 'PENDING', $4, $5, $6, $7)
         RETURNING id, created_at`,
        [userId, sessionId, totalAmount, shipping_address, phone, email, notes]
      );

      const orderId = orderResult.rows[0].id;

      // Create order items
      for (const item of cartItems) {
        const subtotal = parseFloat(item.price) * item.quantity;
        await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name, quantity, 
                                    price_at_purchase, subtotal)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [orderId, item.product_id, item.name, item.quantity, item.price, subtotal]
        );
      }

      // Clear cart
      await client.query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);

      await client.query('COMMIT');

      res.status(201).json({
        message: 'Order created successfully',
        order_id: orderId,
        total_amount: totalAmount.toFixed(2),
        created_at: orderResult.rows[0].created_at
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Get all orders for user
  static async getOrders(req, res, next) {
    try {
      const userId = req.user?.id;
      const sessionId = req.headers['x-session-id'] || req.sessionID;

      let query = `
        SELECT o.id, o.total_amount, o.status, o.payment_status,
               o.shipping_address, o.phone, o.email, o.created_at,
               COUNT(oi.id) as item_count
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
      `;

      let params = [];
      if (userId) {
        query += ' WHERE o.user_id = $1';
        params = [userId];
      } else {
        query += ' WHERE o.session_id = $1';
        params = [sessionId];
      }

      query += ' GROUP BY o.id ORDER BY o.created_at DESC';

      const result = await db.query(query, params);

      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }

  // Get single order details
  static async getOrderById(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const sessionId = req.headers['x-session-id'] || req.sessionID;

      // Get order
      let orderQuery = `
        SELECT o.*, 
               p.payment_method, p.status as payment_detail_status, p.transaction_id
        FROM orders o
        LEFT JOIN payments p ON o.id = p.order_id
        WHERE o.id = $1
      `;

      let params = [id];
      if (userId) {
        orderQuery += ' AND o.user_id = $2';
        params.push(userId);
      } else {
        orderQuery += ' AND o.session_id = $2';
        params.push(sessionId);
      }

      const orderResult = await db.query(orderQuery, params);

      if (orderResult.rows.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const order = orderResult.rows[0];

      // Get order items
      const itemsResult = await db.query(
        `SELECT oi.*, p.image_url
         FROM order_items oi
         LEFT JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = $1
         ORDER BY oi.id`,
        [id]
      );

      order.items = itemsResult.rows;

      res.json(order);
    } catch (error) {
      next(error);
    }
  }

  // Update order status (Admin/System)
  static async updateOrderStatus(req, res, next) {
    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      const { id } = req.params;
      const { status } = req.body;

      const validStatuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
      if (!validStatuses.includes(status)) {
        throw new Error('Invalid status');
      }

      // Get current order
      const orderResult = await client.query(
        'SELECT id, status, payment_status FROM orders WHERE id = $1 FOR UPDATE',
        [id]
      );

      if (orderResult.rows.length === 0) {
        throw new Error('Order not found');
      }

      const currentOrder = orderResult.rows[0];

      // If cancelling, release reserved stock
      if (status === 'CANCELLED' && currentOrder.status !== 'CANCELLED') {
        if (currentOrder.payment_status !== 'COMPLETED') {
          // Get order items
          const itemsResult = await client.query(
            'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
            [id]
          );

          await StockManager.releaseReservation(itemsResult.rows, client);
        } else {
          // If already paid, restore stock
          const itemsResult = await client.query(
            'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
            [id]
          );

          await StockManager.restoreStock(itemsResult.rows, client);
        }
      }

      // Update order status
      await client.query(
        'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [status, id]
      );

      await client.query('COMMIT');

      res.json({ message: 'Order status updated successfully', status });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Cancel order
  static async cancelOrder(req, res, next) {
    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      const { id } = req.params;
      const userId = req.user?.id;
      const sessionId = req.headers['x-session-id'] || req.sessionID;

      // Get order
      let query = 'SELECT id, status, payment_status FROM orders WHERE id = $1';
      let params = [id];

      if (userId) {
        query += ' AND user_id = $2';
        params.push(userId);
      } else {
        query += ' AND session_id = $2';
        params.push(sessionId);
      }

      query += ' FOR UPDATE';

      const orderResult = await client.query(query, params);

      if (orderResult.rows.length === 0) {
        throw new Error('Order not found');
      }

      const order = orderResult.rows[0];

      // Check if order can be cancelled
      if (['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(order.status)) {
        throw new Error(`Cannot cancel order with status: ${order.status}`);
      }

      // Get order items and release stock
      const itemsResult = await client.query(
        'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
        [id]
      );

      if (order.payment_status === 'COMPLETED') {
        // Restore stock if payment was completed
        await StockManager.restoreStock(itemsResult.rows, client);
      } else {
        // Release reservation if payment not completed
        await StockManager.releaseReservation(itemsResult.rows, client);
      }

      // Update order status
      await client.query(
        `UPDATE orders 
         SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP 
         WHERE id = $1`,
        [id]
      );

      await client.query('COMMIT');

      res.json({ message: 'Order cancelled successfully' });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }
}

module.exports = OrderController;
