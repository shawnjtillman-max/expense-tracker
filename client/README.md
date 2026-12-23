# Expense Tracker

A full-stack capstone project for tracking everyday spending. Users can add,
edit, and delete expenses, filter them by category, and see their total spending.

## Features

- Add, edit, and delete expenses with a description, amount, category, and date.
- Filter saved expenses by month, category, or both.
- View the all-time spending total or the total for a selected month.
- See the filtered total for the selected category.
- View a spending breakdown by category for the selected month or across all months.
- Use the app on desktop or mobile with a cyberpunk theme inspired by Sceptile green and Gengar purple.

## Tech Stack

- Frontend: React, Vite, and CSS
- Backend: Node.js and Express
- Database: MySQL

## Run Locally

1. Start MySQL and run `client/server/schema.sql` to set up the database.
2. Create `client/server/.env` with your local `DB_HOST`, `DB_PORT`, `DB_USER`,
   `DB_PASSWORD`, and `DB_NAME` values. Keep this file local.
3. In `client/server/server.cjs`, check that the path to `public_key.pem`
   matches your local MySQL setup.
4. From the repository root, open a terminal and start the backend:

   ```powershell
   cd client/server
   npm ci
   node server.cjs
   ```

5. From the repository root, open a second terminal and start the frontend:

   ```powershell
   cd client
   npm ci
   npm run dev
   ```

6. Open http://localhost:5173. The backend runs on port 5000.