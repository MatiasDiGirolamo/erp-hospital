import prisma from '../config/database.js';
import { exportarGastosExcel } from '../services/excelService.js';
import { createInstitutionalSummaryPdf } from '../services/pdfService.js';
import { withEmpresaScope } from '../utils/tenant.js';
import { obtenerAlertasOperativas } from '../services/operationalAlertsService.js';

const buildDateRange = (fechaDesde, fechaHasta) => {
  if (!fechaDesde && !fechaHasta) return undefined;

  const where = {};
  if (fechaDesde) where.gte = new Date(fechaDesde);
  if (fechaHasta) {
    const end = new Date(fechaHasta);
    end.setHours(23, 59, 59, 999);
    where.lte = end;
  }
  return where;
};

export const exportarGastos = async (req, res) => {
  try {
    const { ids, fechaDesde, fechaHasta, categoria } = req.body;

    const where = withEmpresaScope(req, {});

    if (ids && ids.length > 0) {
      where.id = { in: ids };
    }

    const fechaRange = buildDateRange(fechaDesde, fechaHasta);
    if (fechaRange) {
      where.fecha = fechaRange;
    }

    if (categoria) {
      where.categoria = categoria;
    }

    const [gastos, empresa] = await Promise.all([
      prisma.gasto.findMany({
        where,
        orderBy: { fecha: 'desc' }
      }),
      req.user.empresaId
        ? prisma.empresa.findUnique({
            where: { id: req.user.empresaId },
            select: { nombre: true, slug: true }
          })
        : Promise.resolve(null)
    ]);

    if (gastos.length === 0) {
      return res.status(404).json({ error: 'No se encontraron gastos para exportar' });
    }

    const workbook = await exportarGastosExcel(gastos, empresa?.nombre);
    const prefijoEmpresa = empresa?.slug || 'plataforma';
    const fileName = `${prefijoEmpresa}_gastos_${new Date().toISOString().split('T')[0]}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Error al exportar gastos:', error);
    res.status(500).json({ error: 'Error al exportar gastos' });
  }
};

export const exportarResumenInstitucionalPdf = async (req, res) => {
  try {
    const fechaRange = buildDateRange(req.body?.fechaDesde, req.body?.fechaHasta);
    const pacienteWhere = withEmpresaScope(req, {});
    const planWhere = withEmpresaScope(req, {
      estadoPago: { in: ['PENDIENTE', 'POR_VENCER', 'VENCIDO'] }
    });
    const pagoWhere = withEmpresaScope(req, {});

    if (req.user.role === 'DOCTOR') {
      pacienteWhere.doctorId = req.user.id;
      planWhere.paciente = { doctorId: req.user.id };
      pagoWhere.paciente = { doctorId: req.user.id };
    }

    if (fechaRange) {
      pacienteWhere.createdAt = fechaRange;
      planWhere.fechaInicio = fechaRange;
      pagoWhere.fecha = fechaRange;
    }

    const [empresa, pacientesRecientes, planesPorVencer, pagos, pacientesActivos, totalPacientes, documentacionIncompleta, pacientesSinDoctor, facturasPendientes, facturasVencidas, alertasResult] = await Promise.all([
      prisma.empresa.findUnique({
        where: { id: req.user.empresaId },
        select: {
          nombre: true,
          slug: true,
          nombreAplicacion: true,
          razonSocial: true,
          cuit: true,
          direccion: true,
          telefono: true,
          email: true,
          pieReportes: true
        }
      }),
      prisma.paciente.findMany({
        where: pacienteWhere,
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          nombre: true,
          apellido: true,
          tipoIngreso: true,
          moduloInstitucional: true,
          createdAt: true
        }
      }),
      prisma.plan.findMany({
        where: {
          ...planWhere,
          fechaVencimiento: {
            gte: new Date(),
            lte: new Date(Date.now() + (7 * 24 * 60 * 60 * 1000))
          }
        },
        orderBy: { fechaVencimiento: 'asc' },
        take: 10,
        include: {
          paciente: {
            select: {
              nombre: true,
              apellido: true
            }
          }
        }
      }),
      prisma.pago.aggregate({
        where: pagoWhere,
        _sum: { monto: true },
        _count: true
      }),
      prisma.paciente.count({ where: { ...withEmpresaScope(req, {}), estado: 'ACTIVO', ...(req.user.role === 'DOCTOR' ? { doctorId: req.user.id } : {}) } }),
      prisma.paciente.count({ where: withEmpresaScope(req, req.user.role === 'DOCTOR' ? { doctorId: req.user.id } : {}) }),
      prisma.paciente.count({
        where: {
          ...withEmpresaScope(req, req.user.role === 'DOCTOR' ? { doctorId: req.user.id } : {}),
          OR: [
            { contratoAdmisionFirmado: false },
            { consentimientoInformadoFirmado: false },
            { cesionDerechosFirmada: false },
            { hojaMedicacionCompleta: false },
            { fichaMedicaCompleta: false }
          ]
        }
      }),
      req.user.role === 'DOCTOR'
        ? Promise.resolve(0)
        : prisma.paciente.count({ where: { ...withEmpresaScope(req, {}), doctorId: null, estado: 'ACTIVO' } }),
      prisma.factura.count({
        where: withEmpresaScope(req, {
          ...(req.user.role === 'DOCTOR' ? { paciente: { doctorId: req.user.id } } : {}),
          estado: { in: ['PENDIENTE', 'EMITIDA'] }
        })
      }),
      prisma.factura.count({
        where: withEmpresaScope(req, req.user.role === 'DOCTOR' ? { paciente: { doctorId: req.user.id }, estado: 'VENCIDA' } : { estado: 'VENCIDA' })
      }),
      obtenerAlertasOperativas({
        empresaId: req.user.empresaId,
        role: req.user.role,
        userId: req.user.id,
        take: 8
      })
    ]);

    const resumen = {
      totalPacientes,
      pacientesActivos,
      documentacionIncompleta,
      pacientesSinDoctor,
      facturasPendientes,
      facturasVencidas,
      planesPorVencer: planesPorVencer.length,
      ingresosMes: {
        cantidadPagos: pagos._count,
        montoTotal: pagos._sum.monto || 0
      }
    };

    const pdfDoc = createInstitutionalSummaryPdf({
      empresa,
      resumen,
      pacientes: pacientesRecientes,
      planesPorVencer,
      alertas: alertasResult.alertas
    });

    const prefix = empresa?.slug || 'empresa';
    const fileName = `${prefix}_resumen_institucional_${new Date().toISOString().split('T')[0]}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    pdfDoc.pipe(res);
    pdfDoc.end();
  } catch (error) {
    console.error('Error al exportar resumen institucional PDF:', error);
    res.status(500).json({ error: 'Error al exportar el resumen institucional' });
  }
};

