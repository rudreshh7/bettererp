const { Pool } = require("pg");
const logger = require("../utils/logger");

class Database {
  constructor() {
    this.pool = null;
  }

  async connect() {
    try {
      const config = {
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT) || 5432,
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: String(process.env.DB_PASSWORD), // Ensure password is a string
        ssl:
          process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
        max: 20, // Maximum number of clients in the pool
        idleTimeoutMillis: 30000, // How long a client is allowed to remain idle
        connectionTimeoutMillis: 2000, // How long to wait for a connection
        keepAlive: true,
        keepAliveInitialDelayMillis: 10000,
      };

      this.pool = new Pool(config);

      // Test connection
      const client = await this.pool.connect();
      await client.query("SELECT NOW()");
      client.release();

      logger.info("Azure PostgreSQL connected successfully");
      return this.pool;
    } catch (error) {
      logger.error("Database connection failed:", error);
      throw error;
    }
  }

  async query(text, params) {
    const start = Date.now();
    try {
      const result = await this.pool.query(text, params);
      const duration = Date.now() - start;
      logger.debug("Executed query", { text, duration, rows: result.rowCount });
      return result;
    } catch (error) {
      logger.error("Query error:", { text, error: error.message });
      throw error;
    }
  }

  async getClient() {
    return await this.pool.connect();
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
      logger.info("Database connection closed");
    }
  }
}

const database = new Database();

module.exports = {
  connectDB: () => database.connect(),
  query: (text, params) => database.query(text, params),
  getClient: () => database.getClient(),
  closeDB: () => database.close(),
};
