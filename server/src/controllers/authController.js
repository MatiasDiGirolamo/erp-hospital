import bcrypt from 'bcrypt';
import crypto from 'crypto';
import prisma from '../config/database.js';
import { registrarAuditoria } from '../services/auditService.js';
import {
  buildPasswordResetTokenHash,
  buildUserToken,
  getPublicUser,
  isValidRole,
  normalizeEmail,
  userInclude
} from '../services/authService.js';
import { canSendEmail, enviarRecuperacionPassword } from '../services/emailService.js';
import { isSuperAdmin } from '../utils/tenant.js';
import { securityConfig } from '../config/env.js';

export const register = async (req, res) => {
  try {
    const {
      email,
      password,
      nombre,
      apellido,
      role,
      especialidad,
      telefono,
      empresaId
    } = req.body;

    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password || !nombre || !apellido) {
      return res.status(400).json({ error: 'Debes completar email, contrasena, nombre y apellido' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'La contrasena debe tener al menos 8 caracteres' });
    }

    if (role && !isValidRole(role)) {
      return res.status(400).json({ error: 'El rol indicado no es valido' });
    }

    const targetEmpresaId = isSuperAdmin(req)
      ? (role === 'SUPERADMIN' ? null : empresaId)
      : req.user.empresaId;

    if (role !== 'SUPERADMIN' && !targetEmpresaId) {
      return res.status(400).json({ error: 'Debes indicar la empresa del usuario' });
    }

    if (role === 'SUPERADMIN' && !isSuperAdmin(req)) {
      return res.status(403).json({ error: 'Solo un superadmin puede crear otro superadmin' });
    }

    if (targetEmpresaId) {
      const empresa = await prisma.empresa.findFirst({
        where: {
          id: targetEmpresaId,
          activa: true
        }
      });

      if (!empresa) {
        return res.status(404).json({ error: 'Empresa no encontrada o inactiva' });
      }
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'El email ya esta registrado en la plataforma' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        nombre,
        apellido,
        role: role || 'DOCTOR',
        especialidad: (role || 'DOCTOR') === 'DOCTOR' ? especialidad : null,
        telefono,
        empresaId: targetEmpresaId
      },
      include: userInclude
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR',
      recurso: 'USUARIO',
      recursoId: user.id,
      descripcion: `Se creo el usuario ${user.email}`,
      metadata: {
        role: user.role,
        empresaId: user.empresaId
      }
    });

    res.status(201).json({
      message: 'Usuario creado exitosamente',
      user: getPublicUser(user)
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(400).json({ error: 'Debes indicar email y contrasena' });
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: userInclude
    });

    if (!user) {
      return res.status(401).json({ error: 'Credenciales invalidas' });
    }

    if (!user.activo) {
      return res.status(403).json({ error: 'Usuario inactivo' });
    }

    if (user.role !== 'SUPERADMIN' && (!user.empresaId || !user.empresa)) {
      return res.status(403).json({ error: 'El usuario no tiene una empresa asignada' });
    }

    if (user.empresa && !user.empresa.activa) {
      return res.status(403).json({ error: 'La empresa esta inactiva' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Credenciales invalidas' });
    }

    const token = buildUserToken(user, process.env.JWT_SECRET, {
      expiresIn: '7d',
      issuer: securityConfig.jwtIssuer,
      audience: securityConfig.jwtAudience
    });

    res.json({
      message: 'Login exitoso',
      token,
      user: getPublicUser(user)
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error al iniciar sesion' });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
      return res.status(400).json({ error: 'Debes indicar el email' });
    }

    const genericResponse = {
      message: 'Si el email existe en el sistema, recibiras un enlace para restablecer la contrasena.'
    };

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        empresa: {
          select: {
            id: true,
            nombre: true,
            nombreAplicacion: true,
            slug: true,
            activa: true
          }
        }
      }
    });

    if (!user || !user.activo) {
      return res.json(genericResponse);
    }

    if (user.role !== 'SUPERADMIN' && (!user.empresaId || !user.empresa || !user.empresa.activa)) {
      return res.json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = buildPasswordResetTokenHash(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.passwordResetToken.deleteMany({
      where: {
        userId: user.id,
        usedAt: null
      }
    });

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt
      }
    });

    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetUrl = new URL('/reset-password', baseUrl);
    resetUrl.searchParams.set('token', rawToken);
    if (user.empresa?.slug) {
      resetUrl.searchParams.set('empresa', user.empresa.slug);
    }

    if (canSendEmail()) {
      await enviarRecuperacionPassword({
        email: user.email,
        nombre: `${user.nombre} ${user.apellido}`.trim(),
        empresaNombre: user.empresa?.nombreAplicacion || user.empresa?.nombre || 'Conexa Salud',
        resetUrl: resetUrl.toString()
      });
    } else {
      console.warn(`Recuperacion de contrasena sin SMTP configurado para ${user.email}: ${resetUrl.toString()}`);
    }

    res.json(genericResponse);
  } catch (error) {
    console.error('Error al solicitar recuperacion de contrasena:', error);
    res.status(500).json({ error: 'No se pudo iniciar la recuperacion de contrasena' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: userInclude
    });

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json(getPublicUser(user));
  } catch (error) {
    console.error('Error al obtener perfil:', error);
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Debes indicar la contrasena actual y la nueva contrasena' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'La nueva contrasena debe tener al menos 8 caracteres' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const isValidPassword = await bcrypt.compare(currentPassword, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Contrasena actual incorrecta' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword }
    });

    await registrarAuditoria({
      req,
      accion: 'CAMBIAR_PASSWORD',
      recurso: 'USUARIO',
      recursoId: req.user.id,
      descripcion: 'El usuario actualizo su contrasena'
    });

    res.json({ message: 'Contrasena actualizada exitosamente' });
  } catch (error) {
    console.error('Error al cambiar contrasena:', error);
    res.status(500).json({ error: 'Error al cambiar contrasena' });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Debes indicar token y nueva contrasena' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'La nueva contrasena debe tener al menos 8 caracteres' });
    }

    const tokenHash = buildPasswordResetTokenHash(token);

    const resetRecord = await prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: {
          gt: new Date()
        }
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            empresaId: true
          }
        }
      }
    });

    if (!resetRecord) {
      return res.status(400).json({ error: 'El enlace de recuperacion es invalido o ya vencio' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { password: passwordHash }
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() }
      }),
      prisma.passwordResetToken.deleteMany({
        where: {
          userId: resetRecord.userId,
          usedAt: null,
          NOT: { id: resetRecord.id }
        }
      })
    ]);

    await registrarAuditoria({
      userId: resetRecord.user.id,
      empresaId: resetRecord.user.empresaId,
      accion: 'RESET_PASSWORD',
      recurso: 'USUARIO',
      recursoId: resetRecord.user.id,
      descripcion: `El usuario ${resetRecord.user.email} restablecio su contrasena con token`
    });

    res.json({ message: 'Contrasena actualizada exitosamente' });
  } catch (error) {
    console.error('Error al restablecer contrasena:', error);
    res.status(500).json({ error: 'Error al restablecer la contrasena' });
  }
};
