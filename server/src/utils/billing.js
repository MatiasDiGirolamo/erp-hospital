export const COMMERCIAL_PLAN_PRESETS = {
  BASE: {
    planComercial: 'BASE',
    nombre: 'Base',
    abonoBaseMensual: 70000,
    suspensionAutomaticaMora: false,
    diasGraciaMora: 7,
    modulos: {
      moduloPacientes: true,
      moduloFacturacion: false,
      moduloGastos: false,
      moduloAuditoria: false,
      moduloBranding: false,
      moduloReportes: false,
      moduloAgenda: true,
      moduloCaja: false
    },
    precios: {
      precioModuloPacientes: 25000,
      precioModuloFacturacion: 0,
      precioModuloGastos: 0,
      precioModuloAuditoria: 0,
      precioModuloBranding: 0,
      precioModuloReportes: 0,
      precioModuloAgenda: 12000,
      precioModuloCaja: 0
    }
  },
  CLINICA: {
    planComercial: 'CLINICA',
    nombre: 'Clinica',
    abonoBaseMensual: 120000,
    suspensionAutomaticaMora: true,
    diasGraciaMora: 5,
    modulos: {
      moduloPacientes: true,
      moduloFacturacion: true,
      moduloGastos: true,
      moduloAuditoria: false,
      moduloBranding: true,
      moduloReportes: true,
      moduloAgenda: true,
      moduloCaja: true
    },
    precios: {
      precioModuloPacientes: 30000,
      precioModuloFacturacion: 25000,
      precioModuloGastos: 10000,
      precioModuloAuditoria: 0,
      precioModuloBranding: 5000,
      precioModuloReportes: 10000,
      precioModuloAgenda: 15000,
      precioModuloCaja: 15000
    }
  },
  INSTITUCIONAL: {
    planComercial: 'INSTITUCIONAL',
    nombre: 'Institucional',
    abonoBaseMensual: 190000,
    suspensionAutomaticaMora: true,
    diasGraciaMora: 3,
    modulos: {
      moduloPacientes: true,
      moduloFacturacion: true,
      moduloGastos: true,
      moduloAuditoria: true,
      moduloBranding: true,
      moduloReportes: true,
      moduloAgenda: true,
      moduloCaja: true
    },
    precios: {
      precioModuloPacientes: 45000,
      precioModuloFacturacion: 30000,
      precioModuloGastos: 15000,
      precioModuloAuditoria: 15000,
      precioModuloBranding: 10000,
      precioModuloReportes: 15000,
      precioModuloAgenda: 18000,
      precioModuloCaja: 18000
    }
  }
};

const MODULE_PRICE_FIELDS = [
  ['moduloPacientes', 'precioModuloPacientes', 'Pacientes'],
  ['moduloFacturacion', 'precioModuloFacturacion', 'Facturacion'],
  ['moduloGastos', 'precioModuloGastos', 'Gastos'],
  ['moduloAuditoria', 'precioModuloAuditoria', 'Auditoria'],
  ['moduloBranding', 'precioModuloBranding', 'Branding'],
  ['moduloReportes', 'precioModuloReportes', 'Reportes'],
  ['moduloAgenda', 'precioModuloAgenda', 'Agenda'],
  ['moduloCaja', 'precioModuloCaja', 'Caja']
];

export const getModulePricing = (empresa) => MODULE_PRICE_FIELDS.map(([flag, priceField, label]) => ({
  key: flag,
  priceKey: priceField,
  label,
  enabled: Boolean(empresa?.[flag]),
  price: Number(empresa?.[priceField] || 0)
}));

export const getTotalMensualEmpresa = (empresa) => {
  const totalModulos = getModulePricing(empresa).reduce((sum, modulo) => {
    return sum + (modulo.enabled ? modulo.price : 0);
  }, 0);

  return Number(empresa?.abonoBaseMensual || 0) + totalModulos;
};

export const getEstadoCobro = (empresa) => {
  if (!empresa?.proximoVencimientoAbono) return 'SIN_CONFIGURAR';
  if (!empresa?.activa) return 'INACTIVA';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDate = new Date(empresa.proximoVencimientoAbono);
  dueDate.setHours(0, 0, 0, 0);

  if (dueDate < today) return 'VENCIDO';

  const warningDate = new Date(today);
  warningDate.setDate(warningDate.getDate() + 7);

  if (dueDate <= warningDate) return 'POR_VENCER';

  return 'AL_DIA';
};

export const getEstadoServicio = (empresa) => {
  if (!empresa?.activa) return 'INACTIVA';

  const estadoCobro = getEstadoCobro(empresa);
  if (estadoCobro === 'SIN_CONFIGURAR') return 'PENDIENTE_CONFIGURACION';
  if (estadoCobro !== 'VENCIDO') return 'OPERATIVA';

  const dueDate = new Date(empresa.proximoVencimientoAbono);
  dueDate.setHours(0, 0, 0, 0);

  const graceDays = Number.isInteger(empresa?.diasGraciaMora) ? empresa.diasGraciaMora : 0;
  const limitDate = new Date(dueDate);
  limitDate.setDate(limitDate.getDate() + graceDays);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (empresa?.suspensionAutomaticaMora && today > limitDate) {
    return 'SUSPENDIDA_MORA';
  }

  return 'MORA';
};

export const isEmpresaSuspendedByDebt = (empresa) => getEstadoServicio(empresa) === 'SUSPENDIDA_MORA';

export const getPlanPreset = (planComercial) => COMMERCIAL_PLAN_PRESETS[planComercial] || null;

export const buildPlanPresetPayload = (planComercial) => {
  const preset = getPlanPreset(planComercial);
  if (!preset) return null;

  return {
    planComercial: preset.planComercial,
    abonoBaseMensual: preset.abonoBaseMensual,
    suspensionAutomaticaMora: preset.suspensionAutomaticaMora,
    diasGraciaMora: preset.diasGraciaMora,
    ...preset.modulos,
    ...preset.precios
  };
};
