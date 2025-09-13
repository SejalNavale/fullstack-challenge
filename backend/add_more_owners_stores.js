const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");

dotenv.config();

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "store_rating_system"
});

async function addMoreOwnersAndStores() {
  try {
    console.log("🚀 Adding more owners and stores to the system...\n");
    
    // Default password for all new owners
    const defaultPassword = "OwnerPass123!";
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);
    
    // New owners to add
    const newOwners = [
      {
        name: "Sarah Johnson Restaurant Owner 12345",
        email: "sarah.johnson@restaurant.com",
        address: "123 Main Street, New York, NY 10001",
        role: "owner"
      },
      {
        name: "Michael Chen Electronics Store Owner 67890",
        email: "michael.chen@electronics.com", 
        address: "456 Tech Avenue, San Francisco, CA 94102",
        role: "owner"
      },
      {
        name: "Emily Rodriguez Fashion Boutique Owner 11111",
        email: "emily.rodriguez@fashion.com",
        address: "789 Style Boulevard, Los Angeles, CA 90210",
        role: "owner"
      },
      {
        name: "David Kim Sports Equipment Store Owner 22222",
        email: "david.kim@sports.com",
        address: "321 Athletic Drive, Chicago, IL 60601",
        role: "owner"
      },
      {
        name: "Lisa Wang Bookstore Owner Manager 33333",
        email: "lisa.wang@books.com",
        address: "654 Literary Lane, Boston, MA 02101",
        role: "owner"
      }
    ];
    
    console.log("👥 Creating new owners...");
    const ownerIds = [];
    
    for (const owner of newOwners) {
      await new Promise((resolve, reject) => {
        db.query(
          "INSERT INTO users (name, email, password, address, role) VALUES (?, ?, ?, ?, ?)",
          [owner.name, owner.email, hashedPassword, owner.address, owner.role],
          (err, result) => {
            if (err) {
              if (err.code === 'ER_DUP_ENTRY') {
                console.log(`⚠️  Owner ${owner.email} already exists, skipping...`);
                resolve();
              } else {
                reject(err);
              }
            } else {
              console.log(`✅ Created owner: ${owner.name} (ID: ${result.insertId})`);
              ownerIds.push(result.insertId);
              resolve();
            }
          }
        );
      });
    }
    
    // Get all owner IDs (including existing ones)
    const allOwners = await new Promise((resolve, reject) => {
      db.query("SELECT id, name, email FROM users WHERE role = 'owner'", (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
    
    console.log(`\n📊 Total owners in system: ${allOwners.length}`);
    allOwners.forEach(owner => {
      console.log(`   - ${owner.name} (ID: ${owner.id}) - ${owner.email}`);
    });
    
    // New stores to add
    const newStores = [
      {
        name: "Golden Dragon Restaurant",
        email: "info@goldendragon.com",
        address: "123 Main Street, New York, NY 10001",
        ownerId: allOwners[1]?.id || null // Sarah Johnson
      },
      {
        name: "TechWorld Electronics",
        email: "sales@techworld.com", 
        address: "456 Tech Avenue, San Francisco, CA 94102",
        ownerId: allOwners[2]?.id || null // Michael Chen
      },
      {
        name: "Style Studio Boutique",
        email: "hello@stylestudio.com",
        address: "789 Style Boulevard, Los Angeles, CA 90210", 
        ownerId: allOwners[3]?.id || null // Emily Rodriguez
      },
      {
        name: "Athletic Pro Sports",
        email: "info@athleticpro.com",
        address: "321 Athletic Drive, Chicago, IL 60601",
        ownerId: allOwners[4]?.id || null // David Kim
      },
      {
        name: "Literary Haven Books",
        email: "contact@literaryhaven.com",
        address: "654 Literary Lane, Boston, MA 02101",
        ownerId: allOwners[5]?.id || null // Lisa Wang
      },
      {
        name: "Coffee Corner Downtown",
        email: "brew@coffeecorner.com",
        address: "987 Coffee Street, Seattle, WA 98101",
        ownerId: null // No owner assigned
      },
      {
        name: "Fresh Market Grocery",
        email: "info@freshmarket.com",
        address: "147 Market Square, Austin, TX 78701",
        ownerId: allOwners[1]?.id || null // Sarah Johnson (second store)
      },
      {
        name: "Gaming Zone Arcade",
        email: "play@gamingzone.com",
        address: "258 Game Street, Las Vegas, NV 89101",
        ownerId: allOwners[2]?.id || null // Michael Chen (second store)
      }
    ];
    
    console.log("\n🏪 Creating new stores...");
    
    for (const store of newStores) {
      await new Promise((resolve, reject) => {
        db.query(
          "INSERT INTO stores (name, email, address, ownerId) VALUES (?, ?, ?, ?)",
          [store.name, store.email, store.address, store.ownerId],
          (err, result) => {
            if (err) {
              if (err.code === 'ER_DUP_ENTRY') {
                console.log(`⚠️  Store ${store.name} already exists, skipping...`);
                resolve();
              } else {
                reject(err);
              }
            } else {
              const ownerInfo = store.ownerId ? `(Owner ID: ${store.ownerId})` : "(No owner)";
              console.log(`✅ Created store: ${store.name} ${ownerInfo}`);
              resolve();
            }
          }
        );
      });
    }
    
    // Get final counts
    const finalStats = await new Promise((resolve, reject) => {
      db.query(`
        SELECT 
          (SELECT COUNT(*) FROM users WHERE role = 'owner') as totalOwners,
          (SELECT COUNT(*) FROM stores) as totalStores,
          (SELECT COUNT(*) FROM stores WHERE ownerId IS NOT NULL) as storesWithOwners,
          (SELECT COUNT(*) FROM stores WHERE ownerId IS NULL) as storesWithoutOwners
      `, (err, results) => {
        if (err) reject(err);
        else resolve(results[0]);
      });
    });
    
    console.log("\n📈 Final Statistics:");
    console.log(`   👥 Total Owners: ${finalStats.totalOwners}`);
    console.log(`   🏪 Total Stores: ${finalStats.totalStores}`);
    console.log(`   🏪 Stores with Owners: ${finalStats.storesWithOwners}`);
    console.log(`   🏪 Stores without Owners: ${finalStats.storesWithoutOwners}`);
    
    console.log("\n🔑 New Owner Login Credentials:");
    console.log("   Password for all new owners: OwnerPass123!");
    console.log("\n   New Owner Emails:");
    newOwners.forEach(owner => {
      console.log(`   - ${owner.email}`);
    });
    
    console.log("\n✅ Successfully added more owners and stores!");
    
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    db.end();
  }
}

addMoreOwnersAndStores();
