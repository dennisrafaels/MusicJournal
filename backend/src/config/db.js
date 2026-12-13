require('./env');

const mysql = require('mysql2/promise');

const password = process.env.DB_PASSWORD;
if (!password) {
  throw new Error('Set DB_PASSWORD in backend/.env to connect to MySQL.');
}

module.exports = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'musicjournal',
  user: process.env.DB_USER || 'musicjournal_user',
  password,
  serverPublicKey: process.env.DB_SERVER_PUBLIC_KEY,
});
