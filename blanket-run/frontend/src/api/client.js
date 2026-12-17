// Thin fetch wrapper. Every handler-facing call goes through here so the
// base URL and auth header are set in exactly one place. Swap the env var
// once the real API Gateway URL exists (and once Cognito is wired, inject
// the ID token in getAuthHeader()).
const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

function getAuthHeader() {
  const token = localStorage.getItem("blanketrun_id_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, { method = "GET", body, params } = {}) {
  const url = new URL(BASE_URL + path, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([k, v]) => v != null && url.searchParams.set(k, v));
  }

  const res = await fetch(url.toString().replace(window.location.origin, ""), {
    method,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  // Bundles
  listBundles: (collectionPointId) => request("/bundles", { params: { collectionPointId } }),
  createBundle: (body) => request("/bundles", { method: "POST", body }),
  claimBundle: (bundleId, body) => request(`/bundles/${bundleId}/claim`, { method: "POST", body }),
  releaseBundle: (bundleId) => request(`/bundles/${bundleId}/release`, { method: "POST" }),
  updateBundleStatus: (bundleId, status) =>
    request(`/bundles/${bundleId}/status`, { method: "POST", body: { status } }),
  myPickups: (volunteerId) => request("/me/pickups", { params: { volunteerId } }),

  // Requests
  listRequests: (shelterId) => request("/requests", { params: { shelterId } }),
  createRequest: (body) => request("/requests", { method: "POST", body }),
  updateRequest: (requestId, body) => request(`/requests/${requestId}`, { method: "PUT", body }),

  // Places
  listPlaces: (type) => request("/places", { params: { type } }),
};
