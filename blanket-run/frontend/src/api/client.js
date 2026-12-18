// Thin fetch wrapper. Every handler-facing call goes through here so the
// base URL and auth header are set in exactly one place. Swap the env var
// once the real API Gateway URL exists (and once Cognito is wired, inject
// the ID token in getAuthHeader()).
const BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "/api";

function getAuthHeader() {
  const token = localStorage.getItem("blanketrun_id_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, { method = "GET", body, params } = {}) {
  // If using live API, just use the absolute URL directly
  const isLocal = BASE_URL === "/api";
  const url = new URL(BASE_URL + path, isLocal ? window.location.origin : undefined);

  if (params) {
    Object.entries(params).forEach(([k, v]) => v != null && url.searchParams.set(k, v));
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 409) {
        return { ok: false, status: 409, error: data.error, alternatives: data.alternatives };
    }
    const error = new Error(data.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return { ok: true, data };
}

export const api = {
  listBundles: async (collectionPointId) => {
    const res = await request("/bundles", { params: { collectionPointId } });
    return res.ok ? (res.data.bundles || []) : res;
  },
  // ... update others to normalize array
  createBundle: (body) => request("/bundles", { method: "POST", body }),
  claimBundle: (bundleId, body) => request(`/bundles/${bundleId}/claim`, { method: "POST", body }),
  releaseBundle: (bundleId) => request(`/bundles/${bundleId}/release`, { method: "POST" }),
  updateBundleStatus: (bundleId, status) =>
    request(`/bundles/${bundleId}/status`, { method: "POST", body: { status } }),
  myPickups: async (volunteerId) => {
    const res = await request("/me/pickups", { params: { volunteerId } });
    return res.ok ? (res.data.pickups || []) : res;
  },
  listRequests: async (shelterId) => {
    const res = await request("/requests", { params: { shelterId } });
    return res.ok ? (res.data.requests || []) : res;
  },
  createRequest: (body) => request("/requests", { method: "POST", body }),
  updateRequest: (requestId, body) => request(`/requests/${requestId}`, { method: "PUT", body }),
  listPlaces: async (type) => {
    const res = await request("/places", { params: { type } });
    return res.ok ? (res.data.places || []) : res;
  },
};
