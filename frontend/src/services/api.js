import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Generate or get session ID for guest users
const getSessionId = () => {
  let sessionId = localStorage.getItem('session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('session_id', sessionId);
  }
  return sessionId;
};

// Add session ID to all requests
api.interceptors.request.use((config) => {
  config.headers['x-session-id'] = getSessionId();
  return config;
});

// API Service
const apiService = {
  // Products
  getProducts: (params = {}) => api.get('/products', { params }),
  getProductById: (id) => api.get(`/products/${id}`),
  getCategories: () => api.get('/products/categories'),
  createProduct: (data) => api.post('/products', data),
  updateProduct: (id, data) => api.put(`/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/products/${id}`),

  // Cart
  getCart: () => api.get('/cart'),
  addToCart: (product_id, quantity) => api.post('/cart/items', { product_id, quantity }),
  updateCartItem: (id, quantity) => api.put(`/cart/items/${id}`, { quantity }),
  removeFromCart: (id) => api.delete(`/cart/items/${id}`),
  clearCart: () => api.delete('/cart'),

  // Orders
  createOrder: (data) => api.post('/orders', data),
  getOrders: () => api.get('/orders'),
  getOrderById: (id) => api.get(`/orders/${id}`),
  updateOrderStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
  cancelOrder: (id) => api.post(`/orders/${id}/cancel`),

  // Payments
  processPayment: (data) => api.post('/payments/process', data),
  getPaymentByOrderId: (order_id) => api.get(`/payments/order/${order_id}`),
  refundPayment: (order_id) => api.post(`/payments/refund/${order_id}`),

  // Returns
  createReturn: (data) => api.post('/returns', data),
  getReturns: () => api.get('/returns'),
  getReturnById: (id) => api.get(`/returns/${id}`),
  updateReturnStatus: (id, status, admin_notes) => 
    api.put(`/returns/${id}/status`, { status, admin_notes }),
};

export default apiService;
