// Run: node create_admin.js "Admin Long Name (>=20 chars)" admin@example.com "AdminPass1!" "Admin address"
const bcrypt = require("bcryptjs");
const db = require("./db");

const args = process.argv.slice(2);
const name = args[0] || "Administrator Default Long Name 12345";
const email = args[1] || "admin@example.com";
const password = args[2] || "AdminPass1!";
const address = args[3] || "Admin address";

if (name.length < 20) {
  console.error("Name must be at least 20 characters. Provide a longer name as first argument.");
  process.exit(1);
}

bcrypt.hash(password, 10, (err, hashed) => {
  if (err) {
    console.error("Hash error:", err);
    process.exit(1);
  }
  const sql = "INSERT INTO users (name, email, password, address, role) VALUES (?,?,?,?,?)";
  db.query(sql, [name, email, hashed, address, "admin"], (err, result) => {
    if (err) {
      console.error("DB insert error:", err.message);
      process.exit(1);
    }
    console.log("✅ Admin created with id:", result.insertId);
    process.exit(0);
  });
});
