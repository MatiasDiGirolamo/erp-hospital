import { describe, expect, it } from 'vitest';
import {
  calcularProximaActualizacionIndec,
  construirDatosPaciente,
  prepararObrasSociales,
  sumarMeses,
  toBoolean,
  toDateOrNull,
  toFloatOrNull,
  validarAccesoPaciente,
  validarIngresoPaciente
} from '../pacienteService.js';

// --- Parsers ---

describe('toDateOrNull', () => {
  it('returns null for falsy values', () => {
    expect(toDateOrNull(null)).toBeNull();
    expect(toDateOrNull(undefined)).toBeNull();
    expect(toDateOrNull('')).toBeNull();
    expect(toDateOrNull(0)).toBeNull();
  });

  it('parses valid ISO date string', () => {
    const result = toDateOrNull('2025-06-15T10:00:00Z');
    expect(result).toBeInstanceOf(Date);
    expect(result.getFullYear()).toBe(2025);
  });

  it('returns null for invalid date string', () => {
    expect(toDateOrNull('not-a-date')).toBeNull();
    expect(toDateOrNull('abc123')).toBeNull();
  });
});

describe('toFloatOrNull', () => {
  it('returns null for undefined/null/empty', () => {
    expect(toFloatOrNull(undefined)).toBeNull();
    expect(toFloatOrNull(null)).toBeNull();
    expect(toFloatOrNull('')).toBeNull();
  });

  it('parses numeric strings', () => {
    expect(toFloatOrNull('123.45')).toBe(123.45);
    expect(toFloatOrNull('0')).toBe(0);
  });

  it('returns null for NaN-producing values', () => {
    expect(toFloatOrNull('abc')).toBeNull();
    expect(toFloatOrNull('12abc')).toBeNull();
  });

  it('handles number input directly', () => {
    expect(toFloatOrNull(42)).toBe(42);
    expect(toFloatOrNull(0)).toBe(0);
  });
});

describe('toBoolean', () => {
  it('returns fallback for undefined/null', () => {
    expect(toBoolean(undefined)).toBe(false);
    expect(toBoolean(null)).toBe(false);
    expect(toBoolean(undefined, true)).toBe(true);
  });

  it('handles boolean input directly', () => {
    expect(toBoolean(true)).toBe(true);
    expect(toBoolean(false)).toBe(false);
  });

  it('parses string "true"/"false"/"1"/"0"', () => {
    expect(toBoolean('true')).toBe(true);
    expect(toBoolean('false')).toBe(false);
    expect(toBoolean('1')).toBe(true);
    expect(toBoolean('0')).toBe(false);
    expect(toBoolean(' TRUE ')).toBe(true);
  });

  it('parses number 1/0', () => {
    expect(toBoolean(1)).toBe(true);
    expect(toBoolean(0)).toBe(false);
  });

  it('returns fallback for unrecognized values', () => {
    expect(toBoolean('yes')).toBe(false);
    expect(toBoolean('yes', true)).toBe(true);
    expect(toBoolean(2)).toBe(false);
  });
});

// --- Date calculations ---

describe('sumarMeses', () => {
  it('adds months correctly', () => {
    const result = sumarMeses(new Date(2025, 0, 15), 4);
    expect(result.getMonth()).toBe(4); // May
    expect(result.getDate()).toBe(15);
  });

  it('handles year rollover', () => {
    const result = sumarMeses(new Date(2025, 10, 15), 4);
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(2); // Mar
  });
});

describe('calcularProximaActualizacionIndec', () => {
  const ref = new Date(2025, 0, 1);

  it('returns null when not active', () => {
    expect(calcularProximaActualizacionIndec({
      activa: false,
      ultimaActualizacion: null,
      proximaActualizacion: null,
      fechaReferencia: ref
    })).toBeNull();
  });

  it('uses manual proximaActualizacion when provided', () => {
    const manual = new Date(2025, 6, 1);
    const result = calcularProximaActualizacionIndec({
      activa: true,
      ultimaActualizacion: null,
      proximaActualizacion: manual,
      fechaReferencia: ref
    });
    expect(result.getTime()).toBe(manual.getTime());
  });

  it('adds 4 months from ultimaActualizacion when no manual date', () => {
    const ultima = new Date(2025, 0, 15);
    const result = calcularProximaActualizacionIndec({
      activa: true,
      ultimaActualizacion: ultima,
      proximaActualizacion: null,
      fechaReferencia: ref
    });
    expect(result.getMonth()).toBe(4); // May
  });

  it('falls back to fechaReferencia when no ultimaActualizacion', () => {
    const result = calcularProximaActualizacionIndec({
      activa: true,
      ultimaActualizacion: null,
      proximaActualizacion: null,
      fechaReferencia: ref
    });
    expect(result.getMonth()).toBe(4); // May (Jan + 4)
  });
});

// --- Data preparation ---

describe('prepararObrasSociales', () => {
  it('returns undefined for non-array input', () => {
    expect(prepararObrasSociales(null)).toBeUndefined();
    expect(prepararObrasSociales('string')).toBeUndefined();
    expect(prepararObrasSociales(undefined)).toBeUndefined();
  });

  it('filters entries without obraSocialId or numeroAfiliado', () => {
    const input = [
      { obraSocialId: 'os-1', numeroAfiliado: '123' },
      { obraSocialId: null, numeroAfiliado: '456' },
      { obraSocialId: 'os-2' }
    ];
    const result = prepararObrasSociales(input);
    expect(result).toHaveLength(1);
    expect(result[0].obraSocialId).toBe('os-1');
  });

  it('maps planCobertura defaulting to null', () => {
    const input = [
      { obraSocialId: 'os-1', numeroAfiliado: '123', planCobertura: 'GOLD' },
      { obraSocialId: 'os-2', numeroAfiliado: '456' }
    ];
    const result = prepararObrasSociales(input);
    expect(result[0].planCobertura).toBe('GOLD');
    expect(result[1].planCobertura).toBeNull();
  });

  it('returns empty array for empty input', () => {
    expect(prepararObrasSociales([])).toEqual([]);
  });
});

// --- Validation ---

describe('validarIngresoPaciente', () => {
  it('requires montoIngreso for PRIVADO type', () => {
    const error = validarIngresoPaciente({
      tipoIngreso: 'PRIVADO',
      montoIngreso: null,
      fechaVencimientoIngreso: new Date(),
      obrasSociales: []
    });
    expect(error).toContain('monto');
  });

  it('requires fechaVencimientoIngreso for PRIVADO type', () => {
    const error = validarIngresoPaciente({
      tipoIngreso: 'PRIVADO',
      montoIngreso: 50000,
      fechaVencimientoIngreso: null,
      obrasSociales: []
    });
    expect(error).toContain('vencimiento');
  });

  it('requires at least one obra social for OBRA_SOCIAL type', () => {
    const error = validarIngresoPaciente({
      tipoIngreso: 'OBRA_SOCIAL',
      montoIngreso: null,
      fechaVencimientoIngreso: null,
      obrasSociales: []
    });
    expect(error).toContain('obra social');
  });

  it('returns null for valid PRIVADO input', () => {
    const error = validarIngresoPaciente({
      tipoIngreso: 'PRIVADO',
      montoIngreso: 50000,
      fechaVencimientoIngreso: new Date(),
      obrasSociales: []
    });
    expect(error).toBeNull();
  });

  it('returns null for valid OBRA_SOCIAL input', () => {
    const error = validarIngresoPaciente({
      tipoIngreso: 'OBRA_SOCIAL',
      montoIngreso: null,
      fechaVencimientoIngreso: null,
      obrasSociales: [{ obraSocialId: 'os-1' }]
    });
    expect(error).toBeNull();
  });
});

// --- Data construction ---

describe('construirDatosPaciente', () => {
  const ref = new Date(2025, 0, 1);

  it('defaults tipoIngreso to PRIVADO on create', () => {
    const result = construirDatosPaciente({
      body: { nombre: 'Juan', apellido: 'Perez', dni: '12345' },
      fechaReferencia: ref
    });
    expect(result.tipoIngreso).toBe('PRIVADO');
  });

  it('sets boolean document flags to false on create', () => {
    const result = construirDatosPaciente({
      body: { nombre: 'Juan', apellido: 'Perez', dni: '12345' },
      fechaReferencia: ref
    });
    expect(result.contratoAdmisionFirmado).toBe(false);
    expect(result.consentimientoInformadoFirmado).toBe(false);
    expect(result.cesionDerechosFirmada).toBe(false);
  });

  it('strips undefined keys for update payloads', () => {
    const result = construirDatosPaciente({
      body: { nombre: 'Juan' },
      fechaReferencia: ref,
      isUpdate: true
    });
    expect(result).toHaveProperty('nombre');
    expect(result).not.toHaveProperty('apellido');
    expect(result).not.toHaveProperty('contratoAdmisionFirmado');
  });

  it('clears montoIngreso/fechaVencimiento for OBRA_SOCIAL type', () => {
    const result = construirDatosPaciente({
      body: {
        nombre: 'Juan',
        apellido: 'Perez',
        dni: '12345',
        tipoIngreso: 'OBRA_SOCIAL',
        montoIngreso: '50000',
        fechaVencimientoIngreso: '2025-12-31'
      },
      fechaReferencia: ref
    });
    expect(result.montoIngreso).toBeNull();
    expect(result.fechaVencimientoIngreso).toBeNull();
  });

  it('enables INDEC by default for PRIVADO create', () => {
    const result = construirDatosPaciente({
      body: { nombre: 'Juan', apellido: 'Perez', dni: '12345' },
      fechaReferencia: ref
    });
    expect(result.actualizacionIndecActiva).toBe(true);
    expect(result.ultimaActualizacionIndec).toEqual(ref);
    expect(result.proximaActualizacionIndec).toBeInstanceOf(Date);
  });

  it('disables INDEC for non-PRIVADO on create', () => {
    const result = construirDatosPaciente({
      body: { nombre: 'Juan', apellido: 'Perez', dni: '12345', tipoIngreso: 'OBRA_SOCIAL' },
      fechaReferencia: ref
    });
    expect(result.actualizacionIndecActiva).toBe(false);
  });

  it('parses montoIngreso as float', () => {
    const result = construirDatosPaciente({
      body: { nombre: 'Juan', apellido: 'Perez', dni: '12345', montoIngreso: '150000.50' },
      fechaReferencia: ref
    });
    expect(result.montoIngreso).toBe(150000.50);
  });
});

// --- Access control ---

describe('validarAccesoPaciente', () => {
  const superadmin = { role: 'SUPERADMIN', empresaId: 'emp-1', id: 'u-1' };
  const admin = { role: 'ADMIN', empresaId: 'emp-1', id: 'u-2' };
  const doctor = { role: 'DOCTOR', empresaId: 'emp-1', id: 'doc-1' };

  const paciente = { empresaId: 'emp-1', doctorId: 'doc-1' };
  const pacienteOtraEmpresa = { empresaId: 'emp-2', doctorId: 'doc-1' };

  it('grants SUPERADMIN access always', () => {
    expect(validarAccesoPaciente(superadmin, pacienteOtraEmpresa)).toBe(true);
  });

  it('denies cross-empresa access for non-superadmin', () => {
    expect(validarAccesoPaciente(admin, pacienteOtraEmpresa)).toBe(false);
  });

  it('denies DOCTOR access to other doctors patient', () => {
    const otherDoc = { role: 'DOCTOR', empresaId: 'emp-1', id: 'doc-2' };
    expect(validarAccesoPaciente(otherDoc, paciente)).toBe(false);
  });

  it('grants DOCTOR access to own patient', () => {
    expect(validarAccesoPaciente(doctor, paciente)).toBe(true);
  });

  it('grants ADMIN access within same empresa', () => {
    expect(validarAccesoPaciente(admin, paciente)).toBe(true);
  });
});
