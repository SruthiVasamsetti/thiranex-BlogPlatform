const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const mysql = require('mysql2/promise');

async function initDatabase() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'blog_db';

  const connection = await mysql.createConnection({ host, user, password });

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
  } finally {
    await connection.end();
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS comments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      post_id INT NOT NULL,
      username VARCHAR(100) NOT NULL,
      comment_text TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    )
  `);

  const [userRows] = await pool.query('SELECT id FROM users LIMIT 1');
  let authorId = userRows[0]?.id;

  if (!authorId) {
    const passwordHash = await bcrypt.hash('password123', 10);
    const [result] = await pool.query('INSERT INTO users (username, password) VALUES (?, ?)', ['admin', passwordHash]);
    authorId = result.insertId;
  }

  const [postRows] = await pool.query('SELECT COUNT(*) AS count FROM posts');
  if (postRows[0].count === 0) {
    await pool.query(
      'INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?), (?, ?, ?)',
      [
        authorId,
        'Building a modern blog platform',
        'A polished blog experience should feel effortless to publish, read, and discuss. This demo post highlights how a thoughtful UI and reliable backend can turn a simple idea into a complete content experience.',
        authorId,
        'The power of comments in community blogs',
        'Comments create momentum in any content platform. They help readers share insights, ask questions, and build a stronger sense of community around every article.',
      ]
    );
  }
}

module.exports = { initDatabase };
