import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { getAllowedOrigins, securityConfig } from '../config/env.js';

const RATE_LIMIT_MESSAGE = {
  error: 'Demasiadas solicitudes. Intenta nuevamente en unos minutos.'
};

const allowedOrigins = getAllowedOrigins();

export const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  }
});

export const helmetMiddleware = helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: false
});

export const apiRateLimiter = rateLimit({
  windowMs: securityConfig.apiRateLimitWindowMs,
  max: securityConfig.apiRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: RATE_LIMIT_MESSAGE,
  skip: (req) => req.path === '/api/health'
});

export const authRateLimiter = rateLimit({
  windowMs: securityConfig.authRateLimitWindowMs,
  max: securityConfig.authRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: RATE_LIMIT_MESSAGE
});
