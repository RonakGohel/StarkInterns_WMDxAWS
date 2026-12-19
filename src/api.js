import { fetchAuthSession } from 'aws-amplify/auth';

const BASE_URL = process.env.REACT_APP_API_BASE_URL;

async function authHeader() {
  try {
    const session = await fetchAuthSession();
    const token = session.tokens?.idToken?.toString();
    return token ? { Authorization: token } : {};
  } catch {
    return {};
  }
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(await authHeader()),
    ...options.headers,
  };
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText}: ${body}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  getBundles: (collectionPointId) =>
    request(`/bundles${collectionPointId ? `?collectionPointId=${collectionPointId}` : ''}`)
      .then((d) => d.bundles),
  addBundle: (data) =>
    request('/bundles', { method: 'POST', body: JSON.stringify(data) }),
  getRequests: (shelterId) =>
    request(`/requests${shelterId ? `?shelterId=${shelterId}` : ''}`)
      .then((d) => d.requests),
  createRequest: (data) =>
    request('/requests', { method: 'POST', body: JSON.stringify(data) }),
  updateRequest: (id, data) =>
    request(`/requests/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getPlaces: (type) =>
    request(`/places${type ? `?type=${type}` : ''}`).then((d) => d.places),
};
