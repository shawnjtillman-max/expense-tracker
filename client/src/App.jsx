import { useEffect, useState } from "react";
import "./App.css";
import SavingsGoal from "./SavingsGoal.jsx";

const expensesUrl = import.meta.env.DEV
  ? "http://localhost:5000/api/expenses"
  : "/api/expenses";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",

});

const monthLabel = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function App() {
  const [expenses, setExpenses] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const [editingExpense, setEditingExpense] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
const [monthlyBudgets, setMonthlyBudgets] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem("expense-tracker-budgets") ?? "{}") ?? {};
  } catch {
    return {};
  }
});
const [budgetError, setBudgetError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadExpenses() {
      try {
        const response = await fetch(expensesUrl, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Request failed (${response.status}).`);
        }

        const data = await response.json();
        setExpenses(data);
        setLoadError("");
      } catch (error) {
        if (error.name !== "AbortError") {
          setLoadError(`Could not load expenses. ${error.message}`);
        }
      }
    }

    loadExpenses();

    return () => controller.abort();
  }, [refreshCount]);

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const fields = new FormData(form);
    const url = editingExpense
      ? `${expensesUrl}/${editingExpense.id}`
      : expensesUrl;

    setSaving(true);
    setSaveError("");

    try {
      const response = await fetch(url, {
        method: editingExpense ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: fields.get("description").trim(),
          amount: Number(fields.get("amount")),
          category: fields.get("category").trim(),
          expense_date: fields.get("expense_date"),
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Request failed (${response.status}).`);
      }

      form.reset();
      setEditingExpense(null);
      setRefreshCount((count) => count + 1);
    } catch (error) {
      setSaveError(`Could not save expense. ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this expense?")) return;

    try {
      const response = await fetch(`${expensesUrl}/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(`Request failed (${response.status}).`);
      }

      setEditingExpense((current) => (current?.id === id ? null : current));
      setRefreshCount((count) => count + 1);
    } catch (error) {
      window.alert(`Could not delete expense. ${error.message}`);
    }
  }

  const savedExpenses = expenses ?? [];
  const today = new Date();
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

  const months = [...new Set([
  currentMonth,
  ...Object.keys(monthlyBudgets),
  ...savedExpenses.map((expense) => expense.expense_date.slice(0, 7)),
])].sort().reverse();

  const activeMonth = months.includes(selectedMonth) ? selectedMonth : "";

  const monthExpenses = activeMonth
    ? savedExpenses.filter((expense) =>
        expense.expense_date.startsWith(activeMonth)
      )
    : savedExpenses;

  const categories = [
    ...new Set(monthExpenses.map((expense) => expense.category)),
  ].sort((first, second) => first.localeCompare(second));

  const activeCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : "";

  const visibleExpenses = activeCategory
    ? monthExpenses.filter((expense) => expense.category === activeCategory)
    : monthExpenses;

  const categoryTotals = new Map();
  let monthTotalCents = 0;

  for (const expense of monthExpenses) {
    const cents = Math.round(Number(expense.amount) * 100);
    monthTotalCents += cents;

    categoryTotals.set(
      expense.category,
      (categoryTotals.get(expense.category) ?? 0) + cents
    );
  }

  const breakdown = [...categoryTotals.entries()].sort(
    ([, firstTotal], [, secondTotal]) => secondTotal - firstTotal
  );

  const filteredTotalCents = activeCategory
    ? categoryTotals.get(activeCategory)
    : monthTotalCents;

    const budgetCents = monthlyBudgets[activeMonth] ?? 0;
const remainingCents = budgetCents - monthTotalCents;
const budgetPercent = budgetCents > 0
  ? Math.round((monthTotalCents / budgetCents) * 100)
  : 0;

function handleBudgetSubmit(event) {
  event.preventDefault();
  setBudgetError("");

  const fields = new FormData(event.currentTarget);
  const cents = Math.round(Number(fields.get("monthlyBudget")) * 100);

  if (!activeMonth || !Number.isSafeInteger(cents) || cents <= 0) {
    setBudgetError("Enter a budget greater than $0.00.");
    return;
  }

  const updatedBudgets = { ...monthlyBudgets, [activeMonth]: cents };

  try {
    localStorage.setItem("expense-tracker-budgets", JSON.stringify(updatedBudgets));
    setMonthlyBudgets(updatedBudgets);
  } catch {
    setBudgetError("This browser could not save your budget.");
  }
}

  return (
    <main className="expense-tracker">
      <h1>ItShawniiboyy's Expense Tracker</h1>

      <form key={editingExpense?.id ?? "new"} onSubmit={handleSubmit}>
        <fieldset disabled={saving}>
          <legend>{editingExpense ? "Edit Expense" : "Add Expense"}</legend>

          <p>
            <label>
              Description{" "}
              <input
                name="description"
                defaultValue={editingExpense?.description ?? ""}
                maxLength={120}
                required
              />
            </label>
          </p>

          <p>
            <label>
              Amount{" "}
              <input
                name="amount"
                type="number"
                defaultValue={editingExpense?.amount ?? ""}
                min="0.01"
                max="99999999.99"
                step="0.01"
                required
              />
            </label>
          </p>

          <p>
            <label>
              Category{" "}
              <input
                name="category"
                defaultValue={editingExpense?.category ?? ""}
                maxLength={50}
                required
              />
            </label>
          </p>

          <p>
            <label>
              Date{" "}
              <input
                name="expense_date"
                type="date"
                defaultValue={editingExpense?.expense_date ?? ""}
                required
              />
            </label>
          </p>

          <button type="submit">
            {saving ? "Saving…" : editingExpense ? "Save Changes" : "Add Expense"}
          </button>

          {editingExpense && (
            <>
              {" "}
              <button
                type="button"
                onClick={() => {
                  setEditingExpense(null);
                  setSaveError("");
                }}
              >
                Cancel Edit
              </button>
            </>
          )}
        </fieldset>

        {saveError && <p role="alert">{saveError}</p>}
      </form>

      <SavingsGoal />
      <h2>Saved Expenses</h2>

      {loadError && <p role="alert">{loadError}</p>}
      {!loadError && expenses === null && <p>Loading expenses…</p>}
      {!loadError && expenses?.length === 0 && <p>No expenses saved yet.</p>}

      {!loadError && expenses !== null && (
        <>
          <p>
            <label>
              Filter by month{" "}
              <select
                value={activeMonth}
                onChange={(event) => {
                  setSelectedMonth(event.target.value);
                  setSelectedCategory("");
                }}
              >
                <option value="">All Months</option>
                {months.map((month) => (
                  <option key={month} value={month}>
                    {monthLabel.format(new Date(`${month}-01T00:00:00Z`))}
                  </option>
                ))}
              </select>
            </label>
          </p>

          

          <p>
            <label>
              Filter by category{" "}
              <select
                value={activeCategory}
                onChange={(event) => setSelectedCategory(event.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
          </p>

          <p>
            <strong>{activeMonth ? "Month total" : "All-time total"}</strong>
            {" · "}
            {currency.format(monthTotalCents / 100)}
          </p>

<section className="monthly-budget" aria-labelledby="monthly-budget-title">
  <h3 id="monthly-budget-title">Monthly Budget</h3>

  {activeMonth ? (
    <>
      <form key={activeMonth} onSubmit={handleBudgetSubmit}>
        <p>
          <label>
            Budget amount
            <input
              name="monthlyBudget"
              type="number"
              min="0.01"
              max="99999999.99"
              step="0.01"
              defaultValue={budgetCents > 0 ? (budgetCents / 100).toFixed(2) : ""}
              required
            />
          </label>
        </p>
        <button type="submit">Save Budget</button>
      </form>

      {budgetError && <p role="alert">{budgetError}</p>}

      {budgetCents > 0 && (
        <>
          <p>
            {currency.format(monthTotalCents / 100)} spent of{" "}
            {currency.format(budgetCents / 100)} ({budgetPercent}% used)
          </p>

          <progress
            aria-label="Monthly budget used"
            max={budgetCents}
            value={Math.min(monthTotalCents, budgetCents)}
          />

          <p className={remainingCents < 0 ? "over-budget" : ""}>
            <strong>
              {currency.format(Math.abs(remainingCents) / 100)}{" "}
              {remainingCents < 0 ? "over budget" : "remaining"}
            </strong>
          </p>
        </>
      )}
    </>
  ) : (
    <p>Select a month to set or view its budget.</p>
  )}
</section>

          {activeCategory && (
            <p>
              <strong>Filtered total</strong>
              {" · "}
              {currency.format(filteredTotalCents / 100)}
            </p>
          )}

          <details>
            <summary>Spending by category</summary>
            <ul>
              {breakdown.map(([category, cents]) => (
                <li key={category}>
                  {category} · {currency.format(cents / 100)}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}

      {visibleExpenses.length > 0 && (
        <ul>
          {visibleExpenses.map((expense) => (
            <li key={expense.id}>
              {expense.description} — {currency.format(Number(expense.amount))}
              {" · "}{expense.category}
              {" · "}{expense.expense_date}
              {" "}
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setSaveError("");
                  setEditingExpense(expense);
                }}
              >
                Edit
              </button>
              {" "}
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(expense.id)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}