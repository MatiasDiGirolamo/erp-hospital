import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  TrendingUp,
  Users
} from 'lucide-react';
import Card from '../components/Card';
import { auditService } from '../services/auditService';
import { dashboardService } from '../services/dashboardService';
import { exportService } from '../services/exportService';
import { gastoService } from '../services/gastoService';
import { pacienteService } from '../services/pacienteService';
import { pagoService } from '../services/pagoService';
import { planService } from '../services/planService';
import { useAuthStore } from '../store/authStore';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  translateEstadoPago,
  translateModuloInstitucional,
  translateTipoIngreso,
  translateTipoPlan
} from '../utils/formatters';

const downloadBlob = (blob, fileName) => {
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.URL.revokeObjectURL(url);
};

const escapeCsv = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const exportCsv = (fileName, rows) => {
  const csv = rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, fileName);
};

const isWithinRange = (value, fechaDesde, fechaHasta) => {
  if (!value) return true;
  const date = new Date(value);
  if (fechaDesde) {
    const start = new Date(fechaDesde);
    if (date < start) return false;
  }
  if (fechaHasta) {
    const end = new Date(fechaHasta);
    end.setHours(23, 59, 59, 999);
    if (date > end) return false;
  }
  return true;
};

export default function Reportes() {
  const user = useAuthStore((state) => state.user);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');
  const [status, setStatus] = useState(null);
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [resumen, setResumen] = useState(null);
  const [pacientes, setPacientes] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [gastos, setGastos] = useState([]);
  const [auditoria, setAuditoria] = useState([]);

  const canSeeGastos = ['ADMIN', 'FACTURACION'].includes(user?.role) && user?.empresa?.moduloGastos;
  const canSeeAuditoria = ['ADMIN', 'COORDINADOR'].includes(user?.role) && user?.empresa?.moduloAuditoria;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setStatus(null);

      const requests = [
        dashboardService.getResumen(),
        pacienteService.getAll(),
        planService.getAll(),
        pagoService.getAll()
      ];

      if (canSeeGastos) requests.push(gastoService.getAll());
      if (canSeeAuditoria) requests.push(auditService.getAll({ limit: 100 }));

      const responses = await Promise.all(requests);
      setResumen(responses[0].data);
      setPacientes(responses[1].data);
      setPlanes(responses[2].data);
      setPagos(responses[3].data);
      setGastos(canSeeGastos ? responses[4].data : []);
      setAuditoria(canSeeAuditoria ? responses[canSeeGastos ? 5 : 4].data : []);
    } catch (error) {
      console.error('Error al cargar reportes:', error);
      setStatus({
        type: 'error',
        message: error.response?.data?.error || 'No se pudieron cargar los reportes.'
      });
    } finally {
      setLoading(false);
    }
  };

  const pacientesFiltrados = useMemo(
    () => pacientes.filter((paciente) => isWithinRange(paciente.createdAt, fechaDesde, fechaHasta)),
    [pacientes, fechaDesde, fechaHasta]
  );

  const planesFiltrados = useMemo(
    () => planes.filter((plan) => isWithinRange(plan.fechaInicio, fechaDesde, fechaHasta)),
    [planes, fechaDesde, fechaHasta]
  );

  const pagosFiltrados = useMemo(
    () => pagos.filter((pago) => isWithinRange(pago.fecha, fechaDesde, fechaHasta)),
    [pagos, fechaDesde, fechaHasta]
  );

  const auditoriaFiltrada = useMemo(
    () => auditoria.filter((log) => isWithinRange(log.createdAt, fechaDesde, fechaHasta)),
    [auditoria, fechaDesde, fechaHasta]
  );

  const gastosFiltrados = useMemo(
    () => gastos.filter((gasto) => isWithinRange(gasto.fecha, fechaDesde, fechaHasta)),
    [gastos, fechaDesde, fechaHasta]
  );

  const totalFacturado = useMemo(
    () => planesFiltrados.reduce((sum, plan) => sum + Number(plan.monto || 0), 0),
    [planesFiltrados]
  );

  const totalCobrado = useMemo(
    () => pagosFiltrados.reduce((sum, pago) => sum + Number(pago.monto || 0), 0),
    [pagosFiltrados]
  );

  const margenOperativo = useMemo(
    () => totalCobrado - gastosFiltrados.reduce((sum, gasto) => sum + Number(gasto.monto || 0), 0),
    [gastosFiltrados, totalCobrado]
  );

  const pendientesCriticos = resumen?.alertasResumen?.critical || 0;
  const pendientesAdvertencia = resumen?.alertasResumen?.warning || 0;

  const setSuccess = (message) => setStatus({ type: 'success', message });

  const handleExportPacientes = () => {
    exportCsv('pacientes.csv', [
      ['Paciente', 'DNI', 'Ingreso', 'Modulo', 'Doctor', 'Estado', 'Monto privado', 'Vencimiento'],
      ...pacientesFiltrados.map((paciente) => [
        `${paciente.nombre} ${paciente.apellido}`,
        paciente.dni,
        translateTipoIngreso(paciente.tipoIngreso),
        translateModuloInstitucional(paciente.moduloInstitucional),
        paciente.doctor ? `${paciente.doctor.nombre} ${paciente.doctor.apellido}` : 'Sin asignar',
        paciente.estado,
        paciente.montoIngreso || '',
        paciente.fechaVencimientoIngreso ? formatDate(paciente.fechaVencimientoIngreso) : ''
      ])
    ]);
    setSuccess('Padron de pacientes exportado correctamente.');
  };

  const handleExportFinanzas = () => {
    exportCsv('planes-pagos.csv', [
      ['Tipo', 'Paciente', 'Plan', 'Estado', 'Monto', 'Fecha'],
      ...planesFiltrados.map((plan) => [
        'Plan',
        `${plan.paciente?.nombre || ''} ${plan.paciente?.apellido || ''}`.trim(),
        translateTipoPlan(plan.tipo),
        translateEstadoPago(plan.estadoPago),
        plan.monto,
        formatDateTime(plan.fechaInicio)
      ]),
      ...pagosFiltrados.map((pago) => [
        'Pago',
        `${pago.paciente?.nombre || ''} ${pago.paciente?.apellido || ''}`.trim(),
        pago.metodoPago,
        'Registrado',
        pago.monto,
        formatDateTime(pago.fecha)
      ])
    ]);
    setSuccess('Consolidado de planes y pagos exportado correctamente.');
  };

  const handleExportAuditoria = () => {
    exportCsv('auditoria.csv', [
      ['Fecha', 'Usuario', 'Accion', 'Recurso', 'Descripcion'],
      ...auditoriaFiltrada.map((log) => [
        formatDateTime(log.createdAt),
        log.user ? `${log.user.nombre} ${log.user.apellido}` : 'Sin usuario',
        log.accion,
        log.recurso,
        log.descripcion
      ])
    ]);
    setSuccess('Auditoria exportada correctamente.');
  };

  const handleExportGastos = async () => {
    try {
      setExporting('gastos');
      const response = await gastoService.exportar({
        fechaDesde: fechaDesde || undefined,
        fechaHasta: fechaHasta || undefined
      });
      downloadBlob(response.data, 'gastos.xlsx');
      setSuccess('Gastos exportados correctamente.');
    } catch (error) {
      console.error('Error al exportar gastos:', error);
      setStatus({ type: 'error', message: error.response?.data?.error || 'No se pudieron exportar los gastos.' });
    } finally {
      setExporting('');
    }
  };

  const handleExportPdf = async () => {
    try {
      setExporting('pdf');
      const response = await exportService.exportarResumenInstitucionalPdf({
        fechaDesde: fechaDesde || undefined,
        fechaHasta: fechaHasta || undefined
      });
      downloadBlob(response.data, `resumen-institucional-${new Date().toISOString().slice(0, 10)}.pdf`);
      setSuccess('Resumen institucional PDF generado correctamente.');
    } catch (error) {
      console.error('Error al exportar PDF:', error);
      setStatus({ type: 'error', message: error.response?.data?.error || 'No se pudo generar el PDF institucional.' });
    } finally {
      setExporting('');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
          <p className="text-gray-600">Cargando reportes...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Reportes</h1>
          <p className="max-w-3xl text-gray-600">
            Cierre operativo, financiero e institucional para compartir con direccion o administracion.
          </p>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:w-auto xl:min-w-[360px]">
          <button onClick={loadData} className="btn btn-secondary flex items-center justify-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Actualizar
          </button>
          <button onClick={handleExportPdf} className="btn btn-primary flex items-center justify-center gap-2" disabled={exporting === 'pdf'}>
            <FileText className="h-4 w-4" />
            {exporting === 'pdf' ? 'Generando PDF...' : 'PDF institucional'}
          </button>
        </div>
      </div>

      {status && (
        <div className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
          status.type === 'success'
            ? 'border-green-200 bg-green-50 text-green-700'
            : 'border-red-200 bg-red-50 text-red-700'
        }`}>
          {status.message}
        </div>
      )}

      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="label">Desde</label>
            <input type="date" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Hasta</label>
            <input type="date" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} className="input" />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setFechaDesde('');
                setFechaHasta('');
              }}
              className="btn btn-secondary w-full"
            >
              Limpiar periodo
            </button>
          </div>
          <div className="rounded-xl border border-primary-100 bg-primary-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">Periodo aplicado</p>
            <p className="mt-2 text-sm text-primary-900">
              {fechaDesde || fechaHasta
                ? `${fechaDesde ? formatDate(fechaDesde) : 'Inicio abierto'} - ${fechaHasta ? formatDate(fechaHasta) : 'Hasta hoy'}`
                : 'Vista completa de la empresa'}
            </p>
          </div>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-5">
        <Card title="Pacientes" value={pacientesFiltrados.length} icon={<Users className="h-6 w-6" />} subtitle={`${resumen?.pacientesActivos || 0} activos`} />
        <Card title="Facturado" value={formatCurrency(totalFacturado)} icon={<TrendingUp className="h-6 w-6" />} color="blue" subtitle={`${planesFiltrados.length} planes`} />
        <Card title="Cobrado" value={formatCurrency(totalCobrado)} icon={<CheckCircle2 className="h-6 w-6" />} color="green" subtitle={`${pagosFiltrados.length} pagos`} />
        <Card title="Margen estimado" value={formatCurrency(margenOperativo)} icon={<FileSpreadsheet className="h-6 w-6" />} color={margenOperativo >= 0 ? 'yellow' : 'red'} subtitle="Cobrado menos gastos del periodo" />
        <Card title="Alertas abiertas" value={resumen?.alertasResumen?.total || 0} icon={<AlertTriangle className="h-6 w-6" />} color={pendientesCriticos > 0 ? 'red' : 'orange'} subtitle={`${pendientesCriticos} criticas / ${pendientesAdvertencia} advertencias`} />
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">Lectura rapida</h2>
          <div className="mt-4 space-y-3 text-sm text-gray-700">
            <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
              <span className="font-semibold text-gray-900">Cobranza pendiente:</span> {formatCurrency(resumen?.cobranzaPendiente || 0)}
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
              <span className="font-semibold text-gray-900">Facturas vencidas:</span> {resumen?.facturasVencidas || 0}
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
              <span className="font-semibold text-gray-900">Pacientes sin doctor:</span> {resumen?.pacientesSinDoctor || 0}
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
              <span className="font-semibold text-gray-900">Documentacion incompleta:</span> {resumen?.documentacionIncompleta || 0}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Exportes disponibles</h2>
              <p className="text-sm text-gray-500">Descargas listas para direccion, facturacion o control interno.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button onClick={handleExportPacientes} className="btn btn-secondary flex items-center justify-center gap-2">
              <Download className="h-4 w-4" />
              Pacientes CSV
            </button>
            <button onClick={handleExportFinanzas} className="btn btn-secondary flex items-center justify-center gap-2">
              <Download className="h-4 w-4" />
              Finanzas CSV
            </button>
            {canSeeGastos && (
              <button onClick={handleExportGastos} className="btn btn-secondary flex items-center justify-center gap-2" disabled={exporting === 'gastos'}>
                <FileSpreadsheet className="h-4 w-4" />
                {exporting === 'gastos' ? 'Exportando...' : 'Gastos Excel'}
              </button>
            )}
            {canSeeAuditoria && (
              <button onClick={handleExportAuditoria} className="btn btn-secondary flex items-center justify-center gap-2">
                <Download className="h-4 w-4" />
                Auditoria CSV
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">Alertas operativas abiertas</h2>
          <div className="mt-4 space-y-3">
            {(resumen?.alertasOperativas || []).length === 0 && (
              <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
                No hay alertas operativas abiertas en este momento.
              </div>
            )}
            {(resumen?.alertasOperativas || []).map((alerta) => (
              <div key={alerta.id} className={`rounded-xl border px-4 py-3 ${
                alerta.severidad === 'CRITICAL'
                  ? 'border-red-200 bg-red-50'
                  : alerta.severidad === 'WARNING'
                    ? 'border-yellow-200 bg-yellow-50'
                    : 'border-blue-200 bg-blue-50'
              }`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{alerta.titulo}</p>
                    <p className="mt-1 text-sm text-gray-700">{alerta.descripcion}</p>
                    {alerta.paciente && (
                      <p className="mt-2 text-xs text-gray-500">
                        Paciente: {alerta.paciente.nombre} {alerta.paciente.apellido}
                      </p>
                    )}
                  </div>
                  <span className="rounded-full bg-white/80 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-gray-600">
                    {alerta.severidad}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">Actividad reciente</h2>
          <div className="mt-4 space-y-3">
            {auditoriaFiltrada.slice(0, 6).map((log) => (
              <div key={log.id} className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                <p className="text-sm font-semibold text-gray-900">{log.descripcion}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {formatDateTime(log.createdAt)}
                  {log.user ? ` · ${log.user.nombre} ${log.user.apellido}` : ''}
                </p>
              </div>
            ))}
            {auditoriaFiltrada.length === 0 && (
              <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-500">
                No hay movimientos para el periodo seleccionado.
              </div>
            )}
          </div>
        </div>
      </div>

      {user?.empresa?.pieReportes && (
        <div className="mt-8 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Pie institucional</p>
          <p className="mt-2 text-sm text-gray-700">{user.empresa.pieReportes}</p>
        </div>
      )}
    </div>
  );
}






