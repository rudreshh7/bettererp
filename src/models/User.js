const { query } = require("../config/database");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

class User {
  static async createTable() {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        role VARCHAR(50) DEFAULT 'user',
        is_active BOOLEAN DEFAULT true,
        email_verified BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        last_login TIMESTAMP WITH TIME ZONE
      );

      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
      CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);
    `;

    await query(createTableQuery);
  }

  static async create({ email, password, firstName, lastName, role = "user" }) {
    const hashedPassword = await bcrypt.hash(
      password,
      parseInt(process.env.BCRYPT_ROUNDS) || 12
    );
    const id = uuidv4();

    const insertQuery = `
      INSERT INTO users (id, email, password, first_name, last_name, role)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, first_name, last_name, role, is_active, email_verified, created_at
    `;

    const result = await query(insertQuery, [
      id,
      email,
      hashedPassword,
      firstName,
      lastName,
      role,
    ]);
    return result.rows[0];
  }

  static async findByEmail(email) {
    const selectQuery = `
      SELECT id, email, password, first_name, last_name, role, is_active, email_verified, created_at, last_login
      FROM users WHERE email = $1 AND is_active = true
    `;

    const result = await query(selectQuery, [email]);
    return result.rows[0];
  }

  static async findById(id) {
    const selectQuery = `
      SELECT id, email, first_name, last_name, role, is_active, email_verified, created_at, last_login
      FROM users WHERE id = $1 AND is_active = true
    `;

    const result = await query(selectQuery, [id]);
    return result.rows[0];
  }

  static async updateLastLogin(id) {
    const updateQuery = `
      UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1
    `;

    await query(updateQuery, [id]);
  }

  static async validatePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
}

module.exports = User;
