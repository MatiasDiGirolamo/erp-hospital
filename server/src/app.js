import express from 'express';
import authRoutes from './routes/authRoutes.js';
import empresaRoutes from './routes/empresaRoutes.js';
import userRoutes from './routes/userRoutes.js';
import pacienteRoutes from './routes/pacienteRoutes.js';
import historiaClinicaRoutes from './routes/historiaClinicaRoutes.js';
import planRoutes from './routes/planRoutes.js';
import pagoRoutes from './routes/pagoRoutes.js';
import obraSocialRoutes from './routes/obraSocialRoutes.js';
import gastoRoutes from './routes/gastoRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import turnoRoutes from './routes/turnoRoutes.js';
import cajaRoutes from './routes/cajaRoutes.js';
import notificacionRoutes from './routes/notificacionRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRateLimiter, authRateLimiter, corsMiddleware, helmetMiddleware } from './middleware/security.js';
import { securityConfig } from './config/env.js';

export const createApp = () => {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', securityConfig.trustProxy);

  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(express.json({ limit: `${securityConfig.maxRequestBodyMb}mb` }));
  app.use(express.urlencoded({ extended: true, limit: `${securityConfig.maxRequestBodyMb}mb` }));
  app.use(apiRateLimiter);

  app.use('/api/auth', authRateLimiter, authRoutes);
  app.use('/api/empresas', empresaRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/pacientes', pacienteRoutes);
  app.use('/api/historias-clinicas', historiaClinicaRoutes);
  app.use('/api/planes', planRoutes);
  app.use('/api/pagos', pagoRoutes);
  app.use('/api/obras-sociales', obraSocialRoutes);
  app.use('/api/gastos', gastoRoutes);
  app.use('/api/auditoria', auditRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/notificaciones', notificacionRoutes);
  app.use('/api/export', exportRoutes);
  app.use('/api/turnos', turnoRoutes);
  app.use('/api/caja', cajaRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'OK',
      message: 'API de gestion clinica funcionando correctamente',
      timestamp: new Date().toISOString()
    });
  });

  app.get('/', (_req, res) => {
    res.json({
      message: 'API SaaS de gestion clinica',
      version: '1.0.0',
      endpoints: {
        auth: '/api/auth',
        empresas: '/api/empresas',
        users: '/api/users',
        pacientes: '/api/pacientes',
        historias: '/api/historias-clinicas',
        planes: '/api/planes',
        pagos: '/api/pagos',
        obrasSociales: '/api/obras-sociales',
        gastos: '/api/gastos',
        auditoria: '/api/auditoria',
        dashboard: '/api/dashboard',
        notificaciones: '/api/notificaciones',
        export: '/api/export',
        turnos: '/api/turnos',
        caja: '/api/caja'
      }
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
