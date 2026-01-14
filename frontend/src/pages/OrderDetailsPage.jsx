import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import apiService from '../services/api';
import Loading from '../components/common/Loading';
import './OrderDetailsPage.css';

const OrderDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const successMessage = searchParams.get('success');

  const fetchOrder = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiService.getOrderById(id);
      setOrder(response.data);
    } catch (err) {
      setError('Failed to load order details');
      console.error('Error fetching order:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return;
    }

    setCancelling(true);
    try {
      await apiService.cancelOrder(id);
      await fetchOrder();
      alert('Order cancelled successfully');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const getStatusBadgeClass = (status) => {
    const statusMap = {
      'PENDING': 'badge-warning',
      'CONFIRMED': 'badge-info',
      'PROCESSING': 'badge-info',
      'SHIPPED': 'badge-info',
      'DELIVERED': 'badge-success',
      'CANCELLED': 'badge-danger',
      'COMPLETED': 'badge-success',
      'FAILED': 'badge-danger',
      'REFUNDED': 'badge-warning'
    };
    return statusMap[status] || 'badge-info';
  };

  if (loading) {
    return <Loading message="Loading order details..." />;
  }

  if (error || !order) {
    return (
      <div className="container">
        <div className="alert alert-error">{error || 'Order not found'}</div>
        <button onClick={() => navigate('/orders')} className="btn btn-primary">
          Back to Orders
        </button>
      </div>
    );
  }

  const canCancel = !['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(order.status);

  return (
    <div className="order-details-page">
      <div className="container">
        {successMessage && (
          <div className="alert alert-success">
            ✅ Order placed successfully! Your order is being processed.
          </div>
        )}

        <div className="page-header">
          <h1>Order #{order.id}</h1>
          <div className="header-badges">
            <span className={`badge ${getStatusBadgeClass(order.status)}`}>
              {order.status}
            </span>
            <span className={`badge ${getStatusBadgeClass(order.payment_status)}`}>
              Payment: {order.payment_status}
            </span>
          </div>
        </div>

        <div className="order-info-grid">
          <div className="info-card">
            <h3>Order Information</h3>
            <div className="info-row">
              <span>Order Date:</span>
              <span>{new Date(order.created_at).toLocaleString('en-IN')}</span>
            </div>
            <div className="info-row">
              <span>Total Amount:</span>
              <span className="amount">₹{parseFloat(order.total_amount).toFixed(2)}</span>
            </div>
            {order.payment_method && (
              <div className="info-row">
                <span>Payment Method:</span>
                <span>{order.payment_method}</span>
              </div>
            )}
            {order.transaction_id && (
              <div className="info-row">
                <span>Transaction ID:</span>
                <span className="transaction-id">{order.transaction_id}</span>
              </div>
            )}
          </div>

          <div className="info-card">
            <h3>Shipping Details</h3>
            <div className="info-row">
              <span>Phone:</span>
              <span>{order.phone}</span>
            </div>
            <div className="info-row">
              <span>Email:</span>
              <span>{order.email}</span>
            </div>
            <div className="info-row address-row">
              <span>Address:</span>
              <span>{order.shipping_address}</span>
            </div>
            {order.notes && (
              <div className="info-row">
                <span>Notes:</span>
                <span>{order.notes}</span>
              </div>
            )}
          </div>
        </div>

        <div className="order-items-section">
          <h2>Order Items</h2>
          <div className="order-items">
            {order.items.map(item => (
              <div key={item.id} className="order-item">
                <div className="item-image">
                  <img src={item.image_url} alt={item.product_name} />
                </div>
                <div className="item-details">
                  <h4>{item.product_name}</h4>
                  <p className="item-quantity">Quantity: {item.quantity}</p>
                </div>
                <div className="item-pricing">
                  <p className="item-unit-price">₹{parseFloat(item.price_at_purchase).toFixed(2)} each</p>
                  <p className="item-subtotal">₹{parseFloat(item.subtotal).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="order-actions">
          <button onClick={() => navigate('/orders')} className="btn btn-secondary">
            Back to Orders
          </button>
          {canCancel && (
            <button 
              onClick={handleCancelOrder} 
              className="btn btn-danger"
              disabled={cancelling}
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderDetailsPage;
