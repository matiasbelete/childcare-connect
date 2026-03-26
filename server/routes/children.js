const router = require('express').Router();
const db = require('../db');
const xl = require('excel4node');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname)}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files allowed'));
  },
});

// Get all children with optional filters + pagination + sorting
router.get('/', async (req, res) => {
  const { status, sex, from_where, year, search, page = 1, limit = 10, sort = 'created_at', order = 'DESC' } = req.query;

  const allowedSort = ['name', 'age', 'sex', 'date_registered', 'from_where', 'status', 'created_at'];
  const sortCol = allowedSort.includes(sort) ? sort : 'created_at';
  const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  let where = 'WHERE 1=1';
  const params = [];

  if (status) { where += ' AND status = ?'; params.push(status); }
  if (sex) { where += ' AND sex = ?'; params.push(sex); }
  if (from_where) { where += ' AND from_where LIKE ?'; params.push(`%${from_where}%`); }
  if (year) { where += ' AND YEAR(date_registered) = ?'; params.push(year); }
  if (search) { where += ' AND (name LIKE ? OR from_where LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM children ${where}`, params);
    const [rows] = await db.query(
      `SELECT * FROM children ${where} ORDER BY ${sortCol} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );
    res.json({ data: rows, total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// KPI stats
router.get('/stats', async (req, res) => {
  try {
    const [[{ total }]] = await db.query('SELECT COUNT(*) as total FROM children');
    const [[{ active }]] = await db.query("SELECT COUNT(*) as active FROM children WHERE status='Active'");
    const [[{ departed }]] = await db.query("SELECT COUNT(*) as departed FROM children WHERE status='Departed'");
    const [[{ males }]] = await db.query("SELECT COUNT(*) as males FROM children WHERE sex='Male' AND status='Active'");
    const [[{ females }]] = await db.query("SELECT COUNT(*) as females FROM children WHERE sex='Female' AND status='Active'");
    const [byOrigin] = await db.query("SELECT from_where, COUNT(*) as count FROM children WHERE status='Active' GROUP BY from_where ORDER BY count DESC LIMIT 10");
    const [monthlyReg] = await db.query(`
      SELECT DATE_FORMAT(date_registered, '%Y-%m') as month, COUNT(*) as count
      FROM children GROUP BY month ORDER BY month DESC LIMIT 12
    `);
    const [ageGroups] = await db.query(`
      SELECT 
        SUM(age BETWEEN 0 AND 5) as '0-5',
        SUM(age BETWEEN 6 AND 10) as '6-10',
        SUM(age BETWEEN 11 AND 15) as '11-15',
        SUM(age > 15) as '16+'
      FROM children WHERE status='Active'
    `);
    res.json({ total, active, departed, males, females, byOrigin, monthlyReg, ageGroups: ageGroups[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single child
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM children WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Register new child
router.post('/', upload.single('photo'), async (req, res) => {
  const { name, age, sex, date_registered, from_where, reason_for_admission, description } = req.body;
  if (!name || !age || !sex || !date_registered)
    return res.status(400).json({ message: 'Name, age, sex, and date are required' });
  const photo = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    const [result] = await db.query(
      'INSERT INTO children (name, age, sex, date_registered, from_where, reason_for_admission, description, photo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, age, sex, date_registered, from_where, reason_for_admission, description, photo]
    );
    res.status(201).json({ id: result.insertId, message: 'Child registered' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update child
router.put('/:id', upload.single('photo'), async (req, res) => {
  const { name, age, sex, date_registered, from_where, reason_for_admission, description } = req.body;
  try {
    if (req.file) {
      const [rows] = await db.query('SELECT photo FROM children WHERE id = ?', [req.params.id]);
      if (rows[0]?.photo) {
        const oldPath = path.join(__dirname, '..', rows[0].photo);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      const photo = `/uploads/${req.file.filename}`;
      await db.query(
        'UPDATE children SET name=?, age=?, sex=?, date_registered=?, from_where=?, reason_for_admission=?, description=?, photo=? WHERE id=?',
        [name, age, sex, date_registered, from_where, reason_for_admission, description, photo, req.params.id]
      );
    } else {
      await db.query(
        'UPDATE children SET name=?, age=?, sex=?, date_registered=?, from_where=?, reason_for_admission=?, description=? WHERE id=?',
        [name, age, sex, date_registered, from_where, reason_for_admission, description, req.params.id]
      );
    }
    res.json({ message: 'Updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Mark as departed
router.patch('/:id/depart', async (req, res) => {
  const { departure_date, departure_reason } = req.body;
  if (!departure_date) return res.status(400).json({ message: 'Departure date required' });
  try {
    await db.query(
      "UPDATE children SET status='Departed', departure_date=?, departure_reason=? WHERE id=?",
      [departure_date, departure_reason, req.params.id]
    );
    res.json({ message: 'Marked as departed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete child
router.delete('/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT photo FROM children WHERE id = ?', [req.params.id]);
    if (rows[0]?.photo) {
      const oldPath = path.join(__dirname, '..', rows[0].photo);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    // delete gallery photos from disk
    const [photos] = await db.query('SELECT path FROM child_photos WHERE child_id = ?', [req.params.id]);
    photos.forEach(p => { const fp = path.join(__dirname, '..', p.path); if (fs.existsSync(fp)) fs.unlinkSync(fp); });
    await db.query('DELETE FROM children WHERE id = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get gallery photos for a child
router.get('/:id/photos', async (req, res) => {
  try {
    const [photos] = await db.query('SELECT * FROM child_photos WHERE child_id = ? ORDER BY created_at ASC', [req.params.id]);
    res.json(photos);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Upload gallery photos for a child
router.post('/:id/photos', upload.array('photos', 20), async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ message: 'No files uploaded' });
  try {
    const values = req.files.map(f => [req.params.id, `/uploads/${f.filename}`]);
    await db.query('INSERT INTO child_photos (child_id, path) VALUES ?', [values]);
    res.status(201).json({ message: `${req.files.length} photo(s) uploaded` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete a single gallery photo
router.delete('/photos/:photoId', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT path FROM child_photos WHERE id = ?', [req.params.photoId]);
    if (!rows.length) return res.status(404).json({ message: 'Photo not found' });
    const fp = path.join(__dirname, '..', rows[0].path);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
    await db.query('DELETE FROM child_photos WHERE id = ?', [req.params.photoId]);
    res.json({ message: 'Photo deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Export to Excel
router.get('/export/excel', async (req, res) => {
  const { status, sex, from_where, year, search } = req.query;
  let query = 'SELECT * FROM children WHERE 1=1';
  const params = [];

  if (status) { query += ' AND status = ?'; params.push(status); }
  if (sex) { query += ' AND sex = ?'; params.push(sex); }
  if (from_where) { query += ' AND from_where LIKE ?'; params.push(`%${from_where}%`); }
  if (year) { query += ' AND YEAR(date_registered) = ?'; params.push(year); }
  if (search) { query += ' AND name LIKE ?'; params.push(`%${search}%`); }
  query += ' ORDER BY created_at DESC';

  try {
    const [rows] = await db.query(query, params);
    const wb = new xl.Workbook();
    const ws = wb.addWorksheet('Children');

    const headerStyle = wb.createStyle({
      font: { bold: true, color: '#FFFFFF', size: 12 },
      fill: { type: 'pattern', patternType: 'solid', fgColor: '#2563EB' },
      alignment: { horizontal: 'center' },
    });

    const headers = ['ID', 'Name', 'Age', 'Sex', 'Date Registered', 'From Where', 'Reason for Admission', 'Description', 'Status', 'Departure Date', 'Departure Reason'];
    headers.forEach((h, i) => ws.cell(1, i + 1).string(h).style(headerStyle));

    rows.forEach((r, i) => {
      const row = i + 2;
      ws.cell(row, 1).number(r.id);
      ws.cell(row, 2).string(r.name || '');
      ws.cell(row, 3).number(r.age);
      ws.cell(row, 4).string(r.sex || '');
      ws.cell(row, 5).string(r.date_registered ? new Date(r.date_registered).toISOString().split('T')[0] : '');
      ws.cell(row, 6).string(r.from_where || '');
      ws.cell(row, 7).string(r.reason_for_admission || '');
      ws.cell(row, 8).string(r.description || '');
      ws.cell(row, 9).string(r.status || '');
      ws.cell(row, 10).string(r.departure_date ? new Date(r.departure_date).toISOString().split('T')[0] : '');
      ws.cell(row, 11).string(r.departure_reason || '');
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=children_report.xlsx');
    wb.write('children_report.xlsx', res);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
