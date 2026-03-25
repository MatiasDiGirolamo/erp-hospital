import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { getEstadoCobro, getEstadoServicio, getModulePricing, getTotalMensualEmpresa } from '../utils/billing.js';

export const ALLOWED_ROLES = ['SUPERADMIN', 'ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'];

export const isValidRole = (role) => ALLOWED_ROLES.includes(role);

export const normalizeEmail = (value = '') => String(value).trim().toLowerCase();

export const buildPasswordResetTokenHash = (token) => crypto.createHash('sha256').update(token).digest('hex');

export const userInclude = {
  empresa: {
    select: {
      id: true,
      nombre: true,
      nombreAplicacion: true,
      logoDataUrl: true,
      faviconDataUrl: true,
      portadaLoginDataUrl: true,
      colorPrimario: true,
      loginTitulo: true,
      loginSubtitulo: true,
      slug: true,
      activa: true,
      razonSocial: true,
      cuit: true,
      email: true,
      telefono: true,
      direccion: true,
      pieReportes: true,
      condicionesTexto: true,
      planComercial: true,
      abonoBaseMensual: true,
      ultimoMontoCobrado: true,
      ultimoPagoAbono: true,
      proximoVencimientoAbono: true,
      suspensionAutomaticaMora: true,
      diasGraciaMora: true,
      precioModuloPacientes: true,
      precioModuloFacturacion: true,
      precioModuloGastos: true,
      precioModuloAuditoria: true,
      precioModuloBranding: true,
      precioModuloReportes: true,
      precioModuloAgenda: true,
      precioModuloCaja: true,
      moduloPacientes: true,
      moduloFacturacion: true,
      moduloGastos: true,
      moduloAuditoria: true,
      moduloBranding: true,
      moduloReportes: true,
      moduloAgenda: true,
      moduloCaja: true
    }
  }
};

export const getPublicUser = (user) => ({
  id: user.id,
  email: user.email,
  nombre: user.nombre,
  apellido: user.apellido,
  role: user.role,
  especialidad: user.especialidad,
  telefono: user.telefono,
  activo: user.activo,
  empresaId: user.empresaId || null,
  empresa: user.empresa
    ? {
        id: user.empresa.id,
        nombre: user.empresa.nombre,
        nombreAplicacion: user.empresa.nombreAplicacion,
        logoDataUrl: user.empresa.logoDataUrl,
        faviconDataUrl: user.empresa.faviconDataUrl,
        portadaLoginDataUrl: user.empresa.portadaLoginDataUrl,
        colorPrimario: user.empresa.colorPrimario,
        loginTitulo: user.empresa.loginTitulo,
        loginSubtitulo: user.empresa.loginSubtitulo,
        slug: user.empresa.slug,
        razonSocial: user.empresa.razonSocial,
        cuit: user.empresa.cuit,
        email: user.empresa.email,
        telefono: user.empresa.telefono,
        direccion: user.empresa.direccion,
        pieReportes: user.empresa.pieReportes,
        condicionesTexto: user.empresa.condicionesTexto,
        planComercial: user.empresa.planComercial,
        abonoBaseMensual: user.empresa.abonoBaseMensual,
        ultimoMontoCobrado: user.empresa.ultimoMontoCobrado,
        ultimoPagoAbono: user.empresa.ultimoPagoAbono,
        proximoVencimientoAbono: user.empresa.proximoVencimientoAbono,
        suspensionAutomaticaMora: user.empresa.suspensionAutomaticaMora,
        diasGraciaMora: user.empresa.diasGraciaMora,
        moduloPacientes: user.empresa.moduloPacientes,
        moduloFacturacion: user.empresa.moduloFacturacion,
        moduloGastos: user.empresa.moduloGastos,
        moduloAuditoria: user.empresa.moduloAuditoria,
        moduloBranding: user.empresa.moduloBranding,
        moduloReportes: user.empresa.moduloReportes,
        moduloAgenda: user.empresa.moduloAgenda,
        moduloCaja: user.empresa.moduloCaja,
        resumenComercial: {
          estadoCobro: getEstadoCobro(user.empresa),
          estadoServicio: getEstadoServicio(user.empresa),
          totalMensual: getTotalMensualEmpresa(user.empresa),
          modulos: getModulePricing(user.empresa)
        }
      }
    : null,
  createdAt: user.createdAt
});

export const buildUserToken = (user, secret, options) => jwt.sign(
  {
    id: user.id,
    email: user.email,
    role: user.role,
    empresaId: user.empresaId || null,
    empresaSlug: user.empresa?.slug || null
  },
  secret,
  options
);
