import { ensureEmpresaAccess } from '../utils/tenant.js';

export const calcularFechaVencimiento = (fechaInicio, duracion) => {
  const fecha = new Date(fechaInicio);
  switch (duracion) {
    case 'MENSUAL':
      fecha.setMonth(fecha.getMonth() + 1);
      break;
    case 'TRES_MESES':
      fecha.setMonth(fecha.getMonth() + 3);
      break;
    case 'SEIS_MESES':
      fecha.setMonth(fecha.getMonth() + 6);
      break;
    default:
      break;
  }
  return fecha;
};

export const determinarEstadoPago = (fechaVencimiento, now = new Date()) => {
  const vencimiento = new Date(fechaVencimiento);
  const diasRestantes = Math.ceil((vencimiento - now) / (1000 * 60 * 60 * 24));

  if (diasRestantes < 0) return 'VENCIDO';
  if (diasRestantes <= 7) return 'POR_VENCER';
  return 'AL_DIA';
};

export const canAccessPlan = (user, paciente) => {
  if (!ensureEmpresaAccess({ user }, paciente.empresaId)) return false;
  if (user.role === 'DOCTOR' && paciente.doctorId !== user.id) return false;
  return true;
};
