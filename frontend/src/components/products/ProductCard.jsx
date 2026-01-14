import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [imgError, setImgError] = useState(false);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    const result = await addToCart(product.id, 1);
    
    if (result.success) {
      setMessage({ type: 'success', text: 'Added to cart!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 2000);
    } else {
      setMessage({ type: 'error', text: result.error });
    }
    
    setLoading(false);
  };

  const handleImageError = () => {
    setImgError(true);
  };

  const getImageUrl = () => {
    if (imgError || !product.image_url) {
      // Fallback to a more reliable placeholder service or local image
      return `https://placehold.co/300x300/e2e8f0/64748b?text=${encodeURIComponent(product.name.substring(0, 15))}`;
    }
    return product.image_url;
  };

  const availableStock = product.available_stock || 0;
  const isOutOfStock = availableStock <= 0;

  return (
    <div className="product-card">
      <Link to={`/products/${product.id}`} className="product-link">
        <div className="product-image">
          <img 
            src={getImageUrl()} 
            alt={product.name}
            onError={handleImageError}
            loading="lazy"
          />
          {isOutOfStock && (
            <div className="out-of-stock-overlay">Out of Stock</div>
          )}
        </div>
        
        <div className="product-info">
          <h3 className="product-name">{product.name}</h3>
          <p className="product-category">{product.category}</p>
          <p className="product-price">₹{parseFloat(product.price).toFixed(2)}</p>
          
          <div className="stock-info">
            {availableStock > 0 ? (
              <span className={`stock-badge ${availableStock < 10 ? 'low' : 'available'}`}>
                {availableStock < 10 ? `Only ${availableStock} left` : 'In Stock'}
              </span>
            ) : (
              <span className="stock-badge out-of-stock">Out of Stock</span>
            )}
          </div>
        </div>
      </Link>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <button
        className="btn btn-primary add-to-cart-btn"
        onClick={handleAddToCart}
        disabled={loading || isOutOfStock}
      >
        {loading ? 'Adding...' : isOutOfStock ? 'Out of Stock' : '🛒 Add to Cart'}
      </button>
    </div>
  );
};

export default ProductCard;
