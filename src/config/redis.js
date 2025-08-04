const redis = require("redis");
const logger = require("../utils/logger");

class RedisClient {
  constructor() {
    this.client = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      this.client = redis.createClient({
        url: process.env.REDIS_URL || "redis://localhost:6379",
        retry_delay_on_failure: 100,
        max_retry_delay: 5000,
        retry_max_delay: 5000,
      });

      this.client.on("error", (err) => {
        logger.warn("Redis Client Error (continuing without Redis):", err.code);
        this.isConnected = false;
      });

      this.client.on("connect", () => {
        logger.info("Redis Client Connected");
        this.isConnected = true;
      });

      this.client.on("disconnect", () => {
        this.isConnected = false;
      });

      await this.client.connect();
      this.isConnected = true;
      return this.client;
    } catch (error) {
      logger.warn(
        "Redis connection failed - continuing without Redis cache:",
        error.message
      );
      this.isConnected = false;
      throw error;
    }
  }

  async set(key, value, expiration = 3600) {
    if (!this.isConnected) return;
    try {
      await this.client.setEx(key, expiration, JSON.stringify(value));
    } catch (error) {
      logger.warn("Redis SET error (ignoring):", error.message);
    }
  }

  async get(key) {
    if (!this.isConnected) return null;
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.warn("Redis GET error (ignoring):", error.message);
      return null;
    }
  }

  async del(key) {
    if (!this.isConnected) return;
    try {
      await this.client.del(key);
    } catch (error) {
      logger.warn("Redis DEL error (ignoring):", error.message);
    }
  }

  async close() {
    if (this.client && this.isConnected) {
      await this.client.quit();
      logger.info("Redis connection closed");
    }
  }
}

const redisClient = new RedisClient();

module.exports = {
  connectRedis: () => redisClient.connect(),
  redisClient,
};
