const db = require('../config/database');
const StockManager = require('../utils/stockManager');

class PaymentController {
  // Process payment for order
  static async processPayment(req, res, next) {
    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      const { order_id, payment_method, payment_details } = req.body;

      const validMethods = ['CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'NET_BANKING', 'COD'];
      if (!validMethods.includes(payment_method)) {
        throw new Error('Invalid payment method');
      }

      // Get order and lock it
      const orderResult = await client.query(
        'SELECT id, total_amount, status, payment_status FROM orders WHERE id = $1 FOR UPDATE',
        [order_id]
      );

      if (orderResult.rows.length === 0) {
        throw new Error('Order not found');
      }

      const order = orderResult.rows[0];

      if (order.payment_status === 'COMPLETED') {
        throw new Error('Payment already completed for this order');
      }

      if (order.status === 'CANCELLED') {
        throw new Error('Cannot process payment for cancelled order');
      }

      // Simulate payment processing
      const isPaymentSuccessful = Math.random() > 0.1; // 90% success rate for demo
      const transactionId = `TXN${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

      let paymentStatus = 'PROCESSING';
      let orderStatus = order.status;
      let orderPaymentStatus = order.payment_status;

      if (isPaymentSuccessful) {
        paymentStatus = 'COMPLETED';
        orderStatus = 'CONFIRMED';
        orderPaymentStatus = 'COMPLETED';

        // Confirm stock reservation - deduct from actual stock
        const itemsResult = await client.query(
          'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
          [order_id]
        );

        await StockManager.confirmReservation(itemsResult.rows, client);
      } else {
        paymentStatus = 'FAILED';
        orderStatus = 'CANCELLED';
        orderPaymentStatus = 'FAILED';

        // Release stock reservation
        const itemsResult = await client.query(
          'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
          [order_id]
        );

        await StockManager.releaseReservation(itemsResult.rows, client);
      }

      // Create payment record
      await client.query(
        `INSERT INTO payments (order_id, amount, payment_method, status, transaction_id, payment_details)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [order_id, order.total_amount, payment_method, paymentStatus, transactionId, JSON.stringify(payment_details || {})]
      );

      // Update order
      await client.query(
        `UPDATE orders 
         SET status = $1, payment_status = $2, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $3`,
        [orderStatus, orderPaymentStatus, order_id]
      );

      await client.query('COMMIT');

      res.json({
        message: isPaymentSuccessful ? 'Payment processed successfully' : 'Payment failed',
        success: isPaymentSuccessful,
        transaction_id: transactionId,
        payment_status: paymentStatus,
        order_status: orderStatus
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Get payment details
  static async getPaymentByOrderId(req, res, next) {
    try {
      const { order_id } = req.params;

      const result = await db.query(
        `SELECT p.*, o.total_amount as order_amount
         FROM payments p
         JOIN orders o ON p.order_id = o.id
         WHERE p.order_id = $1
         ORDER BY p.created_at DESC`,
        [order_id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Payment not found for this order' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }

  // Refund payment
  static async refundPayment(req, res, next) {
    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      const { order_id } = req.params;

      // Get payment
      const paymentResult = await client.query(
        'SELECT id, order_id, amount, status FROM payments WHERE order_id = $1 FOR UPDATE',
        [order_id]
      );

      if (paymentResult.rows.length === 0) {
        throw new Error('Payment not found');
      }

      const payment = paymentResult.rows[0];

      if (payment.status !== 'COMPLETED') {
        throw new Error('Cannot refund payment that is not completed');
      }

      // Update payment status
      await client.query(
        'UPDATE payments SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        ['REFUNDED', payment.id]
      );

      // Update order payment status
      await client.query(
        'UPDATE orders SET payment_status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        ['REFUNDED', order_id]
      );

      await client.query('COMMIT');

      res.json({ 
        message: 'Payment refunded successfully',
        refund_amount: payment.amount
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }
}

module.exports = PaymentController;
