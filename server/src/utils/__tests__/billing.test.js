import { describe, expect, it } from 'vitest';
import {
  buildPlanPresetPayload,
  COMMERCIAL_PLAN_PRESETS,
  getEstadoCobro,
  getEstadoServicio,
  getModulePricing,
  getPlanPreset,
  getTotalMensualEmpresa,
  isEmpresaSuspendedByDebt
} from '../billing.js';

const makeEmpresa = (overrides = {}) => ({
  activa: true,
  abonoBaseMensual: 70000,
  moduloPacientes: true,
  precioModuloPacientes: 25000,
  moduloFacturacion: false,
  precioModuloFacturacion: 0,
  moduloGastos: false,
  precioModuloGastos: 0,
  moduloAuditoria: false,
  precioModuloAuditoria: 0,
  moduloBranding: false,
  precioModuloBranding: 0,
  moduloReportes: false,
  precioModuloReportes: 0,
  moduloAgenda: true,
  precioModuloAgenda: 12000,
  moduloCaja: false,
  precioModuloCaja: 0,
  proximoVencimientoAbono: null,
  suspensionAutomaticaMora: false,
  diasGraciaMora: 7,
  ...overrides
});

describe('getModulePricing', () => {
  it('returns 8 module entries', () => {
    const result = getModulePricing(makeEmpresa());
    expect(result).toHaveLength(8);
  });

  it('reflects enabled/disabled state', () => {
    const result = getModulePricing(makeEmpresa());
    const pacientes = result.find((m) => m.key === 'moduloPacientes');
    const facturacion = result.find((m) => m.key === 'moduloFacturacion');
    expect(pacientes.enabled).toBe(true);
    expect(pacientes.price).toBe(25000);
    expect(facturacion.enabled).toBe(false);
  });

  it('handles null/undefined empresa gracefully', () => {
    const result = getModulePricing(null);
    expect(result).toHaveLength(8);
    result.forEach((m) => {
      expect(m.enabled).toBe(false);
      expect(m.price).toBe(0);
    });
  });
});

describe('getTotalMensualEmpresa', () => {
  it('sums abonoBaseMensual + enabled module prices', () => {
    const total = getTotalMensualEmpresa(makeEmpresa());
    expect(total).toBe(107000); // 70000 + 25000 + 12000
  });

  it('returns 0 for empresa with no pricing', () => {
    expect(getTotalMensualEmpresa(null)).toBe(0);
    expect(getTotalMensualEmpresa({})).toBe(0);
  });

  it('ignores disabled module prices', () => {
    const empresa = makeEmpresa({
      moduloPacientes: false,
      precioModuloPacientes: 50000
    });
    const total = getTotalMensualEmpresa(empresa);
    expect(total).toBe(82000); // 70000 + 0 + 12000
  });
});

describe('getEstadoCobro', () => {
  it('returns SIN_CONFIGURAR when no proximoVencimientoAbono', () => {
    expect(getEstadoCobro(makeEmpresa())).toBe('SIN_CONFIGURAR');
  });

  it('returns INACTIVA when empresa is inactive', () => {
    expect(getEstadoCobro(makeEmpresa({
      activa: false,
      proximoVencimientoAbono: new Date(Date.now() + 30 * 86400000)
    }))).toBe('INACTIVA');
  });

  it('returns VENCIDO when past due', () => {
    expect(getEstadoCobro(makeEmpresa({
      proximoVencimientoAbono: new Date(Date.now() - 2 * 86400000)
    }))).toBe('VENCIDO');
  });

  it('returns POR_VENCER within 7 days', () => {
    expect(getEstadoCobro(makeEmpresa({
      proximoVencimientoAbono: new Date(Date.now() + 3 * 86400000)
    }))).toBe('POR_VENCER');
  });

  it('returns AL_DIA when more than 7 days remain', () => {
    expect(getEstadoCobro(makeEmpresa({
      proximoVencimientoAbono: new Date(Date.now() + 30 * 86400000)
    }))).toBe('AL_DIA');
  });
});

describe('getEstadoServicio', () => {
  it('returns INACTIVA for inactive empresa', () => {
    expect(getEstadoServicio(makeEmpresa({ activa: false }))).toBe('INACTIVA');
  });

  it('returns PENDIENTE_CONFIGURACION when SIN_CONFIGURAR', () => {
    expect(getEstadoServicio(makeEmpresa())).toBe('PENDIENTE_CONFIGURACION');
  });

  it('returns OPERATIVA when not overdue', () => {
    expect(getEstadoServicio(makeEmpresa({
      proximoVencimientoAbono: new Date(Date.now() + 30 * 86400000)
    }))).toBe('OPERATIVA');
  });

  it('returns MORA when overdue but within grace period', () => {
    expect(getEstadoServicio(makeEmpresa({
      proximoVencimientoAbono: new Date(Date.now() - 2 * 86400000),
      suspensionAutomaticaMora: true,
      diasGraciaMora: 7
    }))).toBe('MORA');
  });

  it('returns SUSPENDIDA_MORA when past grace period with auto-suspension', () => {
    expect(getEstadoServicio(makeEmpresa({
      proximoVencimientoAbono: new Date(Date.now() - 15 * 86400000),
      suspensionAutomaticaMora: true,
      diasGraciaMora: 3
    }))).toBe('SUSPENDIDA_MORA');
  });

  it('returns MORA (not suspended) when auto-suspension is off', () => {
    expect(getEstadoServicio(makeEmpresa({
      proximoVencimientoAbono: new Date(Date.now() - 15 * 86400000),
      suspensionAutomaticaMora: false,
      diasGraciaMora: 3
    }))).toBe('MORA');
  });
});

describe('isEmpresaSuspendedByDebt', () => {
  it('returns true when SUSPENDIDA_MORA', () => {
    expect(isEmpresaSuspendedByDebt(makeEmpresa({
      proximoVencimientoAbono: new Date(Date.now() - 15 * 86400000),
      suspensionAutomaticaMora: true,
      diasGraciaMora: 3
    }))).toBe(true);
  });

  it('returns false when OPERATIVA', () => {
    expect(isEmpresaSuspendedByDebt(makeEmpresa({
      proximoVencimientoAbono: new Date(Date.now() + 30 * 86400000)
    }))).toBe(false);
  });
});

describe('getPlanPreset', () => {
  it('returns preset for BASE', () => {
    const preset = getPlanPreset('BASE');
    expect(preset).toBeDefined();
    expect(preset.planComercial).toBe('BASE');
  });

  it('returns null for unknown plan', () => {
    expect(getPlanPreset('PREMIUM')).toBeNull();
    expect(getPlanPreset(null)).toBeNull();
  });
});

describe('buildPlanPresetPayload', () => {
  it('returns full preset payload for BASE', () => {
    const payload = buildPlanPresetPayload('BASE');
    expect(payload).toBeDefined();
    expect(payload.planComercial).toBe('BASE');
    expect(payload.abonoBaseMensual).toBe(70000);
    expect(payload.moduloPacientes).toBe(true);
    expect(payload.moduloFacturacion).toBe(false);
  });

  it('returns full preset for CLINICA', () => {
    const payload = buildPlanPresetPayload('CLINICA');
    expect(payload.planComercial).toBe('CLINICA');
    expect(payload.abonoBaseMensual).toBe(120000);
  });

  it('returns full preset for INSTITUCIONAL', () => {
    const payload = buildPlanPresetPayload('INSTITUCIONAL');
    expect(payload.planComercial).toBe('INSTITUCIONAL');
    expect(payload.moduloAuditoria).toBe(true);
  });

  it('returns null for unknown plan', () => {
    expect(buildPlanPresetPayload('UNKNOWN')).toBeNull();
  });
});

describe('COMMERCIAL_PLAN_PRESETS', () => {
  it('has BASE, CLINICA, and INSTITUCIONAL presets', () => {
    expect(COMMERCIAL_PLAN_PRESETS).toHaveProperty('BASE');
    expect(COMMERCIAL_PLAN_PRESETS).toHaveProperty('CLINICA');
    expect(COMMERCIAL_PLAN_PRESETS).toHaveProperty('INSTITUCIONAL');
  });
});
