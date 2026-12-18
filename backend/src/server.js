const dotenv = require('dotenv');
dotenv.config();

const app = require('./app');
const pool = require('./db/pool');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL connection verified.');
    app.listen(PORT, () => {
      console.log(`IT Service Desk API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to PostgreSQL:', err.message);
    process.exit(1);
  }
}

startServer();
