import { useEffect, useState } from 'react';
import { api } from '../api';

export default function CoordinatorPage() {
  const [places, setPlaces] = useState([]);
  const [bundles, setBundles] = useState([]);
  const [form, setForm] = useState({ itemType: '', quantity: '', collectionPointId: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [p, b] = await Promise.all([
        api.getPlaces('collection_point'),
        api.getBundles(),
      ]);
      setPlaces(p);
      setBundles(b);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await api.addBundle({
        itemType: form.itemType,
        quantity: Number(form.quantity),
        collectionPointId: form.collectionPointId,
      });
      setForm({ itemType: '', quantity: '', collectionPointId: '' });
      loadData();
    } catch (e) {
      setError(e.message);
    }
  };

  const stockByPoint = places.map((place) => ({
    place,
    items: bundles.filter((b) => b.collectionPointId === place.placeId),
  }));

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h2>Add a bundle</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form onSubmit={handleSubmit}>
        <input placeholder="Item type (e.g. Blanket)" required
          value={form.itemType} onChange={(e) => setForm({ ...form, itemType: e.target.value })} />
        <input placeholder="Quantity" type="number" required
          value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
        <select required value={form.collectionPointId}
          onChange={(e) => setForm({ ...form, collectionPointId: e.target.value })}>
          <option value="">Select collection point</option>
          {places.map((p) => <option key={p.placeId} value={p.placeId}>{p.name}</option>)}
        </select>
        <button type="submit">Add bundle</button>
      </form>

      <h2>Stock by collection point</h2>
      {stockByPoint.map(({ place, items }) => (
        <div key={place.placeId}>
          <h3>{place.name}</h3>
          <ul>
            {items.map((b) => (
              <li key={b.bundleId}>{b.itemType} × {b.quantity} — {b.status}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
