async function checkDatabase() {
  const pool = require('../src/config/db');

  try {
    await pool.execute('SELECT id FROM users LIMIT 0');
    console.log('MySQL connection and users table access verified.');
  } finally {
    await pool.end();
  }
}

checkDatabase().catch((error) => {
  console.error(`MySQL check failed: ${error.code || error.message}`);
  process.exitCode = 1;
});
