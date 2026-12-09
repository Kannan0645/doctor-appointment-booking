# Doctor Appointment Booking

# 🩺 MediBook: Doctor Appointment Booking

A full-stack appointment booking app. Patients pick a doctor, choose a date and time slot, and book it. Double booking is blocked at the database level.

**Stack:** React (Vite) · Node.js + Express · MySQL 8

## Features

- List doctors with specialization and fee
- View hourly time slots for the next 7 days (booked slots are disabled)
- Book, view and cancel appointments
- Validation for name and 10-digit phone number
- Loading, empty, error and success states in the UI

## How double booking is prevented

`bookings.slot_id` has a `UNIQUE` constraint. If two users book the same slot at the same moment, MySQL accepts one insert and rejects the other. The API catches the duplicate-entry error and returns `409 Conflict`, and the UI shows "Slot already booked". The check lives in the database, so it stays safe under concurrent requests.

## Database design

| Table | Purpose |
|---|---|
| `doctors` | Name, specialization, fee |
| `slots` | One row per doctor, date and time (unique together) |
| `bookings` | Patient details; `UNIQUE(slot_id)` allows one booking per slot |

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/doctors` | List doctors |
| GET | `/api/doctors/:id/slots?date=YYYY-MM-DD` | Slots for a doctor on a date, with a `booked` flag |
| POST | `/api/bookings` | Book a slot (`409` if already booked) |
| GET | `/api/bookings` | List bookings (joined with slot and doctor) |
| PUT | `/api/bookings/:id` | Reschedule to another slot |
| DELETE | `/api/bookings/:id` | Cancel a booking |

## Run locally

1. Install Node.js 18+ and MySQL 8.
2. Create the database: run `database/schema.sql` in MySQL.
3. Server:
   ```bash
   cd server
   cp .env.example .env     # set DB_PASSWORD
   npm install
   node seed.js             # creates slots for the next 7 days
   npm run dev
   ```
4. Client (new terminal):
   ```bash
   cd client
   npm install
   npm run dev
   ```
5. Open http://localhost:5173

## Project structure

```
doctor-booking/
├── database/schema.sql
├── server/    (Express API, MySQL pool, seed script)
└── client/    (React UI)
```
