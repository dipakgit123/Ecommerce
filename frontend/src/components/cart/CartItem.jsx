import React, { useState } from 'react';
import { useCart } from '../../context/CartContext';
import './CartItem.css';

const CartItem = ({ item }) => {
  const { updateQuantity, removeItem } = useCart();
  const [loading, setLoading] = useState(false);

  const handleQuantityChange = async (newQuantity) => {
    if (newQuantity < 1) return;
    
    setLoading(true);
    await updateQuantity(item.id, newQuantity);
    setLoading(false);
  };

  const handleRemove = async () => {
    setLoading(true);
    await removeItem(item.id);
  };

  const availability = item.availability || {};
  const isAvailable = availability.available !== false;
  const availableStock = availability.available_stock || 0;

  return (
    <div className={`cart-item ${!isAvailable ? 'unavailable' : ''}`}>
      <div className="cart-item-image">
        <img src={item.image_url} alt={item.name} />
      </div>

      <div className="cart-item-details">
        <h3>{item.name}</h3>
        {item.description && (
          <p className="cart-item-description">{item.description}</p>
        )}
        
        {!isAvailable && (
          <div className="availability-warning">
            ⚠️ {availability.reason || 'Not available'}
          </div>
        )}
        
        {isAvailable && availableStock < item.quantity && (
          <div className="availability-warning">
            ⚠️ Only {availableStock} available
          </div>
        )}
      </div>

      <div className="cart-item-quantity">
        <button
          className="quantity-btn"
          onClick={() => handleQuantityChange(item.quantity - 1)}
          disabled={loading || item.quantity <= 1}
        >
          -
        </button>
        <span className="quantity-display">{item.quantity}</span>
        <button
          className="quantity-btn"
          onClick={() => handleQuantityChange(item.quantity + 1)}
          disabled={loading || !isAvailable || item.quantity >= availableStock}
        >
          +
        </button>
      </div>

      <div className="cart-item-price">
        <div className="price-per-unit">₹{parseFloat(item.price).toFixed(2)}</div>
        <div className="price-total">₹{parseFloat(item.subtotal).toFixed(2)}</div>
      </div>

      <button
        className="cart-item-remove"
        onClick={handleRemove}
        disabled={loading}
        title="Remove from cart"
      >
        🗑️
      </button>
    </div>
  );
};

export default CartItem;
