import api from './api';

export const pagoService = {
  getAll: (params) => api.get('/pagos', { params }),

  getById: (id) => api.get(`/pagos/${id}`),

  getResumen: (params) => api.get('/pagos/resumen', { params }),

  create: (data) => api.post('/pagos', data),

  update: (id, data) => api.put(`/pagos/${id}`, data),

  delete: (id) => api.delete(`/pagos/${id}`),
};
