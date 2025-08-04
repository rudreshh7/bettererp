const { connectDB, closeDB } = require("../src/config/database");
const RefreshToken = require("../src/models/RefreshToken");
const logger = require("../src/utils/logger");

async function cleanup() {
  try {
    logger.info("Starting cleanup of expired tokens...");

    await connectDB();
    await RefreshToken.cleanupExpiredTokens();

    logger.info("Cleanup completed successfully");
  } catch (error) {
    logger.error("Cleanup failed:", error);
  } finally {
    await closeDB();
  }
}

if (require.main === module) {
  cleanup();
}

module.exports = cleanup;
