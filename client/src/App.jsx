import { useCallback, useEffect, useState } from 'react';
import './App.css';

async function api(url, options) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

const dateStr = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};
const DAYS = Array.from({ length: 7 }, (_, i) => dateStr(i));

const fmtDay = (s) =>
  new Date(s + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short',
  });

const fmtTime = (t) => {
  const [h, m] = t.split(':');
  const hr = Number(h);
  return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
};

export default function App() {
  const [doctors, setDoctors] = useState([]);
  const [doctor, setDoctor] = useState(null);
  const [date, setDate] = useState(DAYS[0]);
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState(null);
  const [form, setForm] = useState({ patientName: '', patientPhone: '' });
  const [bookings, setBookings] = useState([]);

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', text }

  const show = (type, text) => setToast({ type, text });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const loadBookings = useCallback(() => {
    api('/api/bookings').then(setBookings).catch((e) => show('error', e.message));
  }, []);

  const loadSlots = useCallback(() => {
    if (!doctor) return;
    setLoadingSlots(true);
    api(`/api/doctors/${doctor.id}/slots?date=${date}`)
      .then(setSlots)
      .catch((e) => show('error', e.message))
      .finally(() => setLoadingSlots(false));
  }, [doctor, date]);

  useEffect(() => {
    api('/api/doctors')
      .then(setDoctors)
      .catch((e) => show('error', e.message))
      .finally(() => setLoadingDoctors(false));
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    setSlot(null);
    loadSlots();
  }, [loadSlots]);

  const book = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({ slotId: slot.id, ...form }),
      });
      show('success', `Appointment booked with ${doctor.name} at ${fmtTime(slot.slot_time)}`);
      setForm({ patientName: '', patientPhone: '' });
      setSlot(null);
      loadBookings();
    } catch (err) {
      show('error', err.message);
      setSlot(null);
    } finally {
      setSubmitting(false);
      loadSlots(); // refresh: someone else may have taken the slot
    }
  };

  const cancel = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try {
      await api(`/api/bookings/${id}`, { method: 'DELETE' });
      show('success', 'Appointment cancelled');
      loadBookings();
      loadSlots();
    } catch (err) {
      show('error', err.message);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>🩺 MediBook</h1>
        <p>Book a doctor appointment in three steps</p>
      </header>

      {toast && <div className={`toast ${toast.type}`}>{toast.text}</div>}

      <main className="layout">
        <div className="main-col">
          {/* Step 1 */}
          <section className="card">
            <h2><span className="step">1</span> Choose a doctor</h2>
            {loadingDoctors ? (
              <p className="muted">Loading doctors...</p>
            ) : doctors.length === 0 ? (
              <p className="muted">No doctors available.</p>
            ) : (
              <div className="doctor-grid">
                {doctors.map((d) => (
                  <button
                    key={d.id}
                    className={`doctor ${doctor?.id === d.id ? 'active' : ''}`}
                    onClick={() => setDoctor(d)}
                  >
                    <span className="avatar">{d.name.split(' ')[1]?.[0] || 'D'}</span>
                    <strong>{d.name}</strong>
                    <span className="muted">{d.specialization}</span>
                    <span className="fee">₹{Number(d.fee).toFixed(0)}</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Step 2 */}
          {doctor && (
            <section className="card">
              <h2><span className="step">2</span> Pick a date and time</h2>
              <div className="dates">
                {DAYS.map((d) => (
                  <button
                    key={d}
                    className={`chip ${date === d ? 'active' : ''}`}
                    onClick={() => setDate(d)}
                  >
                    {fmtDay(d)}
                  </button>
                ))}
              </div>

              {loadingSlots ? (
                <p className="muted">Loading slots...</p>
              ) : slots.length === 0 ? (
                <p className="muted">No slots available on this date.</p>
              ) : (
                <div className="slots">
                  {slots.map((s) => (
                    <button
                      key={s.id}
                      disabled={!!s.booked}
                      className={`slot ${slot?.id === s.id ? 'selected' : ''}`}
                      onClick={() => setSlot(s)}
                    >
                      {fmtTime(s.slot_time)}
                      {s.booked ? <small>Booked</small> : null}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Step 3 */}
          {slot && (
            <section className="card">
              <h2><span className="step">3</span> Your details</h2>
              <p className="summary">
                {doctor.name} · {fmtDay(date)} · {fmtTime(slot.slot_time)}
              </p>
              <form onSubmit={book} className="form">
                <input
                  required
                  placeholder="Full name"
                  value={form.patientName}
                  onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                />
                <input
                  required
                  placeholder="10-digit phone number"
                  pattern="\d{10}"
                  maxLength={10}
                  title="Enter a 10-digit phone number"
                  value={form.patientPhone}
                  onChange={(e) =>
                    setForm({ ...form, patientPhone: e.target.value.replace(/\D/g, '') })
                  }
                />
                <button className="primary" disabled={submitting}>
                  {submitting ? 'Booking...' : 'Confirm booking'}
                </button>
              </form>
            </section>
          )}
        </div>

        {/* Bookings */}
        <aside className="card side">
          <h2>My bookings</h2>
          {bookings.length === 0 ? (
            <p className="muted">No bookings yet.</p>
          ) : (
            <ul className="bookings">
              {bookings.map((b) => (
                <li key={b.id}>
                  <div>
                    <strong>{b.doctor_name}</strong>
                    <span className="muted">{b.specialization}</span>
                    <span>{fmtDay(b.slot_date)} · {fmtTime(b.slot_time)}</span>
                    <span className="muted">{b.patient_name}</span>
                  </div>
                  <button className="danger" onClick={() => cancel(b.id)}>Cancel</button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>
    </div>
  );
}