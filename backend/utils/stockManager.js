const db = require('../config/database');

/**
 * Stock Manager - Handles stock reservation and concurrency control
 * Implements row-level locking to prevent overselling
 */

class StockManager {
  /**
   * Reserve stock for items during checkout
   * Uses FOR UPDATE to lock rows and prevent race conditions
   */
  static async reserveStock(items, client) {
    const reservations = [];

    try {
      for (const item of items) {
        // Lock the product row and check available stock
        const result = await client.query(
          `SELECT id, name, stock, reserved_stock 
           FROM products 
           WHERE id = $1 AND is_active = true
           FOR UPDATE`,
          [item.product_id]
        );

        if (result.rows.length === 0) {
          throw new Error(`Product ${item.product_id} not found or inactive`);
        }

        const product = result.rows[0];
        const availableStock = product.stock - product.reserved_stock;

        if (availableStock < item.quantity) {
          throw new Error(
            `Insufficient stock for ${product.name}. Available: ${availableStock}, Requested: ${item.quantity}`
          );
        }

        // Reserve the stock
        await client.query(
          `UPDATE products 
           SET reserved_stock = reserved_stock + $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [item.quantity, item.product_id]
        );

        reservations.push({
          product_id: item.product_id,
          quantity: item.quantity,
          name: product.name,
          price: product.stock // Will get actual price from product
        });
      }

      return reservations;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Confirm stock reservation and deduct from actual stock
   * Called after successful payment
   */
  static async confirmReservation(items, client) {
    try {
      for (const item of items) {
        await client.query(
          `UPDATE products 
           SET stock = stock - $1,
               reserved_stock = reserved_stock - $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [item.quantity, item.product_id]
        );
      }
    } catch (error) {
      throw error;
    }
  }

  /**
   * Release reserved stock
   * Called when order is cancelled or payment fails
   */
  static async releaseReservation(items, client) {
    try {
      for (const item of items) {
        await client.query(
          `UPDATE products 
           SET reserved_stock = GREATEST(reserved_stock - $1, 0),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [item.quantity, item.product_id]
        );
      }
    } catch (error) {
      throw error;
    }
  }

  /**
   * Restore stock after return approval
   */
  static async restoreStock(items, client) {
    try {
      for (const item of items) {
        await client.query(
          `UPDATE products 
           SET stock = stock + $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [item.quantity, item.product_id]
        );
      }
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if items are available for purchase
   * Non-locking check for cart validation
   */
  static async checkAvailability(items) {
    const availability = [];

    for (const item of items) {
      const result = await db.query(
        `SELECT id, name, price, stock, reserved_stock, is_active
         FROM products 
         WHERE id = $1`,
        [item.product_id]
      );

      if (result.rows.length === 0) {
        availability.push({
          product_id: item.product_id,
          available: false,
          reason: 'Product not found'
        });
        continue;
      }

      const product = result.rows[0];
      const availableStock = product.stock - product.reserved_stock;

      availability.push({
        product_id: item.product_id,
        name: product.name,
        price: product.price,
        available: product.is_active && availableStock >= item.quantity,
        available_stock: availableStock,
        requested: item.quantity,
        reason: !product.is_active 
          ? 'Product inactive' 
          : availableStock < item.quantity 
            ? `Only ${availableStock} available`
            : null
      });
    }

    return availability;
  }
}

module.exports = StockManager;
