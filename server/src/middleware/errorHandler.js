import { logger } from '../config/logger.js';

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    path: req.path
  });
};

export const errorHandler = (err, req, res, _next) => {
  const status = err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';

  logger.error('Unhandled request error', {
    path: req.path,
    method: req.method,
    status,
    error: err.message,
    stack: !isProd ? err.stack : undefined
  });

  const responseError = status >= 500 && isProd
    ? 'Error interno del servidor'
    : err.message || 'Error interno del servidor';

  res.status(status).json({
    error: responseError,
    ...(!isProd && { stack: err.stack })
  });
};
