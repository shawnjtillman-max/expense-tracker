const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const app = express();
const port = Number(process.env.PORT || 5000);

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true,
  ...(process.env.RAILWAY_ENVIRONMENT
    ? {}
    : {
        serverPublicKey: fs.readFileSync(
          "C:/tools/mysql/expense-tracker-data/public_key.pem",
          "utf8"
        ),
      }),
});

app.get("/api/expenses", async (req, res) => {
  try {
    const [expenses] = await db.query(
      "SELECT id, description, amount, category, expense_date FROM expenses ORDER BY expense_date DESC, id DESC"
    );
    res.json(expenses);
  } catch (error) {
    console.error("Could not load expenses:", error.message);
    res.status(500).json({ error: "Could not load expenses." });
  }
});

function validateExpense(req, res, next) {
  const { description, amount, category, expense_date } = req.body ?? {};

  if (
    typeof description !== "string" ||
    !description.trim() ||
    description.trim().length > 120 ||
    typeof category !== "string" ||
    !category.trim() ||
    category.trim().length > 50 ||
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 99999999.99 ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001 ||
    typeof expense_date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(expense_date)
  ) {
    return res.status(400).json({
      error: "Enter a description, a positive amount with up to two decimal places, a category, and a date.",
    });
  }

  res.locals.expenseFields = [
    description.trim(),
    amount,
    category.trim(),
    expense_date,
  ];

  next();
}

app.post("/api/expenses", validateExpense, async (req, res) => {
  try {
    const [result] = await db.execute(
      "INSERT INTO expenses (description, amount, category, expense_date) VALUES (?, ?, ?, ?)",
      res.locals.expenseFields
    );

    return res.status(201).json({ id: result.insertId });
  } catch (error) {
    if (error.code === "ER_TRUNCATED_WRONG_VALUE") {
      return res.status(400).json({ error: "Enter a valid expense date." });
    }

    console.error("Could not save expense:", error.message);
    return res.status(500).json({ error: "Could not save expense." });
  }
});

app.put("/api/expenses/:id", validateExpense, async (req, res) => {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return res.status(400).json({ error: "Invalid expense ID." });
  }

  try {
    const [result] = await db.execute(
      "UPDATE expenses SET description = ?, amount = ?, category = ?, expense_date = ? WHERE id = ?",
      [...res.locals.expenseFields, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Expense not found." });
    }

    return res.sendStatus(204);
  } catch (error) {
    if (error.code === "ER_TRUNCATED_WRONG_VALUE") {
      return res.status(400).json({ error: "Enter a valid expense date." });
    }

    console.error("Could not update expense:", error.message);
    return res.status(500).json({ error: "Could not update expense." });
  }
});

app.delete("/api/expenses/:id", async (req, res) => {
  const { id } = req.params;
  console.log("DELETE route reached for expense", id);

  try {
    const [result] = await db.query(
      "DELETE FROM expenses WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Expense not found." });
    }

    return res.sendStatus(204);
  } catch (error) {
    console.error("Could not delete expense:", error.message);
    return res.status(500).json({ error: "Could not delete expense." });
  }
});

// Serve the frontend after Vite builds it into client/dist.
app.use(express.static(path.join(__dirname, "..", "dist")));

async function start() {
  try {
    await db.query("SELECT 1");

    const server = app.listen(port, "0.0.0.0");

    server.once("listening", () => {
      console.log(`Connected to MySQL. API running at http://localhost:${port}`);
      console.log(`Running ${__filename} (PID ${process.pid})`);
    });

    server.once("error", async (error) => {
      console.error(`Could not start API on port ${port}:`, error.message);
      process.exitCode = 1;
      await db.end();
    });
  } catch (error) {
    console.error("MySQL connection failed:", error.message);
    process.exitCode = 1;
    await db.end();
  }
}

start();