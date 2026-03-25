import { ensureEmpresaAccess } from '../utils/tenant.js';

export const toDateOrNull = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const toFloatOrNull = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

export const toBoolean = (value, fallback = false) => {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return fallback;
};

export const sumarMeses = (fechaBase, meses) => {
  const fecha = new Date(fechaBase);
  fecha.setMonth(fecha.getMonth() + meses);
  return fecha;
};

export const calcularProximaActualizacionIndec = ({
  activa,
  ultimaActualizacion,
  proximaActualizacion,
  fechaReferencia
}) => {
  if (!activa) return null;

  const proximaManual = toDateOrNull(proximaActualizacion);
  if (proximaManual) return proximaManual;

  const ultima = toDateOrNull(ultimaActualizacion) || fechaReferencia;
  return sumarMeses(ultima, 4);
};

export const includePacienteDetalle = {
  empresa: {
    select: {
      id: true,
      nombre: true,
      slug: true
    }
  },
  doctor: {
    select: {
      id: true,
      nombre: true,
      apellido: true,
      especialidad: true,
      telefono: true
    }
  },
  obrasSociales: {
    include: {
      obraSocial: true
    }
  },
  historiasClinicas: {
    include: {
      doctor: {
        select: {
          nombre: true,
          apellido: true
        }
      },
      adjuntos: {
        orderBy: { createdAt: 'asc' }
      }
    },
    orderBy: { fecha: 'desc' }
  },
  planes: {
    orderBy: { fechaInicio: 'desc' }
  },
  pagos: {
    orderBy: { fecha: 'desc' },
    take: 10
  },
  facturas: {
    orderBy: { periodoInicio: 'desc' }
  }
};

export const prepararObrasSociales = (obrasSociales) => {
  if (!Array.isArray(obrasSociales)) return undefined;

  return obrasSociales
    .filter((os) => os?.obraSocialId && os?.numeroAfiliado)
    .map((os) => ({
      obraSocialId: os.obraSocialId,
      numeroAfiliado: os.numeroAfiliado,
      planCobertura: os.planCobertura || null
    }));
};

export const validarIngresoPaciente = ({ tipoIngreso, montoIngreso, fechaVencimientoIngreso, obrasSociales }) => {
  if (tipoIngreso === 'PRIVADO') {
    if (montoIngreso === null || montoIngreso === undefined) {
      return 'Para pacientes privados debes cargar monto de ingreso';
    }

    if (!fechaVencimientoIngreso) {
      return 'Para pacientes privados debes cargar fecha de vencimiento';
    }
  }

  if (tipoIngreso === 'OBRA_SOCIAL' && (!obrasSociales || obrasSociales.length === 0)) {
    return 'Para ingreso por obra social debes asignar al menos una obra social';
  }

  return null;
};

export const construirDatosPaciente = ({ body, fechaReferencia, isUpdate = false }) => {
  const tipoIngreso = body.tipoIngreso ?? (isUpdate ? undefined : 'PRIVADO');
  const shouldSetIndec = !isUpdate || body.actualizacionIndecActiva !== undefined;
  const actualizacionIndecActiva = shouldSetIndec
    ? toBoolean(body.actualizacionIndecActiva, tipoIngreso === 'PRIVADO' && !isUpdate)
    : undefined;

  const montoIngreso = toFloatOrNull(body.montoIngreso);
  const fechaVencimientoIngreso = toDateOrNull(body.fechaVencimientoIngreso);

  const payload = {
    nombre: body.nombre,
    apellido: body.apellido,
    dni: body.dni,
    tipoIngreso,
    moduloInstitucional: body.moduloInstitucional,
    equipoAsignado: body.equipoAsignado,
    fechaNacimiento: body.fechaNacimiento ? new Date(body.fechaNacimiento) : isUpdate ? undefined : null,
    telefono: body.telefono,
    email: body.email,
    direccion: body.direccion,
    contactoEmergencia: body.contactoEmergencia,
    telefonoEmergencia: body.telefonoEmergencia,
    contratoAdmisionFirmado: body.contratoAdmisionFirmado !== undefined
      ? toBoolean(body.contratoAdmisionFirmado)
      : isUpdate
        ? undefined
        : false,
    consentimientoInformadoFirmado: body.consentimientoInformadoFirmado !== undefined
      ? toBoolean(body.consentimientoInformadoFirmado)
      : isUpdate
        ? undefined
        : false,
    cesionDerechosFirmada: body.cesionDerechosFirmada !== undefined
      ? toBoolean(body.cesionDerechosFirmada)
      : isUpdate
        ? undefined
        : false,
    hojaMedicacionCompleta: body.hojaMedicacionCompleta !== undefined
      ? toBoolean(body.hojaMedicacionCompleta)
      : isUpdate
        ? undefined
        : false,
    fichaMedicaCompleta: body.fichaMedicaCompleta !== undefined
      ? toBoolean(body.fichaMedicaCompleta)
      : isUpdate
        ? undefined
        : false,
    montoIngreso: !isUpdate || body.montoIngreso !== undefined ? montoIngreso : undefined,
    fechaVencimientoIngreso: !isUpdate || body.fechaVencimientoIngreso !== undefined
      ? fechaVencimientoIngreso
      : undefined,
    actualizacionIndecActiva,
    ultimaActualizacionIndec: body.ultimaActualizacionIndec
      ? new Date(body.ultimaActualizacionIndec)
      : isUpdate
        ? undefined
        : actualizacionIndecActiva
          ? fechaReferencia
          : null,
    proximaActualizacionIndec: !isUpdate || body.proximaActualizacionIndec !== undefined || body.actualizacionIndecActiva !== undefined
      ? calcularProximaActualizacionIndec({
          activa: actualizacionIndecActiva,
          ultimaActualizacion: body.ultimaActualizacionIndec,
          proximaActualizacion: body.proximaActualizacionIndec,
          fechaReferencia
        })
      : undefined,
    razonSocialFacturacion: body.razonSocialFacturacion,
    cuitFacturacion: body.cuitFacturacion,
    domicilioFacturacion: body.domicilioFacturacion,
    condicionIvaFacturacion: body.condicionIvaFacturacion,
    doctorId: body.doctorId,
    estado: body.estado,
    observaciones: body.observaciones
  };

  if (isUpdate) {
    Object.keys(payload).forEach((key) => {
      if (payload[key] === undefined) delete payload[key];
    });
  }

  if (tipoIngreso === 'OBRA_SOCIAL') {
    payload.montoIngreso = null;
    payload.fechaVencimientoIngreso = null;
  }

  return payload;
};

export const validarAccesoPaciente = (user, paciente) => {
  if (!ensureEmpresaAccess({ user }, paciente.empresaId)) return false;
  if (user.role === 'DOCTOR' && paciente.doctorId !== user.id) return false;
  return true;
};
