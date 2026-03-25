import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import { buildEmpresaData, withEmpresaScope } from '../utils/tenant.js';

const includeMovimiento = {
  paciente: {
    select: {
      id: true,
      nombre: true,
      apellido: true,
      dni: true
    }
  },
  pago: {
    select: {
      id: true,
      monto: true,
      fecha: true,
      metodoPago: true
    }
  },
  createdBy: {
    select: {
      id: true,
      nombre: true,
      apellido: true,
      email: true
    }
  }
};

const toDateOrNull = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toFloatOrNull = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const validarPaciente = async (req, pacienteId) => {
  if (!pacienteId) return true;
  const paciente = await prisma.paciente.findFirst({ where: withEmpresaScope(req, { id: pacienteId }) });
  return Boolean(paciente);
};

const validarPago = async (req, pagoId) => {
  if (!pagoId) return true;
  const pago = await prisma.pago.findFirst({ where: withEmpresaScope(req, { id: pagoId }) });
  return Boolean(pago);
};

export const getMovimientosCaja = async (req, res) => {
  try {
    const { tipo, metodo, fechaDesde, fechaHasta, search } = req.query;
    const where = withEmpresaScope(req, {});

    if (tipo) where.tipo = tipo;
    if (metodo) where.metodo = metodo;

    if (fechaDesde || fechaHasta) {
      where.fecha = {};
      if (fechaDesde) where.fecha.gte = new Date(fechaDesde);
      if (fechaHasta) {
        const endDate = new Date(fechaHasta);
        endDate.setHours(23, 59, 59, 999);
        where.fecha.lte = endDate;
      }
    }

    if (search) {
      where.OR = [
        { concepto: { contains: search, mode: 'insensitive' } },
        { categoria: { contains: search, mode: 'insensitive' } },
        { referencia: { contains: search, mode: 'insensitive' } },
        {
          paciente: {
            OR: [
              { nombre: { contains: search, mode: 'insensitive' } },
              { apellido: { contains: search, mode: 'insensitive' } },
              { dni: { contains: search } }
            ]
          }
        }
      ];
    }

    const movimientos = await prisma.movimientoCaja.findMany({
      where,
      include: includeMovimiento,
      orderBy: { fecha: 'desc' }
    });

    res.json(movimientos);
  } catch (error) {
    console.error('Error al obtener movimientos de caja:', error);
    res.status(500).json({ error: 'Error al obtener movimientos de caja' });
  }
};

export const getResumenCaja = async (req, res) => {
  try {
    const where = withEmpresaScope(req, {});

    const [ingresos, egresos, ajustes, ultimos] = await Promise.all([
      prisma.movimientoCaja.aggregate({ where: { ...where, tipo: 'INGRESO' }, _sum: { monto: true }, _count: true }),
      prisma.movimientoCaja.aggregate({ where: { ...where, tipo: 'EGRESO' }, _sum: { monto: true }, _count: true }),
      prisma.movimientoCaja.aggregate({ where: { ...where, tipo: 'AJUSTE' }, _sum: { monto: true }, _count: true }),
      prisma.movimientoCaja.findMany({ where, include: includeMovimiento, orderBy: { fecha: 'desc' }, take: 5 })
    ]);

    res.json({
      ingresos: ingresos._sum.monto || 0,
      egresos: egresos._sum.monto || 0,
      ajustes: ajustes._sum.monto || 0,
      totalMovimientos: (ingresos._count || 0) + (egresos._count || 0) + (ajustes._count || 0),
      saldoEstimado: (ingresos._sum.monto || 0) - (egresos._sum.monto || 0) + (ajustes._sum.monto || 0),
      ultimos
    });
  } catch (error) {
    console.error('Error al obtener resumen de caja:', error);
    res.status(500).json({ error: 'Error al obtener resumen de caja' });
  }
};

export const createMovimientoCaja = async (req, res) => {
  try {
    const { pacienteId, pagoId, tipo, concepto, categoria, monto, fecha, metodo, referencia, observaciones } = req.body;

    if (!tipo || !concepto) {
      return res.status(400).json({ error: 'Debes indicar tipo y concepto del movimiento' });
    }

    const montoNumerico = toFloatOrNull(monto);
    if (montoNumerico === null || montoNumerico <= 0) {
      return res.status(400).json({ error: 'El monto debe ser mayor a cero' });
    }

    if (!(await validarPaciente(req, pacienteId))) {
      return res.status(400).json({ error: 'El paciente no pertenece a esta empresa' });
    }

    if (!(await validarPago(req, pagoId))) {
      return res.status(400).json({ error: 'El pago asociado no pertenece a esta empresa' });
    }

    const movimiento = await prisma.movimientoCaja.create({
      data: {
        ...buildEmpresaData(req),
        pacienteId: pacienteId || null,
        pagoId: pagoId || null,
        createdById: req.user.id,
        tipo,
        concepto,
        categoria,
        monto: montoNumerico,
        fecha: toDateOrNull(fecha) || new Date(),
        metodo: metodo || 'EFECTIVO',
        referencia,
        observaciones
      },
      include: includeMovimiento
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'MOVIMIENTO_CAJA',
      recursoId: movimiento.id,
      descripcion: `Se registro un movimiento de caja: ${movimiento.concepto}`,
      metadata: {
        tipo: movimiento.tipo,
        monto: movimiento.monto,
        metodo: movimiento.metodo
      }
    });

    res.status(201).json({ message: 'Movimiento de caja registrado exitosamente', movimiento });
  } catch (error) {
    console.error('Error al crear movimiento de caja:', error);
    res.status(500).json({ error: 'Error al crear movimiento de caja' });
  }
};

export const updateMovimientoCaja = async (req, res) => {
  try {
    const { id } = req.params;
    const actual = await prisma.movimientoCaja.findFirst({ where: withEmpresaScope(req, { id }) });

    if (!actual) {
      return res.status(404).json({ error: 'Movimiento no encontrado' });
    }

    const { pacienteId, pagoId, tipo, concepto, categoria, monto, fecha, metodo, referencia, observaciones } = req.body;

    if (pacienteId && !(await validarPaciente(req, pacienteId))) {
      return res.status(400).json({ error: 'El paciente no pertenece a esta empresa' });
    }

    if (pagoId && !(await validarPago(req, pagoId))) {
      return res.status(400).json({ error: 'El pago asociado no pertenece a esta empresa' });
    }

    const montoNumerico = toFloatOrNull(monto);

    const movimiento = await prisma.movimientoCaja.update({
      where: { id },
      data: {
        pacienteId: pacienteId === undefined ? undefined : pacienteId || null,
        pagoId: pagoId === undefined ? undefined : pagoId || null,
        tipo,
        concepto,
        categoria,
        monto: montoNumerico === null ? undefined : montoNumerico,
        fecha: fecha ? toDateOrNull(fecha) : undefined,
        metodo,
        referencia,
        observaciones
      },
      include: includeMovimiento
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'MOVIMIENTO_CAJA',
      recursoId: movimiento.id,
      descripcion: `Se actualizo el movimiento de caja ${movimiento.id}`,
      metadata: {
        tipo: movimiento.tipo,
        monto: movimiento.monto
      }
    });

    res.json({ message: 'Movimiento de caja actualizado exitosamente', movimiento });
  } catch (error) {
    console.error('Error al actualizar movimiento de caja:', error);
    res.status(500).json({ error: 'Error al actualizar movimiento de caja' });
  }
};
