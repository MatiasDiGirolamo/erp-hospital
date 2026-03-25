import api from './api';

export const gastoService = {
  getAll: (params) => api.get('/gastos', { params }),

  getById: (id) => api.get(`/gastos/${id}`),

  getResumen: (params) => api.get('/gastos/resumen', { params }),

  create: (data) => api.post('/gastos', data),

  update: (id, data) => api.put(`/gastos/${id}`, data),

  delete: (id) => api.delete(`/gastos/${id}`),

  exportar: async (data) => {
    const response = await api.post('/export/gastos', data, {
      responseType: 'blob'
    });
    return response;
  }
};
