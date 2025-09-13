const mysql = require("mysql2");
const dotenv = require("dotenv");

dotenv.config();

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "store_rating_system"
});

async function checkUsers() {
  try {
    console.log("🔍 Checking current users in the database...\n");
    
    const query = "SELECT id, name, email, password, role, created_at FROM users ORDER BY id";
    
    db.query(query, (err, results) => {
      if (err) {
        console.error("❌ Database error:", err.message);
        return;
      }
      
      console.log(`📊 Total users found: ${results.length}\n`);
      
      if (results.length === 0) {
        console.log("No users found in the database.");
        return;
      }
      
      console.log("👥 Current Users:");
      console.log("=" .repeat(80));
      
      results.forEach((user, index) => {
        console.log(`${index + 1}. User ID: ${user.id}`);
        console.log(`   Name: ${user.name}`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Password Hash: ${user.password}`);
        console.log(`   Created: ${user.created_at}`);
        console.log("-".repeat(40));
      });
      
      // Summary by role
      const roleCounts = results.reduce((acc, user) => {
        acc[user.role] = (acc[user.role] || 0) + 1;
        return acc;
      }, {});
      
      console.log("\n📈 Summary by Role:");
      Object.entries(roleCounts).forEach(([role, count]) => {
        console.log(`   ${role}: ${count} user(s)`);
      });
      
      db.end();
    });
    
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

checkUsers();
