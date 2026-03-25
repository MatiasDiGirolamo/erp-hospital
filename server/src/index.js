import dotenv from 'dotenv';
import { iniciarCronJobs } from './services/cronJobs.js';
import { logger } from './config/logger.js';
import { createApp } from './app.js';
import { validateSecurityEnv } from './config/env.js';

dotenv.config();

const { problems, warnings } = validateSecurityEnv();
warnings.forEach((warning) => logger.warn('Security configuration warning', { warning }));

if (problems.length > 0 && process.env.NODE_ENV === 'production') {
  problems.forEach((problem) => logger.error('Security configuration error', { problem }));
  throw new Error('La configuracion de seguridad es invalida para produccion');
}

const app = createApp();
const PORT = process.env.PORT || 5000;

export const startServer = () =>
  app.listen(PORT, () => {
    logger.info('Server started', {
      port: PORT,
      environment: process.env.NODE_ENV || 'development',
      frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173'
    });

    if (process.env.NODE_ENV !== 'test') {
      iniciarCronJobs();
    }
  });

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
