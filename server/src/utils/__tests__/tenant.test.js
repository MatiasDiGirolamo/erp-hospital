import { describe, expect, it } from 'vitest';
import {
  buildEmpresaData,
  ensureEmpresaAccess,
  isSuperAdmin,
  requireEmpresaId,
  withEmpresaScope
} from '../tenant.js';

const superadminReq = { user: { role: 'SUPERADMIN', empresaId: 'emp-1' } };
const adminReq = { user: { role: 'ADMIN', empresaId: 'emp-1' } };
const doctorReq = { user: { role: 'DOCTOR', empresaId: 'emp-2' } };

describe('isSuperAdmin', () => {
  it('returns true for SUPERADMIN role', () => {
    expect(isSuperAdmin(superadminReq)).toBe(true);
  });

  it('returns false for other roles', () => {
    expect(isSuperAdmin(adminReq)).toBe(false);
    expect(isSuperAdmin(doctorReq)).toBe(false);
  });

  it('handles missing user', () => {
    expect(isSuperAdmin({})).toBe(false);
    expect(isSuperAdmin({ user: null })).toBe(false);
  });
});

describe('requireEmpresaId', () => {
  it('returns null for SUPERADMIN', () => {
    expect(requireEmpresaId(superadminReq)).toBeNull();
  });

  it('returns empresaId for regular user', () => {
    expect(requireEmpresaId(adminReq)).toBe('emp-1');
    expect(requireEmpresaId(doctorReq)).toBe('emp-2');
  });
});

describe('withEmpresaScope', () => {
  it('returns where unchanged for SUPERADMIN', () => {
    const where = { estado: 'ACTIVO' };
    expect(withEmpresaScope(superadminReq, where)).toEqual({ estado: 'ACTIVO' });
  });

  it('adds empresaId for regular user', () => {
    const where = { estado: 'ACTIVO' };
    const result = withEmpresaScope(adminReq, where);
    expect(result).toEqual({ estado: 'ACTIVO', empresaId: 'emp-1' });
  });

  it('supports custom field name', () => {
    const result = withEmpresaScope(adminReq, {}, 'myEmpresaField');
    expect(result).toHaveProperty('myEmpresaField', 'emp-1');
  });

  it('defaults where to empty object', () => {
    const result = withEmpresaScope(adminReq);
    expect(result).toEqual({ empresaId: 'emp-1' });
  });
});

describe('ensureEmpresaAccess', () => {
  it('grants SUPERADMIN access to any empresa', () => {
    expect(ensureEmpresaAccess(superadminReq, 'emp-999')).toBe(true);
  });

  it('grants access when empresaId matches', () => {
    expect(ensureEmpresaAccess(adminReq, 'emp-1')).toBe(true);
  });

  it('denies access when empresaId differs', () => {
    expect(ensureEmpresaAccess(adminReq, 'emp-2')).toBe(false);
  });

  it('denies access when empresaId is null', () => {
    expect(ensureEmpresaAccess(adminReq, null)).toBe(false);
  });
});

describe('buildEmpresaData', () => {
  it('returns empty object for SUPERADMIN', () => {
    expect(buildEmpresaData(superadminReq)).toEqual({});
  });

  it('returns { empresaId } for regular user', () => {
    expect(buildEmpresaData(adminReq)).toEqual({ empresaId: 'emp-1' });
  });
});
