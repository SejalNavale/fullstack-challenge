const jwt = require("jsonwebtoken");
require("dotenv").config();

function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers["authorization"];
    const token = (authHeader && authHeader.split(" ")[1]) || req.body.token || req.query.token;
    if (!token) return res.status(401).json({ success: false, message: "No token provided" });

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) return res.status(401).json({ success: false, message: "Invalid token" });
      req.user = decoded; // { id, role, name, iat, exp }
      next();
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Auth error", error: err.message });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: "Not authenticated" });
    if (!allowedRoles.includes(req.user.role))
      return res.status(403).json({ success: false, message: "Forbidden: insufficient role" });
    next();
  };
}

module.exports = { authenticateToken, authorizeRoles };
