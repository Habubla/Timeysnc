import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach JWT ─────────────────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('timesync_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: unwrap errors ─────────────────────────────────────
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('timesync_token');
      localStorage.removeItem('timesync_user');
      // Only redirect if not already on auth page
      if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/signup')) {
        window.location.href = '/login';
      }
    }
    const message = err.response?.data?.error?.message || err.message || 'Something went wrong';
    return Promise.reject(new Error(message));
  },
);

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
};

// ── Users ────────────────────────────────────────────────────────────────────
export const userAPI = {
  getMe: () => api.get('/users/me'),
  updateMe: (data) => api.put('/users/me', data),
  getLocalTime: (userId) => api.get(`/users/${userId}/local-time`),
};

// ── Conversion ───────────────────────────────────────────────────────────────
export const conversionAPI = {
  convert: (data) => api.post('/convert', data),
  getTimezones: () => api.get('/convert/timezones'),
  getNow: (tz) => api.get(`/convert/now/${tz}`),
};

// ── Teams ────────────────────────────────────────────────────────────────────
export const teamAPI = {
  create: (name) => api.post('/teams', { name }),
  list: () => api.get('/teams'),
  getById: (id) => api.get(`/teams/${id}`),
  addMember: (teamId, email) => api.post(`/teams/${teamId}/members`, { email }),
  removeMember: (teamId, userId) => api.delete(`/teams/${teamId}/members/${userId}`),
  getOverview: (teamId) => api.get(`/teams/${teamId}/overview`),
  findOverlap: (teamId, durationMinutes, date) =>
    api.post(`/teams/${teamId}/find-overlap`, { durationMinutes, date }),
};

// ── Shared Times ─────────────────────────────────────────────────────────────
export const sharedTimeAPI = {
  create: (data) => api.post('/shared-times', data),
  resolve: (id, tz) => api.get(`/shared-times/${id}`, { params: tz ? { tz } : {} }),
};

export default api;
