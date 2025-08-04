const express = require("express");
const { body, param, validationResult } = require("express-validator");
const { authenticate, authorize } = require("../middleware/auth");
const User = require("../models/User");
const logger = require("../utils/logger");

const router = express.Router();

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

// Get all users (admin only)
router.get("/", authenticate, authorize("admin"), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const query = `
      SELECT id, email, first_name, last_name, role, is_active, email_verified, created_at, last_login,
             COUNT(*) OVER() as total_count
      FROM users 
      ORDER BY created_at DESC
      LIMIT $1 OFFSET $2
    `;

    const result = (await User.query)
      ? await User.query(query, [limit, offset])
      : await require("../config/database").query(query, [limit, offset]);

    const users = result.rows.map((user) => ({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      isActive: user.is_active,
      emailVerified: user.email_verified,
      createdAt: user.created_at,
      lastLogin: user.last_login,
    }));

    const totalCount =
      result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      },
    });
  } catch (error) {
    logger.error("Get users error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
});

// Get user by ID
router.get(
  "/:id",
  authenticate,
  [param("id").isUUID()],
  validateRequest,
  async (req, res) => {
    try {
      const { id } = req.params;

      // Users can only view their own profile unless they're admin
      if (req.user.role !== "admin" && req.user.id !== id) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      const user = await User.findById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            role: user.role,
            isActive: user.is_active,
            emailVerified: user.email_verified,
            createdAt: user.created_at,
            lastLogin: user.last_login,
          },
        },
      });
    } catch (error) {
      logger.error("Get user error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch user",
      });
    }
  }
);

// Update user profile
router.put(
  "/:id",
  authenticate,
  [
    param("id").isUUID(),
    body("firstName").optional().trim().isLength({ min: 2, max: 50 }),
    body("lastName").optional().trim().isLength({ min: 2, max: 50 }),
    body("email").optional().isEmail().normalizeEmail(),
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { firstName, lastName, email } = req.body;

      // Users can only update their own profile unless they're admin
      if (req.user.role !== "admin" && req.user.id !== id) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      const updateFields = [];
      const updateValues = [];
      let paramCount = 1;

      if (firstName) {
        updateFields.push(`first_name = $${paramCount++}`);
        updateValues.push(firstName);
      }

      if (lastName) {
        updateFields.push(`last_name = $${paramCount++}`);
        updateValues.push(lastName);
      }

      if (email) {
        updateFields.push(`email = $${paramCount++}`);
        updateValues.push(email);
      }

      if (updateFields.length === 0) {
        return res.status(400).json({
          success: false,
          message: "No valid fields to update",
        });
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const updateQuery = `
      UPDATE users 
      SET ${updateFields.join(", ")}
      WHERE id = $${paramCount}
      RETURNING id, email, first_name, last_name, role, is_active, email_verified, created_at, updated_at
    `;

      const result = await require("../config/database").query(
        updateQuery,
        updateValues
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      const updatedUser = result.rows[0];

      res.json({
        success: true,
        message: "User updated successfully",
        data: {
          user: {
            id: updatedUser.id,
            email: updatedUser.email,
            firstName: updatedUser.first_name,
            lastName: updatedUser.last_name,
            role: updatedUser.role,
            isActive: updatedUser.is_active,
            emailVerified: updatedUser.email_verified,
            createdAt: updatedUser.created_at,
            updatedAt: updatedUser.updated_at,
          },
        },
      });
    } catch (error) {
      logger.error("Update user error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to update user",
      });
    }
  }
);

// Delete user (admin only)
router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  [param("id").isUUID()],
  validateRequest,
  async (req, res) => {
    try {
      const { id } = req.params;

      // Soft delete - set is_active to false
      const deleteQuery = `
      UPDATE users 
      SET is_active = false, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id
    `;

      const result = await require("../config/database").query(deleteQuery, [
        id,
      ]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      res.json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (error) {
      logger.error("Delete user error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to delete user",
      });
    }
  }
);

module.exports = router;
