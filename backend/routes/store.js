const express = require("express");
const router = express.Router();
const db = require("../db");
const jwt = require("jsonwebtoken");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
require("dotenv").config();

// Helper: try to decode JWT if provided, otherwise return null
function optionalDecodeToken(req) {
  try {
    const authHeader = req.headers["authorization"];
    const token = (authHeader && authHeader.split(" ")[1]) || null;
    if (!token) return null;
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null;
  }
}

// GET /stores  - list stores (search by name/address) and include overall rating.
// If user token present, also include user's submitted rating as userRating
router.get("/", (req, res) => {
  const { name, address, page = 1, limit = 100 } = req.query;
  const where = [];
  const params = [];
  if (name) { where.push("s.name LIKE ?"); params.push(`%${name}%`); }
  if (address) { where.push("s.address LIKE ?"); params.push(`%${address}%`); }
  const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";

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
    ORDER BY s.id ASC
    LIMIT ? OFFSET ?
  `;
  params.push(lim, offset);

  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
    const decoded = optionalDecodeToken(req);
    if (!decoded) {
      // No user token, return results with avgRating formatted
      rows = rows.map(r => ({ ...r, avgRating: Number(r.avgRating).toFixed(2), userRating: null }));
      return res.json({ success: true, stores: rows });
    }
    const userId = decoded.id;
    // Get user's ratings to map
    db.query("SELECT storeId, rating FROM ratings WHERE userId = ?", [userId], (err2, ur) => {
      if (err2) return res.status(500).json({ success: false, message: "DB error", error: err2.message });
      const map = {};
      ur.forEach(row => { map[row.storeId] = row.rating; });
      rows = rows.map(r => ({ ...r, avgRating: Number(r.avgRating).toFixed(2), userRating: map[r.id] || null }));
      return res.json({ success: true, stores: rows });
    });
  });
});

// GET /stores/:id  - store details and (if user logged) user's rating
router.get("/:id", (req, res) => {
  const storeId = req.params.id;
  const sql = `
    SELECT s.id, s.name, s.email, s.address, s.ownerId, u.name AS ownerName,
           IFNULL(AVG(r.rating),0) AS avgRating, COUNT(r.id) AS ratingsCount
    FROM stores s
    LEFT JOIN ratings r ON s.id = r.storeId
    LEFT JOIN users u ON s.ownerId = u.id
    WHERE s.id = ?
    GROUP BY s.id
  `;
  db.query(sql, [storeId], (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
    if (rows.length === 0) return res.status(404).json({ success: false, message: "Store not found" });
    const store = rows[0];
    store.avgRating = Number(store.avgRating).toFixed(2);
    const decoded = optionalDecodeToken(req);
    if (!decoded) return res.json({ success: true, store, userRating: null });
    db.query("SELECT rating FROM ratings WHERE userId = ? AND storeId = ?", [decoded.id, storeId], (err2, rres) => {
      if (err2) return res.status(500).json({ success: false, message: "DB error", error: err2.message });
      return res.json({ success: true, store, userRating: rres.length ? rres[0].rating : null });
    });
  });
});

// POST /stores/:id/rate  - submit or update rating (user only)
router.post("/:id/rate", authenticateToken, authorizeRoles("user"), (req, res) => {
  const userId = req.user.id;
  const storeId = req.params.id;
  let { rating } = req.body;
  rating = parseInt(rating, 10);
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ success: false, message: "Rating must be an integer 1-5" });

  // Check store exists
  db.query("SELECT id FROM stores WHERE id = ?", [storeId], (err, srows) => {
    if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
    if (srows.length === 0) return res.status(404).json({ success: false, message: "Store not found" });

    db.query("SELECT id FROM ratings WHERE userId = ? AND storeId = ?", [userId, storeId], (err2, rrows) => {
      if (err2) return res.status(500).json({ success: false, message: "DB error", error: err2.message });
      if (rrows.length > 0) {
        // Update
        db.query("UPDATE ratings SET rating = ? WHERE id = ?", [rating, rrows[0].id], (err3) => {
          if (err3) return res.status(500).json({ success: false, message: "DB update error", error: err3.message });
          return res.json({ success: true, message: "Rating updated" });
        });
      } else {
        // Insert
        db.query("INSERT INTO ratings (userId, storeId, rating) VALUES (?,?,?)", [userId, storeId, rating], (err3) => {
          if (err3) return res.status(500).json({ success: false, message: "DB insert error", error: err3.message });
          return res.status(201).json({ success: true, message: "Rating submitted" });
        });
      }
    });
  });
});

module.exports = router;
