const db = require('../config/database');

async function seedDatabase() {
  try {
    console.log('🌱 Seeding database with sample data...');

    // Sample products - All with stock of 10 for testing
    // Images from Unsplash - High quality product photos
    const products = [
      { name: 'Wireless Headphones', description: 'Premium noise-cancelling wireless headphones with 30-hour battery life', price: 2999.00, stock: 10, category: 'Electronics', image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop' },
      { name: 'Smart Watch', description: 'Fitness tracking smartwatch with heart rate monitor', price: 4999.00, stock: 10, category: 'Electronics', image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop' },
      { name: 'Laptop Backpack', description: 'Water-resistant laptop backpack with USB charging port', price: 1499.00, stock: 10, category: 'Accessories', image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop' },
      { name: 'Mechanical Keyboard', description: 'RGB mechanical gaming keyboard with blue switches', price: 3499.00, stock: 10, category: 'Electronics', image_url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400&h=400&fit=crop' },
      { name: 'Wireless Mouse', description: 'Ergonomic wireless mouse with adjustable DPI', price: 899.00, stock: 10, category: 'Electronics', image_url: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=400&h=400&fit=crop' },
      { name: 'USB-C Hub', description: '7-in-1 USB-C hub with HDMI, USB 3.0, and SD card reader', price: 1999.00, stock: 10, category: 'Accessories', image_url: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=400&h=400&fit=crop' },
      { name: 'Portable Charger', description: '20000mAh power bank with fast charging support', price: 1299.00, stock: 10, category: 'Accessories', image_url: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400&h=400&fit=crop' },
      { name: 'Bluetooth Speaker', description: 'Waterproof portable Bluetooth speaker with 12-hour battery', price: 2499.00, stock: 10, category: 'Electronics', image_url: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop' },
      { name: 'Phone Stand', description: 'Adjustable aluminum phone and tablet stand', price: 599.00, stock: 10, category: 'Accessories', image_url: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&h=400&fit=crop' },
      { name: 'Webcam HD', description: '1080p HD webcam with built-in microphone', price: 2799.00, stock: 10, category: 'Electronics', image_url: 'https://images.unsplash.com/photo-1588508065123-287b28e013da?w=400&h=400&fit=crop' },
      { name: 'Gaming Mouse Pad', description: 'Large extended gaming mouse pad with RGB lighting', price: 799.00, stock: 10, category: 'Accessories', image_url: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=400&h=400&fit=crop' },
      { name: 'Laptop Sleeve', description: '15.6-inch protective laptop sleeve with pocket', price: 699.00, stock: 10, category: 'Accessories', image_url: 'https://images.unsplash.com/photo-1623166533623-e6ed6c7b8ef3?w=400&h=400&fit=crop' },
      { name: 'Cable Organizer', description: 'Multi-cable management organizer box', price: 399.00, stock: 10, category: 'Accessories', image_url: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=400&h=400&fit=crop' },
      { name: 'Screen Protector', description: 'Tempered glass screen protector for smartphones', price: 299.00, stock: 10, category: 'Accessories', image_url: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=400&h=400&fit=crop' },
      { name: 'Desk Lamp LED', description: 'LED desk lamp with adjustable brightness and color temperature', price: 1899.00, stock: 10, category: 'Electronics', image_url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400&h=400&fit=crop' }
    ];

    for (const product of products) {
      await db.query(
        `INSERT INTO products (name, description, price, stock, category, image_url)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [product.name, product.description, product.price, product.stock, product.category, product.image_url]
      );
    }

    console.log('✅ Database seeded successfully!');
    console.log(`📦 Added ${products.length} products`);
    console.log('👤 Test user: test@example.com / password: test123');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

seedDatabase();
