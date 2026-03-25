import api from './api';

export const userService = {
  getAll: (params) => api.get('/users', { params }),

  getById: (id) => api.get(`/users/${id}`),

  getDoctores: () => api.get('/users/doctores'),

  create: (data) => api.post('/auth/register', data),

  update: (id, data) => api.put(`/users/${id}`, data),

  deactivate: (id) => api.delete(`/users/${id}`),

  changePassword: (data) => api.post('/auth/change-password', data),
};
