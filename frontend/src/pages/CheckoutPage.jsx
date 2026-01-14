import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import apiService from '../services/api';
import Loading from '../components/common/Loading';
import './CheckoutPage.css';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cart, clearCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    shipping_address: '',
    phone: '',
    email: '',
    notes: '',
    payment_method: 'CREDIT_CARD'
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Create order
      const orderResponse = await apiService.createOrder({
        shipping_address: formData.shipping_address,
        phone: formData.phone,
        email: formData.email,
        notes: formData.notes
      });

      const orderId = orderResponse.data.order_id;

      // Process payment
      const paymentResponse = await apiService.processPayment({
        order_id: orderId,
        payment_method: formData.payment_method,
        payment_details: {}
      });

      if (paymentResponse.data.success) {
        await clearCart();
        navigate(`/orders/${orderId}?success=true`);
      } else {
        setError('Payment failed. Your order has been cancelled. Please try again.');
        setTimeout(() => navigate('/cart'), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process order. Please try again.');
      console.error('Checkout error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (cart.items.length === 0) {
    navigate('/cart');
    return null;
  }

  if (loading) {
    return <Loading message="Processing your order..." />;
  }

  return (
    <div className="checkout-page">
      <div className="container">
        <h1>Checkout</h1>

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        <div className="checkout-layout">
          <div className="checkout-form-section">
            <form onSubmit={handleSubmit} className="checkout-form">
              <div className="form-section">
                <h2>Shipping Information</h2>

                <div className="form-group">
                  <label htmlFor="shipping_address">Shipping Address *</label>
                  <textarea
                    id="shipping_address"
                    name="shipping_address"
                    className="form-control"
                    rows="3"
                    required
                    value={formData.shipping_address}
                    onChange={handleChange}
                    placeholder="Enter your complete address"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="phone">Phone Number *</label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      className="form-control"
                      required
                      pattern="[0-9]{10}"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="10-digit phone number"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="email">Email *</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      className="form-control"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="your@email.com"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="notes">Order Notes (Optional)</label>
                  <textarea
                    id="notes"
                    name="notes"
                    className="form-control"
                    rows="2"
                    value={formData.notes}
                    onChange={handleChange}
                    placeholder="Any special instructions?"
                  />
                </div>
              </div>

              <div className="form-section">
                <h2>Payment Method</h2>

                <div className="payment-methods">
                  {['CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'NET_BANKING', 'COD'].map(method => (
                    <label key={method} className="payment-option">
                      <input
                        type="radio"
                        name="payment_method"
                        value={method}
                        checked={formData.payment_method === method}
                        onChange={handleChange}
                      />
                      <span>{method.replace('_', ' ')}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn btn-primary submit-btn" disabled={loading}>
                {loading ? 'Processing...' : 'Place Order'}
              </button>
            </form>
          </div>

          <div className="order-summary-section">
            <div className="order-summary card">
              <h2>Order Summary</h2>

              <div className="summary-items">
                {cart.items.map(item => (
                  <div key={item.id} className="summary-item">
                    <div className="item-info">
                      <span className="item-name">{item.name}</span>
                      <span className="item-qty">x{item.quantity}</span>
                    </div>
                    <span className="item-price">₹{item.subtotal}</span>
                  </div>
                ))}
              </div>

              <div className="summary-divider"></div>

              <div className="summary-row">
                <span>Subtotal:</span>
                <span>₹{cart.total}</span>
              </div>

              <div className="summary-row">
                <span>Shipping:</span>
                <span className="free">FREE</span>
              </div>

              <div className="summary-divider"></div>

              <div className="summary-row total">
                <span>Total:</span>
                <span>₹{cart.total}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
