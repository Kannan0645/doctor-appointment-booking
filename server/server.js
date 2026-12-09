require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// READ: list doctors
app.get('/api/doctors', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM doctors');
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// READ: slots for a doctor on a date, with a booked flag
app.get('/api/doctors/:id/slots', async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: 'date is required' });
  try {
    const [rows] = await pool.query(
      `SELECT s.id, s.slot_time, (b.id IS NOT NULL) AS booked
       FROM slots s
       LEFT JOIN bookings b ON b.slot_id = s.id
       WHERE s.doctor_id = ? AND s.slot_date = ?
       ORDER BY s.slot_time`,
      [req.params.id, date]
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// CREATE: book a slot
app.post('/api/bookings', async (req, res) => {
  const { slotId, patientName, patientPhone } = req.body;
  if (!slotId || !patientName?.trim() || !/^\d{10}$/.test(patientPhone || '')) {
    return res.status(400).json({ error: 'Valid name and 10-digit phone required' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO bookings (slot_id, patient_name, patient_phone) VALUES (?, ?, ?)',
      [slotId, patientName.trim(), patientPhone]
    );
    res.status(201).json({ id: result.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Slot already booked' }); // double booking blocked
    }
    if (e.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Invalid slot' });
    }
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// READ: all bookings (joined)
app.get('/api/bookings', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.id, b.patient_name, b.patient_phone, s.slot_date, s.slot_time,
              d.name AS doctor_name, d.specialization
       FROM bookings b
       JOIN slots s ON s.id = b.slot_id
       JOIN doctors d ON d.id = s.doctor_id
       ORDER BY s.slot_date, s.slot_time`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// UPDATE: reschedule to a different slot
app.put('/api/bookings/:id', async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE bookings SET slot_id = ? WHERE id = ?',
      [req.body.slotId, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Rescheduled' });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Slot already booked' });
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE: cancel a booking (frees the slot)
app.delete('/api/bookings/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM bookings WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Cancelled' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.listen(process.env.PORT || 5000, () =>
  console.log('API running on port', process.env.PORT || 5000)
);