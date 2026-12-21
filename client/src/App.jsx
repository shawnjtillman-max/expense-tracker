import { useEffect, useState } from "react";
import "./App.css";

const expensesUrl = "http://localhost:5000/api/expenses";

export default function App() {
  const [expenses, setExpenses] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const [editingExpense, setEditingExpense] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("");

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
const categories = [...new Set(savedExpenses.map((expense) => expense.category))]
  .sort((first, second) => first.localeCompare(second));

const activeCategory = categories.includes(selectedCategory)
  ? selectedCategory
  : "";

const visibleExpenses = activeCategory
  ? savedExpenses.filter((expense) => expense.category === activeCategory)
  : savedExpenses;

  return (
    <main className="expense-tracker">
      <h1>Expense Tracker</h1>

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

      <h2>Saved Expenses</h2>

      {!loadError && categories.length > 0 && (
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
)}

      {loadError && <p role="alert">{loadError}</p>}
      {!loadError && visibleExpenses.length === 0 && <p>No expenses saved yet.</p>}

      {visibleExpenses.length > 0 && (
  <ul>
    {visibleExpenses.map((expense) => (
      <li key={expense.id}>
    {expense.description} — ${Number(expense.amount).toFixed(2)}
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