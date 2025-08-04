const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const { connectDB, query, closeDB } = require("../src/config/database");
const User = require("../src/models/User");
const RefreshToken = require("../src/models/RefreshToken");
const logger = require("../src/utils/logger");

async function runMigrations() {
  try {
    console.log("Environment check:");
    console.log("DB_USER:", process.env.DB_USER);
    console.log("DB_HOST:", process.env.DB_HOST);
    console.log("DB_NAME:", process.env.DB_NAME);

    logger.info("Starting database migrations...");

    await connectDB();

    // Create tables
    await User.createTable();
    logger.info("Users table created/verified");

    await RefreshToken.createTable();
    logger.info("Refresh tokens table created/verified");

    // Add any additional migrations here

    logger.info("Database migrations completed successfully");
  } catch (error) {
    logger.error("Migration failed:", error);
    process.exit(1);
  } finally {
    await closeDB();
  }
}

if (require.main === module) {
  runMigrations();
}

module.exports = runMigrations;
