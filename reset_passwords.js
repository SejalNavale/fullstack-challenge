const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Create database connection
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'ratingsdb'
});

async function resetPasswords() {
  try {
    console.log('🔄 Resetting passwords...');
    
    // Hash the default admin password
    const adminPassword = 'admin123';
    const adminHash = await bcrypt.hash(adminPassword, 10);
    
    // Hash a default password for owner and user (they can change it later)
    const defaultPassword = 'password123';
    const defaultHash = await bcrypt.hash(defaultPassword, 10);
    
    // Update admin password
    await db.promise().execute(
      'UPDATE users SET password = ? WHERE email = ? AND role = ?',
      [adminHash, 'admin@local.test', 'admin']
    );
    console.log('✅ Admin password set to: admin123');
    
    // Update owner password
    await db.promise().execute(
      'UPDATE users SET password = ? WHERE email = ? AND role = ?',
      [defaultHash, 'owner1@local.test', 'owner']
    );
    console.log('✅ Owner password set to: password123');
    
    // Update user password
    await db.promise().execute(
      'UPDATE users SET password = ? WHERE email = ? AND role = ?',
      [defaultHash, 'user1@local.test', 'user']
    );
    console.log('✅ User password set to: password123');
    
    console.log('\n🎯 Login Credentials:');
    console.log('Admin: admin@local.test / admin123');
    console.log('Owner: owner1@local.test / password123');
    console.log('User: user1@local.test / password123');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    db.end();
  }
}

resetPasswords();

