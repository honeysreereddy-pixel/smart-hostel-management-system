const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');
const { generateCurrentMonthFees } = require('../utils/feeGenerator');

// All admin routes require admin role
router.use(verifyToken, requireRole('admin'));

// --- STATS ---
router.get('/stats', async (req, res) => {
  try {
    const [[{ total_students }]] = await pool.query(`SELECT COUNT(*) as total_students FROM users WHERE role='student'`);
    const [[{ total_rooms }]] = await pool.query(`SELECT COUNT(*) as total_rooms FROM rooms`);
    const [[{ pending_fees }]] = await pool.query(`SELECT COUNT(*) as pending_fees FROM fee_payments WHERE status='pending'`);
    const [[{ occupied_rooms }]] = await pool.query(`SELECT COUNT(*) as occupied_rooms FROM rooms WHERE occupied > 0`);
    const [[{ available_rooms }]] = await pool.query(`SELECT COUNT(*) as available_rooms FROM rooms WHERE occupied < capacity`);
    const [fee_data] = await pool.query(`SELECT status, COUNT(*) as count FROM fee_payments GROUP BY status`);
    res.json({ total_students, total_rooms, pending_fees, occupied_rooms, available_rooms, fee_data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// --- STUDENTS ---
router.get('/students', async (req, res) => {
  try {
    await generateCurrentMonthFees();

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const now = new Date();
    const currentMonth = monthNames[now.getMonth()];
    const currentYear = now.getFullYear();

    const [rows] = await pool.query(`
      SELECT u.id, u.name, u.email, u.phone, u.address, u.created_at,
             r.room_number, r.type as room_type,
             fp.status as fee_status, fp.amount
      FROM users u
      LEFT JOIN room_allocations ra ON u.id = ra.student_id AND ra.is_active=1
      LEFT JOIN rooms r ON ra.room_id = r.id
      LEFT JOIN fee_payments fp ON u.id = fp.student_id AND fp.month=? AND fp.year=?
      WHERE u.role = 'student'
      ORDER BY u.name`, [currentMonth, currentYear]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.post('/students', async (req, res) => {
  const { name, email, password, phone, address } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email, and password required.' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, role, phone, address) VALUES (?,?,?,?,?,?)',
      [name, email, hash, 'student', phone, address]
    );
    res.status(201).json({ message: 'Student created.', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already exists.' });
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.put('/students/:id', async (req, res) => {
  const { name, email, phone, address } = req.body;
  try {
    await pool.query('UPDATE users SET name=?, email=?, phone=?, address=? WHERE id=? AND role=?',
      [name, email, phone, address, req.params.id, 'student']);
    res.json({ message: 'Student updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.delete('/students/:id', async (req, res) => {
  try {
    // Safely vacate any active room allocations
    await pool.query('UPDATE room_allocations SET is_active=0, vacated_date=CURDATE() WHERE student_id=? AND is_active=1', [req.params.id]);
    
    // Re-sync all room occupied counts to guarantee perfectly accurate statistics
    await pool.query('UPDATE rooms r SET r.occupied = (SELECT COUNT(*) FROM room_allocations WHERE room_id = r.id AND is_active = 1)');

    // Finally delete the student record
    await pool.query('DELETE FROM users WHERE id=? AND role=?', [req.params.id, 'student']);
    res.json({ message: 'Student deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// --- ROOMS ---
router.get('/rooms', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT r.*, 
             GROUP_CONCAT(u.name SEPARATOR ', ') as assigned_students,
             GROUP_CONCAT(CONCAT(u.id, ':', u.name) SEPARATOR '|') as assigned_students_data
      FROM rooms r
      LEFT JOIN room_allocations ra ON r.id = ra.room_id AND ra.is_active=1
      LEFT JOIN users u ON ra.student_id = u.id
      GROUP BY r.id
      ORDER BY r.room_number`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.post('/rooms', async (req, res) => {
  const { room_number, type, capacity, floor, price_per_month, amenities } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO rooms (room_number, type, capacity, floor, price_per_month, amenities) VALUES (?,?,?,?,?,?)',
      [room_number, type, capacity, floor, price_per_month, amenities]
    );
    res.status(201).json({ message: 'Room created.', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Room number already exists.' });
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.put('/rooms/:id', async (req, res) => {
  const { room_number, type, capacity, floor, price_per_month, amenities } = req.body;
  try {
    await pool.query(
      'UPDATE rooms SET room_number=?, type=?, capacity=?, floor=?, price_per_month=?, amenities=? WHERE id=?',
      [room_number, type, capacity, floor, price_per_month, amenities, req.params.id]
    );
    res.json({ message: 'Room updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.delete('/rooms/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM room_allocations WHERE room_id=?', [req.params.id]);
    await pool.query('DELETE FROM rooms WHERE id=?', [req.params.id]);
    res.json({ message: 'Room deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.delete('/rooms/:id/student/:studentId', async (req, res) => {
  try {
    const roomId = req.params.id;
    const studentId = req.params.studentId;
    
    // Deactivate allocation
    await pool.query('UPDATE room_allocations SET is_active=0, vacated_date=CURDATE() WHERE room_id=? AND student_id=? AND is_active=1', [roomId, studentId]);
    
    // Update occupied count
    await pool.query('UPDATE rooms SET occupied = (SELECT COUNT(*) FROM room_allocations WHERE room_id=? AND is_active=1) WHERE id=?', [roomId, roomId]);
    
    // Notify student
    await pool.query('INSERT INTO notifications (user_id, message, type) VALUES (?,?,?)',
      [studentId, 'Your room allocation has been vacated by the admin.', 'room']);
      
    res.json({ message: 'Student removed from room.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// --- ASSIGN ROOM ---
router.post('/assign-room', async (req, res) => {
  const { student_id, room_id } = req.body;
  try {
    // Deactivate existing allocation
    await pool.query('UPDATE room_allocations SET is_active=0, vacated_date=CURDATE() WHERE student_id=? AND is_active=1', [student_id]);
    // Assign new room
    await pool.query('INSERT INTO room_allocations (student_id, room_id, assigned_date) VALUES (?,?,CURDATE())', [student_id, room_id]);
    // Update room occupied count
    await pool.query('UPDATE rooms SET occupied = (SELECT COUNT(*) FROM room_allocations WHERE room_id=? AND is_active=1) WHERE id=?', [room_id, room_id]);
    
    // Auto-generate fee for the newly assigned room
    await generateCurrentMonthFees();

    // Notify student
    const [student] = await pool.query('SELECT name FROM users WHERE id=?', [student_id]);
    const [room] = await pool.query('SELECT room_number FROM rooms WHERE id=?', [room_id]);
    await pool.query('INSERT INTO notifications (user_id, message, type) VALUES (?,?,?)',
      [student_id, `Your room (${room[0].room_number}) has been assigned. Welcome!`, 'room']);
    res.json({ message: 'Room assigned successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// --- FEES ---
router.get('/fees', async (req, res) => {
  try {
    await generateCurrentMonthFees();

    const [rows] = await pool.query(`
      SELECT fp.*, u.name as student_name, u.email as student_email
      FROM fee_payments fp
      JOIN users u ON fp.student_id = u.id
      ORDER BY fp.year DESC, fp.month, u.name`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.post('/fees', async (req, res) => {
  const { student_id, amount, due_date, month, year } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO fee_payments (student_id, amount, status, due_date, month, year) VALUES (?,?,?,?,?,?)',
      [student_id, amount, 'pending', due_date, month, year]
    );
    // Notify admin about pending fee
    const [stu] = await pool.query('SELECT name FROM users WHERE id=?', [student_id]);
    await pool.query('INSERT INTO notifications (user_id, message, type) SELECT id, ?, ? FROM users WHERE role=?',
      [`Student ${stu[0].name} has a pending fee of ₹${amount} for ${month} ${year}.`, 'fee', 'admin']);
    // Notify student
    await pool.query('INSERT INTO notifications (user_id, message, type) VALUES (?,?,?)',
      [student_id, `Your fee of ₹${amount} for ${month} ${year} is pending.`, 'fee']);
    res.status(201).json({ message: 'Fee record created.', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.delete('/fees/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM fee_payments WHERE id=?', [req.params.id]);
    res.json({ message: 'Fee record deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// --- BROADCAST NOTIFICATION ---
// POST /api/admin/broadcast  body: { message, target_role, target_user_id }
router.post('/broadcast', async (req, res) => {
  const { message, target_role, target_user_id } = req.body;
  if (!message) return res.status(400).json({ message: 'Message is required.' });
  try {
    if (target_user_id) {
      await pool.query(
        'INSERT INTO notifications (user_id, message, type) VALUES (?, ?, ?)',
        [target_user_id, message, 'general']
      );
    } else if (target_role && target_role !== 'all') {
      await pool.query(
        'INSERT INTO notifications (user_id, message, type) SELECT id, ?, ? FROM users WHERE role=?',
        [message, 'general', target_role]
      );
    } else {
      await pool.query(
        'INSERT INTO notifications (user_id, message, type) SELECT id, ?, ? FROM users',
        [message, 'general']
      );
    }
    res.json({ message: 'Notification sent successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
