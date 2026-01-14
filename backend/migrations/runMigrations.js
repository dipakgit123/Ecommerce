const fs = require('fs');
const path = require('path');
const db = require('../config/database');

async function runMigrations() {
  try {
    console.log('🚀 Starting database migrations...');
    
    const sqlFile = path.join(__dirname, 'init.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    await db.query(sql);
    
    console.log('✅ Database migrations completed successfully!');
    console.log('📊 Tables created: users, products, carts, cart_items, orders, order_items, payments, returns');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

runMigrations();
