export const DEFAULT_BRANDING = {
  nombreAplicacion: 'Conexa Salud',
  logoDataUrl: null,
  faviconDataUrl: null,
  portadaLoginDataUrl: null,
  colorPrimario: '#2563eb',
  loginTitulo: 'ERP hospitalario modular',
  loginSubtitulo: 'Conecta operacion clinica, administracion y gestion en una sola plataforma.'
};

export const getSessionBranding = (empresa = null, role = null) => {
  if (!empresa || role === 'SUPERADMIN') {
    return {
      ...DEFAULT_BRANDING
    };
  }

  const rawAppName = typeof empresa.nombreAplicacion === 'string' ? empresa.nombreAplicacion.trim() : '';
  const shouldUseCompanyName = !rawAppName
    || (rawAppName === DEFAULT_BRANDING.nombreAplicacion && empresa.nombre);
  const visibleName = (
    (shouldUseCompanyName ? '' : rawAppName)
    || (typeof empresa.nombre === 'string' && empresa.nombre.trim())
    || 'Empresa'
  );

  const loginTitulo = empresa.loginTitulo && empresa.loginTitulo !== DEFAULT_BRANDING.loginTitulo
    ? empresa.loginTitulo
    : `Panel de ${visibleName}`;
  const loginSubtitulo = empresa.loginSubtitulo && empresa.loginSubtitulo !== DEFAULT_BRANDING.loginSubtitulo
    ? empresa.loginSubtitulo
    : 'Gestion interna de la institucion.';

  return {
    nombreAplicacion: visibleName,
    logoDataUrl: empresa.logoDataUrl || null,
    faviconDataUrl: empresa.faviconDataUrl || null,
    portadaLoginDataUrl: empresa.portadaLoginDataUrl || null,
    colorPrimario: empresa.colorPrimario || DEFAULT_BRANDING.colorPrimario,
    loginTitulo,
    loginSubtitulo
  };
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const hexToRgb = (hex) => {
  const normalized = hex.replace('#', '');
  const value = Number.parseInt(normalized, 16);

  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255
  };
};

const mixColor = (rgb, target, amount) => ({
  r: Math.round(rgb.r + (target.r - rgb.r) * amount),
  g: Math.round(rgb.g + (target.g - rgb.g) * amount),
  b: Math.round(rgb.b + (target.b - rgb.b) * amount)
});

const toCssRgb = ({ r, g, b }) => `${clamp(r, 0, 255)} ${clamp(g, 0, 255)} ${clamp(b, 0, 255)}`;

const buildPrimaryPalette = (hex) => {
  const base = hexToRgb(hex);
  const white = { r: 255, g: 255, b: 255 };
  const black = { r: 0, g: 0, b: 0 };

  return {
    50: toCssRgb(mixColor(base, white, 0.92)),
    100: toCssRgb(mixColor(base, white, 0.82)),
    200: toCssRgb(mixColor(base, white, 0.68)),
    300: toCssRgb(mixColor(base, white, 0.5)),
    400: toCssRgb(mixColor(base, white, 0.26)),
    500: toCssRgb(mixColor(base, white, 0.08)),
    600: toCssRgb(base),
    700: toCssRgb(mixColor(base, black, 0.16)),
    800: toCssRgb(mixColor(base, black, 0.3)),
    900: toCssRgb(mixColor(base, black, 0.42))
  };
};

const normalizeHex = (value) => {
  if (!value || typeof value !== 'string') return DEFAULT_BRANDING.colorPrimario;
  const trimmed = value.trim();
  return /^#([0-9a-fA-F]{6})$/.test(trimmed) ? trimmed.toLowerCase() : DEFAULT_BRANDING.colorPrimario;
};

export const normalizeBranding = (branding = {}) => ({
  ...DEFAULT_BRANDING,
  ...branding,
  colorPrimario: normalizeHex(branding.colorPrimario || branding.color_primario)
});

export const applyBrandingTheme = (branding = {}, options = {}) => {
  const normalized = options.preserveIdentity
    ? {
        ...branding,
        colorPrimario: normalizeHex(branding.colorPrimario || branding.color_primario)
      }
    : normalizeBranding(branding);
  const palette = buildPrimaryPalette(normalized.colorPrimario);
  const root = document.documentElement;

  Object.entries(palette).forEach(([step, value]) => {
    root.style.setProperty(`--color-primary-${step}`, value);
  });

  const faviconLink = document.querySelector('link[rel="icon"]') || (() => {
    const link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
    return link;
  })();

  faviconLink.type = normalized.faviconDataUrl?.startsWith('data:image/jpeg')
    ? 'image/jpeg'
    : normalized.faviconDataUrl?.startsWith('data:image/jpg')
      ? 'image/jpeg'
      : normalized.faviconDataUrl
        ? 'image/png'
        : 'image/svg+xml';
  faviconLink.href = normalized.faviconDataUrl || '/vite.svg';

  const themeMeta = document.querySelector('meta[name="theme-color"]') || (() => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
    return meta;
  })();

  themeMeta.setAttribute('content', normalized.colorPrimario);

  return normalized;
};
