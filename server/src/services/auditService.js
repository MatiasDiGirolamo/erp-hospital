import prisma from '../config/database.js';
import { buildEmpresaData } from '../utils/tenant.js';

const getClientIp = (req) => {
  const forwardedFor = req.headers['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
    return forwardedFor.split(',')[0].trim();
  }

  return req.ip || null;
};

export const registrarAuditoria = async ({
  req,
  userId,
  empresaId,
  accion,
  recurso,
  recursoId = null,
  descripcion,
  metadata
}) => {
  const auditUserId = userId || req?.user?.id || null;
  const auditEmpresaId = empresaId ?? req?.user?.empresaId ?? null;

  if (!auditUserId || !accion || !recurso || !descripcion) {
    return;
  }

  try {
    await prisma.auditLog.create({
      data: {
        ...(req ? buildEmpresaData(req) : {}),
        ...(empresaId !== undefined ? { empresaId: auditEmpresaId } : {}),
        userId: auditUserId,
        accion,
        recurso,
        recursoId: recursoId ? String(recursoId) : null,
        descripcion,
        metadata: metadata ?? undefined,
        ipAddress: req ? getClientIp(req) : null,
        userAgent: req ? req.get('user-agent') || null : null
      }
    });
  } catch (error) {
    console.error('Error al registrar auditoria:', error);
  }
};
