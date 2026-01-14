import React from 'react';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-section">
            <h3>🛒 E-Shop</h3>
            <p>Your trusted online shopping destination</p>
          </div>
          
          <div className="footer-section">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="/">Home</a></li>
              <li><a href="/products">Products</a></li>
              <li><a href="/orders">Orders</a></li>
              <li><a href="/cart">Cart</a></li>
            </ul>
          </div>
          
          <div className="footer-section">
            <h4>Support</h4>
            <ul>
              <li><a href="#help">Help Center</a></li>
              <li><a href="#returns">Returns</a></li>
              <li><a href="#shipping">Shipping Info</a></li>
              <li><a href="#contact">Contact Us</a></li>
            </ul>
          </div>
          
          <div className="footer-section">
            <h4>Technical Features</h4>
            <ul>
              <li>✅ Concurrency Control</li>
              <li>✅ Stock Reservation</li>
              <li>✅ Order Management</li>
              <li>✅ Real-time Updates</li>
            </ul>
          </div>
        </div>
        
        <div className="footer-bottom">
          <p>&copy; 2024 E-Commerce System. Built with React, Node.js, Express & PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
