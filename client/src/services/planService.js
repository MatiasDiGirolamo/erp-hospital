import api from './api';

export const planService = {
  getAll: (params) => api.get('/planes', { params }),

  getById: (id) => api.get(`/planes/${id}`),

  getPorVencer: () => api.get('/planes/por-vencer'),

  getVencidos: () => api.get('/planes/vencidos'),

  create: (data) => api.post('/planes', data),

  update: (id, data) => api.put(`/planes/${id}`, data),

  delete: (id) => api.delete(`/planes/${id}`),
};
