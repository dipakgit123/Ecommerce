# Advanced E-Commerce System

A full-stack e-commerce platform focusing on order processing, inventory accuracy, and preventing overselling with concurrent request handling.

## 🚀 Tech Stack

**Frontend:**
- React 18
- React Router for navigation
- Axios for API calls
- CSS3 for responsive design

**Backend:**
- Node.js
- Express.js
- PostgreSQL
- JWT for authentication
- Transaction management for data consistency

## 📋 Features

### Core Modules
1. **Products Management**
   - Add/Edit/Delete products
   - Real-time stock tracking
   - Product categories and search

2. **Shopping Cart**
   - Add/Remove items
   - Update quantities
   - Real-time price calculation
   - Stock availability validation

3. **Order Processing**
   - Checkout flow with validation
   - Order status lifecycle (Pending → Confirmed → Processing → Shipped → Delivered)
   - Stock reservation during checkout
   - Prevention of overselling with concurrent requests

4. **Payment Processing**
   - Multiple payment methods
   - Payment status tracking
   - Secure payment flow

5. **Returns & Refunds**
   - Return request management
   - Refund processing
   - Inventory restoration on returns

### Technical Highlights
- **Concurrency Control:** Database transactions and row-level locking prevent overselling
- **Stock Reservation:** Stock is reserved during checkout and released on timeout/cancellation
- **Order State Machine:** Proper order lifecycle management with validation
- **Error Handling:** Comprehensive error handling with meaningful messages
- **Data Validation:** Both frontend and backend validation

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v13 or higher)
- npm or yarn

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure database:**
   - Create a PostgreSQL database named `ecommerce_db`
   - Copy `.env.example` to `.env` and update database credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=ecommerce_db
   DB_USER=your_username
   DB_PASSWORD=your_password
   JWT_SECRET=your_jwt_secret_key
   PORT=5000
   ```

4. **Run database migrations:**
   ```bash
   npm run migrate
   ```

5. **Seed sample data (optional):**
   ```bash
   npm run seed
   ```

6. **Start the backend server:**
   ```bash
   npm start
   ```
   Server will run on http://localhost:5000

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure API endpoint:**
   - Create `.env` file:
   ```env
   REACT_APP_API_URL=http://localhost:5000/api
   ```

4. **Start the development server:**
   ```bash
   npm start
   ```
   Application will open at http://localhost:3000

## 📁 Project Structure

```
ecommerce-system/
├── backend/
│   ├── config/
│   │   └── database.js          # Database configuration
│   ├── middleware/
│   │   ├── auth.js              # Authentication middleware
│   │   ├── validation.js        # Request validation
│   │   └── errorHandler.js      # Error handling
│   ├── models/
│   │   ├── Product.js
│   │   ├── Cart.js
│   │   ├── Order.js
│   │   ├── Payment.js
│   │   └── Return.js
│   ├── routes/
│   │   ├── products.js
│   │   ├── cart.js
│   │   ├── orders.js
│   │   ├── payments.js
│   │   └── returns.js
│   ├── controllers/
│   │   ├── productController.js
│   │   ├── cartController.js
│   │   ├── orderController.js
│   │   ├── paymentController.js
│   │   └── returnController.js
│   ├── migrations/
│   │   └── init.sql             # Database schema
│   ├── utils/
│   │   └── stockManager.js      # Stock reservation logic
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Header.jsx
│   │   │   │   ├── Footer.jsx
│   │   │   │   └── Loading.jsx
│   │   │   ├── products/
│   │   │   │   ├── ProductList.jsx
│   │   │   │   ├── ProductCard.jsx
│   │   │   │   └── ProductDetails.jsx
│   │   │   ├── cart/
│   │   │   │   ├── Cart.jsx
│   │   │   │   └── CartItem.jsx
│   │   │   ├── orders/
│   │   │   │   ├── Checkout.jsx
│   │   │   │   ├── OrderList.jsx
│   │   │   │   └── OrderDetails.jsx
│   │   │   └── returns/
│   │   │       └── ReturnForm.jsx
│   │   ├── pages/
│   │   │   ├── HomePage.jsx
│   │   │   ├── ProductsPage.jsx
│   │   │   ├── CartPage.jsx
│   │   │   ├── CheckoutPage.jsx
│   │   │   └── OrdersPage.jsx
│   │   ├── services/
│   │   │   └── api.js           # API service layer
│   │   ├── context/
│   │   │   └── CartContext.jsx  # Global state management
│   │   ├── App.jsx
│   │   └── index.js
│   └── package.json
│
└── README.md
```

## 🔄 Data Flow

1. **Product Browsing:** User views products → Frontend fetches from `/api/products` → Display with real-time stock
2. **Add to Cart:** User adds item → Validate stock → Update cart in database and context
3. **Checkout:** User proceeds → Stock validation → Create order with PENDING status → Reserve stock
4. **Payment:** Process payment → Update order status to CONFIRMED → Deduct stock permanently
5. **Order Fulfillment:** Admin updates status through lifecycle
6. **Returns:** Customer requests return → Admin approves → Restore inventory → Process refund

## 🔒 Security Features

- JWT-based authentication
- Input validation and sanitization
- SQL injection prevention with parameterized queries
- Error messages without sensitive data exposure
- CORS configuration

## 🧪 Testing

### Test Scenarios
1. **Concurrent Orders:** Multiple users ordering the last item in stock
2. **Cart Abandonment:** Stock reservation timeout handling
3. **Payment Failures:** Order cancellation and stock restoration
4. **Return Processing:** Inventory update and refund processing

## 🎯 Key Technical Decisions

### Preventing Overselling
- Database transactions with row-level locking (`FOR UPDATE`)
- Atomic stock operations
- Optimistic locking for concurrent updates

### Order State Management
- State machine pattern for order lifecycle
- Validation before state transitions
- Audit trail of status changes

### Stock Reservation
- Temporary reservation during checkout (15-minute timeout)
- Automatic release on payment failure/timeout
- Separate reserved_stock column to track commitments

## 📊 Database Schema

### Products
- id, name, description, price, stock, reserved_stock, category, image_url, created_at

### Orders
- id, user_id, total_amount, status, payment_status, created_at, updated_at

### Order_Items
- id, order_id, product_id, quantity, price_at_purchase

### Payments
- id, order_id, amount, payment_method, status, transaction_id, created_at

### Returns
- id, order_id, reason, status, refund_amount, created_at

## 🤝 Contributing

This is a demonstration project. Feel free to fork and enhance!

## 📝 License

MIT License

---

## 🎯 Quick Start

**New to this project?** Check out the detailed [SETUP_GUIDE.md](SETUP_GUIDE.md) for step-by-step instructions!

### Express Setup (3 commands):

```bash
# Backend
cd backend && npm install && npm run migrate && npm run seed && npm start

# Frontend (in new terminal)
cd frontend && npm install && npm start
```

Then open http://localhost:3000 in your browser!

---

## 💡 Key Technical Highlights

### Preventing Overselling
```sql
-- Row-level locking in PostgreSQL
SELECT * FROM products WHERE id = $1 FOR UPDATE;
UPDATE products SET reserved_stock = reserved_stock + $1;
```

### Stock Reservation Flow
1. User adds to cart → Stock validated
2. User checks out → Stock reserved (not yet deducted)
3. Payment success → Stock deducted, reservation confirmed
4. Payment fails → Reservation released

### Transaction Management
All critical operations wrapped in database transactions:
- Order creation + stock reservation
- Payment processing + stock confirmation
- Order cancellation + stock release
- Return approval + stock restoration

---

## 🎓 Learning Outcomes

This project demonstrates:
- ✅ **Full-stack development** with modern tools
- ✅ **Database transactions** and concurrency control
- ✅ **RESTful API design** with proper HTTP methods
- ✅ **React state management** with Context API
- ✅ **Error handling** at all layers
- ✅ **Responsive design** with pure CSS
- ✅ **Data validation** frontend and backend
- ✅ **Production-ready** code structure
