const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");
require("dotenv").config();

// Basic validators
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.{8,16}$)(?=.*[A-Z])(?=.*[^A-Za-z0-9]).*$/; // 8-16 chars, at least 1 uppercase and 1 special char

// Helper: hide password field
function sanitizeUserRow(row) {
  const { password, ...rest } = row;
  return rest;
}

/**
 * POST /auth/signup
 * Body: { name, email, address, password }
 * NOTE: normal users sign up through this endpoint (role forced to 'user')
 */
router.post("/signup", (req, res) => {
  try {
    const { name, email, address = "", password } = req.body;

    // Validation
    if (!name || name.length < 20 || name.length > 60)
      return res.status(400).json({ success: false, message: "Name must be 20-60 characters" });
    if (!EMAIL_REGEX.test(email)) return res.status(400).json({ success: false, message: "Invalid email" });
    if (address.length > 400)
      return res.status(400).json({ success: false, message: "Address must be <= 400 characters" });
    if (!PASSWORD_REGEX.test(password))
      return res.status(400).json({
        success: false,
        message: "Password must be 8-16 chars, include at least one uppercase and one special character",
      });

    // Check existing email
    db.query("SELECT id FROM users WHERE email = ?", [email], (err, results) => {
      if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
      if (results.length > 0) return res.status(409).json({ success: false, message: "Email already registered" });

      // Hash password and insert
      bcrypt.hash(password, 10, (err, hashed) => {
        if (err) return res.status(500).json({ success: false, message: "Hash error", error: err.message });

        const sql = "INSERT INTO users (name, email, password, address, role) VALUES (?,?,?,?,?)";
        db.query(sql, [name, email, hashed, address, "user"], (err, result) => {
          if (err) return res.status(500).json({ success: false, message: "DB insert error", error: err.message });

          const userId = result.insertId;
          const token = jwt.sign({ id: userId, role: "user", name }, process.env.JWT_SECRET, { expiresIn: "8h" });
          return res.status(201).json({
            success: true,
            message: "User created",
            token,
            user: { id: userId, name, email, address, role: "user" },
          });
        });
      });
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

/**
 * POST /auth/login
 * Body: { email, password }
 */
router.post("/login", (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: "Email and password required" });

    db.query("SELECT * FROM users WHERE email = ?", [email], (err, results) => {
      if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
      if (results.length === 0) return res.status(401).json({ success: false, message: "Invalid credentials" });

      const user = results[0];
      bcrypt.compare(password, user.password, (err, matched) => {
        if (err) return res.status(500).json({ success: false, message: "Hash error", error: err.message });
        if (!matched) return res.status(401).json({ success: false, message: "Invalid credentials" });

        const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET, {
          expiresIn: "8h",
        });

        return res.json({
          success: true,
          message: "Login successful",
          token,
          user: sanitizeUserRow(user),
        });
      });
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

/**
 * PUT /auth/update-password
 * Body: { currentPassword, newPassword }
 * Protected
 */
router.put("/update-password", authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword)
      return res.status(400).json({ success: false, message: "Both current and new password are required" });

    if (!PASSWORD_REGEX.test(newPassword))
      return res.status(400).json({
        success: false,
        message: "New password must be 8-16 chars, include at least one uppercase and one special character",
      });

    db.query("SELECT password FROM users WHERE id = ?", [userId], (err, results) => {
      if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
      if (results.length === 0) return res.status(404).json({ success: false, message: "User not found" });

      const currentHash = results[0].password;
      bcrypt.compare(currentPassword, currentHash, (err, matched) => {
        if (err) return res.status(500).json({ success: false, message: "Hash error", error: err.message });
        if (!matched) return res.status(401).json({ success: false, message: "Current password is incorrect" });

        bcrypt.hash(newPassword, 10, (err, newHash) => {
          if (err) return res.status(500).json({ success: false, message: "Hash error", error: err.message });

          db.query("UPDATE users SET password = ? WHERE id = ?", [newHash, userId], (err) => {
            if (err) return res.status(500).json({ success: false, message: "DB update error", error: err.message });
            return res.json({ success: true, message: "Password updated" });
          });
        });
      });
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

/**
 * GET /auth/me
 * Return current user info
 */
router.get("/me", authenticateToken, (req, res) => {
  const userId = req.user.id;
  db.query("SELECT id, name, email, address, role FROM users WHERE id = ?", [userId], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: "DB error", error: err.message });
    if (results.length === 0) return res.status(404).json({ success: false, message: "User not found" });
    return res.json({ success: true, user: results[0] });
  });
});

module.exports = router;
