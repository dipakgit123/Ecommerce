import React from 'react';
import { Link } from 'react-router-dom';
import './HomePage.css';

const HomePage = () => {
  const features = [
    {
      icon: '🔒',
      title: 'Concurrency Control',
      description: 'Prevents overselling with database-level locking and stock reservation'
    },
    {
      icon: '📦',
      title: 'Stock Management',
      description: 'Real-time inventory tracking with reserved stock for pending orders'
    },
    {
      icon: '💳',
      title: 'Secure Payments',
      description: 'Multiple payment methods with automatic refund processing'
    },
    {
      icon: '🔄',
      title: 'Order Lifecycle',
      description: 'Complete order status tracking from pending to delivered'
    },
    {
      icon: '↩️',
      title: 'Returns & Refunds',
      description: 'Easy return process with automatic inventory restoration'
    },
    {
      icon: '⚡',
      title: 'High Performance',
      description: 'Optimized for concurrent requests and fast response times'
    }
  ];

  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-content">
          <h1>Welcome to E-Shop</h1>
          <p className="hero-subtitle">
            Advanced E-Commerce System with Focus on Order Processing & Inventory Accuracy
          </p>
          <div className="hero-buttons">
            <Link to="/products" className="btn btn-primary btn-large">
              Browse Products
            </Link>
            <Link to="/cart" className="btn btn-outline btn-large">
              View Cart
            </Link>
          </div>
        </div>
      </section>

      <section className="features">
        <div className="container">
          <h2>Technical Features</h2>
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>


      <section className="cta">
        <div className="container">
          <h2>Ready to Start Shopping?</h2>
          <p>Explore our catalog of quality products</p>
          <Link to="/products" className="btn btn-primary btn-large">
            Shop Now
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
