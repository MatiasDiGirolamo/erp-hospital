import api from './api';

export const dashboardService = {
  getResumen: () => api.get('/dashboard/resumen'),

  resolverAlerta: (id) => api.patch(`/dashboard/alertas/${id}/resolver`)
};
