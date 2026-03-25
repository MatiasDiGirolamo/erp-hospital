import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { dashboardService } from '../services/dashboardService';
import { empresaService } from '../services/empresaService';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import { toast } from '../utils/toast';
import {
  Users,
  AlertCircle,
  DollarSign,
  Calendar,
  Building2,
  Briefcase,
  UserCog,
  FileText,
  ClipboardList,
  ReceiptText,
  ShieldAlert,
  CheckCircle2,
  Layers3,
  WalletCards,
  BellRing
} from 'lucide-react';
import {
  formatDate,
  formatDateTime,
  formatCurrency,
  getEstadoServicioBadge,
  getEstadoPagoBadge,
  translateEstadoPago,
  translateEstadoServicio,
  translateModuloInstitucional,
  translatePlanComercial,
  translateTipoIngreso
} from '../utils/formatters';
import { canAccessByRoleAndModule } from '../utils/access';

const saasEstadoBadge = {
  AL_DIA: 'success',
  POR_VENCER: 'warning',
  VENCIDO: 'danger',
  SIN_CONFIGURAR: 'default',
  INACTIVA: 'default'
};

const saasEstadoLabel = {
  AL_DIA: 'Al dia',
  POR_VENCER: 'Por vencer',
  VENCIDO: 'Vencido',
  SIN_CONFIGURAR: 'Sin configurar',
  INACTIVA: 'Inactiva'
};

const getAlertaStyles = (severidad) => {
  if (severidad === 'CRITICAL') {
    return {
      container: 'border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/35',
      badge: 'bg-white/80 text-red-700 dark:bg-red-900/60 dark:text-red-200',
      link: 'text-red-700 hover:text-red-800 dark:text-red-300 dark:hover:text-red-200'
    };
  }

  if (severidad === 'WARNING') {
    return {
      container: 'border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30',
      badge: 'bg-white/80 text-amber-700 dark:bg-amber-900/60 dark:text-amber-200',
      link: 'text-amber-700 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200'
    };
  }

  return {
    container: 'border-blue-200 bg-blue-50 dark:border-sky-900/60 dark:bg-sky-950/30',
    badge: 'bg-white/80 text-sky-700 dark:bg-sky-900/60 dark:text-sky-200',
    link: 'text-primary-700 hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200'
  };
};

export default function Dashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const isSuperAdmin = user?.role === 'SUPERADMIN';
  const isAdmin = user?.role === 'ADMIN';
  const isCoordinador = user?.role === 'COORDINADOR';
  const isDoctor = user?.role === 'DOCTOR';
  const isRecepcion = user?.role === 'RECEPCION';
  const isFacturacion = user?.role === 'FACTURACION';
  const canOpenPacientes = canAccessByRoleAndModule(user, ['ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'], 'moduloPacientes');
  const canOpenPlanes = canAccessByRoleAndModule(user, ['ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'], 'moduloFacturacion');
  const canResolveAlerts = ['ADMIN', 'COORDINADOR', 'FACTURACION'].includes(user?.role);
  const [loading, setLoading] = useState(true);
  const [resumen, setResumen] = useState(null);
  const [status, setStatus] = useState(null);
  const [resolvingAlertId, setResolvingAlertId] = useState('');
  const [collectingEmpresaId, setCollectingEmpresaId] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, [user?.role]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setStatus(null);
      const resumenRes = await dashboardService.getResumen();
      setResumen(resumenRes.data);
    } catch (error) {
      console.error('Error al cargar dashboard:', error);
      setStatus(error.response?.data?.error || 'No se pudo cargar el dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveAlert = async (alertId) => {
    try {
      setResolvingAlertId(alertId);
      await dashboardService.resolverAlerta(alertId);
      await loadDashboardData();
    } catch (error) {
      console.error('Error al resolver alerta:', error);
      setStatus(error.response?.data?.error || 'No se pudo resolver la alerta.');
    } finally {
      setResolvingAlertId('');
    }
  };

  const handleRegistrarCobro = async (empresa) => {
    try {
      setCollectingEmpresaId(empresa.id);
      await empresaService.registrarCobro(empresa.id, {});
      toast.success('Cobro registrado', `Se registro el cobro mensual de ${empresa.nombre}.`);
      await loadDashboardData();
    } catch (error) {
      console.error('Error al registrar cobro:', error);
      toast.error('No pudimos registrar el cobro', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setCollectingEmpresaId('');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
          <p className="text-gray-600">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  if (isSuperAdmin) {
    const empresas = resumen?.empresasDetalle || [];

    const empresasColumns = [
      {
        header: 'Empresa',
        render: (row) => (
          <div>
            <p className="font-medium text-gray-900">{row.nombre}</p>
            <p className="text-sm text-gray-500">{row.razonSocial || row.slug}</p>
          </div>
        )
      },
      {
        header: 'Estado SaaS',
        render: (row) => (
          <div className="space-y-2">
            <Badge variant={saasEstadoBadge[row.estadoCobro] || 'default'}>
              {saasEstadoLabel[row.estadoCobro] || row.estadoCobro}
            </Badge>
            <Badge variant={getEstadoServicioBadge(row.estadoServicio)}>
              {translateEstadoServicio(row.estadoServicio)}
            </Badge>
          </div>
        )
      },
      {
        header: 'Abono mensual',
        render: (row) => <span className="text-sm font-medium text-gray-900">{formatCurrency(row.totalMensual || 0)}</span>
      },
      {
        header: 'Modulos',
        render: (row) => (
          <div>
            <p className="text-sm text-gray-700">
              {row.resumenComercial?.modulos?.filter((modulo) => modulo.enabled).length || 0} activos
            </p>
            <p className="text-xs text-gray-500">{translatePlanComercial(row.planComercial)}</p>
          </div>
        )
      },
      {
        header: 'Vencimiento',
        render: (row) => <span className="text-sm text-gray-700">{row.proximoVencimientoAbono ? formatDate(row.proximoVencimientoAbono) : '-'}</span>
      },
      {
        header: 'Ultimo cobro',
        render: (row) => (
          <div className="text-sm text-gray-700">
            <p>{row.ultimoPagoAbono ? formatDate(row.ultimoPagoAbono) : '-'}</p>
            <p className="text-xs text-gray-500">{row.ultimoMontoCobrado ? formatCurrency(row.ultimoMontoCobrado) : 'Sin registro'}</p>
          </div>
        )
      },
      {
        header: 'Acciones',
        render: (row) => (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleRegistrarCobro(row)}
              className="text-sm font-medium text-success-700 hover:text-success-800"
              disabled={collectingEmpresaId === row.id}
            >
              {collectingEmpresaId === row.id ? 'Registrando...' : 'Registrar cobro'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/empresas')}
              className="text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              Editar
            </button>
          </div>
        )
      }
    ];

    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="mb-2 text-3xl font-bold text-gray-900">Dashboard SaaS</h1>
            <p className="text-gray-600">Seguimiento de clientes, modulos contratados, abonos y vencimientos.</p>
          </div>
          <div className="rounded-2xl bg-primary-50 px-4 py-3 text-sm text-primary-700">
            Vista ejecutiva para gestionar cartera, cobranzas y modulos.
          </div>
        </div>

        {status && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {status}
          </div>
        )}

        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-6">
          <Card title="Empresas" value={resumen?.totalEmpresas || 0} icon={<Building2 className="h-6 w-6" />} color="blue" subtitle="Total registradas" onClick={() => navigate('/empresas')} />
          <Card title="Activas" value={resumen?.empresasActivas || 0} icon={<Briefcase className="h-6 w-6" />} color="green" subtitle="Clientes operativos" onClick={() => navigate('/empresas')} />
          <Card title="MRR estimado" value={formatCurrency(resumen?.mrrEstimado || 0)} icon={<WalletCards className="h-6 w-6" />} color="purple" subtitle="Abono mensual esperado" />
          <Card title="Deuda estimada" value={formatCurrency(resumen?.deudaEstimada || 0)} icon={<AlertCircle className="h-6 w-6" />} color={(resumen?.deudaEstimada || 0) > 0 ? 'red' : 'green'} subtitle={`${resumen?.empresasVencidas || 0} clientes vencidos`} />
          <Card title="Por vencer" value={resumen?.empresasPorVencer || 0} icon={<BellRing className="h-6 w-6" />} color="yellow" subtitle="Proximos 7 dias" />
          <Card title="Sin configurar" value={resumen?.empresasSinConfigurar || 0} icon={<Layers3 className="h-6 w-6" />} color="orange" subtitle="Falta cerrar contrato" />
          <Card title="Suspendidas" value={resumen?.empresasSuspendidas || 0} icon={<ShieldAlert className="h-6 w-6" />} color={(resumen?.empresasSuspendidas || 0) > 0 ? 'red' : 'green'} subtitle="Bloqueadas por mora" />
        </div>

        <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-primary-600" />
              <h2 className="text-xl font-bold text-gray-900">Alertas comerciales</h2>
            </div>
            <div className="space-y-3">
              {(resumen?.alertasCobranza || []).length === 0 && (
                <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
                  No hay alertas comerciales abiertas. La cartera esta al dia.
                </div>
              )}
              {(resumen?.alertasCobranza || []).map((alerta) => (
                <div
                  key={alerta.id}
                  className={`rounded-xl border px-4 py-3 ${
                    alerta.tipo === 'VENCIDO'
                      ? 'border-red-200 bg-red-50'
                      : alerta.tipo === 'POR_VENCER'
                        ? 'border-yellow-200 bg-yellow-50'
                        : 'border-blue-200 bg-blue-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{alerta.titulo}</p>
                      <p className="mt-2 text-sm text-gray-700">{alerta.descripcion}</p>
                      <p className="mt-2 text-xs font-medium text-gray-600">
                        Abono estimado: {formatCurrency(alerta.totalMensual || 0)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/empresas')}
                      className="text-sm font-medium text-primary-700 hover:text-primary-800"
                    >
                      Gestionar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <UserCog className="h-5 w-5 text-primary-600" />
              <h2 className="text-xl font-bold text-gray-900">Uso de plataforma</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-sm font-medium text-gray-500">Usuarios cargados</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{resumen?.totalUsuarios || 0}</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-sm font-medium text-gray-500">Pacientes acumulados</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{resumen?.totalPacientes || 0}</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 md:col-span-2">
                <p className="text-sm font-medium text-gray-500">Que gestiona este panel</p>
                <p className="mt-2 text-sm text-gray-700">
                  Modulos por empresa, precios por contratacion, vencimientos, deuda estimada y registro de cobro mensual.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="surface-card p-5 sm:p-6">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold text-gray-900">Empresas y contratacion</h2>
            <button onClick={() => navigate('/empresas')} className="text-sm font-medium text-primary-600 hover:text-primary-700">
              Ver gestion completa
            </button>
          </div>
          <Table columns={empresasColumns} data={empresas} emptyMessage="Todavia no hay empresas registradas" />
        </div>

        <div className="surface-card mt-8 p-5 sm:p-6">
          <div className="mb-6 flex items-center gap-2">
            <WalletCards className="h-5 w-5 text-primary-600" />
            <h2 className="text-xl font-bold text-gray-900">Cobros recientes</h2>
          </div>
          <div className="space-y-3">
            {(resumen?.cobrosRecientes || []).length === 0 && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
                Todavia no hay cobros SaaS registrados.
              </div>
            )}
            {(resumen?.cobrosRecientes || []).map((cobro) => (
              <div key={cobro.id} className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{cobro.empresaNombre}</p>
                    <p className="text-sm text-gray-600">{formatCurrency(cobro.monto)} - {cobro.periodoReferencia || 'Sin periodo'}</p>
                  </div>
                  <div className="text-sm text-gray-500">
                    {formatDateTime(cobro.fechaPago)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const estadoServicioEmpresa = user?.empresa?.resumenComercial?.estadoServicio;
  const alertasResumen = resumen?.alertasResumen || {};
  const roleDashboardConfig = isAdmin
    ? {
        subtitle: 'Vista integral de operacion, cobranza, documentacion y actividad clinica.',
        context: 'Control total de la empresa, con foco clinico y administrativo.',
        focusTitle: 'Foco administrativo',
        focusItems: [
          { label: 'Documentacion incompleta', value: resumen?.documentacionIncompleta || 0 },
          { label: 'Pacientes sin doctor', value: resumen?.pacientesSinDoctor || 0 },
          { label: 'Planes vencidos', value: resumen?.planesVencidos || 0 },
          { label: 'Facturas pendientes', value: resumen?.facturasPendientes || 0 }
        ]
      }
    : isCoordinador
      ? {
          subtitle: 'Seguimiento operativo del equipo, pacientes y alertas de continuidad.',
          context: 'Vista pensada para coordinar la operacion clinica y destrabar pendientes.',
          focusTitle: 'Foco operativo',
          focusItems: [
            { label: 'Documentacion incompleta', value: resumen?.documentacionIncompleta || 0 },
            { label: 'Pacientes sin doctor', value: resumen?.pacientesSinDoctor || 0 },
            { label: 'Planes vencidos', value: resumen?.planesVencidos || 0 },
            { label: 'Alertas criticas', value: alertasResumen.critical || 0 }
          ]
        }
      : isDoctor
        ? {
            subtitle: 'Seguimiento de tus pacientes, actividad clinica y alertas asistenciales.',
            context: 'Vista clinica sin datos de cobranza ni metricas administrativas.',
            focusTitle: 'Foco clinico',
            focusItems: [
              { label: 'Historias ultimos 30 dias', value: resumen?.historiasUltimos30Dias || 0 },
              { label: 'Planes por vencer', value: resumen?.planesPorVencer || 0 },
              { label: 'Alertas criticas', value: alertasResumen.critical || 0 },
              { label: 'Pacientes activos', value: resumen?.pacientesActivos || 0 }
            ]
          }
        : isRecepcion
          ? {
              subtitle: 'Admision, documentacion y seguimiento diario de pacientes.',
              context: 'Vista orientada a ingresos, pendientes documentales y continuidad de admision.',
              focusTitle: 'Foco de admision',
              focusItems: [
                { label: 'Documentacion incompleta', value: resumen?.documentacionIncompleta || 0 },
                { label: 'Pacientes sin doctor', value: resumen?.pacientesSinDoctor || 0 },
                { label: 'Pacientes totales', value: resumen?.totalPacientes || 0 },
                { label: 'Alertas abiertas', value: alertasResumen.total || 0 }
              ]
            }
          : {
              subtitle: 'Seguimiento de cobranza, facturas y vencimientos de la empresa.',
              context: 'Vista enfocada en facturacion, mora y prioridades de cobro.',
              focusTitle: 'Foco financiero',
              focusItems: [
                { label: 'Ingresos del mes', value: formatCurrency(resumen?.ingresosMes?.montoTotal || 0), isText: true },
                { label: 'Cobranza pendiente', value: formatCurrency(resumen?.cobranzaPendiente || 0), isText: true },
                { label: 'Planes vencidos', value: resumen?.planesVencidos || 0 },
                { label: 'Facturas pendientes', value: resumen?.facturasPendientes || 0 }
              ]
            };

  const summaryCards = [
    {
      key: 'pacientes',
      visible: isAdmin || isCoordinador || isDoctor || isRecepcion,
      title: 'Pacientes activos',
      value: resumen?.pacientesActivos || 0,
      icon: <Users className="h-6 w-6" />,
      color: 'blue',
      subtitle: `${resumen?.totalPacientes || 0} pacientes totales`,
      onClick: canOpenPacientes ? () => navigate('/pacientes') : undefined
    },
    {
      key: 'ingresos',
      visible: isAdmin || isFacturacion,
      title: 'Ingresos del mes',
      value: formatCurrency(resumen?.ingresosMes?.montoTotal || 0),
      icon: <DollarSign className="h-6 w-6" />,
      color: 'green',
      subtitle: `${resumen?.ingresosMes?.cantidadPagos || 0} pagos registrados`
    },
    {
      key: 'cobranza',
      visible: isAdmin || isFacturacion,
      title: 'Cobranza pendiente',
      value: formatCurrency(resumen?.cobranzaPendiente || 0),
      icon: <ReceiptText className="h-6 w-6" />,
      color: 'purple',
      subtitle: `${resumen?.facturasVencidas || 0} facturas vencidas`
    },
    {
      key: 'planes',
      visible: isAdmin || isCoordinador || isDoctor || isFacturacion,
      title: 'Planes por vencer',
      value: resumen?.planesPorVencer || 0,
      icon: <AlertCircle className="h-6 w-6" />,
      color: 'yellow',
      subtitle: 'Proximos 7 dias',
      onClick: canOpenPlanes ? () => navigate('/planes?tab=por-vencer') : undefined
    },
    {
      key: 'historias',
      visible: isAdmin || isCoordinador || isDoctor,
      title: 'Historias 30 dias',
      value: resumen?.historiasUltimos30Dias || 0,
      icon: <FileText className="h-6 w-6" />,
      color: 'orange',
      subtitle: 'Actividad clinica reciente'
    },
    {
      key: 'documentacion',
      visible: isRecepcion,
      title: 'Documentacion pendiente',
      value: resumen?.documentacionIncompleta || 0,
      icon: <ClipboardList className="h-6 w-6" />,
      color: 'orange',
      subtitle: 'Pacientes con pendientes'
    },
    {
      key: 'sin-doctor',
      visible: isRecepcion,
      title: 'Sin doctor asignado',
      value: resumen?.pacientesSinDoctor || 0,
      icon: <UserCog className="h-6 w-6" />,
      color: 'yellow',
      subtitle: 'Requieren asignacion'
    },
    {
      key: 'alertas',
      visible: true,
      title: 'Alertas abiertas',
      value: alertasResumen.total || 0,
      icon: <ShieldAlert className="h-6 w-6" />,
      color: (alertasResumen.critical || 0) > 0 ? 'red' : 'yellow',
      subtitle: `${alertasResumen.critical || 0} criticas / ${alertasResumen.warning || 0} warning`
    }
  ].filter((card) => card.visible);

  const showOperationalAlerts = isAdmin || isCoordinador || isDoctor || isRecepcion;
  const showFocusPanel = roleDashboardConfig.focusItems.length > 0;
  const showDistribution = isAdmin || isCoordinador || isRecepcion;
  const showPlansSection = canOpenPlanes && (isAdmin || isCoordinador || isDoctor || isFacturacion);
  const showLatestPatients = canOpenPacientes && (isAdmin || isCoordinador || isDoctor || isRecepcion);
  const showRecentClinicalActivity = isAdmin || isCoordinador || isDoctor;

  const planesColumns = [
    {
      header: 'Paciente',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.paciente.nombre} {row.paciente.apellido}</p>
          <p className="text-sm text-gray-500">{row.paciente.dni}</p>
        </div>
      )
    },
    {
      header: 'Doctor',
      render: (row) => (
        <div className="text-sm text-gray-700">
          {row.paciente.doctor ? `Dr./Dra. ${row.paciente.doctor.nombre} ${row.paciente.doctor.apellido}` : 'Sin asignar'}
        </div>
      )
    },
    {
      header: 'Vencimiento',
      render: (row) => <span className="text-sm">{formatDate(row.fechaVencimiento)}</span>
    },
    {
      header: 'Monto',
      render: (row) => <span className="font-medium text-gray-900">{formatCurrency(row.monto)}</span>
    },
    {
      header: 'Estado',
      render: (row) => (
        <Badge variant={getEstadoPagoBadge(row.estadoPago)}>
          {translateEstadoPago(row.estadoPago)}
        </Badge>
      )
    }
  ];

  const pacientesColumns = [
    {
      header: 'Paciente',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.nombre} {row.apellido}</p>
          <p className="text-sm text-gray-500">{row.dni}</p>
        </div>
      )
    },
    {
      header: 'Ingreso',
      render: (row) => <span className="text-sm text-gray-700">{translateTipoIngreso(row.tipoIngreso)}</span>
    },
    {
      header: 'Modulo',
      render: (row) => <span className="text-sm text-gray-700">{translateModuloInstitucional(row.moduloInstitucional)}</span>
    },
    {
      header: 'Fecha alta',
      render: (row) => <span className="text-sm text-gray-700">{formatDate(row.createdAt)}</span>
    }
  ];

  const historiasColumns = [
    {
      header: 'Fecha',
      render: (row) => <span className="text-sm text-gray-700">{formatDate(row.fecha)}</span>
    },
    {
      header: 'Paciente',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.paciente.nombre} {row.paciente.apellido}</p>
        </div>
      )
    },
    {
      header: 'Profesional',
      render: (row) => <span className="text-sm text-gray-700">Dr./Dra. {row.doctor.nombre} {row.doctor.apellido}</span>
    },
    {
      header: 'Contenido',
      render: (row) => <p className="max-w-xl whitespace-normal text-sm text-gray-700">{row.contenido}</p>
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">{roleDashboardConfig.subtitle}</p>
        </div>
        <div className="rounded-2xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
          {roleDashboardConfig.context}
        </div>
      </div>

      {status && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {status}
        </div>
      )}

      {estadoServicioEmpresa === 'SUSPENDIDA_MORA' && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700">
          La empresa esta suspendida por mora. El dashboard sigue disponible para seguimiento, pero los modulos operativos quedaron bloqueados hasta registrar el cobro.
        </div>
      )}

      {estadoServicioEmpresa === 'MORA' && (
        <div className="mb-6 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-4 text-sm text-yellow-800">
          La empresa esta en mora. Todavia conserva acceso, pero esta dentro del periodo de gracia antes de la suspension automatica.
        </div>
      )}

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {summaryCards.map((card) => (
          <Card
            key={card.key}
            title={card.title}
            value={card.value}
            icon={card.icon}
            color={card.color}
            subtitle={card.subtitle}
            onClick={card.onClick}
          />
        ))}
      </div>

      {(showOperationalAlerts || showFocusPanel) && (
        <div className={`mb-8 grid grid-cols-1 gap-6 ${showOperationalAlerts && showFocusPanel ? 'xl:grid-cols-[1.15fr_0.85fr]' : ''}`}>
          {showOperationalAlerts && (
            <div className="surface-card p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-primary-600" />
                <h2 className="text-xl font-bold text-gray-900">Alertas operativas</h2>
              </div>
              <div className="space-y-3">
                {(resumen?.alertasOperativas || []).length === 0 && (
                  <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
                    No hay alertas abiertas. La operacion esta al dia.
                  </div>
                )}
                {(resumen?.alertasOperativas || []).map((alerta) => (
                  <div key={alerta.id} className={`rounded-xl border px-4 py-3 ${getAlertaStyles(alerta.severidad).container}`}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-gray-900">{alerta.titulo}</p>
                          <span className={`rounded-full px-2 py-1 text-[11px] font-semibold uppercase tracking-wide ${getAlertaStyles(alerta.severidad).badge}`}>
                            {alerta.severidad}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-gray-700">{alerta.descripcion}</p>
                        {alerta.paciente && (
                          <button
                            type="button"
                            onClick={() => canOpenPacientes && navigate(`/pacientes/${alerta.paciente.id}`)}
                            className={`mt-2 text-xs font-medium ${getAlertaStyles(alerta.severidad).link}`}
                          >
                            Abrir paciente: {alerta.paciente.nombre} {alerta.paciente.apellido}
                          </button>
                        )}
                      </div>
                      {canResolveAlerts && (
                        <button
                          type="button"
                          onClick={() => handleResolveAlert(alerta.id)}
                          className="btn btn-secondary w-full sm:w-auto"
                          disabled={resolvingAlertId === alerta.id}
                        >
                          {resolvingAlertId === alerta.id ? 'Resolviendo...' : 'Marcar resuelta'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {showFocusPanel && (
            <div className="surface-card p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary-600" />
                <h2 className="text-xl font-bold text-gray-900">{roleDashboardConfig.focusTitle}</h2>
              </div>
              <div className="space-y-4">
                {roleDashboardConfig.focusItems.map((item) => (
                  <div key={item.label} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                    <p className="text-sm font-medium text-gray-500">{item.label}</p>
                    <p className="mt-2 text-3xl font-bold text-gray-900">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showDistribution && (
        <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-primary-600" />
              <h2 className="text-xl font-bold text-gray-900">Pacientes por modulo</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {(resumen?.pacientesPorModulo || []).map((item) => (
                <div key={item.moduloInstitucional} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <p className="text-sm font-medium text-gray-500">{translateModuloInstitucional(item.moduloInstitucional)}</p>
                  <p className="mt-2 text-3xl font-bold text-gray-900">{item._count}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-primary-600" />
              <h2 className="text-xl font-bold text-gray-900">Ingresos por tipo</h2>
            </div>
            <div className="space-y-4">
              {(resumen?.pacientesPorTipoIngreso || []).map((item) => (
                <div key={item.tipoIngreso} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <p className="text-sm font-medium text-gray-500">{translateTipoIngreso(item.tipoIngreso)}</p>
                  <p className="mt-2 text-3xl font-bold text-gray-900">{item._count}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showPlansSection && (
        <div className="surface-card mb-8 p-5 sm:p-6">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
              <Calendar className="h-5 w-5 text-warning-600" />
              Planes por vencer
            </h2>
            <button onClick={() => canOpenPlanes && navigate('/planes?tab=por-vencer')} className="text-sm font-medium text-primary-600 hover:text-primary-700">
              Ver todos
            </button>
          </div>

          <Table columns={planesColumns} data={resumen?.planesPorVencerDetalle || []} emptyMessage="No hay planes por vencer en los proximos 7 dias" />
        </div>
      )}

      {(showLatestPatients || showRecentClinicalActivity) && (
        <div className={`grid grid-cols-1 gap-6 ${showLatestPatients && showRecentClinicalActivity ? 'xl:grid-cols-2' : ''}`}>
          {showLatestPatients && (
            <div className="surface-card p-5 sm:p-6">
              <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-xl font-bold text-gray-900">Ultimos pacientes ingresados</h2>
                <button onClick={() => canOpenPacientes && navigate('/pacientes')} className="text-sm font-medium text-primary-600 hover:text-primary-700">
                  Ver pacientes
                </button>
              </div>
              <Table columns={pacientesColumns} data={resumen?.ultimosPacientes || []} emptyMessage="No hay ingresos recientes" onRowClick={canOpenPacientes ? (paciente) => navigate(`/pacientes/${paciente.id}`) : undefined} />
            </div>
          )}

          {showRecentClinicalActivity && (
            <div className="surface-card p-5 sm:p-6">
              <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-xl font-bold text-gray-900">Actividad clinica reciente</h2>
                <button onClick={() => canOpenPacientes && navigate('/pacientes')} className="text-sm font-medium text-primary-600 hover:text-primary-700">
                  Ver historias
                </button>
              </div>
              <Table columns={historiasColumns} data={resumen?.historiasRecientes || []} emptyMessage="No hay historias recientes" onRowClick={canOpenPacientes ? (historia) => navigate(`/pacientes/${historia.paciente.id}`) : undefined} />
            </div>
          )}
        </div>
      )}

      {(alertasResumen.total || 0) === 0 && (
        <div className="mt-8 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            No hay alertas operativas abiertas. El sistema quedo consistente para esta empresa.
          </div>
        </div>
      )}
    </div>
  );
}


