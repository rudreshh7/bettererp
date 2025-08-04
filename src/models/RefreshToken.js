const { query } = require("../config/database");
const { v4: uuidv4 } = require("uuid");

class RefreshToken {
  static async createTable() {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token VARCHAR(255) UNIQUE NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        revoked BOOLEAN DEFAULT false,
        device_info JSONB
      );

      CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
      CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token);
      CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
    `;

    await query(createTableQuery);
  }

  static async create(userId, token, expiresAt, deviceInfo = {}) {
    const insertQuery = `
      INSERT INTO refresh_tokens (user_id, token, expires_at, device_info)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    const result = await query(insertQuery, [
      userId,
      token,
      expiresAt,
      JSON.stringify(deviceInfo),
    ]);
    return result.rows[0];
  }

  static async findByToken(token) {
    const selectQuery = `
      SELECT * FROM refresh_tokens 
      WHERE token = $1 AND revoked = false AND expires_at > CURRENT_TIMESTAMP
    `;

    const result = await query(selectQuery, [token]);
    return result.rows[0];
  }

  static async revokeToken(token) {
    const updateQuery = `
      UPDATE refresh_tokens SET revoked = true WHERE token = $1
    `;

    await query(updateQuery, [token]);
  }

  static async revokeAllUserTokens(userId) {
    const updateQuery = `
      UPDATE refresh_tokens SET revoked = true WHERE user_id = $1
    `;

    await query(updateQuery, [userId]);
  }

  static async cleanupExpiredTokens() {
    const deleteQuery = `
      DELETE FROM refresh_tokens WHERE expires_at < CURRENT_TIMESTAMP OR revoked = true
    `;

    await query(deleteQuery);
  }
}

module.exports = RefreshToken;
