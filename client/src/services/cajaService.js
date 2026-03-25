import api from './api';

export const cajaService = {
  getAll: (params) => api.get('/caja', { params }),
  getResumen: () => api.get('/caja/resumen'),
  create: (data) => api.post('/caja', data),
  update: (id, data) => api.put(`/caja/${id}`, data)
};
