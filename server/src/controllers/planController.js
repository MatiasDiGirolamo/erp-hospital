import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import { calcularFechaVencimiento, canAccessPlan, determinarEstadoPago } from '../services/planService.js';
import { buildEmpresaData, withEmpresaScope } from '../utils/tenant.js';

export const getAllPlanes = async (req, res) => {
  try {
    const { pacienteId, estadoPago, tipo } = req.query;

    const where = withEmpresaScope(req, {});
    if (pacienteId) where.pacienteId = pacienteId;
    if (estadoPago) where.estadoPago = estadoPago;
    if (tipo) where.tipo = tipo;

    if (req.user.role === 'DOCTOR') {
      where.paciente = { doctorId: req.user.id };
    }

    const planes = await prisma.plan.findMany({
      where,
      include: {
        paciente: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            dni: true,
            doctorId: true,
            empresaId: true,
            doctor: {
              select: {
                nombre: true,
                apellido: true
              }
            }
          }
        },
        pagos: {
          orderBy: { fecha: 'desc' },
          take: 5
        }
      },
      orderBy: { fechaVencimiento: 'asc' }
    });

    res.json(planes);
  } catch (error) {
    console.error('Error al obtener planes:', error);
    res.status(500).json({ error: 'Error al obtener planes' });
  }
};

export const getPlanById = async (req, res) => {
  try {
    const { id } = req.params;

    const plan = await prisma.plan.findFirst({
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
        pagos: {
          orderBy: { fecha: 'desc' }
        }
      }
    });

    if (!plan) {
      return res.status(404).json({ error: 'Plan no encontrado' });
    }

    if (!canAccessPlan(req.user, plan.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este plan' });
    }

    res.json(plan);
  } catch (error) {
    console.error('Error al obtener plan:', error);
    res.status(500).json({ error: 'Error al obtener plan' });
  }
};

export const createPlan = async (req, res) => {
  try {
    const {
      pacienteId,
      tipo,
      duracion,
      monto,
      fechaInicio,
      modalidadPago,
      observaciones
    } = req.body;

    const paciente = await prisma.paciente.findFirst({
      where: withEmpresaScope(req, { id: pacienteId }),
      select: {
        id: true,
        empresaId: true,
        doctorId: true
      }
    });

    if (!paciente) {
      return res.status(404).json({ error: 'Paciente no encontrado' });
    }

    if (!canAccessPlan(req.user, paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este paciente' });
    }

    const inicio = fechaInicio ? new Date(fechaInicio) : new Date();
    const vencimiento = calcularFechaVencimiento(inicio, duracion);
    const estadoPago = determinarEstadoPago(vencimiento);

    const plan = await prisma.plan.create({
      data: {
        ...buildEmpresaData(req),
        pacienteId,
        tipo,
        duracion,
        monto,
        fechaInicio: inicio,
        fechaVencimiento: vencimiento,
        modalidadPago,
        estadoPago,
        observaciones
      },
      include: {
        paciente: {
          select: {
            nombre: true,
            apellido: true,
            dni: true
          }
        }
      }
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'PLAN',
      recursoId: plan.id,
      descripcion: `Se creo un plan para el paciente ${pacienteId}`,
      metadata: {
        pacienteId,
        monto: plan.monto,
        tipo: plan.tipo,
        duracion: plan.duracion
      }
    });

    res.status(201).json({
      message: 'Plan creado exitosamente',
      plan
    });
  } catch (error) {
    console.error('Error al crear plan:', error);
    res.status(500).json({ error: 'Error al crear plan' });
  }
};

export const updatePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      tipo,
      duracion,
      monto,
      fechaInicio,
      modalidadPago,
      estadoPago,
      observaciones
    } = req.body;

    const planActual = await prisma.plan.findFirst({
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

    if (!planActual) {
      return res.status(404).json({ error: 'Plan no encontrado' });
    }

    if (!canAccessPlan(req.user, planActual.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este plan' });
    }

    const updateData = {
      tipo,
      monto,
      modalidadPago,
      estadoPago,
      observaciones
    };

    if (duracion || fechaInicio) {
      const inicio = fechaInicio ? new Date(fechaInicio) : planActual.fechaInicio;
      const duracionFinal = duracion || planActual.duracion;
      updateData.duracion = duracionFinal;
      updateData.fechaInicio = inicio;
      updateData.fechaVencimiento = calcularFechaVencimiento(inicio, duracionFinal);
      updateData.estadoPago = determinarEstadoPago(updateData.fechaVencimiento);
    }

    const plan = await prisma.plan.update({
      where: { id },
      data: updateData,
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
      recurso: 'PLAN',
      recursoId: plan.id,
      descripcion: `Se actualizo el plan ${plan.id}`,
      metadata: {
        pacienteId: planActual.pacienteId,
        monto: plan.monto,
        estadoPago: plan.estadoPago
      }
    });

    res.json({
      message: 'Plan actualizado exitosamente',
      plan
    });
  } catch (error) {
    console.error('Error al actualizar plan:', error);
    res.status(500).json({ error: 'Error al actualizar plan' });
  }
};

export const deletePlan = async (req, res) => {
  try {
    const { id } = req.params;

    const plan = await prisma.plan.findFirst({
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

    if (!plan) {
      return res.status(404).json({ error: 'Plan no encontrado' });
    }

    if (!canAccessPlan(req.user, plan.paciente)) {
      return res.status(403).json({ error: 'No tienes acceso a este plan' });
    }

    await prisma.plan.delete({
      where: { id }
    });

    await registrarAuditoria({
      req,
      accion: 'ELIMINAR',
      recurso: 'PLAN',
      recursoId: plan.id,
      descripcion: `Se elimino el plan ${plan.id}`,
      metadata: {
        pacienteId: plan.pacienteId,
        monto: plan.monto
      }
    });

    res.json({ message: 'Plan eliminado exitosamente' });
  } catch (error) {
    console.error('Error al eliminar plan:', error);
    res.status(500).json({ error: 'Error al eliminar plan' });
  }
};

export const getPlanesPorVencer = async (req, res) => {
  try {
    const hoy = new Date();
    const en7Dias = new Date();
    en7Dias.setDate(en7Dias.getDate() + 7);

    const where = withEmpresaScope(req, {
      fechaVencimiento: {
        gte: hoy,
        lte: en7Dias
      },
      estadoPago: { in: ['POR_VENCER', 'PENDIENTE'] }
    });

    if (req.user.role === 'DOCTOR') {
      where.paciente = { doctorId: req.user.id };
    }

    const planes = await prisma.plan.findMany({
      where,
      include: {
        paciente: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            dni: true,
            telefono: true,
            email: true,
            doctor: {
              select: {
                nombre: true,
                apellido: true,
                email: true
              }
            }
          }
        }
      },
      orderBy: { fechaVencimiento: 'asc' }
    });

    res.json(planes);
  } catch (error) {
    console.error('Error al obtener planes por vencer:', error);
    res.status(500).json({ error: 'Error al obtener planes por vencer' });
  }
};

export const getPlanesVencidos = async (req, res) => {
  try {
    const where = withEmpresaScope(req, {
      estadoPago: 'VENCIDO'
    });

    if (req.user.role === 'DOCTOR') {
      where.paciente = { doctorId: req.user.id };
    }

    const planes = await prisma.plan.findMany({
      where,
      include: {
        paciente: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            dni: true,
            telefono: true,
            doctor: {
              select: {
                nombre: true,
                apellido: true
              }
            }
          }
        }
      },
      orderBy: { fechaVencimiento: 'asc' }
    });

    res.json(planes);
  } catch (error) {
    console.error('Error al obtener planes vencidos:', error);
    res.status(500).json({ error: 'Error al obtener planes vencidos' });
  }
};

export const actualizarEstadosPago = async () => {
  try {
    const planes = await prisma.plan.findMany({
      where: {
        estadoPago: { not: 'VENCIDO' }
      }
    });

    for (const plan of planes) {
      const nuevoEstado = determinarEstadoPago(plan.fechaVencimiento);
      if (nuevoEstado !== plan.estadoPago) {
        await prisma.plan.update({
          where: { id: plan.id },
          data: { estadoPago: nuevoEstado }
        });
      }
    }

    console.log('Estados de pago actualizados');
  } catch (error) {
    console.error('Error al actualizar estados de pago:', error);
  }
};
