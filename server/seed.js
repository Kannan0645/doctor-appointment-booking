require('dotenv').config();
const pool = require('./db');

(async () => {
  const [doctors] = await pool.query('SELECT id FROM doctors');
  const rows = [];
  for (const d of doctors) {
    for (let day = 0; day < 7; day++) {
      const date = new Date();
      date.setDate(date.getDate() + day);
      const dateStr = date.toISOString().slice(0, 10);
      for (let h = 9; h <= 16; h++) {
        rows.push([d.id, dateStr, `${String(h).padStart(2, '0')}:00:00`]);
      }
    }
  }
  await pool.query('INSERT IGNORE INTO slots (doctor_id, slot_date, slot_time) VALUES ?', [rows]);
  console.log('Seeded', rows.length, 'slots');
  process.exit();
})();
