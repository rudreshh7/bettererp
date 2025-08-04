const AuthService = require("../services/authService");
const { redisClient } = require("../config/redis");
const User = require("../models/User");

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access token required",
      });
    }

    const token = authHeader.substring(7);
    const decoded = await AuthService.verifyAccessToken(token);

    // Try Redis cache first (if available)
    let user;
    try {
      user = await redisClient.get(`user:${decoded.id}`);
    } catch (error) {
      // Redis not available, continue without cache
    }

    if (!user) {
      // If not in cache or Redis unavailable, get from database
      user = await User.findById(decoded.id);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "User not found",
        });
      }

      // Try to cache user for future requests (if Redis available)
      try {
        await redisClient.set(`user:${decoded.id}`, user, 3600);
      } catch (error) {
        // Redis not available, continue without caching
      }
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
      });
    }

    next();
  };
};

module.exports = { authenticate, authorize };
