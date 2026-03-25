import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import { withEmpresaScope } from '../utils/tenant.js';

const ALLOWED_ROLES = ['ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'];
const normalizeEmail = (value = '') => String(value).trim().toLowerCase();

const countActiveAdminsInEmpresa = async (empresaId, excludeUserId = null) => {
  if (!empresaId) return 0;

  return prisma.user.count({
    where: {
      empresaId,
      role: 'ADMIN',
      activo: true,
      ...(excludeUserId ? { NOT: { id: excludeUserId } } : {})
    }
  });
};

export const getAllUsers = async (req, res) => {
  try {
    const { role, activo } = req.query;

    const where = withEmpresaScope(req, {});
    if (role) where.role = role;
    if (activo !== undefined) where.activo = activo === 'true';

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        role: true,
        especialidad: true,
        telefono: true,
        activo: true,
        empresaId: true,
        createdAt: true,
        empresa: {
          select: {
            id: true,
            nombre: true,
            slug: true
          }
        },
        _count: {
          select: {
            pacientesAsignados: true,
            historiasClinicas: true
          }
        }
      },
      orderBy: [{ role: 'asc' }, { createdAt: 'desc' }]
    });

    res.json(users);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
};

export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findFirst({
      where: withEmpresaScope(req, { id }),
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        role: true,
        especialidad: true,
        telefono: true,
        activo: true,
        empresaId: true,
        createdAt: true,
        empresa: {
          select: {
            id: true,
            nombre: true,
            slug: true
          }
        },
        pacientesAsignados: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            dni: true,
            estado: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({ error: 'Error al obtener usuario' });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, nombre, apellido, role, especialidad, telefono, activo } = req.body;
    const normalizedEmail = email ? normalizeEmail(email) : undefined;

    const existingUser = await prisma.user.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (normalizedEmail) {
      const duplicate = await prisma.user.findFirst({
        where: {
          email: normalizedEmail,
          NOT: { id }
        }
      });

      if (duplicate) {
        return res.status(400).json({ error: 'El email ya esta en uso' });
      }
    }

    if (role && !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ error: 'El rol indicado no es valido' });
    }

    const nextRole = role ?? existingUser.role;
    const nextActivo = activo ?? existingUser.activo;
    const willRemoveAdminAccess =
      existingUser.role === 'ADMIN' &&
      existingUser.activo &&
      (nextRole !== 'ADMIN' || nextActivo === false);

    if (willRemoveAdminAccess) {
      const remainingAdmins = await countActiveAdminsInEmpresa(existingUser.empresaId, existingUser.id);

      if (remainingAdmins === 0) {
        return res.status(400).json({ error: 'La empresa debe conservar al menos un administrador activo' });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        email: normalizedEmail,
        nombre,
        apellido,
        role,
        especialidad: nextRole === 'DOCTOR' ? especialidad : null,
        telefono,
        activo
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        role: true,
        especialidad: true,
        telefono: true,
        activo: true,
        updatedAt: true
      }
    });

    await registrarAuditoria({
      req,
      accion: 'ACTUALIZAR',
      recurso: 'USUARIO',
      recursoId: updatedUser.id,
      descripcion: `Se actualizo el usuario ${updatedUser.email}`,
      metadata: {
        role: updatedUser.role,
        activo: updatedUser.activo
      }
    });

    res.json({
      message: 'Usuario actualizado exitosamente',
      user: updatedUser
    });
  } catch (error) {
    console.error('Error al actualizar usuario:', error);
    res.status(500).json({ error: 'Error al actualizar usuario' });
  }
};

export const deactivateUser = async (req, res) => {
  try {
    const { id } = req.params;

    const existingUser = await prisma.user.findFirst({
      where: withEmpresaScope(req, { id })
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (existingUser.id === req.user.id) {
      return res.status(400).json({ error: 'No puedes desactivar tu propio usuario' });
    }

    if (existingUser.role === 'ADMIN' && existingUser.activo) {
      const remainingAdmins = await countActiveAdminsInEmpresa(existingUser.empresaId, existingUser.id);

      if (remainingAdmins === 0) {
        return res.status(400).json({ error: 'La empresa debe conservar al menos un administrador activo' });
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data: { activo: false },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        activo: true
      }
    });

    await registrarAuditoria({
      req,
      accion: 'DESACTIVAR',
      recurso: 'USUARIO',
      recursoId: user.id,
      descripcion: `Se desactivo el usuario ${user.email}`,
      metadata: {
        activo: user.activo
      }
    });

    res.json({
      message: 'Usuario desactivado exitosamente',
      user
    });
  } catch (error) {
    console.error('Error al desactivar usuario:', error);
    res.status(500).json({ error: 'Error al desactivar usuario' });
  }
};

export const getDoctores = async (req, res) => {
  try {
    const doctores = await prisma.user.findMany({
      where: withEmpresaScope(req, {
        role: 'DOCTOR',
        activo: true
      }),
      select: {
        id: true,
        nombre: true,
        apellido: true,
        especialidad: true,
        _count: {
          select: {
            pacientesAsignados: true
          }
        }
      },
      orderBy: [{ nombre: 'asc' }, { apellido: 'asc' }]
    });

    res.json(doctores);
  } catch (error) {
    console.error('Error al obtener doctores:', error);
    res.status(500).json({ error: 'Error al obtener doctores' });
  }
};
