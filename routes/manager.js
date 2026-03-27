const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken, requireRole('manager', 'admin'));

// Ensure maintenance_requests table exists
(async () => {
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS maintenance_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT,
      room_id INT,
      title VARCHAR(200) NOT NULL,
      description TEXT,
      priority ENUM('low','medium','high') DEFAULT 'medium',
      status ENUM('pending','in-progress','resolved') DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL
    )`);
  } catch (e) { console.error('maintenance_requests table init error:', e.message); }
})();
 
// GET /api/manager/stats
router.get('/stats', async (req, res) => {
  try {
    const [[{ total_rooms }]] = await pool.query('SELECT COUNT(*) as total_rooms FROM rooms');
    const [rooms] = await pool.query('SELECT room_number, occupied, capacity FROM rooms ORDER BY room_number');
    const [[{ pending_maintenance }]] = await pool.query(
      `SELECT COUNT(*) as pending_maintenance FROM maintenance_requests WHERE status != 'resolved'`
    );
    const [[{ total_students }]] = await pool.query(`SELECT COUNT(*) as total_students FROM users WHERE role='student'`);
    res.json({ total_rooms, rooms, pending_maintenance, total_students });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/manager/rooms
router.get('/rooms', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT r.*, 
             GROUP_CONCAT(u.name SEPARATOR ', ') as assigned_students,
             (r.capacity - r.occupied) as available_spots
      FROM rooms r
      LEFT JOIN room_allocations ra ON r.id = ra.room_id AND ra.is_active=1
      LEFT JOIN users u ON ra.student_id = u.id
      GROUP BY r.id
      ORDER BY r.floor, r.room_number`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/manager/students
router.get('/students', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.name, u.email, u.phone,
             r.room_number, r.type as room_type
      FROM users u
      LEFT JOIN room_allocations ra ON u.id = ra.student_id AND ra.is_active=1
      LEFT JOIN rooms r ON ra.room_id = r.id
      WHERE u.role='student'
      ORDER BY u.name`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/manager/assign-room
router.post('/assign-room', async (req, res) => {
  const { student_id, room_id } = req.body;
  try {
    // Deactivate existing
    await pool.query('UPDATE room_allocations SET is_active=0, vacated_date=CURDATE() WHERE student_id=? AND is_active=1', [student_id]);
    // Assign
    await pool.query('INSERT INTO room_allocations (student_id, room_id, assigned_date) VALUES (?,?,CURDATE())', [student_id, room_id]);
    // Update occupied count
    await pool.query('UPDATE rooms r SET occupied = (SELECT COUNT(*) FROM room_allocations ra WHERE ra.room_id=r.id AND ra.is_active=1) WHERE id=?', [room_id]);
    // Notify student
    const [room] = await pool.query('SELECT room_number FROM rooms WHERE id=?', [room_id]);
    await pool.query('INSERT INTO notifications (user_id, message, type) VALUES (?,?,?)',
      [student_id, `Your room (${room[0].room_number}) has been assigned. Welcome to the hostel!`, 'room']);
    res.json({ message: 'Room assigned.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/manager/vacate-room
router.post('/vacate-room', async (req, res) => {
  const { student_id } = req.body;
  try {
    const [alloc] = await pool.query('SELECT room_id FROM room_allocations WHERE student_id=? AND is_active=1', [student_id]);
    if (!alloc.length) return res.status(404).json({ message: 'No active room allocation found.' });
    const room_id = alloc[0].room_id;
    await pool.query('UPDATE room_allocations SET is_active=0, vacated_date=CURDATE() WHERE student_id=? AND is_active=1', [student_id]);
    await pool.query('UPDATE rooms SET occupied = (SELECT COUNT(*) FROM room_allocations WHERE room_id=? AND is_active=1) WHERE id=?', [room_id, room_id]);
    res.json({ message: 'Room vacated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// --- MAINTENANCE REQUESTS ---

// GET /api/manager/maintenance
router.get('/maintenance', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT mr.*, u.name as student_name, r.room_number
      FROM maintenance_requests mr
      LEFT JOIN users u ON mr.student_id = u.id
      LEFT JOIN rooms r ON mr.room_id = r.id
      ORDER BY
        FIELD(mr.priority,'high','medium','low'),
        FIELD(mr.status,'pending','in-progress','resolved'),
        mr.created_at DESC`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/manager/maintenance
router.post('/maintenance', async (req, res) => {
  const { student_id, room_id, title, description, priority } = req.body;
  if (!title) return res.status(400).json({ message: 'Title is required.' });
  try {
    const [result] = await pool.query(
      'INSERT INTO maintenance_requests (student_id, room_id, title, description, priority) VALUES (?,?,?,?,?)',
      [student_id || null, room_id || null, title, description, priority || 'medium']
    );
    res.status(201).json({ message: 'Maintenance request created.', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/manager/maintenance/:id
router.put('/maintenance/:id', async (req, res) => {
  const { status, priority, title, description } = req.body;
  try {
    await pool.query(
      'UPDATE maintenance_requests SET status=COALESCE(?,status), priority=COALESCE(?,priority), title=COALESCE(?,title), description=COALESCE(?,description) WHERE id=?',
      [status, priority, title, description, req.params.id]
    );
    res.json({ message: 'Maintenance request updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE /api/manager/maintenance/:id
router.delete('/maintenance/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM maintenance_requests WHERE id=?', [req.params.id]);
    res.json({ message: 'Maintenance request deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
