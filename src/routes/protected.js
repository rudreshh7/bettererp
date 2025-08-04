const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");
const logger = require("../utils/logger");

const router = express.Router();

// Protected route - requires authentication
router.get("/profile", authenticate, (req, res) => {
  res.json({
    success: true,
    message: "This is a protected route",
    data: {
      user: req.user,
      timestamp: new Date().toISOString(),
    },
  });
});

// Admin only route
router.get("/admin", authenticate, authorize("admin"), (req, res) => {
  res.json({
    success: true,
    message: "This is an admin-only route",
    data: {
      user: req.user,
      timestamp: new Date().toISOString(),
    },
  });
});

// Multi-role route
router.get(
  "/dashboard",
  authenticate,
  authorize("admin", "moderator"),
  (req, res) => {
    res.json({
      success: true,
      message: "Dashboard data",
      data: {
        user: req.user,
        dashboardData: {
          totalUsers: 1250,
          activeUsers: 1100,
          newUsersToday: 25,
        },
        timestamp: new Date().toISOString(),
      },
    });
  }
);

module.exports = router;
