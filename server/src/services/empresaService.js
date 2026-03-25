import {
  getEstadoCobro,
  getEstadoServicio,
  getModulePricing,
  getTotalMensualEmpresa
} from '../utils/billing.js';

export const sanitizeImageDataUrl = (value, label, maxLength = 1_500_000) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;

  if (typeof value !== 'string') {
    throw new Error(`El ${label} debe enviarse como texto base64`);
  }

  const trimmed = value.trim();
  const isValidImage = /^data:image\/(png|jpeg|jpg);base64,/i.test(trimmed);
  if (!isValidImage) {
    throw new Error(`El ${label} debe ser una imagen PNG o JPG en base64`);
  }

  if (trimmed.length > maxLength) {
    throw new Error(`El ${label} supera el tamano maximo permitido`);
  }

  const base64Payload = trimmed.split(',')[1] || '';
  const decodedSize = Buffer.byteLength(base64Payload, 'base64');
  if (!decodedSize) {
    throw new Error(`El ${label} no contiene datos validos`);
  }

  return trimmed;
};

export const sanitizeLogoDataUrl = (value) => sanitizeImageDataUrl(value, 'logo');
export const sanitizeFaviconDataUrl = (value) => sanitizeImageDataUrl(value, 'favicon', 800_000);
export const sanitizePortadaLoginDataUrl = (value) => sanitizeImageDataUrl(value, 'portada del login', 2_500_000);

export const sanitizeNombreAplicacion = (value, fallback) => {
  if (value === undefined) return undefined;

  if (typeof value !== 'string') {
    throw new Error('El nombre de la app debe enviarse como texto');
  }

  const trimmed = value.trim();
  if (!trimmed) {
    if (fallback) return fallback;
    throw new Error('El nombre de la app es obligatorio');
  }

  if (trimmed.length > 80) {
    throw new Error('El nombre de la app no puede superar 80 caracteres');
  }

  return trimmed;
};

export const sanitizeColorPrimario = (value, fallback = '#2563eb') => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return fallback;

  if (typeof value !== 'string') {
    throw new Error('El color principal debe enviarse como texto');
  }

  const trimmed = value.trim();
  if (!/^#([0-9a-fA-F]{6})$/.test(trimmed)) {
    throw new Error('El color principal debe ser un HEX valido de 6 caracteres');
  }

  return trimmed.toLowerCase();
};

export const sanitizeTextoBreve = (value, label, maxLength, fallback) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return fallback ?? null;

  if (typeof value !== 'string') {
    throw new Error(`El ${label} debe enviarse como texto`);
  }

  const trimmed = value.trim();
  if (!trimmed) return fallback ?? null;
  if (trimmed.length > maxLength) {
    throw new Error(`El ${label} no puede superar ${maxLength} caracteres`);
  }

  return trimmed;
};

export const sanitizePlanComercial = (value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return 'CUSTOM';

  if (typeof value !== 'string') {
    throw new Error('El plan comercial debe enviarse como texto');
  }

  const normalized = value.trim().toUpperCase();
  if (!['CUSTOM', 'BASE', 'CLINICA', 'INSTITUCIONAL'].includes(normalized)) {
    throw new Error('El plan comercial indicado no es valido');
  }

  return normalized;
};

export const sanitizeNonNegativeNumber = (value, label) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return 0;

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`El ${label} debe ser un numero igual o mayor a 0`);
  }

  return parsed;
};

export const sanitizeDateValue = (value, label) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`La ${label} no es valida`);
  }

  return parsed;
};

export const sanitizeBoolean = (value) => {
  if (value === undefined) return undefined;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  if (typeof value === 'number') {
    if (value === 1) return true;
    if (value === 0) return false;
  }
  throw new Error('El valor de modulo debe ser booleano');
};

export const sanitizeModuleConfig = (data = {}) => ({
  moduloPacientes: sanitizeBoolean(data.moduloPacientes),
  moduloFacturacion: sanitizeBoolean(data.moduloFacturacion),
  moduloGastos: sanitizeBoolean(data.moduloGastos),
  moduloAuditoria: sanitizeBoolean(data.moduloAuditoria),
  moduloBranding: sanitizeBoolean(data.moduloBranding),
  moduloReportes: sanitizeBoolean(data.moduloReportes),
  moduloAgenda: sanitizeBoolean(data.moduloAgenda),
  moduloCaja: sanitizeBoolean(data.moduloCaja)
});

export const sanitizePricingConfig = (data = {}) => ({
  planComercial: sanitizePlanComercial(data.planComercial),
  abonoBaseMensual: sanitizeNonNegativeNumber(data.abonoBaseMensual, 'abono base mensual'),
  precioModuloPacientes: sanitizeNonNegativeNumber(data.precioModuloPacientes, 'precio del modulo pacientes'),
  precioModuloFacturacion: sanitizeNonNegativeNumber(data.precioModuloFacturacion, 'precio del modulo facturacion'),
  precioModuloGastos: sanitizeNonNegativeNumber(data.precioModuloGastos, 'precio del modulo gastos'),
  precioModuloAuditoria: sanitizeNonNegativeNumber(data.precioModuloAuditoria, 'precio del modulo auditoria'),
  precioModuloBranding: sanitizeNonNegativeNumber(data.precioModuloBranding, 'precio del modulo branding'),
  precioModuloReportes: sanitizeNonNegativeNumber(data.precioModuloReportes, 'precio del modulo reportes'),
  precioModuloAgenda: sanitizeNonNegativeNumber(data.precioModuloAgenda, 'precio del modulo agenda'),
  precioModuloCaja: sanitizeNonNegativeNumber(data.precioModuloCaja, 'precio del modulo caja'),
  ultimoMontoCobrado: data.ultimoMontoCobrado === undefined
    ? undefined
    : data.ultimoMontoCobrado === null || data.ultimoMontoCobrado === ''
      ? null
      : sanitizeNonNegativeNumber(data.ultimoMontoCobrado, 'ultimo monto cobrado'),
  ultimoPagoAbono: sanitizeDateValue(data.ultimoPagoAbono, 'fecha del ultimo pago'),
  proximoVencimientoAbono: sanitizeDateValue(data.proximoVencimientoAbono, 'fecha del proximo vencimiento'),
  observacionesComerciales: sanitizeTextoBreve(data.observacionesComerciales, 'observaciones comerciales', 500, null)
});

export const sanitizeMoraConfig = (data = {}) => ({
  suspensionAutomaticaMora: data.suspensionAutomaticaMora === undefined
    ? undefined
    : sanitizeBoolean(data.suspensionAutomaticaMora),
  diasGraciaMora: data.diasGraciaMora === undefined
    ? undefined
    : Math.max(0, Math.trunc(sanitizeNonNegativeNumber(data.diasGraciaMora, 'dias de gracia')))
});

export const sanitizeDatosInstitucionales = (data = {}) => ({
  razonSocial: sanitizeTextoBreve(data.razonSocial, 'razon social', 120, null),
  cuit: sanitizeTextoBreve(data.cuit, 'CUIT', 20, null),
  email: sanitizeTextoBreve(data.email, 'email institucional', 120, null),
  telefono: sanitizeTextoBreve(data.telefono, 'telefono institucional', 40, null),
  direccion: sanitizeTextoBreve(data.direccion, 'direccion institucional', 180, null),
  pieReportes: sanitizeTextoBreve(data.pieReportes, 'pie de reportes', 240, null),
  condicionesTexto: sanitizeTextoBreve(data.condicionesTexto, 'texto institucional', 500, null)
});

export const isValidationError = (message = '') => (
  message.includes('logo')
  || message.includes('favicon')
  || message.includes('portada del login')
  || message.includes('nombre de la app')
  || message.includes('color principal')
  || message.includes('titulo')
  || message.includes('subtitulo')
  || message.includes('contrasena')
  || message.includes('email del admin inicial')
  || message.includes('razon social')
  || message.includes('CUIT')
  || message.includes('institucional')
  || message.includes('modulo')
  || message.includes('abono')
  || message.includes('precio')
  || message.includes('plan comercial')
  || message.includes('vencimiento')
  || message.includes('monto cobrado')
  || message.includes('observaciones comerciales')
  || message.includes('dias de gracia')
);

export const empresaWhereByAccess = (user, where = {}) => (
  user?.role === 'SUPERADMIN'
    ? where
    : {
        ...where,
        id: user?.empresaId
      }
);

export const empresaInclude = {
  _count: {
    select: {
      users: true,
      pacientes: true
    }
  },
  cobrosEmpresa: {
    take: 12,
    orderBy: { fechaPago: 'desc' },
    include: {
      createdBy: {
        select: {
          id: true,
          nombre: true,
          apellido: true,
          email: true
        }
      }
    }
  }
};

export const addOneMonth = (date) => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + 1);
  return next;
};

export const enrichEmpresa = (empresa) => {
  const modulos = getModulePricing(empresa);
  const totalModulos = modulos.reduce((total, modulo) => total + (modulo.enabled ? modulo.price : 0), 0);
  const totalMensual = getTotalMensualEmpresa(empresa);

  return {
    ...empresa,
    resumenComercial: {
      estadoCobro: getEstadoCobro(empresa),
      estadoServicio: getEstadoServicio(empresa),
      totalMensual,
      totalModulos,
      modulos
    }
  };
};
