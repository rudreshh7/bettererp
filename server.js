const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const logger = require("./src/utils/logger");
const errorHandler = require("./src/middleware/errorHandler");
const { connectDB } = require("./src/config/database");
const { connectRedis } = require("./src/config/redis");

// Route imports
const authRoutes = require("./src/routes/auth");
const userRoutes = require("./src/routes/users");
const protectedRoutes = require("./src/routes/protected");

class Server {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3000;
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  initializeMiddleware() {
    // Security middleware
    this.app.use(
      helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
          },
        },
        hsts: {
          maxAge: 31536000,
          includeSubDomains: true,
          preload: true,
        },
      })
    );

    // CORS configuration
    this.app.use(
      cors({
        origin: process.env.CORS_ORIGIN?.split(",") || "http://localhost:3000",
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        allowedHeaders: ["Content-Type", "Authorization"],
      })
    );

    // Compression and parsing
    this.app.use(compression());
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    // Logging
    this.app.use(
      morgan("combined", {
        stream: { write: (message) => logger.info(message.trim()) },
      })
    );

    // Rate limiting
    const limiter = rateLimit({
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
      max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
      message: {
        error: "Too many requests from this IP, please try again later.",
        retryAfter: Math.ceil(
          (parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000) / 1000
        ),
      },
      standardHeaders: true,
      legacyHeaders: false,
    });
    this.app.use(limiter);

    // Health check endpoint
    this.app.get("/health", (req, res) => {
      res.status(200).json({
        status: "OK",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV,
      });
    });
  }

  initializeRoutes() {
    const apiVersion = process.env.API_VERSION || "v1";

    this.app.use(`/api/${apiVersion}/auth`, authRoutes);
    this.app.use(`/api/${apiVersion}/users`, userRoutes);
    this.app.use(`/api/${apiVersion}/protected`, protectedRoutes);

    // 404 handler
    this.app.use("*", (req, res) => {
      res.status(404).json({
        success: false,
        message: "Route not found",
        path: req.originalUrl,
      });
    });
  }

  initializeErrorHandling() {
    this.app.use(errorHandler);
  }

  async start() {
    try {
      // Initialize database connection
      await connectDB();
      logger.info("Database connected successfully");

      // Skip Redis in development mode
      if (process.env.NODE_ENV === "production") {
        try {
          await connectRedis();
          logger.info("Redis connected successfully");
        } catch (error) {
          logger.warn(
            "Redis connection failed - continuing without Redis cache:",
            error.message
          );
        }
      } else {
        logger.info("Development mode - skipping Redis connection");
      }

      // Start server
      this.app.listen(this.port, () => {
        logger.info(
          `Server running on port ${this.port} in ${process.env.NODE_ENV} mode`
        );
        console.log(`\n🚀 Server is running!`);
        console.log(`📍 Health check: http://localhost:${this.port}/health`);
        console.log(`🔗 API endpoints: http://localhost:${this.port}/api/v1/`);
        console.log(`📖 Available routes:`);
        console.log(`   POST /api/v1/auth/register`);
        console.log(`   POST /api/v1/auth/login`);
        console.log(`   GET  /api/v1/auth/me`);
        console.log(`   GET  /api/v1/protected/profile`);
      });
    } catch (error) {
      logger.error("Failed to start server:", error);
      process.exit(1);
    }
  }
}

// Graceful shutdown
process.on("SIGTERM", () => {
  logger.info("SIGTERM received, shutting down gracefully");
  process.exit(0);
});

process.on("SIGINT", () => {
  logger.info("SIGINT received, shutting down gracefully");
  process.exit(0);
});

// Start server
const server = new Server();
server.start();

module.exports = server.app;
