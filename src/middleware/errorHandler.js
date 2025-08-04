const logger = require("../utils/logger");

const errorHandler = (err, req, res, next) => {
  logger.error("Error occurred:", {
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  });

  // Default error
  let error = { ...err };
  error.message = err.message;

  // PostgreSQL duplicate key error
  if (err.code === "23505") {
    const message = "Resource already exists";
    error = { message, statusCode: 409 };
  }

  // PostgreSQL foreign key violation
  if (err.code === "23503") {
    const message = "Referenced resource not found";
    error = { message, statusCode: 404 };
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    const message = "Invalid token";
    error = { message, statusCode: 401 };
  }

  if (err.name === "TokenExpiredError") {
    const message = "Token expired";
    error = { message, statusCode: 401 };
  }

  // Validation errors
  if (err.name === "ValidationError") {
    const message = "Validation failed";
    error = { message, statusCode: 400 };
  }

  // Cast errors
  if (err.name === "CastError") {
    const message = "Invalid resource ID";
    error = { message, statusCode: 400 };
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Internal Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = errorHandler;
