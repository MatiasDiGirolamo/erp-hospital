import api from './api';

export const empresaService = {
  getAll: () => api.get('/empresas'),
  getCommercialPlans: () => api.get('/empresas/planes-comerciales'),
  getById: (id) => api.get(`/empresas/${id}`),
  getCobros: (id) => api.get(`/empresas/${id}/cobros`),
  getMyEmpresa: () => api.get('/empresas/me'),
  create: (data) => api.post('/empresas', data),
  update: (id, data) => api.put(`/empresas/${id}`, data),
  registrarCobro: (id, data = {}) => api.patch(`/empresas/${id}/registrar-cobro`, data),
  updateBranding: (data) => api.put('/empresas/me/branding', data),
  updateConfiguracion: (data) => api.put('/empresas/me/configuracion', data)
};
