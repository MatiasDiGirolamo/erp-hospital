import api from './api';

export const turnoService = {
  getAll: (params) => api.get('/turnos', { params }),
  getResumen: () => api.get('/turnos/resumen'),
  create: (data) => api.post('/turnos', data),
  update: (id, data) => api.put(`/turnos/${id}`, data)
};
