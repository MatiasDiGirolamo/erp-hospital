// Formatear fecha
export const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

// Formatear fecha y hora
export const formatDateTime = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Formatear moneda
export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) return '$0';
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0
  }).format(amount);
};

// Formatear DNI
export const formatDNI = (dni) => {
  if (!dni) return '-';
  return dni.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

// Calcular edad
export const calculateAge = (birthDate) => {
  if (!birthDate) return '-';
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  return age;
};

// Obtener badge variant segun estado de paciente
export const getPacienteEstadoBadge = (estado) => {
  const variants = {
    ACTIVO: 'success',
    ALTA_MEDICA: 'info',
    ABANDONO: 'warning',
    DERIVADO: 'default',
    SUSPENDIDO: 'danger'
  };
  return variants[estado] || 'default';
};

// Obtener badge variant segun estado de pago
export const getEstadoPagoBadge = (estado) => {
  const variants = {
    AL_DIA: 'success',
    POR_VENCER: 'warning',
    VENCIDO: 'danger',
    PENDIENTE: 'default'
  };
  return variants[estado] || 'default';
};

export const getTipoIngresoBadge = (tipoIngreso) => {
  const variants = {
    PRIVADO: 'info',
    OBRA_SOCIAL: 'purple'
  };
  return variants[tipoIngreso] || 'default';
};

export const getEstadoFacturaBadge = (estado) => {
  const variants = {
    PENDIENTE: 'default',
    EMITIDA: 'info',
    PAGADA: 'success',
    VENCIDA: 'danger',
    ANULADA: 'warning'
  };
  return variants[estado] || 'default';
};

// Traducir estado de paciente
export const translateEstadoPaciente = (estado) => {
  const traducciones = {
    ACTIVO: 'Activo',
    ALTA_MEDICA: 'Alta Medica',
    ABANDONO: 'Abandono',
    DERIVADO: 'Derivado',
    SUSPENDIDO: 'Suspendido'
  };
  return traducciones[estado] || estado;
};

// Traducir estado de pago
export const translateEstadoPago = (estado) => {
  const traducciones = {
    AL_DIA: 'Al Dia',
    POR_VENCER: 'Por Vencer',
    VENCIDO: 'Vencido',
    PENDIENTE: 'Pendiente'
  };
  return traducciones[estado] || estado;
};

export const translateTipoIngreso = (tipoIngreso) => {
  const traducciones = {
    PRIVADO: 'Privado',
    OBRA_SOCIAL: 'Obra Social'
  };
  return traducciones[tipoIngreso] || tipoIngreso;
};

export const translateModuloInstitucional = (modulo) => {
  const traducciones = {
    INTERNACION_HOSPITAL_DIA: 'Internacion / Hospital de Dia',
    REINSERCION_SOCIAL: 'Reinsercion Social',
    AMBULATORIO: 'Ambulatorio'
  };
  return traducciones[modulo] || modulo;
};

export const translateEstadoFactura = (estado) => {
  const traducciones = {
    PENDIENTE: 'Pendiente',
    EMITIDA: 'Emitida',
    PAGADA: 'Pagada',
    VENCIDA: 'Vencida',
    ANULADA: 'Anulada'
  };
  return traducciones[estado] || estado;
};

// Traducir duracion de plan
export const translateDuracion = (duracion) => {
  const traducciones = {
    MENSUAL: '1 Mes',
    TRES_MESES: '3 Meses',
    SEIS_MESES: '6 Meses'
  };
  return traducciones[duracion] || duracion;
};

// Traducir tipo de plan
export const translateTipoPlan = (tipo) => {
  const traducciones = {
    PARTICULAR: 'Particular',
    OBRA_SOCIAL: 'Obra Social'
  };
  return traducciones[tipo] || tipo;
};

// Traducir modalidad de pago
export const translateModalidadPago = (modalidad) => {
  const traducciones = {
    EFECTIVO: 'Efectivo',
    TRANSFERENCIA: 'Transferencia',
    TARJETA_DEBITO: 'Tarjeta de Debito',
    TARJETA_CREDITO: 'Tarjeta de Credito',
    OBRA_SOCIAL: 'Obra Social'
  };
  return traducciones[modalidad] || modalidad;
};

// Traducir categoria de gasto
export const translateCategoria = (categoria) => {
  const traducciones = {
    SUELDOS: 'Sueldos',
    SERVICIOS: 'Servicios',
    INSUMOS_MEDICOS: 'Insumos Medicos',
    ALIMENTOS: 'Alimentos',
    MANTENIMIENTO: 'Mantenimiento',
    EQUIPAMIENTO: 'Equipamiento',
    IMPUESTOS: 'Impuestos',
    SEGUROS: 'Seguros',
    MARKETING: 'Marketing',
    CAPACITACION: 'Capacitacion',
    OTROS: 'Otros'
  };
  return traducciones[categoria] || categoria;
};

export const getEstadoTurnoBadge = (estado) => {
  const variants = {
    PENDIENTE: 'default',
    CONFIRMADO: 'info',
    CANCELADO: 'danger',
    ATENDIDO: 'success',
    AUSENTE: 'warning'
  };
  return variants[estado] || 'default';
};

export const translateEstadoTurno = (estado) => {
  const traducciones = {
    PENDIENTE: 'Pendiente',
    CONFIRMADO: 'Confirmado',
    CANCELADO: 'Cancelado',
    ATENDIDO: 'Atendido',
    AUSENTE: 'Ausente'
  };
  return traducciones[estado] || estado;
};

export const translateTipoMovimientoCaja = (tipo) => {
  const traducciones = {
    INGRESO: 'Ingreso',
    EGRESO: 'Egreso',
    AJUSTE: 'Ajuste'
  };
  return traducciones[tipo] || tipo;
};

export const translateMetodoMovimientoCaja = (metodo) => {
  const traducciones = {
    EFECTIVO: 'Efectivo',
    TRANSFERENCIA: 'Transferencia',
    TARJETA: 'Tarjeta',
    OTRO: 'Otro'
  };
  return traducciones[metodo] || metodo;
};

export const translatePlanComercial = (plan) => {
  const traducciones = {
    CUSTOM: 'Personalizado',
    BASE: 'Base',
    CLINICA: 'Clinica',
    INSTITUCIONAL: 'Institucional'
  };
  return traducciones[plan] || plan;
};

export const getEstadoServicioBadge = (estado) => {
  const variants = {
    OPERATIVA: 'success',
    MORA: 'warning',
    SUSPENDIDA_MORA: 'danger',
    PENDIENTE_CONFIGURACION: 'default',
    INACTIVA: 'default'
  };
  return variants[estado] || 'default';
};

export const translateEstadoServicio = (estado) => {
  const traducciones = {
    OPERATIVA: 'Operativa',
    MORA: 'En mora',
    SUSPENDIDA_MORA: 'Suspendida por mora',
    PENDIENTE_CONFIGURACION: 'Pendiente de configuracion',
    INACTIVA: 'Inactiva'
  };
  return traducciones[estado] || estado;
};
