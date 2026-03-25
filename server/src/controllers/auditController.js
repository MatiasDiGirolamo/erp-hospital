import prisma from '../config/database.js';
import { withEmpresaScope } from '../utils/tenant.js';

export const getAuditLogs = async (req, res) => {
  try {
    const {
      recurso,
      accion,
      userId,
      empresaId,
      fechaDesde,
      fechaHasta,
      search,
      limit
    } = req.query;

    const parsedLimit = Number.parseInt(limit, 10);
    const take = Number.isNaN(parsedLimit) ? 50 : Math.min(Math.max(parsedLimit, 1), 200);
    const where = withEmpresaScope(req, {});

    if (recurso) where.recurso = recurso;
    if (accion) where.accion = accion;
    if (userId) where.userId = userId;
    if (empresaId && req.user?.role === 'SUPERADMIN') where.empresaId = empresaId;

    if (fechaDesde || fechaHasta) {
      where.createdAt = {};
      if (fechaDesde) where.createdAt.gte = new Date(fechaDesde);
      if (fechaHasta) {
        const endDate = new Date(fechaHasta);
        endDate.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDate;
      }
    }

    if (search) {
      where.OR = [
        { descripcion: { contains: search, mode: 'insensitive' } },
        { recursoId: { contains: search, mode: 'insensitive' } },
        {
          user: {
            OR: [
              { nombre: { contains: search, mode: 'insensitive' } },
              { apellido: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } }
            ]
          }
        }
      ];
    }

    const logs = await prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            role: true
          }
        },
        empresa: {
          select: {
            id: true,
            nombre: true,
            slug: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take
    });

    res.json(logs);
  } catch (error) {
    console.error('Error al obtener auditoria:', error);
    res.status(500).json({ error: 'Error al obtener auditoria' });
  }
};
