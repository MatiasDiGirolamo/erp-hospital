import jwt from 'jsonwebtoken';
import prisma from '../config/database.js';
import { securityConfig } from '../config/env.js';
import { isEmpresaSuspendedByDebt } from '../utils/billing.js';

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ['HS256'],
    issuer: securityConfig.jwtIssuer,
    audience: securityConfig.jwtAudience
  }, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado' });
    }

    req.user = user;
    next();
  });
};

export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (req.user?.role === 'SUPERADMIN') {
      return next();
    }
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'No tienes permisos para realizar esta acción'
      });
    }
    next();
  };
};

export const requireEmpresaModule = (moduleField) => {
  return async (req, res, next) => {
    if (req.user?.role === 'SUPERADMIN') {
      return next();
    }

    if (!req.user?.empresaId) {
      return res.status(403).json({ error: 'El usuario no tiene una empresa asignada' });
    }

    try {
      const empresa = await prisma.empresa.findUnique({
        where: { id: req.user.empresaId },
        select: {
          id: true,
          activa: true,
          suspensionAutomaticaMora: true,
          diasGraciaMora: true,
          proximoVencimientoAbono: true,
          [moduleField]: true
        }
      });

      if (!empresa?.activa) {
        return res.status(403).json({ error: 'La empresa esta inactiva' });
      }

      if (isEmpresaSuspendedByDebt(empresa)) {
        return res.status(403).json({ error: 'La empresa esta suspendida por mora' });
      }

      if (!empresa[moduleField]) {
        return res.status(403).json({ error: 'Este modulo no esta habilitado para la empresa' });
      }

      next();
    } catch (error) {
      console.error('Error al validar modulo de empresa:', error);
      res.status(500).json({ error: 'No se pudo validar el acceso al modulo' });
    }
  };
};
