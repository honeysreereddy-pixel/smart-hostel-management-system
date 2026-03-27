const pool = require('../config/db');

/**
 * Bulk generates 'pending' fee records for the current month 
 * for all students who have an active room allocation,
 * using their respective room's price_per_month.
 */
async function generateCurrentMonthFees() {
  try {
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const now = new Date();
    const currentMonth = monthNames[now.getMonth()];
    const currentYear = now.getFullYear();
    const dueDate = new Date(currentYear, now.getMonth() + 1, 0); // Last day of current month

    await pool.query(`
      INSERT INTO fee_payments (student_id, amount, status, due_date, month, year)
      SELECT ra.student_id, r.price_per_month, 'pending', ?, ?, ?
      FROM room_allocations ra
      JOIN rooms r ON ra.room_id = r.id
      WHERE ra.is_active = 1
      AND NOT EXISTS (
        SELECT 1 FROM fee_payments fp 
        WHERE fp.student_id = ra.student_id AND fp.month = ? AND fp.year = ?
      )
    `, [dueDate, currentMonth, currentYear, currentMonth, currentYear]);
  } catch (err) {
    console.error('Error auto-generating fees:', err);
  }
}

module.exports = { generateCurrentMonthFees };
