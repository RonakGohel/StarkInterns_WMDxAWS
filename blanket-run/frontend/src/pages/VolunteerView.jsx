import { useState } from "react";
import { api } from "../api/client";
import { usePolling } from "../hooks/usePolling";

// Member B's lane (section 5). Three things here are explicitly "never cut"
// per section 8: the claim flow, the 409 ("someone just claimed this")
// handling, and the needs-change banner driven by bundle.needsReview.
export default function VolunteerView({ session }) {
  const bundlesPoll = usePolling(() => api.listBundles());
  const requestsPoll = usePolling(() => api.listRequests());
  const pickupsPoll = usePolling(() => api.myPickups(session.id));

  const [claimNotice, setClaimNotice] = useState(null);
  const [selectedRequestByBundle, setSelectedRequestByBundle] = useState({});

  const available = (bundlesPoll.data?.bundles ?? []).filter((b) => b.status === "AVAILABLE");
  const openRequests = (requestsPoll.data?.requests ?? []).filter((r) => r.status !== "FULFILLED");
  const myPickups = pickupsPoll.data?.pickups ?? [];

  async function handleClaim(bundle) {
    const requestId = selectedRequestByBundle[bundle.bundleId];
    if (!requestId) {
      setClaimNotice({ type: "error", text: "Pick a request to claim this bundle for first." });
      return;
    }
    try {
      await api.claimBundle(bundle.bundleId, { requestId, volunteerId: session.id });
      setClaimNotice({ type: "ok", text: `Claimed ${bundle.itemType} × ${bundle.quantity}.` });
      bundlesPoll.refetch();
      pickupsPoll.refetch();
    } catch (err) {
      // The plan's exact UX for the race-loss case (section 4.3, step 4):
      // "Someone just claimed this. Here are similar bundles."
      if (err.status === 409 && err.data?.code === "BUNDLE_ALREADY_CLAIMED") {
        setClaimNotice({
          type: "error",
          text: `Someone just claimed this. Other ${err.data.itemType} bundles are listed below.`,
        });
        bundlesPoll.refetch();
      } else {
        setClaimNotice({ type: "error", text: err.message });
      }
    }
  }

  async function handleRelease(bundleId) {
    await api.releaseBundle(bundleId);
    pickupsPoll.refetch();
    bundlesPoll.refetch();
  }

  async function handleAdvanceStatus(bundle) {
    const next = bundle.status === "CLAIMED" ? "PICKED_UP" : "DELIVERED";
    await api.updateBundleStatus(bundle.bundleId, next);
    pickupsPoll.refetch();
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: "1.5rem" }}>
      <h1>Volunteer — {session.name}</h1>

      {claimNotice && (
        <p style={{ color: claimNotice.type === "error" ? "crimson" : "green" }}>{claimNotice.text}</p>
      )}

      <section style={{ marginBottom: "2rem" }}>
        <h2>My pickups</h2>
        {myPickups.length === 0 && <p>No active pickups.</p>}
        {myPickups.map((b) => (
          <div
            key={b.bundleId}
            style={{
              border: b.needsReview ? "2px solid #d97706" : "1px solid #ddd",
              padding: "0.75rem",
              marginBottom: "0.5rem",
            }}
          >
            {/* Section 4.4: "This request changed." banner */}
            {b.needsReview && (
              <div style={{ background: "#fef3c7", padding: "0.5rem", marginBottom: "0.5rem" }}>
                <strong>This request changed.</strong> Decide: Continue, Redirect, or Release.
              </div>
            )}
            <strong>{b.itemType}</strong> × {b.quantity} — <em>{b.status}</em>
            <div style={{ marginTop: "0.5rem" }}>
              {["CLAIMED", "PICKED_UP"].includes(b.status) && (
                <button onClick={() => handleAdvanceStatus(b)}>
                  Mark {b.status === "CLAIMED" ? "picked up" : "delivered"}
                </button>
              )}
              {b.status === "CLAIMED" && (
                <button style={{ marginLeft: "0.5rem" }} onClick={() => handleRelease(b.bundleId)}>
                  Release
                </button>
              )}
              {/* TODO(Member B): "Redirect to another open request" — reuse
                  the claim flow below against a different requestId, then
                  release this one. */}
            </div>
          </div>
        ))}
      </section>

      <section>
        <h2>Available bundles</h2>
        {available.map((b) => (
          <div key={b.bundleId} style={{ border: "1px solid #ddd", padding: "0.75rem", marginBottom: "0.5rem" }}>
            <strong>{b.itemType}</strong> × {b.quantity} @ {b.collectionPointId}
            <div style={{ marginTop: "0.5rem" }}>
              <select
                value={selectedRequestByBundle[b.bundleId] ?? ""}
                onChange={(e) =>
                  setSelectedRequestByBundle({ ...selectedRequestByBundle, [b.bundleId]: e.target.value })
                }
              >
                <option value="">Claim for request...</option>
                {openRequests
                  .filter((r) => r.itemType === b.itemType)
                  .map((r) => (
                    <option key={r.requestId} value={r.requestId}>
                      {r.itemType} needed: {r.qtyNeeded - r.qtyCommitted} more ({r.urgency})
                    </option>
                  ))}
              </select>
              <button style={{ marginLeft: "0.5rem" }} onClick={() => handleClaim(b)}>
                Claim
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
