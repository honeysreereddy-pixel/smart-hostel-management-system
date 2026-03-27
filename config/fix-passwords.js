// Run this script once after importing db.sql to fix password hashes
// Usage: node config/fix-passwords.js

const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixPasswords() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'hostel_db'
  });

  console.log('🔄 Generating password hashes...');
  const [adminHash, studentHash, managerHash] = await Promise.all([
    bcrypt.hash('admin123', 10),
    bcrypt.hash('student123', 10),
    bcrypt.hash('manager123', 10)
  ]);

  await conn.execute('UPDATE users SET password_hash=? WHERE email=?', [adminHash, 'admin@hostel.com']);
  await conn.execute('UPDATE users SET password_hash=? WHERE role=?', [studentHash, 'student']);
  await conn.execute('UPDATE users SET password_hash=? WHERE role=?', [managerHash, 'manager']);

  console.log('✅ Passwords fixed!');
  console.log('   Admin:   admin@hostel.com   / admin123');
  console.log('   Student: student1@hostel.com / student123');
  console.log('   Manager: manager1@hostel.com / manager123');
  await conn.end();
}

fixPasswords().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
