const express = require("express");
const router = express.Router();
const db = require("../db");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

// GET /owner/dashboard
// Returns list of owner's stores with avg rating and list of users who rated their stores
router.get("/dashboard", authenticateToken, authorizeRoles("owner"), (req, res) => {
  const ownerId = req.user.id;

  const storesSql = `
    SELECT s.id, s.name, IFNULL(AVG(r.rating),0) AS avgRating, COUNT(r.id) AS ratingsCount
    FROM stores s
    LEFT JOIN ratings r ON s.id = r.storeId
    WHERE s.ownerId = ?
    GROUP BY s.id
  `;

  const usersSql = `
    SELECT r.storeId, r.rating, u.id AS userId, u.name AS userName, u.email
    FROM ratings r
    JOIN users u ON r.userId = u.id
    JOIN stores s ON r.storeId = s.id
    WHERE s.ownerId = ?
    ORDER BY r.storeId
  `;

  db.query(storesSql, [ownerId], (err, stores) => {
    if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
    db.query(usersSql, [ownerId], (err2, users) => {
      if (err2) return res.status(500).json({ success: false, message: "DB error", error: err2.message });
      // Format avgRating
      const formattedStores = stores.map(s => ({ ...s, avgRating: Number(s.avgRating).toFixed(2) }));
      return res.json({ success: true, stores: formattedStores, ratingsByUsers: users });
    });
  });
});

module.exports = router;
