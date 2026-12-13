async function createUser({ username, passwordHash, displayName }) {
  const pool = require('../config/db');
  const [result] = await pool.execute(
    'INSERT INTO users (username, password_hash, display_name) VALUES (?, ?, ?)',
    [username, passwordHash, displayName],
  );

  return { userId: result.insertId, username, displayName };
}

async function findUserByUsername(username) {
  const pool = require('../config/db');
  const [rows] = await pool.execute(
    'SELECT id AS userId, username, display_name AS displayName, password_hash AS passwordHash FROM users WHERE username = ?', [username],
    );

    return rows[0];
}

module.exports = { createUser, findUserByUsername };
