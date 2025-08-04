const { Pool } = require("pg");
require("dotenv").config();

async function testConnection() {
  console.log("Testing Azure PostgreSQL connection...");
  console.log("Host:", process.env.DB_HOST);
  console.log("Database:", process.env.DB_NAME);
  console.log("User:", process.env.DB_USER);
  console.log("SSL:", process.env.DB_SSL);

  const config = {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
    connectionTimeoutMillis: 10000,
  };

  const pool = new Pool(config);

  try {
    const client = await pool.connect();
    console.log("✅ Connection successful!");

    const result = await client.query(
      "SELECT NOW() as current_time, current_database() as db_name, current_user as user_name"
    );
    console.log("Server time:", result.rows[0].current_time);
    console.log("Database:", result.rows[0].db_name);
    console.log("User:", result.rows[0].user_name);

    client.release();
    await pool.end();
  } catch (error) {
    console.error("❌ Connection failed:", error.message);
    console.error("Error code:", error.code);
    await pool.end();
  }
}

testConnection();
