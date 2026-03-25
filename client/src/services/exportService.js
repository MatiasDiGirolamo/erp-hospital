import api from './api';

export const exportService = {
  exportarResumenInstitucionalPdf: (data) => api.post('/export/resumen-institucional-pdf', data, {
    responseType: 'blob'
  })
};

