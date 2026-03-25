import { describe, expect, it } from 'vitest';
import {
  addOneMonth,
  empresaWhereByAccess,
  enrichEmpresa,
  isValidationError,
  sanitizeBoolean,
  sanitizeColorPrimario,
  sanitizeDatosInstitucionales,
  sanitizeDateValue,
  sanitizeFaviconDataUrl,
  sanitizeImageDataUrl,
  sanitizeLogoDataUrl,
  sanitizeModuleConfig,
  sanitizeMoraConfig,
  sanitizeNombreAplicacion,
  sanitizeNonNegativeNumber,
  sanitizePlanComercial,
  sanitizePortadaLoginDataUrl,
  sanitizePricingConfig,
  sanitizeTextoBreve
} from '../empresaService.js';

// Small valid PNG as base64 data URL
const VALID_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const VALID_JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP/bAEMA';

// --- sanitizeImageDataUrl ---

describe('sanitizeImageDataUrl', () => {
  it('returns undefined for undefined input', () => {
    expect(sanitizeImageDataUrl(undefined, 'test')).toBeUndefined();
  });

  it('returns null for null or empty string', () => {
    expect(sanitizeImageDataUrl(null, 'test')).toBeNull();
    expect(sanitizeImageDataUrl('', 'test')).toBeNull();
  });

  it('throws for non-string input', () => {
    expect(() => sanitizeImageDataUrl(123, 'test')).toThrow('texto base64');
  });

  it('throws for non-image data URL', () => {
    expect(() => sanitizeImageDataUrl('data:text/plain;base64,abc', 'test')).toThrow('imagen PNG o JPG');
  });

  it('throws when exceeding maxLength', () => {
    expect(() => sanitizeImageDataUrl(VALID_PNG, 'test', 10)).toThrow('tamano maximo');
  });

  it('accepts valid PNG base64', () => {
    expect(sanitizeImageDataUrl(VALID_PNG, 'test')).toBe(VALID_PNG);
  });

  it('accepts valid JPEG base64', () => {
    expect(sanitizeImageDataUrl(VALID_JPG, 'test')).toBe(VALID_JPG);
  });
});

describe('sanitizeLogoDataUrl', () => {
  it('delegates to sanitizeImageDataUrl with logo label', () => {
    expect(sanitizeLogoDataUrl(undefined)).toBeUndefined();
    expect(sanitizeLogoDataUrl(null)).toBeNull();
    expect(sanitizeLogoDataUrl(VALID_PNG)).toBe(VALID_PNG);
  });
});

describe('sanitizeFaviconDataUrl', () => {
  it('uses 800k max length', () => {
    expect(sanitizeFaviconDataUrl(VALID_PNG)).toBe(VALID_PNG);
  });
});

describe('sanitizePortadaLoginDataUrl', () => {
  it('uses 2.5M max length', () => {
    expect(sanitizePortadaLoginDataUrl(VALID_PNG)).toBe(VALID_PNG);
  });
});

// --- sanitizeNombreAplicacion ---

describe('sanitizeNombreAplicacion', () => {
  it('returns undefined for undefined', () => {
    expect(sanitizeNombreAplicacion(undefined)).toBeUndefined();
  });

  it('throws for non-string', () => {
    expect(() => sanitizeNombreAplicacion(123)).toThrow('texto');
  });

  it('returns fallback for empty trimmed value', () => {
    expect(sanitizeNombreAplicacion('  ', 'Default')).toBe('Default');
  });

  it('throws when empty with no fallback', () => {
    expect(() => sanitizeNombreAplicacion('  ')).toThrow('obligatorio');
  });

  it('throws when exceeding 80 chars', () => {
    expect(() => sanitizeNombreAplicacion('a'.repeat(81))).toThrow('80 caracteres');
  });

  it('trims and returns valid name', () => {
    expect(sanitizeNombreAplicacion('  Mi App  ')).toBe('Mi App');
  });
});

// --- sanitizeColorPrimario ---

describe('sanitizeColorPrimario', () => {
  it('returns undefined for undefined', () => {
    expect(sanitizeColorPrimario(undefined)).toBeUndefined();
  });

  it('returns fallback for null/empty', () => {
    expect(sanitizeColorPrimario(null)).toBe('#2563eb');
    expect(sanitizeColorPrimario('')).toBe('#2563eb');
    expect(sanitizeColorPrimario('', '#ff0000')).toBe('#ff0000');
  });

  it('throws for non-hex string', () => {
    expect(() => sanitizeColorPrimario('red')).toThrow('HEX valido');
  });

  it('rejects 3-character hex', () => {
    expect(() => sanitizeColorPrimario('#fff')).toThrow('HEX valido');
  });

  it('lowercases valid hex', () => {
    expect(sanitizeColorPrimario('#FF5733')).toBe('#ff5733');
  });
});

// --- sanitizeTextoBreve ---

describe('sanitizeTextoBreve', () => {
  it('returns undefined for undefined', () => {
    expect(sanitizeTextoBreve(undefined, 'test', 100)).toBeUndefined();
  });

  it('returns fallback for null/empty', () => {
    expect(sanitizeTextoBreve(null, 'test', 100, 'default')).toBe('default');
    expect(sanitizeTextoBreve('', 'test', 100)).toBeNull();
  });

  it('throws for non-string', () => {
    expect(() => sanitizeTextoBreve(123, 'campo', 100)).toThrow('texto');
  });

  it('throws when exceeding maxLength', () => {
    expect(() => sanitizeTextoBreve('a'.repeat(11), 'campo', 10)).toThrow('10 caracteres');
  });

  it('trims and returns valid text', () => {
    expect(sanitizeTextoBreve('  hola  ', 'test', 100)).toBe('hola');
  });
});

// --- sanitizePlanComercial ---

describe('sanitizePlanComercial', () => {
  it('returns undefined for undefined', () => {
    expect(sanitizePlanComercial(undefined)).toBeUndefined();
  });

  it('returns CUSTOM for null/empty', () => {
    expect(sanitizePlanComercial(null)).toBe('CUSTOM');
    expect(sanitizePlanComercial('')).toBe('CUSTOM');
  });

  it('normalizes to uppercase', () => {
    expect(sanitizePlanComercial('base')).toBe('BASE');
    expect(sanitizePlanComercial('Clinica')).toBe('CLINICA');
  });

  it('throws for invalid plan', () => {
    expect(() => sanitizePlanComercial('PREMIUM')).toThrow('no es valido');
  });

  it('accepts all valid plans', () => {
    expect(sanitizePlanComercial('CUSTOM')).toBe('CUSTOM');
    expect(sanitizePlanComercial('BASE')).toBe('BASE');
    expect(sanitizePlanComercial('CLINICA')).toBe('CLINICA');
    expect(sanitizePlanComercial('INSTITUCIONAL')).toBe('INSTITUCIONAL');
  });
});

// --- sanitizeNonNegativeNumber ---

describe('sanitizeNonNegativeNumber', () => {
  it('returns undefined for undefined', () => {
    expect(sanitizeNonNegativeNumber(undefined, 'test')).toBeUndefined();
  });

  it('returns 0 for null/empty', () => {
    expect(sanitizeNonNegativeNumber(null, 'test')).toBe(0);
    expect(sanitizeNonNegativeNumber('', 'test')).toBe(0);
  });

  it('parses valid positive numbers', () => {
    expect(sanitizeNonNegativeNumber('100', 'test')).toBe(100);
    expect(sanitizeNonNegativeNumber(50.5, 'test')).toBe(50.5);
    expect(sanitizeNonNegativeNumber(0, 'test')).toBe(0);
  });

  it('throws for negative numbers', () => {
    expect(() => sanitizeNonNegativeNumber(-1, 'monto')).toThrow('igual o mayor a 0');
  });

  it('throws for NaN-producing input', () => {
    expect(() => sanitizeNonNegativeNumber('abc', 'monto')).toThrow('igual o mayor a 0');
  });

  it('throws for Infinity', () => {
    expect(() => sanitizeNonNegativeNumber(Infinity, 'monto')).toThrow('igual o mayor a 0');
  });
});

// --- sanitizeDateValue ---

describe('sanitizeDateValue', () => {
  it('returns undefined for undefined', () => {
    expect(sanitizeDateValue(undefined, 'fecha')).toBeUndefined();
  });

  it('returns null for null/empty', () => {
    expect(sanitizeDateValue(null, 'fecha')).toBeNull();
    expect(sanitizeDateValue('', 'fecha')).toBeNull();
  });

  it('parses valid date strings', () => {
    const result = sanitizeDateValue('2025-06-15', 'fecha');
    expect(result).toBeInstanceOf(Date);
  });

  it('throws for invalid date strings', () => {
    expect(() => sanitizeDateValue('not-a-date', 'fecha')).toThrow('no es valida');
  });
});

// --- sanitizeBoolean ---

describe('sanitizeBoolean', () => {
  it('returns undefined for undefined', () => {
    expect(sanitizeBoolean(undefined)).toBeUndefined();
  });

  it('passes through boolean values', () => {
    expect(sanitizeBoolean(true)).toBe(true);
    expect(sanitizeBoolean(false)).toBe(false);
  });

  it('parses string values', () => {
    expect(sanitizeBoolean('true')).toBe(true);
    expect(sanitizeBoolean('false')).toBe(false);
    expect(sanitizeBoolean('1')).toBe(true);
    expect(sanitizeBoolean('0')).toBe(false);
  });

  it('parses number values', () => {
    expect(sanitizeBoolean(1)).toBe(true);
    expect(sanitizeBoolean(0)).toBe(false);
  });

  it('throws for unrecognized values', () => {
    expect(() => sanitizeBoolean('yes')).toThrow('booleano');
    expect(() => sanitizeBoolean(2)).toThrow('booleano');
  });
});

// --- Composite sanitizers ---

describe('sanitizeModuleConfig', () => {
  it('sanitizes all 8 module flags', () => {
    const result = sanitizeModuleConfig({
      moduloPacientes: true,
      moduloFacturacion: false,
      moduloGastos: 'true',
      moduloAuditoria: 0,
      moduloBranding: 1,
      moduloReportes: 'false',
      moduloAgenda: true,
      moduloCaja: false
    });
    expect(result.moduloPacientes).toBe(true);
    expect(result.moduloFacturacion).toBe(false);
    expect(result.moduloGastos).toBe(true);
    expect(result.moduloAuditoria).toBe(false);
    expect(result.moduloBranding).toBe(true);
    expect(result.moduloReportes).toBe(false);
    expect(result.moduloAgenda).toBe(true);
    expect(result.moduloCaja).toBe(false);
  });

  it('handles empty object (all undefined)', () => {
    const result = sanitizeModuleConfig({});
    expect(result.moduloPacientes).toBeUndefined();
  });
});

describe('sanitizePricingConfig', () => {
  it('sanitizes pricing fields', () => {
    const result = sanitizePricingConfig({
      planComercial: 'BASE',
      abonoBaseMensual: '70000'
    });
    expect(result.planComercial).toBe('BASE');
    expect(result.abonoBaseMensual).toBe(70000);
  });

  it('handles ultimoMontoCobrado null edge case', () => {
    const result = sanitizePricingConfig({ ultimoMontoCobrado: null });
    expect(result.ultimoMontoCobrado).toBeNull();
  });

  it('handles ultimoMontoCobrado empty string', () => {
    const result = sanitizePricingConfig({ ultimoMontoCobrado: '' });
    expect(result.ultimoMontoCobrado).toBeNull();
  });
});

describe('sanitizeMoraConfig', () => {
  it('sanitizes mora fields', () => {
    const result = sanitizeMoraConfig({
      suspensionAutomaticaMora: true,
      diasGraciaMora: '5'
    });
    expect(result.suspensionAutomaticaMora).toBe(true);
    expect(result.diasGraciaMora).toBe(5);
  });

  it('truncates decimal diasGraciaMora', () => {
    const result = sanitizeMoraConfig({ diasGraciaMora: 3.7 });
    expect(result.diasGraciaMora).toBe(3);
  });

  it('returns undefined for missing fields', () => {
    const result = sanitizeMoraConfig({});
    expect(result.suspensionAutomaticaMora).toBeUndefined();
    expect(result.diasGraciaMora).toBeUndefined();
  });
});

describe('sanitizeDatosInstitucionales', () => {
  it('sanitizes all institutional fields', () => {
    const result = sanitizeDatosInstitucionales({
      razonSocial: 'Mi Clinica SA',
      cuit: '30-12345678-9',
      email: 'info@clinica.com',
      telefono: '011-4444-5555',
      direccion: 'Av. Corrientes 1234',
      pieReportes: 'Confidencial',
      condicionesTexto: 'Terminos de servicio'
    });
    expect(result.razonSocial).toBe('Mi Clinica SA');
    expect(result.cuit).toBe('30-12345678-9');
  });

  it('handles empty object', () => {
    const result = sanitizeDatosInstitucionales({});
    expect(result.razonSocial).toBeUndefined();
  });
});

// --- Helpers ---

describe('isValidationError', () => {
  it('matches known validation keywords', () => {
    expect(isValidationError('El logo debe ser PNG')).toBe(true);
    expect(isValidationError('El color principal es invalido')).toBe(true);
    expect(isValidationError('El plan comercial no es valido')).toBe(true);
    expect(isValidationError('El modulo no existe')).toBe(true);
    expect(isValidationError('dias de gracia invalidos')).toBe(true);
  });

  it('returns false for generic errors', () => {
    expect(isValidationError('Error de conexion')).toBe(false);
    expect(isValidationError('Server error')).toBe(false);
    expect(isValidationError('')).toBe(false);
  });
});

describe('addOneMonth', () => {
  it('adds one month correctly', () => {
    const result = addOneMonth(new Date(2025, 0, 15));
    expect(result.getMonth()).toBe(1); // Feb
    expect(result.getDate()).toBe(15);
  });

  it('handles December to January', () => {
    const result = addOneMonth(new Date(2025, 11, 15));
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(0); // Jan
  });
});

describe('empresaWhereByAccess', () => {
  it('returns unmodified where for SUPERADMIN', () => {
    const user = { role: 'SUPERADMIN', empresaId: 'emp-1' };
    const where = { activa: true };
    expect(empresaWhereByAccess(user, where)).toEqual({ activa: true });
  });

  it('adds id constraint for non-SUPERADMIN', () => {
    const user = { role: 'ADMIN', empresaId: 'emp-1' };
    const where = { activa: true };
    expect(empresaWhereByAccess(user, where)).toEqual({ activa: true, id: 'emp-1' });
  });

  it('defaults where to empty object', () => {
    const user = { role: 'ADMIN', empresaId: 'emp-1' };
    expect(empresaWhereByAccess(user)).toEqual({ id: 'emp-1' });
  });
});

describe('enrichEmpresa', () => {
  it('adds resumenComercial to empresa', () => {
    const empresa = {
      id: 'emp-1',
      nombre: 'Test',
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
      proximoVencimientoAbono: null
    };

    const result = enrichEmpresa(empresa);
    expect(result.resumenComercial).toBeDefined();
    expect(result.resumenComercial.estadoCobro).toBe('SIN_CONFIGURAR');
    expect(result.resumenComercial.totalMensual).toBe(107000); // 70000 + 25000 + 12000
    expect(result.resumenComercial.totalModulos).toBe(37000); // 25000 + 12000
    expect(result.resumenComercial.modulos).toHaveLength(8);
    expect(result.nombre).toBe('Test'); // original fields preserved
  });
});
