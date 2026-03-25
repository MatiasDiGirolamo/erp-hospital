import nodemailer from 'nodemailer';
import prisma from '../config/database.js';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT || 587),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const formatearFecha = (fecha) => new Date(fecha).toLocaleDateString('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

const formatearMonto = (monto) => Number(monto || 0).toLocaleString('es-AR');
const getEmpresaDisplayName = (empresa) => empresa?.nombre || 'Plataforma Clinica';
const hasPlaceholderValue = (value = '') => (
  value.includes('tu-') ||
  value.includes('example.com') ||
  value.includes('password-de-aplicacion')
);

export const canSendEmail = () => {
  const host = process.env.EMAIL_HOST || '';
  const user = process.env.EMAIL_USER || '';
  const pass = process.env.EMAIL_PASS || '';
  const from = process.env.EMAIL_FROM || '';

  return Boolean(host)
    && Boolean(user)
    && Boolean(pass)
    && Boolean(from)
    && !hasPlaceholderValue(host)
    && !hasPlaceholderValue(user)
    && !hasPlaceholderValue(pass)
    && !hasPlaceholderValue(from);
};

const sendMailOrThrow = async (mailOptions) => {
  if (!canSendEmail()) {
    throw new Error('La configuracion SMTP no esta completa');
  }

  await transporter.sendMail(mailOptions);
};

export const enviarNotificacionPlanesPorVencer = async () => {
  try {
    const hoy = new Date();
    const en7Dias = new Date();
    en7Dias.setDate(en7Dias.getDate() + 7);

    const planesPorVencer = await prisma.plan.findMany({
      where: {
        fechaVencimiento: {
          gte: hoy,
          lte: en7Dias
        },
        estadoPago: { in: ['POR_VENCER', 'PENDIENTE'] }
      },
      include: {
        empresa: {
          select: {
            id: true,
            nombre: true
          }
        },
        paciente: {
          include: {
            doctor: {
              select: {
                nombre: true,
                apellido: true,
                email: true
              }
            }
          }
        }
      }
    });

    if (planesPorVencer.length === 0) {
      console.log('No hay planes por vencer');
      return;
    }

    const planesPorDoctor = {};
    const planesPorEmpresa = {};

    for (const plan of planesPorVencer) {
      const empresaId = plan.empresaId;
      const empresaNombre = getEmpresaDisplayName(plan.empresa);

      if (!planesPorEmpresa[empresaId]) {
        planesPorEmpresa[empresaId] = {
          empresaNombre,
          planes: []
        };
      }

      planesPorEmpresa[empresaId].planes.push(plan);

      if (plan.paciente.doctor?.email) {
        const doctorKey = `${empresaId}:${plan.paciente.doctor.email}`;
        if (!planesPorDoctor[doctorKey]) {
          planesPorDoctor[doctorKey] = {
            email: plan.paciente.doctor.email,
            empresaNombre,
            nombreDoctor: `${plan.paciente.doctor.nombre} ${plan.paciente.doctor.apellido}`,
            planes: []
          };
        }
        planesPorDoctor[doctorKey].planes.push(plan);
      }
    }

    for (const data of Object.values(planesPorDoctor)) {
      await enviarEmailDoctor(data.email, data.nombreDoctor, data.empresaNombre, data.planes);
    }

    for (const [empresaId, data] of Object.entries(planesPorEmpresa)) {
      const admins = await prisma.user.findMany({
        where: {
          empresaId,
          role: 'ADMIN',
          activo: true
        }
      });

      for (const admin of admins) {
        await enviarEmailAdmin(admin.email, data.empresaNombre, data.planes);
      }
    }

    console.log('Notificaciones de planes por vencer enviadas exitosamente');
  } catch (error) {
    console.error('Error al enviar notificaciones:', error);
  }
};

const renderPlanesDoctor = (planes) => planes.map((plan) => `
  <tr>
    <td style="padding: 8px; border: 1px solid #ddd;">${plan.paciente.nombre} ${plan.paciente.apellido}</td>
    <td style="padding: 8px; border: 1px solid #ddd;">${plan.paciente.dni}</td>
    <td style="padding: 8px; border: 1px solid #ddd;">${formatearFecha(plan.fechaVencimiento)}</td>
    <td style="padding: 8px; border: 1px solid #ddd;">$${formatearMonto(plan.monto)}</td>
    <td style="padding: 8px; border: 1px solid #ddd;">${plan.duracion}</td>
  </tr>
`).join('');

const renderPlanesAdmin = (planes) => planes.map((plan) => `
  <tr>
    <td style="padding: 8px; border: 1px solid #ddd;">${plan.paciente.nombre} ${plan.paciente.apellido}</td>
    <td style="padding: 8px; border: 1px solid #ddd;">${plan.paciente.dni}</td>
    <td style="padding: 8px; border: 1px solid #ddd;">${plan.paciente.doctor ? `Dr./Dra. ${plan.paciente.doctor.nombre} ${plan.paciente.doctor.apellido}` : 'Sin asignar'}</td>
    <td style="padding: 8px; border: 1px solid #ddd;">${formatearFecha(plan.fechaVencimiento)}</td>
    <td style="padding: 8px; border: 1px solid #ddd;">$${formatearMonto(plan.monto)}</td>
  </tr>
`).join('');

const enviarEmailDoctor = async (email, nombreDoctor, empresaNombre, planes) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `[${empresaNombre}] Planes de Tratamiento por Vencer`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563EB;">${empresaNombre}</h2>
        <p>Hola Dr./Dra. <strong>${nombreDoctor}</strong>,</p>
        <p>Le informamos que tiene <strong>${planes.length}</strong> plan(es) de tratamiento que venceran en los proximos 7 dias:</p>

        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr style="background-color: #2563EB; color: white;">
              <th style="padding: 8px; border: 1px solid #ddd;">Paciente</th>
              <th style="padding: 8px; border: 1px solid #ddd;">DNI</th>
              <th style="padding: 8px; border: 1px solid #ddd;">Vencimiento</th>
              <th style="padding: 8px; border: 1px solid #ddd;">Monto</th>
              <th style="padding: 8px; border: 1px solid #ddd;">Duracion</th>
            </tr>
          </thead>
          <tbody>
            ${renderPlanesDoctor(planes)}
          </tbody>
        </table>

        <p>Por favor, contacte a estos pacientes para coordinar el pago.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">Este es un mensaje automatico, por favor no responder.</p>
      </div>
    `
  };

  await sendMailOrThrow(mailOptions);
  console.log(`Email enviado a doctor: ${email}`);
};

const enviarEmailAdmin = async (email, empresaNombre, planes) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `[${empresaNombre}] Resumen de Planes por Vencer`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto;">
        <h2 style="color: #2563EB;">${empresaNombre}</h2>
        <p><strong>Resumen administrativo de planes por vencer</strong></p>
        <p>Total de planes por vencer: <strong>${planes.length}</strong></p>

        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr style="background-color: #2563EB; color: white;">
              <th style="padding: 8px; border: 1px solid #ddd;">Paciente</th>
              <th style="padding: 8px; border: 1px solid #ddd;">DNI</th>
              <th style="padding: 8px; border: 1px solid #ddd;">Doctor</th>
              <th style="padding: 8px; border: 1px solid #ddd;">Vencimiento</th>
              <th style="padding: 8px; border: 1px solid #ddd;">Monto</th>
            </tr>
          </thead>
          <tbody>
            ${renderPlanesAdmin(planes)}
          </tbody>
        </table>

        <p style="color: #666; font-size: 12px; margin-top: 30px;">Este es un mensaje automatico generado por el sistema.</p>
      </div>
    `
  };

  await sendMailOrThrow(mailOptions);
  console.log(`Email enviado a admin: ${email}`);
};

export const enviarRecuperacionPassword = async ({
  email,
  nombre,
  empresaNombre,
  resetUrl
}) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `[${empresaNombre || 'Plataforma Clinica'}] Recuperacion de contrasena`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; color: #111827;">
        <h2 style="color: #2563EB;">${empresaNombre || 'Plataforma Clinica'}</h2>
        <p>Hola ${nombre || 'usuario'},</p>
        <p>Recibimos una solicitud para restablecer tu contrasena.</p>
        <p>Hace click en el siguiente boton para definir una nueva contrasena:</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="display: inline-block; background: #2563EB; color: #fff; text-decoration: none; padding: 12px 20px; border-radius: 10px; font-weight: bold;">
            Restablecer contrasena
          </a>
        </p>
        <p>Si el boton no funciona, copia y pega este enlace en tu navegador:</p>
        <p style="word-break: break-all; color: #2563EB;">${resetUrl}</p>
        <p>Este enlace vence en 60 minutos.</p>
        <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
          Si no solicitaste este cambio, podes ignorar este mensaje.
        </p>
      </div>
    `
  };

  await sendMailOrThrow(mailOptions);
};

export const enviarResumenAlertasOperativas = async ({ empresa, destinatarios, alertas }) => {
  if (!destinatarios?.length || !alertas?.length) {
    return;
  }

  const htmlAlertas = alertas
    .slice(0, 10)
    .map((alerta) => `
      <tr>
        <td style="padding: 8px; border: 1px solid #ddd;">${alerta.severidad}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${alerta.titulo}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${alerta.descripcion}</td>
      </tr>
    `)
    .join('');

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: destinatarios.join(','),
    subject: `[${empresa?.nombre || 'Plataforma Clinica'}] Resumen de alertas operativas`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 760px; margin: 0 auto;">
        <h2 style="color: #2563EB;">${empresa?.nombre || 'Plataforma Clinica'}</h2>
        <p>Resumen automatico de alertas operativas abiertas.</p>
        <p>Total de alertas: <strong>${alertas.length}</strong></p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr style="background-color: #2563EB; color: white;">
              <th style="padding: 8px; border: 1px solid #ddd;">Severidad</th>
              <th style="padding: 8px; border: 1px solid #ddd;">Alerta</th>
              <th style="padding: 8px; border: 1px solid #ddd;">Detalle</th>
            </tr>
          </thead>
          <tbody>${htmlAlertas}</tbody>
        </table>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">Este resumen fue generado automaticamente por el sistema.</p>
      </div>
    `
  };

  await sendMailOrThrow(mailOptions);
};

export default {
  enviarNotificacionPlanesPorVencer,
  enviarRecuperacionPassword,
  enviarResumenAlertasOperativas
};
