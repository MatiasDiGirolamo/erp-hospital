import api from './api';

export const obraSocialService = {
  getAll: (params) => api.get('/obras-sociales', { params }),

  getById: (id) => api.get(`/obras-sociales/${id}`),

  create: (data) => api.post('/obras-sociales', data),

  update: (id, data) => api.put(`/obras-sociales/${id}`, data),

  deactivate: (id) => api.delete(`/obras-sociales/${id}`),

  // Asignaciones
  asignar: (data) => api.post('/obras-sociales/asignar', data),

  updateAsignacion: (id, data) => api.put(`/obras-sociales/asignacion/${id}`, data),

  deleteAsignacion: (id) => api.delete(`/obras-sociales/asignacion/${id}`),
};
