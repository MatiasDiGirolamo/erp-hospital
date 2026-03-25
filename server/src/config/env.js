const isPlaceholder = (value = '') => (
  value.includes('cambiar_esto')
  || value.includes('tu_clave')
  || value.includes('example.com')
  || value.includes('localhost:5173')
  || value.includes('tu-email')
);

const getEnvNumber = (name, fallback) => {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const securityConfig = {
  jwtIssuer: process.env.JWT_ISSUER || 'hospital-adicciones-api',
  jwtAudience: process.env.JWT_AUDIENCE || 'hospital-adicciones-client',
  maxRequestBodyMb: getEnvNumber('MAX_REQUEST_BODY_MB', 15),
  apiRateLimitWindowMs: getEnvNumber('API_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
  apiRateLimitMax: getEnvNumber('API_RATE_LIMIT_MAX', 400),
  authRateLimitWindowMs: getEnvNumber('AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
  authRateLimitMax: getEnvNumber('AUTH_RATE_LIMIT_MAX', 20),
  trustProxy: getEnvNumber('TRUST_PROXY', 0)
};

export const getAllowedOrigins = () => {
  const raw = process.env.FRONTEND_URL || 'http://localhost:5173';
  return raw.split(',').map((item) => item.trim()).filter(Boolean);
};

export const validateSecurityEnv = () => {
  const problems = [];
  const warnings = [];
  const jwtSecret = process.env.JWT_SECRET || '';

  if (!jwtSecret) {
    problems.push('JWT_SECRET no esta configurado');
  } else if (jwtSecret.length < 32 || isPlaceholder(jwtSecret)) {
    const message = 'JWT_SECRET es debil o sigue en valor de ejemplo';
    if ((process.env.NODE_ENV || 'development') === 'production') {
      problems.push(message);
    } else {
      warnings.push(message);
    }
  }

  if (!process.env.DATABASE_URL) {
    problems.push('DATABASE_URL no esta configurado');
  }

  if (!process.env.FRONTEND_URL) {
    warnings.push('FRONTEND_URL no esta configurado; se usara http://localhost:5173');
  }

  return { problems, warnings };
};
