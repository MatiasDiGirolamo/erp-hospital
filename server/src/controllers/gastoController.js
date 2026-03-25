import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import { buildEmpresaData, withEmpresaScope } from '../utils/tenant.js';

export const getAllGastos = async (req, res) => {
  try {
    const { categoria, fechaDesde, fechaHasta, search } = req.query;

    const where = withEmpresaScope(req, {});
    if (categoria) where.categoria = categoria;

    if (fechaDesde || fechaHasta) {
      where.fecha = {};
      if (fechaDesde) where.fecha.gte = new Date(fechaDesde);
      if (fechaHasta) where.fecha.lte = new Date(fechaHasta);
    }

    if (search) {
      where.OR = [
        { descripcion: { contains: search, mode: 'insensitive' } },
        { proveedor: { contains: search, mode: 'insensitive' } }
      ];
    }

    const gastos = await prisma.gasto.findMany({
      where,
      orderBy: { fecha: 'desc' }
    });

    res.json(gastos);
  } catch (error) {
    console.error('Error al obtener gastos:', error);
    res.status(500).json({ error: 'Error al obtener gastos' });
  }
};

export const getGastoById = async (req, res) => {
  try {
    const { id } = req.params;

    const gasto = await prisma.gasto.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!gasto) {
      return res.status(404).json({ error: 'Gasto no encontrado' });
    }

    res.json(gasto);
  } catch (error) {
    console.error('Error al obtener gasto:', error);
    res.status(500).json({ error: 'Error al obtener gasto' });
  }
};

export const createGasto = async (req, res) => {
  try {
    const {
      descripcion,
      monto,
      categoria,
      fecha,
      comprobante,
      proveedor,
      observaciones
    } = req.body;

    const gasto = await prisma.gasto.create({
      data: {
        ...buildEmpresaData(req),
        descripcion,
        monto,
        categoria,
        fecha: fecha ? new Date(fecha) : new Date(),
        comprobante,
        proveedor,
        observaciones
      }
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'GASTO',
      recursoId: gasto.id,
      descripcion: `Se registro el gasto ${gasto.descripcion}`,
      metadata: {
        monto: gasto.monto,
        categoria: gasto.categoria,
        proveedor: gasto.proveedor
      }
    });

    res.status(201).json({
      message: 'Gasto registrado exitosamente',
      gasto
    });
  } catch (error) {
    console.error('Error al crear gasto:', error);
    res.status(500).json({ error: 'Error al registrar gasto' });
  }
};

export const updateGasto = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      descripcion,
      monto,
      categoria,
      fecha,
      comprobante,
      proveedor,
      observaciones
    } = req.body;

    const gastoActual = await prisma.gasto.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!gastoActual) {
      return res.status(404).json({ error: 'Gasto no encontrado' });
    }

    const gasto = await prisma.gasto.update({
      where: { id },
      data: {
        descripcion,
        monto,
        categoria,
        fecha: fecha ? new Date(fecha) : undefined,
        comprobante,
        proveedor,
        observaciones
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'GASTO',
      recursoId: gasto.id,
      descripcion: `Se actualizo el gasto ${gasto.descripcion}`,
      metadata: {
        monto: gasto.monto,
        categoria: gasto.categoria,
        proveedor: gasto.proveedor
      }
    });

    res.json({
      message: 'Gasto actualizado exitosamente',
      gasto
    });
  } catch (error) {
    console.error('Error al actualizar gasto:', error);
    res.status(500).json({ error: 'Error al actualizar gasto' });
  }
};

export const deleteGasto = async (req, res) => {
  try {
    const { id } = req.params;

    const gastoActual = await prisma.gasto.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!gastoActual) {
      return res.status(404).json({ error: 'Gasto no encontrado' });
    }

    await prisma.gasto.delete({
      where: { id }
    });

    await registrarAuditoria({
      req,
      accion: 'ELIMINAR',
      recurso: 'GASTO',
      recursoId: gastoActual.id,
      descripcion: `Se elimino el gasto ${gastoActual.descripcion}`,
      metadata: {
        monto: gastoActual.monto,
        categoria: gastoActual.categoria,
        proveedor: gastoActual.proveedor
      }
    });

    res.json({ message: 'Gasto eliminado exitosamente' });
  } catch (error) {
    console.error('Error al eliminar gasto:', error);
    res.status(500).json({ error: 'Error al eliminar gasto' });
  }
};

export const getResumenGastos = async (req, res) => {
  try {
    const { mes, anio } = req.query;

    const where = withEmpresaScope(req, {});

    if (mes && anio) {
      const primerDia = new Date(anio, mes - 1, 1);
      const ultimoDia = new Date(anio, mes, 0);
      where.fecha = {
        gte: primerDia,
        lte: ultimoDia
      };
    }

    const [totalGastos, gastosPorCategoria] = await Promise.all([
      prisma.gasto.aggregate({
        where,
        _sum: { monto: true },
        _count: true
      }),
      prisma.gasto.groupBy({
        by: ['categoria'],
        where,
        _sum: { monto: true },
        _count: true,
        orderBy: {
          _sum: { monto: 'desc' }
        }
      })
    ]);

    res.json({
      totalGastos: totalGastos._count,
      montoTotal: totalGastos._sum.monto || 0,
      gastosPorCategoria
    });
  } catch (error) {
    console.error('Error al obtener resumen de gastos:', error);
    res.status(500).json({ error: 'Error al obtener resumen de gastos' });
  }
};

export const getGastosParaExportar = async (req, res) => {
  try {
    const { ids } = req.body;

    const gastos = await prisma.gasto.findMany({
      where: withEmpresaScope(req, ids ? { id: { in: ids } } : {}),
      orderBy: { fecha: 'desc' }
    });

    res.json(gastos);
  } catch (error) {
    console.error('Error al obtener gastos para exportar:', error);
    res.status(500).json({ error: 'Error al obtener gastos para exportar' });
  }
};
