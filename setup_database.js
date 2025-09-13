const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
require("dotenv").config();

// Database connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD || "password", // Change this to your MySQL password
  database: process.env.DB_NAME || "store_rating_system"
});

async function setupDatabase() {
  try {
    console.log("🔧 Setting up database...");
    
    // Create database if it doesn't exist
    await new Promise((resolve, reject) => {
      db.query("CREATE DATABASE IF NOT EXISTS store_rating_system", (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    
    // Use the database
    await new Promise((resolve, reject) => {
      db.query("USE store_rating_system", (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    
    // Create tables
    const createTables = `
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(60) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        address VARCHAR(400) DEFAULT '',
        role ENUM('admin', 'user', 'owner') NOT NULL DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS stores (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) NOT NULL,
        address VARCHAR(400) DEFAULT '',
        ownerId INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (ownerId) REFERENCES users(id) ON DELETE SET NULL
      );
      
      CREATE TABLE IF NOT EXISTS ratings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        storeId INT NOT NULL,
        rating INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (storeId) REFERENCES stores(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_store_rating (userId, storeId)
      );
    `;
    
    await new Promise((resolve, reject) => {
      db.query(createTables, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    
    // Create sample users
    const hashedPassword = await bcrypt.hash("TestPass123!", 10);
    
    const users = [
      {
        name: "Administrator Default Long Name 12345",
        email: "admin@example.com",
        password: hashedPassword,
        address: "Admin Address, City, State",
        role: "admin"
      },
      {
        name: "Store Owner Long Name Example 12345",
        email: "owner@example.com",
        password: hashedPassword,
        address: "Owner Address, City, State",
        role: "owner"
      },
      {
        name: "Regular User Long Name Example 12345",
        email: "user@example.com",
        password: hashedPassword,
        address: "User Address, City, State",
        role: "user"
      }
    ];
    
    for (const user of users) {
      await new Promise((resolve, reject) => {
        db.query(
          "INSERT IGNORE INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)",
          [user.name, user.email, user.password, user.address, user.role],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    
    // Create sample stores
    const stores = [
      {
        name: "Best Electronics Store",
        email: "electronics@store.com",
        address: "123 Tech Street, Silicon Valley, CA",
        ownerId: 2
      },
      {
        name: "Fashion Boutique",
        email: "fashion@store.com",
        address: "456 Style Avenue, New York, NY",
        ownerId: 2
      },
      {
        name: "Coffee Corner",
        email: "coffee@store.com",
        address: "789 Brew Lane, Seattle, WA",
        ownerId: null
      },
      {
        name: "Book Paradise",
        email: "books@store.com",
        address: "321 Read Road, Boston, MA",
        ownerId: null
      }
    ];
    
    for (const store of stores) {
      await new Promise((resolve, reject) => {
        db.query(
          "INSERT IGNORE INTO stores (name, email, address, ownerId) VALUES (?, ?, ?, ?)",
          [store.name, store.email, store.address, store.ownerId],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    
    // Create sample ratings
    const ratings = [
      { userId: 3, storeId: 1, rating: 5 },
      { userId: 3, storeId: 2, rating: 4 },
      { userId: 3, storeId: 3, rating: 3 },
      { userId: 3, storeId: 4, rating: 5 }
    ];
    
    for (const rating of ratings) {
      await new Promise((resolve, reject) => {
        db.query(
          "INSERT IGNORE INTO ratings (userId, storeId, rating) VALUES (?, ?, ?)",
          [rating.userId, rating.storeId, rating.rating],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    
    console.log("✅ Database setup completed successfully!");
    console.log("\n📋 Test Accounts Created:");
    console.log("Admin: admin@example.com / TestPass123!");
    console.log("Owner: owner@example.com / TestPass123!");
    console.log("User: user@example.com / TestPass123!");
    
  } catch (error) {
    console.error("❌ Database setup failed:", error.message);
    console.log("\n🔧 Troubleshooting:");
    console.log("1. Make sure MySQL is running");
    console.log("2. Check your .env file has correct DB_PASSWORD");
    console.log("3. Try: mysql -u root -p (to test connection)");
  } finally {
    db.end();
  }
}

setupDatabase();
