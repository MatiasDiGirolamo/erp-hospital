import prisma from '../config/database.js';

const buildMetadataJson = (metadata) => (metadata ? JSON.stringify(metadata) : '');

const isAlertEquivalent = (existingAlert, definition) => {
  if (!existingAlert) return false;

  return existingAlert.severidad === definition.severidad
    && existingAlert.titulo === definition.titulo
    && existingAlert.descripcion === definition.descripcion
    && buildMetadataJson(existingAlert.metadata) === buildMetadataJson(definition.metadata);
};

const buildPrivatePatientWhere = (extra = {}) => ({
  tipoIngreso: 'PRIVADO',
  actualizacionIndecActiva: true,
  estado: 'ACTIVO',
  ...extra
});

export const actualizarFacturasVencidas = async () => {
  const now = new Date();

  const result = await prisma.factura.updateMany({
    where: {
      estado: { in: ['PENDIENTE', 'EMITIDA'] },
      fechaVencimiento: { lt: now }
    },
    data: {
      estado: 'VENCIDA'
    }
  });

  return result.count;
};

export const generarAlertasOperativas = async () => {
  const now = new Date();
  const indecWarningDate = new Date(now);
  indecWarningDate.setDate(indecWarningDate.getDate() + 15);

  const [pacientesSinDoctor, pacientesDocumentacionIncompleta, facturasVencidas, indecPendiente] = await Promise.all([
    prisma.paciente.findMany({
      where: {
        estado: 'ACTIVO',
        doctorId: null
      },
      select: {
        id: true,
        empresaId: true,
        nombre: true,
        apellido: true,
        moduloInstitucional: true
      }
    }),
    prisma.paciente.findMany({
      where: {
        estado: 'ACTIVO',
        OR: [
          { contratoAdmisionFirmado: false },
          { consentimientoInformadoFirmado: false },
          { cesionDerechosFirmada: false },
          { hojaMedicacionCompleta: false },
          { fichaMedicaCompleta: false }
        ]
      },
      select: {
        id: true,
        empresaId: true,
        nombre: true,
        apellido: true,
        contratoAdmisionFirmado: true,
        consentimientoInformadoFirmado: true,
        cesionDerechosFirmada: true,
        hojaMedicacionCompleta: true,
        fichaMedicaCompleta: true
      }
    }),
    prisma.factura.findMany({
      where: {
        estado: 'VENCIDA'
      },
      select: {
        id: true,
        empresaId: true,
        monto: true,
        fechaVencimiento: true,
        paciente: {
          select: {
            id: true,
            nombre: true,
            apellido: true
          }
        }
      }
    }),
    prisma.paciente.findMany({
      where: buildPrivatePatientWhere({
        proximaActualizacionIndec: {
          lte: indecWarningDate
        }
      }),
      select: {
        id: true,
        empresaId: true,
        nombre: true,
        apellido: true,
        proximaActualizacionIndec: true,
        montoIngreso: true
      }
    })
  ]);

  const definitions = [
    ...pacientesSinDoctor.map((paciente) => ({
      empresaId: paciente.empresaId,
      pacienteId: paciente.id,
      facturaId: null,
      tipo: 'PACIENTE_SIN_DOCTOR',
      severidad: 'WARNING',
      titulo: 'Paciente sin doctor asignado',
      descripcion: `${paciente.nombre} ${paciente.apellido} sigue activo sin profesional asignado.`,
      metadata: {
        moduloInstitucional: paciente.moduloInstitucional
      }
    })),
    ...pacientesDocumentacionIncompleta.map((paciente) => {
      const faltantes = [];
      if (!paciente.contratoAdmisionFirmado) faltantes.push('Contrato');
      if (!paciente.consentimientoInformadoFirmado) faltantes.push('Consentimiento');
      if (!paciente.cesionDerechosFirmada) faltantes.push('Cesion');
      if (!paciente.hojaMedicacionCompleta) faltantes.push('Hoja de medicacion');
      if (!paciente.fichaMedicaCompleta) faltantes.push('Ficha medica');

      return {
        empresaId: paciente.empresaId,
        pacienteId: paciente.id,
        facturaId: null,
        tipo: 'DOCUMENTACION_INCOMPLETA',
        severidad: faltantes.length >= 3 ? 'CRITICAL' : 'WARNING',
        titulo: 'Documentacion pendiente',
        descripcion: `${paciente.nombre} ${paciente.apellido} tiene documentacion incompleta: ${faltantes.join(', ')}.`,
        metadata: { faltantes }
      };
    }),
    ...facturasVencidas.map((factura) => ({
      empresaId: factura.empresaId,
      pacienteId: factura.paciente.id,
      facturaId: factura.id,
      tipo: 'FACTURA_VENCIDA',
      severidad: 'CRITICAL',
      titulo: 'Factura vencida',
      descripcion: `${factura.paciente.nombre} ${factura.paciente.apellido} tiene una factura vencida por ${Number(factura.monto || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 })}.`,
      metadata: {
        fechaVencimiento: factura.fechaVencimiento
      }
    })),
    ...indecPendiente.map((paciente) => ({
      empresaId: paciente.empresaId,
      pacienteId: paciente.id,
      facturaId: null,
      tipo: 'INDEC_PENDIENTE',
      severidad: paciente.proximaActualizacionIndec && paciente.proximaActualizacionIndec < now ? 'CRITICAL' : 'INFO',
      titulo: 'Actualizacion INDEC pendiente',
      descripcion: `${paciente.nombre} ${paciente.apellido} requiere revision de monto por actualizacion INDEC.`,
      metadata: {
        proximaActualizacionIndec: paciente.proximaActualizacionIndec,
        montoIngreso: paciente.montoIngreso
      }
    }))
  ];

  const existingAlerts = await prisma.alertaOperativa.findMany({
    where: {
      resuelta: false
    }
  });

  const existingMap = new Map();
  for (const alert of existingAlerts) {
    const key = `${alert.tipo}:${alert.pacienteId || '-'}:${alert.facturaId || '-'}:${alert.empresaId}`;
    existingMap.set(key, alert);
  }

  const activeKeys = new Set();
  let created = 0;
  let updated = 0;
  let resolved = 0;

  for (const definition of definitions) {
    const key = `${definition.tipo}:${definition.pacienteId || '-'}:${definition.facturaId || '-'}:${definition.empresaId}`;
    activeKeys.add(key);
    const existing = existingMap.get(key);

    if (!existing) {
      await prisma.alertaOperativa.create({ data: definition });
      created += 1;
      continue;
    }

    if (!isAlertEquivalent(existing, definition)) {
      await prisma.alertaOperativa.update({
        where: { id: existing.id },
        data: {
          severidad: definition.severidad,
          titulo: definition.titulo,
          descripcion: definition.descripcion,
          metadata: definition.metadata,
          resuelta: false,
          resueltaAt: null
        }
      });
      updated += 1;
    }
  }

  for (const alert of existingAlerts) {
    const key = `${alert.tipo}:${alert.pacienteId || '-'}:${alert.facturaId || '-'}:${alert.empresaId}`;
    if (activeKeys.has(key)) continue;

    await prisma.alertaOperativa.update({
      where: { id: alert.id },
      data: {
        resuelta: true,
        resueltaAt: now
      }
    });
    resolved += 1;
  }

  return {
    totalActivas: definitions.length,
    created,
    updated,
    resolved
  };
};

export const obtenerAlertasOperativas = async ({ empresaId, role, userId, take = 8 }) => {
  const where = {
    resuelta: false
  };

  if (empresaId) {
    where.empresaId = empresaId;
  }

  if (role === 'DOCTOR') {
    where.paciente = {
      doctorId: userId
    };
  }

  const [alertas, resumen, total] = await Promise.all([
    prisma.alertaOperativa.findMany({
      where,
      include: {
        paciente: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            doctorId: true
          }
        },
        factura: {
          select: {
            id: true,
            monto: true,
            fechaVencimiento: true,
            estado: true
          }
        }
      },
      orderBy: [
        { severidad: 'desc' },
        { createdAt: 'desc' }
      ],
      take
    }),
    prisma.alertaOperativa.groupBy({
      by: ['severidad'],
      where,
      _count: true
    }),
    prisma.alertaOperativa.count({ where })
  ]);

  return {
    alertas,
    resumen: {
      total,
      critical: resumen.find((item) => item.severidad === 'CRITICAL')?._count || 0,
      warning: resumen.find((item) => item.severidad === 'WARNING')?._count || 0,
      info: resumen.find((item) => item.severidad === 'INFO')?._count || 0
    }
  };
};

export const resolverAlertaOperativa = async ({ id, empresaId }) => {
  const alerta = await prisma.alertaOperativa.findFirst({
    where: {
      id,
      empresaId
    }
  });

  if (!alerta) {
    return null;
  }

  return prisma.alertaOperativa.update({
    where: { id },
    data: {
      resuelta: true,
      resueltaAt: new Date()
    }
  });
};

