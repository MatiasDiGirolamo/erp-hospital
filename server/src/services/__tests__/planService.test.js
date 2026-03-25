import { describe, expect, it } from 'vitest';
import { calcularFechaVencimiento, canAccessPlan, determinarEstadoPago } from '../planService.js';

describe('calcularFechaVencimiento', () => {
  it('adds 1 month for MENSUAL', () => {
    const result = calcularFechaVencimiento(new Date(2025, 0, 15), 'MENSUAL');
    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(1); // Feb
    expect(result.getDate()).toBe(15);
  });

  it('adds 3 months for TRES_MESES', () => {
    const result = calcularFechaVencimiento(new Date(2025, 0, 15), 'TRES_MESES');
    expect(result.getMonth()).toBe(3); // Apr
    expect(result.getDate()).toBe(15);
  });

  it('adds 6 months for SEIS_MESES', () => {
    const result = calcularFechaVencimiento(new Date(2025, 0, 15), 'SEIS_MESES');
    expect(result.getMonth()).toBe(6); // Jul
    expect(result.getDate()).toBe(15);
  });

  it('returns same date for unknown duration', () => {
    const result = calcularFechaVencimiento(new Date(2025, 2, 10), 'ANUAL');
    expect(result.getMonth()).toBe(2); // Mar unchanged
    expect(result.getDate()).toBe(10);
  });

  it('handles end-of-month rollover (Jan 31 + 1 month)', () => {
    const start = new Date(2025, 0, 31);
    const result = calcularFechaVencimiento(start, 'MENSUAL');
    expect(result.getTime()).toBeGreaterThan(start.getTime());
  });

  it('handles year rollover (Nov + 3 months)', () => {
    const result = calcularFechaVencimiento(new Date(2025, 10, 15), 'TRES_MESES');
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(1); // Feb 2026
  });

  it('accepts string date input', () => {
    const result = calcularFechaVencimiento('2025-01-15T00:00:00', 'MENSUAL');
    expect(result.getMonth()).toBe(1);
  });
});

describe('determinarEstadoPago', () => {
  it('returns VENCIDO when fecha is in the past', () => {
    const yesterday = new Date('2025-01-01');
    const now = new Date('2025-01-03');
    expect(determinarEstadoPago(yesterday, now)).toBe('VENCIDO');
  });

  it('returns POR_VENCER when 7 or fewer days remain', () => {
    const now = new Date('2025-01-01');
    const in5Days = new Date('2025-01-06');
    expect(determinarEstadoPago(in5Days, now)).toBe('POR_VENCER');
  });

  it('returns POR_VENCER on exactly day 7', () => {
    const now = new Date('2025-01-01');
    const in7Days = new Date('2025-01-08');
    expect(determinarEstadoPago(in7Days, now)).toBe('POR_VENCER');
  });

  it('returns AL_DIA when more than 7 days remain', () => {
    const now = new Date('2025-01-01');
    const in30Days = new Date('2025-01-31');
    expect(determinarEstadoPago(in30Days, now)).toBe('AL_DIA');
  });

  it('returns POR_VENCER when vencimiento is today (0 days)', () => {
    const now = new Date('2025-06-15T12:00:00');
    const sameDay = new Date('2025-06-15T12:00:00');
    expect(determinarEstadoPago(sameDay, now)).toBe('POR_VENCER');
  });

  it('accepts string dates', () => {
    const now = new Date('2025-01-01');
    expect(determinarEstadoPago('2024-12-01', now)).toBe('VENCIDO');
  });
});

describe('canAccessPlan', () => {
  const superadmin = { role: 'SUPERADMIN', empresaId: 'emp-1', id: 'u-1' };
  const admin = { role: 'ADMIN', empresaId: 'emp-1', id: 'u-2' };
  const doctor = { role: 'DOCTOR', empresaId: 'emp-1', id: 'doc-1' };
  const otherDoctor = { role: 'DOCTOR', empresaId: 'emp-1', id: 'doc-2' };

  const paciente = { empresaId: 'emp-1', doctorId: 'doc-1' };
  const pacienteOtraEmpresa = { empresaId: 'emp-2', doctorId: 'doc-1' };

  it('grants SUPERADMIN access regardless of empresa', () => {
    expect(canAccessPlan(superadmin, pacienteOtraEmpresa)).toBe(true);
  });

  it('grants ADMIN access within same empresa', () => {
    expect(canAccessPlan(admin, paciente)).toBe(true);
  });

  it('denies access when empresaId does not match', () => {
    expect(canAccessPlan(admin, pacienteOtraEmpresa)).toBe(false);
  });

  it('grants DOCTOR access to own patient', () => {
    expect(canAccessPlan(doctor, paciente)).toBe(true);
  });

  it('denies DOCTOR access to another doctors patient', () => {
    expect(canAccessPlan(otherDoctor, paciente)).toBe(false);
  });
});
