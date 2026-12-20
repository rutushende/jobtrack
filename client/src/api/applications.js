const BASE = '/api/applications';

// Thin fetch wrapper: parses JSON, and turns API errors ({ error, details }) into thrown Errors.
async function request(url, options = {}) {
  let res;
  try {
    res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the API running?');
  }

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.details = data.details || [];
    throw err;
  }
  return data;
}

export const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

export const listApplications = ({ status, search } = {}) => {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  const qs = params.toString();
  return request(qs ? `${BASE}?${qs}` : BASE);
};

export const getStats = () => request(`${BASE}/stats`);
export const createApplication = (body) => request(BASE, { method: 'POST', body: JSON.stringify(body) });
export const updateApplication = (id, body) =>
  request(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify(body) });
export const deleteApplication = (id) => request(`${BASE}/${id}`, { method: 'DELETE' });
