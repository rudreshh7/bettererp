const jwt = require("jsonwebtoken");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const { redisClient } = require("../config/redis");
const logger = require("../utils/logger");
const { v4: uuidv4 } = require("uuid");

class AuthService {
  static generateAccessToken(payload) {
    return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
      expiresIn: process.env.JWT_ACCESS_EXPIRY || "15m",
      issuer: "your-app-name",
      audience: "your-app-users",
    });
  }

  static generateRefreshToken() {
    return uuidv4() + "-" + Date.now();
  }

  static async verifyAccessToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch (error) {
      throw new Error("Invalid access token");
    }
  }

  static async login(email, password, deviceInfo = {}) {
    // Find user
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error("Invalid credentials");
    }

    // Validate password
    const isValidPassword = await User.validatePassword(
      password,
      user.password
    );
    if (!isValidPassword) {
      throw new Error("Invalid credentials");
    }

    // Update last login
    await User.updateLastLogin(user.id);

    // Generate tokens
    const accessToken = this.generateAccessToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const refreshToken = this.generateRefreshToken();
    const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Store refresh token
    await RefreshToken.create(user.id, refreshToken, refreshExpiry, deviceInfo);

    // Try to cache user session in Redis (optional)
    try {
      await redisClient.set(
        `user:${user.id}`,
        {
          id: user.id,
          email: user.email,
          role: user.role,
          lastLogin: new Date(),
        },
        3600
      ); // 1 hour cache
    } catch (error) {
      // Redis not available, continue without caching
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: process.env.JWT_ACCESS_EXPIRY || "15m",
      },
    };
  }

  static async refreshTokens(refreshToken) {
    // Verify refresh token
    const tokenRecord = await RefreshToken.findByToken(refreshToken);
    if (!tokenRecord) {
      throw new Error("Invalid refresh token");
    }

    // Get user
    const user = await User.findById(tokenRecord.user_id);
    if (!user) {
      throw new Error("User not found");
    }

    // Revoke old refresh token
    await RefreshToken.revokeToken(refreshToken);

    // Generate new tokens
    const newAccessToken = this.generateAccessToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const newRefreshToken = this.generateRefreshToken();
    const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Store new refresh token
    await RefreshToken.create(
      user.id,
      newRefreshToken,
      refreshExpiry,
      tokenRecord.device_info
    );

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: process.env.JWT_ACCESS_EXPIRY || "15m",
    };
  }

  static async logout(refreshToken) {
    if (refreshToken) {
      await RefreshToken.revokeToken(refreshToken);
    }
  }

  static async logoutAll(userId) {
    await RefreshToken.revokeAllUserTokens(userId);
    try {
      await redisClient.del(`user:${userId}`);
    } catch (error) {
      // Redis not available, continue without cache cleanup
    }
  }
}

module.exports = AuthService;
