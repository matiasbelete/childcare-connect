const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => cb(null, `avatar-${Date.now()}${path.extname(file.originalname)}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Images only')),
});

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: 'All fields required' });
  try {
    const [existing] = await db.query('SELECT id FROM admins WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ message: 'Email already registered' });
    const hashed = await bcrypt.hash(password, 10);
    await db.query('INSERT INTO admins (name, email, password) VALUES (?, ?, ?)', [name, email, hashed]);
    res.status(201).json({ message: 'Account created' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM admins WHERE email = ?', [email]);
    if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });
    const admin = rows[0];
    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });
    const token = jwt.sign({ id: admin.id, name: admin.name, email: admin.email }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, admin: { id: admin.id, name: admin.name, email: admin.email, avatar: admin.avatar || null } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, name, email, avatar, created_at FROM admins WHERE id = ?', [req.admin.id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/profile', authMiddleware, async (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) return res.status(400).json({ message: 'Name and email required' });
  try {
    const [existing] = await db.query('SELECT id FROM admins WHERE email = ? AND id != ?', [email, req.admin.id]);
    if (existing.length) return res.status(409).json({ message: 'Email already in use' });
    await db.query('UPDATE admins SET name = ?, email = ? WHERE id = ?', [name, email, req.admin.id]);
    const [updated] = await db.query('SELECT avatar FROM admins WHERE id = ?', [req.admin.id]);
    const token = jwt.sign({ id: req.admin.id, name, email }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, admin: { id: req.admin.id, name, email, avatar: updated[0].avatar || null } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/password', authMiddleware, async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) return res.status(400).json({ message: 'All fields required' });
  if (new_password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  try {
    const [rows] = await db.query('SELECT password FROM admins WHERE id = ?', [req.admin.id]);
    const match = await bcrypt.compare(current_password, rows[0].password);
    if (!match) return res.status(401).json({ message: 'Current password is incorrect' });
    const hashed = await bcrypt.hash(new_password, 10);
    await db.query('UPDATE admins SET password = ? WHERE id = ?', [hashed, req.admin.id]);
    res.json({ message: 'Password updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/avatar', authMiddleware, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  try {
    const [rows] = await db.query('SELECT avatar FROM admins WHERE id = ?', [req.admin.id]);
    if (rows[0]?.avatar) {
      const old = path.join(__dirname, '..', rows[0].avatar);
      if (fs.existsSync(old)) fs.unlinkSync(old);
    }
    const avatar = `/uploads/${req.file.filename}`;
    await db.query('UPDATE admins SET avatar = ? WHERE id = ?', [avatar, req.admin.id]);
    const token = jwt.sign({ id: req.admin.id, name: req.admin.name, email: req.admin.email }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, admin: { id: req.admin.id, name: req.admin.name, email: req.admin.email, avatar } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
