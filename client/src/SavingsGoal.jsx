import { useState } from "react";

const storageKey = "expense-tracker-savings-goal";
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function readSavedGoal() {
  try {
    return JSON.parse(localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

export default function SavingsGoal() {
  const [goal, setGoal] = useState(readSavedGoal);
  const [error, setError] = useState("");

  function handleSaveGoal(event) {
    event.preventDefault();
    setError("");

    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const targetCents = Math.round(Number(fields.get("target")) * 100);
    const savedCents = Math.round(Number(fields.get("saved")) * 100);

    if (
      !name ||
      !Number.isSafeInteger(targetCents) ||
      targetCents <= 0 ||
      !Number.isSafeInteger(savedCents) ||
      savedCents < 0
    ) {
      setError("Enter a goal name, a positive target, and a valid amount saved.");
      return;
    }

    const nextGoal = { name, targetCents, savedCents };

    try {
      localStorage.setItem(storageKey, JSON.stringify(nextGoal));
      setGoal(nextGoal);
    } catch {
      setError("This browser could not save your goal.");
    }
  }

  return (
    <section className="monthly-budget" aria-labelledby="savings-goal-title">
      <h2 id="savings-goal-title">Savings Goal</h2>

      <form onSubmit={handleSaveGoal}>
        <p>
          <label>
            Goal name
            <input name="name" defaultValue={goal?.name ?? ""} maxLength={60} required />
          </label>
        </p>

        <p>
          <label>
            Target amount
            <input
              name="target"
              type="number"
              min="0.01"
              max="99999999.99"
              step="0.01"
              defaultValue={goal ? (goal.targetCents / 100).toFixed(2) : ""}
              required
            />
          </label>
        </p>

        <p>
          <label>
            Amount saved
            <input
              name="saved"
              type="number"
              min="0"
              max="99999999.99"
              step="0.01"
              defaultValue={goal ? (goal.savedCents / 100).toFixed(2) : "0.00"}
              required
            />
          </label>
        </p>

        <button type="submit">Save Goal</button>
      </form>

      {error && <p role="alert">{error}</p>}

      {goal && (
        <div aria-live="polite">
          <p>
            <strong>{goal.name}</strong>{" · "}
            {currency.format(goal.savedCents / 100)} saved of{" "}
            {currency.format(goal.targetCents / 100)}
            {" · "}
            {Math.floor((goal.savedCents / goal.targetCents) * 100)}% funded
          </p>

          <progress
            aria-label={`Savings progress for ${goal.name}`}
            max={goal.targetCents}
            value={Math.min(goal.savedCents, goal.targetCents)}
          />

          <p>
            {goal.savedCents >= goal.targetCents
              ? "Goal reached!"
              : `${currency.format((goal.targetCents - goal.savedCents) / 100)} left to save`}
          </p>
        </div>
      )}
    </section>
  );
}