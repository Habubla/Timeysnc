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

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// ── Response interceptor: unwrap errors ─────────────────────────────────────
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest = err.config;

    if (err.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise(function(resolve, reject) {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = 'Bearer ' + token;
          return api(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;
      const refreshToken = localStorage.getItem('timesync_refresh_token');
      
      if (!refreshToken) {
        isRefreshing = false;
        localStorage.removeItem('timesync_token');
        localStorage.removeItem('timesync_user');
        if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/signup')) {
          window.location.href = '/login';
        }
        return Promise.reject(new Error('Session expired'));
      }

      try {
        const { data } = await axios.post('/api/auth/refresh', { refreshToken });
        localStorage.setItem('timesync_token', data.token);
        api.defaults.headers.common['Authorization'] = 'Bearer ' + data.token;
        originalRequest.headers.Authorization = 'Bearer ' + data.token;
        processQueue(null, data.token);
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem('timesync_token');
        localStorage.removeItem('timesync_refresh_token');
        localStorage.removeItem('timesync_user');
        if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/signup')) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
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
  logout: () => {
    const refreshToken = localStorage.getItem('timesync_refresh_token');
    return api.post('/auth/logout', { refreshToken }).finally(() => {
      localStorage.removeItem('timesync_token');
      localStorage.removeItem('timesync_refresh_token');
      localStorage.removeItem('timesync_user');
    });
  }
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
  getInvites: () => api.get('/teams/invites'),
  acceptInvite: (teamId, userId) => api.post(`/teams/${teamId}/invites/${userId}/accept`),
  declineInvite: (teamId, userId) => api.post(`/teams/${teamId}/invites/${userId}/decline`),
  getInviteLink: (teamId) => api.post(`/teams/${teamId}/invite-link`),
  joinViaLink: (token) => api.post(`/teams/join/${token}`),
  updateRole: (teamId, userId, role) => api.put(`/teams/${teamId}/members/${userId}/role`, { role }),
};

// ── Shared Times ─────────────────────────────────────────────────────────────
export const sharedTimeAPI = {
  create: (data) => api.post('/shared-times', data),
  resolve: (id, accessKey, tz) => api.get(`/shared-times/${id}/${accessKey}`, { params: { ...(tz ? { tz } : {}) } }),
};

export default api;
