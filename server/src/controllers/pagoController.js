import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import { buildEmpresaData, ensureEmpresaAccess, withEmpresaScope } from '../utils/tenant.js';

const canAccessPago = (req, paciente) => {
  if (!ensureEmpresaAccess(req, paciente.empresaId)) return false;
  if (req.user.role === 'DOCTOR' && paciente.doctorId !== req.user.id) return false;
  return true;
};

export const getAllPagos = async (req, res) => {
  try {
    const { pacienteId, planId, metodoPago, fechaDesde, fechaHasta } = req.query;

    const where = withEmpresaScope(req, {});
    if (pacienteId) where.pacienteId = pacienteId;
    if (planId) where.planId = planId;
    if (metodoPago) where.metodoPago = metodoPago;

    if (fechaDesde || fechaHasta) {
      where.fecha = {};
      if (fechaDesde) where.fecha.gte = new Date(fechaDesde);
      if (fechaHasta) where.fecha.lte = new Date(fechaHasta);
    }

    if (req.user.role === 'DOCTOR') {
      where.paciente = { doctorId: req.user.id };
    }

    const pagos = await prisma.pago.findMany({
      where,
      include: {
        paciente: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            dni: true
          }
        },
        plan: {
          select: {
            tipo: true,
            duracion: true,
            monto: true
          }
        }
      },
      orderBy: { fecha: 'desc' }
    });

    res.json(pagos);
  } catch (error) {
    console.error('Error al obtener pagos:', error);
    res.status(500).json({ error: 'Error al obtener pagos' });
  }
};

export const getPagoById = async (req, res) => {
  try {
    const { id } = req.params;

    const pago = await prisma.pago.findFirst({
      where: withEmpresaScope(req, { id }),
      include: {
        paciente: {
          include: {
            doctor: {
              select: {
                nombre: true,
                apellido: true
              }
            }
          }
        },
        plan: true
      }
    });

    if (!pago) {
      return res.status(404).json({ error: 'Pago no encontrado' });
    }

    if (!canAccessPago(req, pago.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este pago' });
    }

    res.json(pago);
  } catch (error) {
    console.error('Error al obtener pago:', error);
    res.status(500).json({ error: 'Error al obtener pago' });
  }
};

export const createPago = async (req, res) => {
  try {
    const {
      pacienteId,
      planId,
      monto,
      fecha,
      metodoPago,
      comprobante,
      observaciones
    } = req.body;

    const plan = await prisma.plan.findFirst({
      where: withEmpresaScope(req, { id: planId }),
      include: {
        paciente: true
      }
    });

    if (!plan) {
      return res.status(404).json({ error: 'Plan no encontrado' });
    }

    if (plan.pacienteId !== pacienteId) {
      return res.status(400).json({ error: 'El plan no pertenece a este paciente' });
    }

    if (!canAccessPago(req, plan.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este pago' });
    }

    const pago = await prisma.pago.create({
      data: {
        ...buildEmpresaData(req),
        pacienteId,
        planId,
        monto,
        fecha: fecha ? new Date(fecha) : new Date(),
        metodoPago,
        comprobante,
        observaciones
      },
      include: {
        paciente: {
          select: {
            nombre: true,
            apellido: true,
            dni: true
          }
        },
        plan: {
          select: {
            tipo: true,
            duracion: true
          }
        }
      }
    });

    await prisma.plan.update({
      where: { id: planId },
      data: { estadoPago: 'AL_DIA' }
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'PAGO',
      recursoId: pago.id,
      descripcion: `Se registro un pago para el paciente ${pacienteId}`,
      metadata: {
        pacienteId,
        planId,
        monto: pago.monto,
        metodoPago: pago.metodoPago
      }
    });

    res.status(201).json({
      message: 'Pago registrado exitosamente',
      pago
    });
  } catch (error) {
    console.error('Error al crear pago:', error);
    res.status(500).json({ error: 'Error al registrar pago' });
  }
};

export const updatePago = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      monto,
      fecha,
      metodoPago,
      comprobante,
      observaciones
    } = req.body;

    const pagoActual = await prisma.pago.findFirst({
      where: withEmpresaScope(req, { id }),
      include: {
        paciente: {
          select: {
            empresaId: true,
            doctorId: true
          }
        }
      }
    });

    if (!pagoActual) {
      return res.status(404).json({ error: 'Pago no encontrado' });
    }

    if (!canAccessPago(req, pagoActual.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este pago' });
    }

    const pago = await prisma.pago.update({
      where: { id },
      data: {
        monto,
        fecha: fecha ? new Date(fecha) : undefined,
        metodoPago,
        comprobante,
        observaciones
      },
      include: {
        paciente: {
          select: {
            nombre: true,
            apellido: true
          }
        }
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'PAGO',
      recursoId: pago.id,
      descripcion: `Se actualizo el pago ${pago.id}`,
      metadata: {
        pacienteId: pagoActual.pacienteId,
        planId: pagoActual.planId,
        monto: pago.monto,
        metodoPago: pago.metodoPago
      }
    });

    res.json({
      message: 'Pago actualizado exitosamente',
      pago
    });
  } catch (error) {
    console.error('Error al actualizar pago:', error);
    res.status(500).json({ error: 'Error al actualizar pago' });
  }
};

export const deletePago = async (req, res) => {
  try {
    const { id } = req.params;

    const pagoActual = await prisma.pago.findFirst({
      where: withEmpresaScope(req, { id }),
      include: {
        paciente: {
          select: {
            empresaId: true,
            doctorId: true
          }
        }
      }
    });

    if (!pagoActual) {
      return res.status(404).json({ error: 'Pago no encontrado' });
    }

    if (!canAccessPago(req, pagoActual.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este pago' });
    }

    await prisma.pago.delete({
      where: { id }
    });

    await registrarAuditoria({
      req,
      accion: 'ELIMINAR',
      recurso: 'PAGO',
      recursoId: pagoActual.id,
      descripcion: `Se elimino el pago ${pagoActual.id}`,
      metadata: {
        pacienteId: pagoActual.pacienteId,
        planId: pagoActual.planId,
        monto: pagoActual.monto
      }
    });

    res.json({ message: 'Pago eliminado exitosamente' });
  } catch (error) {
    console.error('Error al eliminar pago:', error);
    res.status(500).json({ error: 'Error al eliminar pago' });
  }
};

export const getResumenPagos = async (req, res) => {
  try {
    const { mes, anio } = req.query;

    const where = withEmpresaScope(req, req.user.role === 'DOCTOR' ? {
      paciente: { doctorId: req.user.id }
    } : {});

    if (mes && anio) {
      const primerDia = new Date(anio, mes - 1, 1);
      const ultimoDia = new Date(anio, mes, 0);
      where.fecha = {
        gte: primerDia,
        lte: ultimoDia
      };
    }

    const [
      totalPagos,
      montoPagosEfectivo,
      montoPagosTransferencia,
      montoPagosTarjeta,
      pagosPorMetodo
    ] = await Promise.all([
      prisma.pago.aggregate({ where, _sum: { monto: true }, _count: true }),
      prisma.pago.aggregate({ where: { ...where, metodoPago: 'EFECTIVO' }, _sum: { monto: true } }),
      prisma.pago.aggregate({ where: { ...where, metodoPago: 'TRANSFERENCIA' }, _sum: { monto: true } }),
      prisma.pago.aggregate({ where: { ...where, metodoPago: { in: ['TARJETA_DEBITO', 'TARJETA_CREDITO'] } }, _sum: { monto: true } }),
      prisma.pago.groupBy({ by: ['metodoPago'], where, _sum: { monto: true }, _count: true })
    ]);

    res.json({
      totalPagos: totalPagos._count,
      montoTotal: totalPagos._sum.monto || 0,
      montoPorMetodo: {
        efectivo: montoPagosEfectivo._sum.monto || 0,
        transferencia: montoPagosTransferencia._sum.monto || 0,
        tarjeta: montoPagosTarjeta._sum.monto || 0
      },
      detalleMetodos: pagosPorMetodo
    });
  } catch (error) {
    console.error('Error al obtener resumen de pagos:', error);
    res.status(500).json({ error: 'Error al obtener resumen de pagos' });
  }
};
