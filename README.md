# Doctor Appointment Booking

React + Express + MySQL. Lists doctors, shows time slots, books one, and blocks double booking with a UNIQUE constraint.

## Setup
1. Install Node.js 18+ and MySQL 8.
2. Run `database/schema.sql` in MySQL (Workbench or `mysql -u root -p < database/schema.sql`).
3. Server:
   cd server
   copy .env.example to .env and set DB_PASSWORD
   npm install
   node seed.js
   npm run dev
4. Client (new terminal):
   cd client
   npm install
   npm run dev
5. Open http://localhost:5173
