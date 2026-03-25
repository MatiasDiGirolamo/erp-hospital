import api from './api';

export const pacienteService = {
  getAll: (params) => api.get('/pacientes', { params }),

  getById: (id) => api.get(`/pacientes/${id}`),

  getStats: () => api.get('/pacientes/stats'),

  create: (data) => api.post('/pacientes', data),

  update: (id, data) => api.put(`/pacientes/${id}`, data),

  delete: (id) => api.delete(`/pacientes/${id}`),

  // Historias clinicas
  getHistorias: (pacienteId) => api.get(`/historias-clinicas/paciente/${pacienteId}`),

  createHistoria: (data) => api.post('/historias-clinicas', data),

  updateHistoria: (id, data) => api.put(`/historias-clinicas/${id}`, data),

  deleteHistoria: (id) => api.delete(`/historias-clinicas/${id}`),

  downloadHistoriaPdf: (id) => api.get(`/historias-clinicas/${id}/pdf`, { responseType: 'blob' }),

  // Facturas
  getFacturas: (pacienteId) => api.get(`/pacientes/${pacienteId}/facturas`),

  createFactura: (pacienteId, data) => api.post(`/pacientes/${pacienteId}/facturas`, data),

  updateFactura: (pacienteId, facturaId, data) => api.put(`/pacientes/${pacienteId}/facturas/${facturaId}`, data)
};
