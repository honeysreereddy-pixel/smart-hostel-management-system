const pool = require('./config/db');
const fs = require('fs');

async function testQuery() {
  try {
    const [users] = await pool.query("SELECT id, name, email, role, length(password_hash) as hash_len FROM users");
    const [fees] = await pool.query("SELECT * FROM fee_payments");
    
    fs.writeFileSync('db_out.json', JSON.stringify({ users, fees }, null, 2));
    console.log("Written to db_out.json");
    
  } catch (err) {
    console.error("DB Error:", err);
  } finally {
    process.exit(0);
  }
}

testQuery();
