import cron from 'node-cron';
import prisma from '../config/database.js';
import { enviarNotificacionPlanesPorVencer, enviarResumenAlertasOperativas, canSendEmail } from './emailService.js';
import { actualizarEstadosPago } from '../controllers/planController.js';
import { actualizarFacturasVencidas, generarAlertasOperativas, obtenerAlertasOperativas } from './operationalAlertsService.js';

const safeRun = async (label, task) => {
  try {
    console.log(`[cron] ${label}`);
    await task();
  } catch (error) {
    console.error(`[cron] Error en ${label}:`, error);
  }
};

const enviarResumenOperativoAdmins = async () => {
  const empresas = await prisma.empresa.findMany({
    where: { activa: true },
    select: {
      id: true,
      nombre: true,
      email: true
    }
  });

  for (const empresa of empresas) {
    const resultado = await obtenerAlertasOperativas({ empresaId: empresa.id, role: 'ADMIN', userId: null, take: 10 });
    if (!resultado.alertas.length) {
      continue;
    }

    if (!canSendEmail()) {
      console.log(`[cron] Alertas operativas para ${empresa.nombre}: ${resultado.alertas.length}`);
      continue;
    }

    const admins = await prisma.user.findMany({
      where: {
        empresaId: empresa.id,
        role: 'ADMIN',
        activo: true
      },
      select: {
        email: true
      }
    });

    const destinatarios = admins.map((admin) => admin.email).filter(Boolean);
    if (!destinatarios.length) {
      continue;
    }

    await enviarResumenAlertasOperativas({
      empresa,
      destinatarios,
      alertas: resultado.alertas
    });
  }
};

export const iniciarCronJobs = () => {
  cron.schedule('0 0 * * *', async () => {
    await safeRun('Actualizacion de estados de pago', async () => {
      await actualizarEstadosPago();
    });

    await safeRun('Actualizacion de facturas vencidas', async () => {
      const total = await actualizarFacturasVencidas();
      console.log(`[cron] Facturas marcadas como vencidas: ${total}`);
    });
  });

  cron.schedule('0 6 * * *', async () => {
    await safeRun('Generacion de alertas operativas', async () => {
      const resumen = await generarAlertasOperativas();
      console.log('[cron] Alertas operativas:', resumen);
    });
  });

  cron.schedule('0 8 * * *', async () => {
    await safeRun('Notificaciones de planes por vencer', async () => {
      await enviarNotificacionPlanesPorVencer();
    });
  });

  cron.schedule('30 8 * * *', async () => {
    await safeRun('Resumen operativo para administradores', async () => {
      await enviarResumenOperativoAdmins();
    });
  });

  console.log('Cron jobs iniciados');
};

export default {
  iniciarCronJobs
};

