const pool = require('../config/database');
const { hashPassword } = require('../services/authService');

const PUBLIC_COLUMNS =
  'id, username, full_name, email, role, position_title, is_active, last_login_at, created_at, updated_at';

class User {
  static async findAll() {
    const [rows] = await pool.query(
      `SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY FIELD(role, 'Staf HRD', 'Pimpinan'), full_name ASC`
    );
    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`, [id]);
    return rows[0] || null;
  }

  static async findByUsername(username) {
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    return rows[0] || null;
  }

  static async create({ username, password, full_name, email = null, role = 'Staf HRD', position_title = 'HRD Recruitment' }) {
    const passwordHash = hashPassword(password);
    const [result] = await pool.query(
      `INSERT INTO users (username, password_hash, full_name, email, role, position_title, is_active)
       VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
      [username, passwordHash, full_name, email || null, role, position_title]
    );
    return this.findById(result.insertId);
  }

  static async update(id, data) {
    const fields = [];
    const params = [];

    if (data.full_name !== undefined) {
      fields.push('full_name = ?');
      params.push(data.full_name);
    }
    if (data.email !== undefined) {
      fields.push('email = ?');
      params.push(data.email || null);
    }
    if (data.role !== undefined) {
      fields.push('role = ?');
      params.push(data.role);
    }
    if (data.position_title !== undefined) {
      fields.push('position_title = ?');
      params.push(data.position_title);
    }
    if (data.is_active !== undefined) {
      fields.push('is_active = ?');
      params.push(Boolean(data.is_active));
    }
    if (data.password) {
      fields.push('password_hash = ?');
      params.push(hashPassword(data.password));
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
    return this.findById(id);
  }

  static async updateLastLogin(id) {
    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [id]);
  }

  static async deleteById(id) {
    const [res] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    return res.affectedRows > 0;
  }
}

module.exports = User;
