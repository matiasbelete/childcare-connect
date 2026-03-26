const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || '',
  waitForConnections: true,
  connectionLimit: 10,
});

async function initDB() {
  await pool.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``);
  await pool.query(`USE \`${process.env.DB_NAME}\``);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS children (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      age INT NOT NULL,
      sex ENUM('Male', 'Female') NOT NULL,
      date_registered DATE NOT NULL,
      from_where VARCHAR(255),
      reason_for_admission TEXT,
      description TEXT,
      status ENUM('Active', 'Departed') DEFAULT 'Active',
      departure_date DATE,
      departure_reason TEXT,
      photo VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  // Add photo column if it doesn't exist (for existing DBs)
  await pool.query(`ALTER TABLE children ADD COLUMN IF NOT EXISTS photo VARCHAR(255)`).catch(() => {});
  await pool.query(`ALTER TABLE admins ADD COLUMN IF NOT EXISTS avatar VARCHAR(255)`).catch(() => {});
  await pool.query(`
    CREATE TABLE IF NOT EXISTS child_photos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      child_id INT NOT NULL,
      path VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
    )
  `);
  console.log('Database and tables ready');
}

initDB().catch(err => {
  console.error('DB init failed:', err.message);
  process.exit(1);
});

pool.on('connection', (conn) => conn.query(`USE \`${process.env.DB_NAME}\``));

module.exports = pool;
