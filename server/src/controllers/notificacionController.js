import prisma from '../config/database.js';
import { obtenerAlertasOperativas } from '../services/operationalAlertsService.js';
import { getEstadoCobro, getEstadoServicio, getTotalMensualEmpresa } from '../utils/billing.js';

export const getNotificaciones = async (req, res) => {
  try {
    if (req.user.role === 'SUPERADMIN') {
      const empresas = await prisma.empresa.findMany({
        include: {
          cobrosEmpresa: {
            take: 3,
            orderBy: { fechaPago: 'desc' },
            include: {
              createdBy: {
                select: {
                  nombre: true,
                  apellido: true
                }
              }
            }
          }
        },
        orderBy: { updatedAt: 'desc' }
      });

      const items = [];

      for (const empresa of empresas) {
        const estadoCobro = getEstadoCobro(empresa);
        const estadoServicio = getEstadoServicio(empresa);
        const totalMensual = getTotalMensualEmpresa(empresa);

        if (estadoCobro === 'VENCIDO') {
          items.push({
            id: `empresa-vencida-${empresa.id}`,
            tipo: 'COBRANZA',
            nivel: estadoServicio === 'SUSPENDIDA_MORA' ? 'critical' : 'warning',
            titulo: `${empresa.nombre} adeuda el abono`,
            descripcion: `Vencimiento ${empresa.proximoVencimientoAbono ? new Date(empresa.proximoVencimientoAbono).toLocaleDateString('es-AR') : 'sin configurar'}.`,
            meta: `Abono esperado ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(totalMensual)}`,
            route: '/empresas',
            createdAt: empresa.updatedAt
          });
        } else if (estadoCobro === 'POR_VENCER') {
          items.push({
            id: `empresa-por-vencer-${empresa.id}`,
            tipo: 'COBRANZA',
            nivel: 'warning',
            titulo: `${empresa.nombre} vence pronto`,
            descripcion: `Proximo vencimiento ${new Date(empresa.proximoVencimientoAbono).toLocaleDateString('es-AR')}.`,
            meta: `Abono esperado ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(totalMensual)}`,
            route: '/empresas',
            createdAt: empresa.proximoVencimientoAbono
          });
        } else if (estadoCobro === 'SIN_CONFIGURAR') {
          items.push({
            id: `empresa-sin-config-${empresa.id}`,
            tipo: 'CONFIGURACION',
            nivel: 'info',
            titulo: `${empresa.nombre} sin configuracion comercial completa`,
            descripcion: 'Falta definir contrato, vencimiento o precios para esta empresa.',
            route: '/empresas',
            createdAt: empresa.updatedAt
          });
        }

        for (const cobro of empresa.cobrosEmpresa || []) {
          items.push({
            id: `cobro-${cobro.id}`,
            tipo: 'COBRO_REGISTRADO',
            nivel: 'success',
            titulo: `Cobro registrado para ${empresa.nombre}`,
            descripcion: `Se cargo un cobro de ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(cobro.monto)}.`,
            meta: cobro.createdBy ? `Registrado por ${cobro.createdBy.nombre} ${cobro.createdBy.apellido}` : '',
            route: '/empresas',
            createdAt: cobro.fechaPago
          });
        }
      }

      return res.json({
        items: items
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 30)
      });
    }

    const alertas = await obtenerAlertasOperativas({
      empresaId: req.user.empresaId,
      role: req.user.role,
      userId: req.user.id,
      take: 20
    });

    const items = alertas.alertas.map((alerta) => ({
      id: alerta.id,
      tipo: alerta.tipo,
      nivel: alerta.severidad === 'CRITICAL' ? 'critical' : alerta.severidad === 'WARNING' ? 'warning' : 'info',
      titulo: alerta.titulo,
      descripcion: alerta.descripcion,
      meta: alerta.paciente ? `${alerta.paciente.nombre} ${alerta.paciente.apellido}` : '',
      route: alerta.paciente ? `/pacientes/${alerta.paciente.id}` : '/',
      createdAt: alerta.createdAt
    }));

    const pagosRecientes = await prisma.pago.findMany({
      where: { empresaId: req.user.empresaId },
      orderBy: { fecha: 'desc' },
      take: 5,
      include: {
        paciente: {
          select: {
            id: true,
            nombre: true,
            apellido: true
          }
        }
      }
    });

    pagosRecientes.forEach((pago) => {
      items.push({
        id: `pago-${pago.id}`,
        tipo: 'PAGO',
        nivel: 'success',
        titulo: 'Pago registrado',
        descripcion: `${pago.paciente?.nombre || 'Paciente'} ${pago.paciente?.apellido || ''} abonó ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(pago.monto)}.`,
        route: pago.paciente ? `/pacientes/${pago.paciente.id}` : '/',
        createdAt: pago.fecha
      });
    });

    return res.json({
      items: items
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 30)
    });
  } catch (error) {
    console.error('Error al obtener notificaciones:', error);
    res.status(500).json({ error: 'Error al obtener notificaciones' });
  }
};
