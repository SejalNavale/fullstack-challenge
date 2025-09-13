const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcryptjs");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.{8,16}$)(?=.*[A-Z])(?=.*[^A-Za-z0-9]).*$/;

function validateUserInput(name, email, address, password, role) {
  if (!name || name.length < 20 || name.length > 60) return "Name must be 20-60 characters";
  if (!EMAIL_REGEX.test(email)) return "Invalid email";
  if (address && address.length > 400) return "Address must be <= 400 characters";
  if (!PASSWORD_REGEX.test(password)) return "Password must be 8-16 chars, include 1 uppercase and 1 special char";
  if (!["admin", "user", "owner"].includes(role)) return "Role must be admin|user|owner";
  return null;
}

// Admin dashboard: total users, stores, ratings
router.get("/dashboard", authenticateToken, authorizeRoles("admin"), (req, res) => {
  db.query("SELECT COUNT(*) AS totalUsers FROM users", (err, usersRes) => {
    if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
    db.query("SELECT COUNT(*) AS totalStores FROM stores", (err, storesRes) => {
      if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
      db.query("SELECT COUNT(*) AS totalRatings FROM ratings", (err, ratingsRes) => {
        if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
        return res.json({
          success: true,
          totals: {
            users: usersRes[0].totalUsers,
            stores: storesRes[0].totalStores,
            ratings: ratingsRes[0].totalRatings,
          },
        });
      });
    });
  });
});

// Admin: create a user (admin can create admin, owner, or normal user)
router.post("/users", authenticateToken, authorizeRoles("admin"), (req, res) => {
  try {
    const { name, email, address = "", password, role } = req.body;
    const errMsg = validateUserInput(name, email, address, password, role);
    if (errMsg) return res.status(400).json({ success: false, message: errMsg });

    db.query("SELECT id FROM users WHERE email = ?", [email], (err, exists) => {
      if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
      if (exists.length > 0) return res.status(409).json({ success: false, message: "Email already registered" });

      bcrypt.hash(password, 10, (err, hashed) => {
        if (err) return res.status(500).json({ success: false, message: "Hash error", error: err.message });
        const sql = "INSERT INTO users (name, email, password, address, role) VALUES (?,?,?,?,?)";
        db.query(sql, [name, email, hashed, address, role], (err, result) => {
          if (err) return res.status(500).json({ success: false, message: "DB insert error", error: err.message });
          return res.status(201).json({
            success: true,
            message: "User created",
            user: { id: result.insertId, name, email, address, role },
          });
        });
      });
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// Admin: list users with filters and sorting
// Query params: name, email, address, role, sort_by (name,email,address,role,id), order (asc|desc), page, limit
router.get("/users", authenticateToken, authorizeRoles("admin"), (req, res) => {
  const { name, email, address, role, sort_by, order, page = 1, limit = 100 } = req.query;
  const where = [];
  const params = [];

  if (name) { where.push("name LIKE ?"); params.push(`%${name}%`); }
  if (email) { where.push("email LIKE ?"); params.push(`%${email}%`); }
  if (address) { where.push("address LIKE ?"); params.push(`%${address}%`); }
  if (role) { where.push("role = ?"); params.push(role); }

  const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
  const allowedSort = ["name", "email", "address", "role", "id"];
  const sortBy = allowedSort.includes(sort_by) ? sort_by : "id";
  const ord = (order && order.toUpperCase() === "DESC") ? "DESC" : "ASC";
  const lim = parseInt(limit, 10) || 100;
  const pg = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (pg - 1) * lim;

  const sql = `SELECT id, name, email, address, role FROM users ${whereSql} ORDER BY ${sortBy} ${ord} LIMIT ? OFFSET ?`;
  params.push(lim, offset);

  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
    return res.json({ success: true, users: rows });
  });
});

// Admin: get user details. If owner, include average rating across their stores.
router.get("/users/:id", authenticateToken, authorizeRoles("admin"), (req, res) => {
  const uid = req.params.id;
  db.query("SELECT id, name, email, address, role FROM users WHERE id = ?", [uid], (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
    if (rows.length === 0) return res.status(404).json({ success: false, message: "User not found" });
    const user = rows[0];
    if (user.role === "owner") {
      const sql = `SELECT IFNULL(AVG(r.rating),0) AS avgRating FROM ratings r JOIN stores s ON r.storeId = s.id WHERE s.ownerId = ?`;
      db.query(sql, [uid], (err, avgRes) => {
        if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
        user.avgRating = Number(avgRes[0].avgRating).toFixed(2);
        return res.json({ success: true, user });
      });
    } else {
      return res.json({ success: true, user });
    }
  });
});

// Admin: create a store
router.post("/stores", authenticateToken, authorizeRoles("admin"), (req, res) => {
  const { name, email, address = "", ownerId = null } = req.body;
  if (!name || name.length > 100) return res.status(400).json({ success: false, message: "Store name required (<=100 chars)" });
  if (!email || !EMAIL_REGEX.test(email)) return res.status(400).json({ success: false, message: "Valid store email required" });
  if (address && address.length > 400) return res.status(400).json({ success: false, message: "Address must be <= 400 chars" });

  const insertStore = () => {
    const sql = "INSERT INTO stores (name, email, address, ownerId) VALUES (?,?,?,?)";
    db.query(sql, [name, email, address, ownerId], (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "DB insert error", error: err.message });
      return res.status(201).json({ success: true, message: "Store created", store: { id: result.insertId, name, email, address, ownerId } });
    });
  };

  if (ownerId) {
    db.query("SELECT id, role FROM users WHERE id = ?", [ownerId], (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
      if (rows.length === 0) return res.status(400).json({ success: false, message: "OwnerId does not exist" });
      if (rows[0].role !== "owner") return res.status(400).json({ success: false, message: "Provided user is not role 'owner'. Either create owner user or leave ownerId null." });
      insertStore();
    });
  } else {
    insertStore();
  }
});

// Admin: list stores (with avg rating)
router.get("/stores", authenticateToken, authorizeRoles("admin"), (req, res) => {
  const { name, email, address, sort_by, order, page = 1, limit = 100 } = req.query;
  const where = [];
  const params = [];
  if (name) { where.push("s.name LIKE ?"); params.push(`%${name}%`); }
  if (email) { where.push("s.email LIKE ?"); params.push(`%${email}%`); }
  if (address) { where.push("s.address LIKE ?"); params.push(`%${address}%`); }
  const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";

  const allowedSort = ["name", "email", "address", "id"];
  const sortBy = allowedSort.includes(sort_by) ? `s.${sort_by}` : "s.id";
  const ord = (order && order.toUpperCase() === "DESC") ? "DESC" : "ASC";
  const lim = parseInt(limit, 10) || 100;
  const pg = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (pg - 1) * lim;

  const sql = `
    SELECT s.id, s.name, s.email, s.address, s.ownerId, u.name AS ownerName,
           IFNULL(AVG(r.rating),0) AS avgRating, COUNT(r.id) AS ratingsCount
    FROM stores s
    LEFT JOIN ratings r ON s.id = r.storeId
    LEFT JOIN users u ON s.ownerId = u.id
    ${whereSql}
    GROUP BY s.id
    ORDER BY ${sortBy} ${ord}
    LIMIT ? OFFSET ?
  `;
  params.push(lim, offset);

  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
    // format avgRating as decimal
    rows = rows.map(r => ({ ...r, avgRating: Number(r.avgRating).toFixed(2) }));
    return res.json({ success: true, stores: rows });
  });
});

module.exports = router;
