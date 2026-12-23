# Expense Tracker

A full-stack capstone project for tracking everyday spending, setting monthly budgets, and monitoring progress toward a savings goal.

[Open the live Expense Tracker](https://expense-tracker-production-a0f794b1.up.railway.app/)

## Features

- Add, edit, and delete expenses with a description, amount, category, and date.
- Filter saved expenses by month, category, or both.
- View all-time spending, the full total for a selected month, and the total for the selected category.
- See a spending breakdown by category for a selected month or across all months.
- Set a budget for each month and see how much you’ve spent, how much is left, and whether you’re over budget.
- See the percentage of your monthly budget used on a progress bar. The bar uses the full month’s spending even when you filter by category.
- Set a savings goal with a name and target amount. Update your saved amount to see the percentage funded, how much is left to save, and when you reach your goal.
- Use the app on desktop or mobile with a cyberpunk theme inspired by Sceptile green and Gengar purple.

## Data Storage

Expenses are saved in MySQL. Monthly budgets and the savings goal are saved in browser `localStorage`, so they persist after a refresh in the same browser. The live site and the local app store their budgets and goals separately.

## Tech Stack

- **Frontend** — React, Vite, and CSS
- **Backend** — Node.js and Express
- **Database** — MySQL
- **Hosting** — Railway

## Run Locally

1. Start MySQL and run `client/server/schema.sql` to set up the database.
2. Create `client/server/.env` with your local `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` values. Keep this file local.
3. In `client/server/server.cjs`, check that the path to `public_key.pem` matches your local MySQL setup.
4. From the repository root, open a terminal and start the backend.

   ```powershell
   cd client/server
   npm ci
   node server.cjs
   ```

5. From the repository root, open a second terminal and start the frontend.

   ```powershell
   cd client
   npm ci
   npm run dev
   ```

6. Open [http://localhost:5173](http://localhost:5173). The backend runs on port `5000`.
