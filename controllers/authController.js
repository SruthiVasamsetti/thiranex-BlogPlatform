const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const register = async (req, res) => {
  const { username, password } = req.body;
  const normalizedUsername = String(username || '').trim();
  const normalizedPassword = String(password || '').trim();

  if (!normalizedUsername || !normalizedPassword) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }

  try {
    const [existingUsers] = await pool.query('SELECT id FROM users WHERE username = ?', [normalizedUsername]);
    if (existingUsers.length > 0) {
      return res.status(409).json({ message: 'Username already exists.' });
    }

    const passwordHash = await bcrypt.hash(normalizedPassword, 10);
    const [result] = await pool.query('INSERT INTO users (username, password) VALUES (?, ?)', [normalizedUsername, passwordHash]);

    const token = jwt.sign(
      { id: result.insertId, username: normalizedUsername },
      process.env.JWT_SECRET || 'blog-secret',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: { id: result.insertId, username: normalizedUsername },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Unable to register user.' });
  }
};

const login = async (req, res) => {
  const { username, password } = req.body;
  const normalizedUsername = String(username || '').trim();
  const normalizedPassword = String(password || '').trim();

  if (!normalizedUsername || !normalizedPassword) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }

  try {
    const [users] = await pool.query('SELECT id, username, password FROM users WHERE username = ?', [normalizedUsername]);
    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const user = users[0];
    const isValid = await bcrypt.compare(normalizedPassword, user.password);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET || 'blog-secret',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful.',
      token,
      user: { id: user.id, username: user.username },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Unable to log in.' });
  }
};

module.exports = { register, login };
