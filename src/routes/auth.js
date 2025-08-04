const express = require("express");
const { body, validationResult } = require("express-validator");
const rateLimit = require("express-rate-limit");
const AuthService = require("../services/authService");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");
const logger = require("../utils/logger");

const router = express.Router();

// Rate limiting for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: {
    error: "Too many authentication attempts, please try again later.",
  },
});

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array(),
    });
  }
  next();
};

// Register endpoint
router.post(
  "/register",
  [
    body("email").isEmail().normalizeEmail(),
    body("password")
      .isLength({ min: 8 })
      .matches(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/
      ),
    body("firstName").trim().isLength({ min: 2, max: 50 }),
    body("lastName").trim().isLength({ min: 2, max: 50 }),
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { email, password, firstName, lastName } = req.body;

      // Check if user already exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "User already exists",
        });
      }

      // Create user
      const user = await User.create({
        email,
        password,
        firstName,
        lastName,
      });

      logger.info(`New user registered: ${email}`);

      res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            role: user.role,
          },
        },
      });
    } catch (error) {
      logger.error("Registration error:", error);
      res.status(500).json({
        success: false,
        message: "Registration failed",
      });
    }
  }
);

// Login endpoint
router.post(
  "/login",
  authLimiter,
  [body("email").isEmail().normalizeEmail(), body("password").notEmpty()],
  validateRequest,
  async (req, res) => {
    try {
      const { email, password } = req.body;
      const deviceInfo = {
        userAgent: req.headers["user-agent"],
        ip: req.ip,
      };

      const result = await AuthService.login(email, password, deviceInfo);

      logger.info(`User logged in: ${email}`);

      res.json({
        success: true,
        message: "Login successful",
        data: result,
      });
    } catch (error) {
      logger.error("Login error:", error);
      res.status(401).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// Refresh token endpoint
router.post(
  "/refresh",
  [body("refreshToken").notEmpty()],
  validateRequest,
  async (req, res) => {
    try {
      const { refreshToken } = req.body;
      const tokens = await AuthService.refreshTokens(refreshToken);

      res.json({
        success: true,
        message: "Tokens refreshed successfully",
        data: tokens,
      });
    } catch (error) {
      logger.error("Token refresh error:", error);
      res.status(401).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// Logout endpoint
router.post("/logout", authenticate, async (req, res) => {
  try {
    const refreshToken = req.body.refreshToken;
    await AuthService.logout(refreshToken);

    res.json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    logger.error("Logout error:", error);
    res.status(500).json({
      success: false,
      message: "Logout failed",
    });
  }
});

// Logout from all devices
router.post("/logout-all", authenticate, async (req, res) => {
  try {
    await AuthService.logoutAll(req.user.id);

    res.json({
      success: true,
      message: "Logged out from all devices",
    });
  } catch (error) {
    logger.error("Logout all error:", error);
    res.status(500).json({
      success: false,
      message: "Logout failed",
    });
  }
});

// Get current user profile
router.get("/me", authenticate, async (req, res) => {
  res.json({
    success: true,
    data: {
      user: {
        id: req.user.id,
        email: req.user.email,
        firstName: req.user.first_name,
        lastName: req.user.last_name,
        role: req.user.role,
        emailVerified: req.user.email_verified,
        createdAt: req.user.created_at,
        lastLogin: req.user.last_login,
      },
    },
  });
});

module.exports = router;
