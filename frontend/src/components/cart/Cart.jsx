import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import CartItem from './CartItem';
import Loading from '../common/Loading';
import './Cart.css';

const Cart = () => {
  const { cart, loading } = useCart();

  if (loading) {
    return <Loading message="Loading cart..." />;
  }

  if (cart.items.length === 0) {
    return (
      <div className="empty-cart">
        <div className="empty-cart-content">
          <h2>🛒 Your cart is empty</h2>
          <p>Add some products to get started!</p>
          <Link to="/products" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const hasUnavailableItems = cart.items.some(
    item => !item.availability?.available
  );

  return (
    <div className="cart-page">
      <h1>Shopping Cart</h1>
      
      {hasUnavailableItems && (
        <div className="alert alert-warning">
          Some items in your cart are no longer available or have insufficient stock.
        </div>
      )}

      <div className="cart-layout">
        <div className="cart-items-section">
          {cart.items.map(item => (
            <CartItem key={item.id} item={item} />
          ))}
        </div>

        <div className="cart-summary">
          <h2>Order Summary</h2>
          
          <div className="summary-row">
            <span>Items ({cart.item_count}):</span>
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

          <Link 
            to="/checkout" 
            className={`btn btn-primary checkout-btn ${hasUnavailableItems ? 'disabled' : ''}`}
            onClick={(e) => hasUnavailableItems && e.preventDefault()}
          >
            {hasUnavailableItems ? 'Fix Issues to Proceed' : 'Proceed to Checkout'}
          </Link>

          <Link to="/products" className="continue-shopping">
            ← Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;
