import prisma from '../config/database.js';
import { withEmpresaScope } from '../utils/tenant.js';
import { generarAlertasOperativas, obtenerAlertasOperativas, resolverAlertaOperativa } from '../services/operationalAlertsService.js';
import { registrarAuditoria } from '../services/auditService.js';
import { getEstadoCobro, getEstadoServicio, getModulePricing, getTotalMensualEmpresa } from '../utils/billing.js';

const getMonthRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
};

const getPacienteWhere = (req) => withEmpresaScope(req, req.user.role === 'DOCTOR' ? { doctorId: req.user.id } : {});
const getPlanWhere = (req, extra = {}) => withEmpresaScope(
  req,
  req.user.role === 'DOCTOR'
    ? { ...extra, paciente: { doctorId: req.user.id } }
    : extra
);
const getPagoWhere = (req, extra = {}) => withEmpresaScope(
  req,
  req.user.role === 'DOCTOR'
    ? { ...extra, paciente: { doctorId: req.user.id } }
    : extra
);
const getFacturaWhere = (req, extra = {}) => withEmpresaScope(
  req,
  req.user.role === 'DOCTOR'
    ? { ...extra, paciente: { doctorId: req.user.id } }
    : extra
);
const getHistoriaWhere = (req, extra = {}) => withEmpresaScope(
  req,
  req.user.role === 'DOCTOR'
    ? { ...extra, paciente: { doctorId: req.user.id } }
    : extra
);

const getDashboardResumenSuperadmin = async () => {
  const empresas = await prisma.empresa.findMany({
    include: {
      _count: {
        select: {
          users: true,
          pacientes: true
        }
      },
      cobrosEmpresa: {
        take: 5,
        orderBy: { fechaPago: 'desc' },
        include: {
          createdBy: {
            select: {
              nombre: true,
              apellido: true
            }
          }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const enriched = empresas.map((empresa) => ({
    ...empresa,
    totalMensual: getTotalMensualEmpresa(empresa),
    estadoCobro: getEstadoCobro(empresa),
    estadoServicio: getEstadoServicio(empresa),
    resumenComercial: {
      estadoCobro: getEstadoCobro(empresa),
      estadoServicio: getEstadoServicio(empresa),
      totalMensual: getTotalMensualEmpresa(empresa),
      modulos: getModulePricing(empresa)
    }
  }));

  const empresasActivas = enriched.filter((empresa) => empresa.activa);
  const empresasVencidas = enriched.filter((empresa) => empresa.estadoCobro === 'VENCIDO');
  const empresasPorVencer = enriched.filter((empresa) => empresa.estadoCobro === 'POR_VENCER');
  const empresasSinConfigurar = enriched.filter((empresa) => empresa.estadoCobro === 'SIN_CONFIGURAR');

  return {
    totalEmpresas: enriched.length,
    empresasActivas: empresasActivas.length,
    empresasVencidas: empresasVencidas.length,
    empresasPorVencer: empresasPorVencer.length,
    empresasSinConfigurar: empresasSinConfigurar.length,
    empresasSuspendidas: enriched.filter((empresa) => empresa.estadoServicio === 'SUSPENDIDA_MORA').length,
    totalUsuarios: enriched.reduce((total, empresa) => total + (empresa._count?.users || 0), 0),
    totalPacientes: enriched.reduce((total, empresa) => total + (empresa._count?.pacientes || 0), 0),
    mrrEstimado: empresasActivas.reduce((total, empresa) => total + empresa.totalMensual, 0),
    deudaEstimada: empresasVencidas.reduce((total, empresa) => total + empresa.totalMensual, 0),
    empresasDetalle: enriched,
    cobrosRecientes: enriched
      .flatMap((empresa) => (empresa.cobrosEmpresa || []).map((cobro) => ({
        ...cobro,
        empresaId: empresa.id,
        empresaNombre: empresa.nombre
      })))
      .sort((a, b) => new Date(b.fechaPago) - new Date(a.fechaPago))
      .slice(0, 10),
    alertasCobranza: [
      ...empresasVencidas.map((empresa) => ({
        id: `vencido-${empresa.id}`,
        tipo: 'VENCIDO',
        titulo: `${empresa.nombre} tiene el abono vencido`,
        descripcion: empresa.proximoVencimientoAbono
          ? `El vencimiento fue el ${new Date(empresa.proximoVencimientoAbono).toISOString()}`
          : 'La empresa no tiene vencimiento configurado.',
        empresaId: empresa.id,
        empresaNombre: empresa.nombre,
        totalMensual: empresa.totalMensual
      })),
      ...empresasPorVencer.map((empresa) => ({
        id: `por-vencer-${empresa.id}`,
        tipo: 'POR_VENCER',
        titulo: `${empresa.nombre} vence pronto`,
        descripcion: empresa.proximoVencimientoAbono
          ? `El proximo vencimiento es el ${new Date(empresa.proximoVencimientoAbono).toISOString()}`
          : 'La empresa no tiene vencimiento configurado.',
        empresaId: empresa.id,
        empresaNombre: empresa.nombre,
        totalMensual: empresa.totalMensual
      })),
      ...empresasSinConfigurar.map((empresa) => ({
        id: `sin-configurar-${empresa.id}`,
        tipo: 'SIN_CONFIGURAR',
        titulo: `${empresa.nombre} sin configuracion comercial`,
        descripcion: 'Falta definir abono, modulos o vencimiento para esta empresa.',
        empresaId: empresa.id,
        empresaNombre: empresa.nombre,
        totalMensual: empresa.totalMensual
      }))
    ].slice(0, 10)
  };
};

export const getDashboardResumen = async (req, res) => {
  try {
    if (req.user.role === 'SUPERADMIN') {
      const resumenSaas = await getDashboardResumenSuperadmin();
      return res.json(resumenSaas);
    }

    await generarAlertasOperativas().catch((error) => {
      console.error('No se pudieron refrescar las alertas operativas:', error);
    });

    const pacienteWhere = getPacienteWhere(req);
    const { start, end } = getMonthRange();
    const now = new Date();
    const next7Days = new Date();
    next7Days.setDate(next7Days.getDate() + 7);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalPacientes,
      pacientesActivos,
      pacientesAlta,
      pacientesSinDoctor,
      documentacionIncompleta,
      pacientesPorModulo,
      pacientesPorTipoIngreso,
      ingresosMes,
      planesPorVencer,
      planesPorVencerDetalle,
      planesVencidos,
      facturasPendientes,
      facturasVencidas,
      historiasUltimos30Dias,
      ultimosPacientes,
      historiasRecientes,
      alertasOperativas
    ] = await Promise.all([
      prisma.paciente.count({ where: pacienteWhere }),
      prisma.paciente.count({ where: { ...pacienteWhere, estado: 'ACTIVO' } }),
      prisma.paciente.count({ where: { ...pacienteWhere, estado: 'ALTA_MEDICA' } }),
      req.user.role === 'DOCTOR'
        ? Promise.resolve(0)
        : prisma.paciente.count({ where: { ...pacienteWhere, doctorId: null } }),
      prisma.paciente.count({
        where: {
          ...pacienteWhere,
          OR: [
            { contratoAdmisionFirmado: false },
            { consentimientoInformadoFirmado: false },
            { cesionDerechosFirmada: false },
            { hojaMedicacionCompleta: false },
            { fichaMedicaCompleta: false }
          ]
        }
      }),
      prisma.paciente.groupBy({
        by: ['moduloInstitucional'],
        where: pacienteWhere,
        _count: true
      }),
      prisma.paciente.groupBy({
        by: ['tipoIngreso'],
        where: pacienteWhere,
        _count: true
      }),
      prisma.pago.aggregate({
        where: getPagoWhere(req, {
          fecha: {
            gte: start,
            lte: end
          }
        }),
        _sum: { monto: true },
        _count: true
      }),
      prisma.plan.count({
        where: getPlanWhere(req, {
          fechaVencimiento: {
            gte: now,
            lte: next7Days
          },
          estadoPago: { in: ['POR_VENCER', 'PENDIENTE'] }
        })
      }),
      prisma.plan.findMany({
        where: getPlanWhere(req, {
          fechaVencimiento: {
            gte: now,
            lte: next7Days
          },
          estadoPago: { in: ['POR_VENCER', 'PENDIENTE'] }
        }),
        take: 5,
        orderBy: { fechaVencimiento: 'asc' },
        include: {
          paciente: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              dni: true,
              doctor: {
                select: {
                  nombre: true,
                  apellido: true
                }
              }
            }
          }
        }
      }),
      prisma.plan.count({
        where: getPlanWhere(req, {
          estadoPago: 'VENCIDO'
        })
      }),
      prisma.factura.count({
        where: getFacturaWhere(req, {
          estado: { in: ['PENDIENTE', 'EMITIDA'] }
        })
      }),
      prisma.factura.count({
        where: getFacturaWhere(req, {
          estado: 'VENCIDA'
        })
      }),
      prisma.historiaClinica.count({
        where: getHistoriaWhere(req, {
          fecha: {
            gte: thirtyDaysAgo
          }
        })
      }),
      prisma.paciente.findMany({
        where: pacienteWhere,
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          doctor: {
            select: {
              nombre: true,
              apellido: true
            }
          }
        }
      }),
      prisma.historiaClinica.findMany({
        where: getHistoriaWhere(req),
        take: 5,
        orderBy: { fecha: 'desc' },
        include: {
          paciente: {
            select: {
              id: true,
              nombre: true,
              apellido: true
            }
          },
          doctor: {
            select: {
              nombre: true,
              apellido: true
            }
          }
        }
      }),
      obtenerAlertasOperativas({
        empresaId: req.user.empresaId,
        role: req.user.role,
        userId: req.user.id,
        take: 8
      })
    ]);

    const cobranzaPendiente = await prisma.factura.aggregate({
      where: getFacturaWhere(req, {
        estado: { in: ['PENDIENTE', 'EMITIDA', 'VENCIDA'] }
      }),
      _sum: { monto: true }
    });

    res.json({
      totalPacientes,
      pacientesActivos,
      pacientesAlta,
      pacientesSinDoctor,
      documentacionIncompleta,
      pacientesPorModulo,
      pacientesPorTipoIngreso,
      ingresosMes: {
        cantidadPagos: ingresosMes._count,
        montoTotal: ingresosMes._sum.monto || 0
      },
      planesPorVencer,
      planesPorVencerDetalle,
      planesVencidos,
      facturasPendientes,
      facturasVencidas,
      cobranzaPendiente: cobranzaPendiente._sum.monto || 0,
      historiasUltimos30Dias,
      ultimosPacientes,
      historiasRecientes,
      alertasOperativas: alertasOperativas.alertas,
      alertasResumen: alertasOperativas.resumen
    });
  } catch (error) {
    console.error('Error al obtener dashboard:', error);
    res.status(500).json({ error: 'Error al obtener dashboard' });
  }
};

export const resolverDashboardAlerta = async (req, res) => {
  try {
    const alerta = await resolverAlertaOperativa({
      id: req.params.id,
      empresaId: req.user.empresaId
    });

    if (!alerta) {
      return res.status(404).json({ error: 'Alerta no encontrada' });
    }

    await registrarAuditoria({
      req,
      accion: 'RESOLVER',
      recurso: 'ALERTA_OPERATIVA',
      recursoId: alerta.id,
      descripcion: `Se resolvio la alerta ${alerta.titulo}`,
      metadata: {
        tipo: alerta.tipo,
        severidad: alerta.severidad
      }
    });

    res.json({
      message: 'Alerta resuelta exitosamente'
    });
  } catch (error) {
    console.error('Error al resolver alerta:', error);
    res.status(500).json({ error: 'Error al resolver alerta' });
  }
};
