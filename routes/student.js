const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');
const { generateCurrentMonthFees } = require('../utils/feeGenerator');

router.use(verifyToken, requireRole('student'));

// GET /api/student/profile
router.get('/profile', async (req, res) => {
  try {
    await generateCurrentMonthFees();

    const [users] = await pool.query(`
      SELECT u.id, u.name, u.email, u.phone, u.address, u.created_at,
             r.id as room_id, r.room_number, r.type as room_type, r.floor,
             r.price_per_month, r.amenities
      FROM users u
      LEFT JOIN room_allocations ra ON u.id = ra.student_id AND ra.is_active=1
      LEFT JOIN rooms r ON ra.room_id = r.id
      WHERE u.id=?`, [req.user.id]);
    
    if (!users.length) return res.status(404).json({ message: 'User not found' });
    const profile = users[0];

    // Get roommates
    if (profile.room_id) {
      const [roommates] = await pool.query(
        'SELECT name FROM users u JOIN room_allocations ra ON u.id = ra.student_id WHERE ra.room_id=? AND ra.is_active=1 AND u.id != ?',
        [profile.room_id, req.user.id]
      );
      profile.roommates = roommates;
    } else {
      profile.roommates = [];
    }

    // Get current month fee
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const now = new Date();
    const currentMonth = monthNames[now.getMonth()];
    const currentYear = now.getFullYear();

    const [fees] = await pool.query(
      'SELECT status FROM fee_payments WHERE student_id=? AND month=? AND year=? LIMIT 1',
      [req.user.id, currentMonth, currentYear]
    );
    profile.current_fee = fees[0] || null;

    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/student/profile
router.put('/profile', async (req, res) => {
  const { name, phone, address } = req.body;
  try {
    await pool.query('UPDATE users SET name=?, phone=?, address=? WHERE id=?',
      [name, phone, address, req.user.id]);
    res.json({ message: 'Profile updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/student/fees
router.get('/fees', async (req, res) => {
  try {
    await generateCurrentMonthFees();

    const [rows] = await pool.query(
      'SELECT * FROM fee_payments WHERE student_id=? ORDER BY year DESC, month',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/student/fees/:id/pay
router.put('/fees/:id/pay', async (req, res) => {
  try {
    const [fee] = await pool.query('SELECT * FROM fee_payments WHERE id=? AND student_id=?', [req.params.id, req.user.id]);
    
    if (!fee.length) return res.status(404).json({ message: 'Fee not found or unauthorized.' });
    if (fee[0].status === 'paid') return res.status(400).json({ message: 'Fee already paid.' });

    await pool.query('UPDATE fee_payments SET status=?, paid_date=CURDATE() WHERE id=?', ['paid', req.params.id]);
    
    // Notify admin
    const [stu] = await pool.query('SELECT name FROM users WHERE id=?', [req.user.id]);
    await pool.query('INSERT INTO notifications (user_id, message, type) SELECT id, ?, ? FROM users WHERE role=?',
      [`Student ${stu[0].name} has paid their fee of ₹${fee[0].amount} for ${fee[0].month} ${fee[0].year}.`, 'fee', 'admin']);
    
    res.json({ message: 'Payment successful.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
