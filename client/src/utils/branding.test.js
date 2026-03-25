import { afterEach, describe, expect, it } from 'vitest';
import { applyBrandingTheme, DEFAULT_BRANDING, normalizeBranding } from './branding';

describe('branding utils', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('style');
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) {
      favicon.remove();
    }
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.remove();
    }
  });

  it('normalizes branding with defaults', () => {
    const branding = normalizeBranding({ nombreAplicacion: 'Clinica Norte' });

    expect(branding.nombreAplicacion).toBe('Clinica Norte');
    expect(branding.colorPrimario).toBe(DEFAULT_BRANDING.colorPrimario);
    expect(branding.loginTitulo).toBe(DEFAULT_BRANDING.loginTitulo);
  });

  it('applies color palette, favicon and theme-color meta', () => {
    const branding = applyBrandingTheme({
      colorPrimario: '#0f766e',
      faviconDataUrl: 'data:image/png;base64,abc123'
    });

    expect(branding.colorPrimario).toBe('#0f766e');
    expect(document.documentElement.style.getPropertyValue('--color-primary-600')).not.toBe('');
    expect(document.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe(
      'data:image/png;base64,abc123'
    );
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      '#0f766e'
    );
  });
});
