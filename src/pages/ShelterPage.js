import { useEffect, useState } from 'react';
import { api } from '../api';

export default function ShelterPage() {
  const [requests, setRequests] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [shelterId, setShelterId] = useState('');
  const [form, setForm] = useState({ itemType: '', qtyNeeded: '', urgency: 'NORMAL' });
  const [error, setError] = useState(null);

  const load = () => api.getRequests().then(setRequests).catch((e) => setError(e.message));

  useEffect(() => {
    api.getPlaces('shelter').then(setShelters).catch((e) => setError(e.message));
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createRequest({
        itemType: form.itemType,
        qtyNeeded: Number(form.qtyNeeded),
        urgency: form.urgency,
        shelterId,
      });
      setForm({ itemType: '', qtyNeeded: '', urgency: 'NORMAL' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleEdit = async (req) => {
    const qty = prompt('New quantity needed:', req.qtyNeeded);
    if (qty === null) return;
    try {
      await api.updateRequest(req.requestId, { qtyNeeded: Number(qty), version: req.version });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <h2>New request</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form onSubmit={handleCreate}>
        <select required value={shelterId} onChange={(e) => setShelterId(e.target.value)}>
          <option value="">Select your shelter</option>
          {shelters.map((s) => <option key={s.placeId} value={s.placeId}>{s.name}</option>)}
        </select>
        <input placeholder="Item type (e.g. Blanket)" required
          value={form.itemType} onChange={(e) => setForm({ ...form, itemType: e.target.value })} />
        <input placeholder="Quantity needed" type="number" required
          value={form.qtyNeeded} onChange={(e) => setForm({ ...form, qtyNeeded: e.target.value })} />
        <select value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}>
          <option value="LOW">Low</option>
          <option value="NORMAL">Normal</option>
          <option value="HIGH">High</option>
        </select>
        <button type="submit">Create request</button>
      </form>

      <h2>Requests</h2>
      <ul>
        {requests.map((r) => (
          <li key={r.requestId}>
            {r.itemType}: need {r.qtyNeeded}, committed {r.qtyCommitted} — {r.status}
            <button onClick={() => handleEdit(r)}>Edit</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
