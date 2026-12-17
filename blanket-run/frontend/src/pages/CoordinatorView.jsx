import { useState } from "react";
import { api } from "../api/client";
import { usePolling } from "../hooks/usePolling";

// Member C's lane (section 5): add bundle, stock per collection point.
export default function CoordinatorView({ session }) {
  const { data, refetch } = usePolling(() => api.listBundles());
  const [form, setForm] = useState({ collectionPointId: "", itemType: "Blanket", quantity: 5 });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const bundles = data?.bundles ?? [];
  const byPoint = bundles.reduce((acc, b) => {
    (acc[b.collectionPointId] ??= []).push(b);
    return acc;
  }, {});

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      await api.createBundle({ ...form, quantity: Number(form.quantity) });
      setMessage({ type: "ok", text: "Bundle added." });
      refetch();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: "1.5rem" }}>
      <h1>Coordinator — {session.name}</h1>

      <section style={{ marginBottom: "2rem" }}>
        <h2>Add a bundle</h2>
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {/* TODO(Member C): replace with a real <select> populated from api.listPlaces("collection_point") */}
          <input
            placeholder="Collection point ID"
            value={form.collectionPointId}
            onChange={(e) => setForm({ ...form, collectionPointId: e.target.value })}
            required
          />
          <select
            value={form.itemType}
            onChange={(e) => setForm({ ...form, itemType: e.target.value })}
          >
            {["Blanket", "Jacket", "Sweater", "Sleeping Bag"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            required
          />
          <button disabled={submitting} type="submit">
            {submitting ? "Adding..." : "Add bundle"}
          </button>
        </form>
        {message && (
          <p style={{ color: message.type === "error" ? "crimson" : "green" }}>{message.text}</p>
        )}
      </section>

      <section>
        <h2>Stock by collection point</h2>
        {Object.entries(byPoint).length === 0 && <p>No bundles yet.</p>}
        {Object.entries(byPoint).map(([pointId, items]) => (
          <div key={pointId} style={{ marginBottom: "1rem" }}>
            <strong>{pointId}</strong>
            <ul>
              {items.map((b) => (
                <li key={b.bundleId}>
                  {b.itemType} × {b.quantity} — <em>{b.status}</em>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
