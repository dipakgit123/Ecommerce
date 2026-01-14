const db = require('../config/database');
const StockManager = require('../utils/stockManager');

class ReturnController {
  // Create return request
  static async createReturn(req, res, next) {
    try {
      const { order_id, reason } = req.body;
      const userId = req.user?.id;

      if (!reason || reason.trim().length < 10) {
        return res.status(400).json({ 
          error: 'Return reason must be at least 10 characters' 
        });
      }

      // Verify order exists and belongs to user
      let query = 'SELECT id, status, payment_status, total_amount FROM orders WHERE id = $1';
      let params = [order_id];

      if (userId) {
        query += ' AND user_id = $2';
        params.push(userId);
      }

      const orderResult = await db.query(query, params);

      if (orderResult.rows.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const order = orderResult.rows[0];

      // Validate order can be returned
      if (order.status !== 'DELIVERED') {
        return res.status(400).json({ 
          error: 'Only delivered orders can be returned' 
        });
      }

      if (order.payment_status !== 'COMPLETED') {
        return res.status(400).json({ 
          error: 'Cannot return order with incomplete payment' 
        });
      }

      // Check if return already exists
      const existingReturn = await db.query(
        'SELECT id, status FROM returns WHERE order_id = $1',
        [order_id]
      );

      if (existingReturn.rows.length > 0) {
        return res.status(400).json({ 
          error: 'Return request already exists for this order',
          return_id: existingReturn.rows[0].id,
          status: existingReturn.rows[0].status
        });
      }

      // Create return request
      const result = await db.query(
        `INSERT INTO returns (order_id, user_id, reason, status, refund_amount)
         VALUES ($1, $2, $3, 'REQUESTED', $4)
         RETURNING id, status, created_at`,
        [order_id, userId, reason, order.total_amount]
      );

      res.status(201).json({
        message: 'Return request created successfully',
        return_id: result.rows[0].id,
        status: result.rows[0].status,
        created_at: result.rows[0].created_at
      });
    } catch (error) {
      next(error);
    }
  }

  // Get all returns for user
  static async getReturns(req, res, next) {
    try {
      const userId = req.user?.id;

      let query = `
        SELECT r.*, o.total_amount as order_amount, o.status as order_status
        FROM returns r
        JOIN orders o ON r.order_id = o.id
      `;

      let params = [];
      if (userId) {
        query += ' WHERE r.user_id = $1';
        params = [userId];
      }

      query += ' ORDER BY r.created_at DESC';

      const result = await db.query(query, params);

      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }

  // Get single return details
  static async getReturnById(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      let query = `
        SELECT r.*, o.total_amount as order_amount, o.status as order_status,
               o.shipping_address, o.phone, o.email
        FROM returns r
        JOIN orders o ON r.order_id = o.id
        WHERE r.id = $1
      `;

      let params = [id];
      if (userId) {
        query += ' AND r.user_id = $2';
        params.push(userId);
      }

      const returnResult = await db.query(query, params);

      if (returnResult.rows.length === 0) {
        return res.status(404).json({ error: 'Return not found' });
      }

      const returnData = returnResult.rows[0];

      // Get order items
      const itemsResult = await db.query(
        `SELECT oi.*, p.image_url
         FROM order_items oi
         LEFT JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = $1`,
        [returnData.order_id]
      );

      returnData.items = itemsResult.rows;

      res.json(returnData);
    } catch (error) {
      next(error);
    }
  }

  // Update return status (Admin)
  static async updateReturnStatus(req, res, next) {
    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      const { id } = req.params;
      const { status, admin_notes } = req.body;

      const validStatuses = ['REQUESTED', 'APPROVED', 'REJECTED', 'REFUNDED'];
      if (!validStatuses.includes(status)) {
        throw new Error('Invalid return status');
      }

      // Get return details
      const returnResult = await client.query(
        `SELECT r.id, r.order_id, r.status, r.refund_amount
         FROM returns r
         WHERE r.id = $1
         FOR UPDATE`,
        [id]
      );

      if (returnResult.rows.length === 0) {
        throw new Error('Return not found');
      }

      const returnData = returnResult.rows[0];

      // If approving return, restore stock
      if (status === 'APPROVED' && returnData.status === 'REQUESTED') {
        const itemsResult = await client.query(
          'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
          [returnData.order_id]
        );

        await StockManager.restoreStock(itemsResult.rows, client);
      }

      // Update return
      await client.query(
        `UPDATE returns 
         SET status = $1, admin_notes = $2, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $3`,
        [status, admin_notes, id]
      );

      // If refunded, update payment
      if (status === 'REFUNDED') {
        await client.query(
          `UPDATE payments 
           SET status = 'REFUNDED', updated_at = CURRENT_TIMESTAMP 
           WHERE order_id = $1`,
          [returnData.order_id]
        );

        await client.query(
          `UPDATE orders 
           SET payment_status = 'REFUNDED', updated_at = CURRENT_TIMESTAMP 
           WHERE id = $1`,
          [returnData.order_id]
        );
      }

      await client.query('COMMIT');

      res.json({ 
        message: 'Return status updated successfully',
        status 
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }
}

module.exports = ReturnController;
