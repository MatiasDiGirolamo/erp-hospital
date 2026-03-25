import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import {
  ALLOWED_ROLES,
  buildPasswordResetTokenHash,
  buildUserToken,
  getPublicUser,
  isValidRole,
  normalizeEmail
} from '../authService.js';

describe('normalizeEmail', () => {
  it('trims whitespace and lowercases', () => {
    expect(normalizeEmail('  Test@Email.COM  ')).toBe('test@email.com');
  });

  it('handles empty string', () => {
    expect(normalizeEmail('')).toBe('');
  });

  it('handles undefined (uses default empty string)', () => {
    expect(normalizeEmail(undefined)).toBe('');
  });

  it('handles no arguments (default)', () => {
    expect(normalizeEmail()).toBe('');
  });
});

describe('isValidRole', () => {
  it('accepts all 6 allowed roles', () => {
    for (const role of ALLOWED_ROLES) {
      expect(isValidRole(role)).toBe(true);
    }
  });

  it('rejects unknown roles', () => {
    expect(isValidRole('PACIENTE')).toBe(false);
    expect(isValidRole('ENFERMERO')).toBe(false);
  });

  it('is case sensitive', () => {
    expect(isValidRole('admin')).toBe(false);
    expect(isValidRole('Admin')).toBe(false);
  });

  it('rejects empty/null/undefined', () => {
    expect(isValidRole('')).toBe(false);
    expect(isValidRole(null)).toBe(false);
    expect(isValidRole(undefined)).toBe(false);
  });
});

describe('buildPasswordResetTokenHash', () => {
  it('returns a deterministic sha256 hex string', () => {
    const hash = buildPasswordResetTokenHash('test-token');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(buildPasswordResetTokenHash('test-token')).toBe(hash);
  });

  it('different tokens produce different hashes', () => {
    const h1 = buildPasswordResetTokenHash('token-a');
    const h2 = buildPasswordResetTokenHash('token-b');
    expect(h1).not.toBe(h2);
  });
});

describe('getPublicUser', () => {
  const baseUser = {
    id: 'u-1',
    email: 'doc@test.com',
    nombre: 'Juan',
    apellido: 'Perez',
    role: 'DOCTOR',
    especialidad: 'Psiquiatria',
    telefono: '1234',
    activo: true,
    empresaId: 'emp-1',
    password: 'secret-hash',
    createdAt: new Date('2025-01-01'),
    empresa: null
  };

  it('strips password from user object', () => {
    const result = getPublicUser(baseUser);
    expect(result).not.toHaveProperty('password');
  });

  it('sets empresa to null when user has no empresa', () => {
    const result = getPublicUser(baseUser);
    expect(result.empresa).toBeNull();
  });

  it('includes empresa fields when empresa exists', () => {
    const user = {
      ...baseUser,
      empresa: {
        id: 'emp-1',
        nombre: 'Clinica Test',
        nombreAplicacion: 'MiApp',
        logoDataUrl: null,
        faviconDataUrl: null,
        portadaLoginDataUrl: null,
        colorPrimario: '#2563eb',
        loginTitulo: null,
        loginSubtitulo: null,
        slug: 'clinica-test',
        razonSocial: null,
        cuit: null,
        email: null,
        telefono: null,
        direccion: null,
        pieReportes: null,
        condicionesTexto: null,
        planComercial: 'BASE',
        abonoBaseMensual: 70000,
        ultimoMontoCobrado: null,
        ultimoPagoAbono: null,
        proximoVencimientoAbono: null,
        suspensionAutomaticaMora: false,
        diasGraciaMora: 7,
        moduloPacientes: true,
        moduloFacturacion: false,
        moduloGastos: false,
        moduloAuditoria: false,
        moduloBranding: false,
        moduloReportes: false,
        moduloAgenda: true,
        moduloCaja: false
      }
    };

    const result = getPublicUser(user);
    expect(result.empresa.nombre).toBe('Clinica Test');
    expect(result.empresa.slug).toBe('clinica-test');
    expect(result.empresa.resumenComercial).toBeDefined();
    expect(result.empresa.resumenComercial.estadoCobro).toBe('SIN_CONFIGURAR');
    expect(result.empresa.resumenComercial.totalMensual).toBeGreaterThanOrEqual(0);
  });

  it('preserves all expected top-level fields', () => {
    const result = getPublicUser(baseUser);
    expect(result.id).toBe('u-1');
    expect(result.email).toBe('doc@test.com');
    expect(result.role).toBe('DOCTOR');
    expect(result.especialidad).toBe('Psiquiatria');
    expect(result.createdAt).toEqual(new Date('2025-01-01'));
  });
});

describe('buildUserToken', () => {
  const secret = 'test-jwt-secret-key-for-testing';
  const options = { expiresIn: '1h', issuer: 'test', audience: 'test-client' };

  const user = {
    id: 'u-1',
    email: 'admin@test.com',
    role: 'ADMIN',
    empresaId: 'emp-1',
    empresa: { slug: 'clinica-test' }
  };

  it('creates a valid JWT with expected payload fields', () => {
    const token = buildUserToken(user, secret, options);
    const decoded = jwt.verify(token, secret, { issuer: 'test', audience: 'test-client' });
    expect(decoded.id).toBe('u-1');
    expect(decoded.email).toBe('admin@test.com');
    expect(decoded.role).toBe('ADMIN');
    expect(decoded.empresaId).toBe('emp-1');
    expect(decoded.empresaSlug).toBe('clinica-test');
  });

  it('handles user without empresa', () => {
    const superadmin = { id: 'u-2', email: 'super@test.com', role: 'SUPERADMIN', empresaId: null };
    const token = buildUserToken(superadmin, secret, options);
    const decoded = jwt.verify(token, secret, { issuer: 'test', audience: 'test-client' });
    expect(decoded.empresaId).toBeNull();
    expect(decoded.empresaSlug).toBeNull();
  });

  it('sets empresaSlug from empresa.slug', () => {
    const token = buildUserToken(user, secret, options);
    const decoded = jwt.verify(token, secret, { issuer: 'test', audience: 'test-client' });
    expect(decoded.empresaSlug).toBe('clinica-test');
  });
});
