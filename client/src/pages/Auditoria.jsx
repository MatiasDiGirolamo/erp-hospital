import { useEffect, useMemo, useState } from 'react';
import { Activity, Filter, RefreshCw, Search } from 'lucide-react';
import Table from '../components/Table';
import Badge from '../components/Badge';
import { auditService } from '../services/auditService';
import { userService } from '../services/userService';
import { formatDateTime } from '../utils/formatters';
import { toast } from '../utils/toast';

const RESOURCE_LABELS = {
  EMPRESA: 'Empresa',
  USUARIO: 'Usuario',
  PACIENTE: 'Paciente',
  HISTORIA_CLINICA: 'Historia clinica',
  FACTURA: 'Factura',
  PLAN: 'Plan',
  PAGO: 'Pago',
  GASTO: 'Gasto',
  TURNO: 'Turno',
  OBRA_SOCIAL: 'Obra social',
  PACIENTE_OBRA_SOCIAL: 'Paciente / OS'
};

const ACTION_LABELS = {
  CREAR: 'Crear',
  ACTUALIZAR: 'Actualizar',
  ACTUALIZAR_BRANDING: 'Branding',
  ELIMINAR: 'Eliminar',
  DESACTIVAR: 'Desactivar',
  SUSPENDER: 'Suspender',
  ASIGNAR: 'Asignar',
  CAMBIAR_PASSWORD: 'Password'
  ,
  RESET_PASSWORD: 'Reset password'
};

const ACTION_VARIANTS = {
  CREAR: 'success',
  ACTUALIZAR: 'info',
  ACTUALIZAR_BRANDING: 'purple',
  ELIMINAR: 'danger',
  DESACTIVAR: 'warning',
  SUSPENDER: 'warning',
  ASIGNAR: 'info',
  CAMBIAR_PASSWORD: 'default'
  ,
  RESET_PASSWORD: 'warning'
};

export default function Auditoria() {
  const [logs, setLogs] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    recurso: '',
    accion: '',
    userId: '',
    fechaDesde: '',
    fechaHasta: '',
    search: ''
  });

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadAuditLogs();
  }, [filters]);

  const loadInitialData = async () => {
    try {
      const response = await userService.getAll();
      setUsuarios(response.data);
    } catch (error) {
      console.error('Error al cargar usuarios para auditoria:', error);
    }
  };

  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== '')
      );

      const response = await auditService.getAll(params);
      setLogs(response.data);
    } catch (error) {
      console.error('Error al cargar auditoria:', error);
      toast.error('No pudimos cargar la auditoria', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setLoading(false);
    }
  };

  const summary = useMemo(() => ({
    total: logs.length,
    usuariosUnicos: new Set(logs.map((item) => item.userId).filter(Boolean)).size,
    recursosUnicos: new Set(logs.map((item) => item.recurso)).size
  }), [logs]);

  const columns = [
    {
      header: 'Fecha',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{formatDateTime(row.createdAt)}</p>
          <p className="text-xs text-gray-500">{row.ipAddress || 'Sin IP'}</p>
        </div>
      )
    },
    {
      header: 'Usuario',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">
            {row.user ? `${row.user.nombre} ${row.user.apellido}` : 'Usuario eliminado'}
          </p>
          <p className="text-sm text-gray-500">{row.user?.email || '-'}</p>
        </div>
      )
    },
    {
      header: 'Accion',
      render: (row) => (
        <Badge variant={ACTION_VARIANTS[row.accion] || 'default'}>
          {ACTION_LABELS[row.accion] || row.accion}
        </Badge>
      )
    },
    {
      header: 'Recurso',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{RESOURCE_LABELS[row.recurso] || row.recurso}</p>
          <p className="text-xs text-gray-500">{row.recursoId || 'Sin ID'}</p>
        </div>
      )
    },
    {
      header: 'Detalle',
      render: (row) => (
        <div className="max-w-xl whitespace-normal text-sm text-gray-700">
          {row.descripcion}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Auditoria</h1>
          <p className="text-gray-600">Trazabilidad de acciones administrativas dentro de la empresa.</p>
        </div>
        <button onClick={loadAuditLogs} className="btn btn-secondary flex w-full items-center justify-center gap-2 sm:w-auto">
          <RefreshCw className="h-4 w-4" />
          Actualizar
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Eventos cargados</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{summary.total}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Usuarios con actividad</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{summary.usuariosUnicos}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Recursos auditados</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{summary.recursosUnicos}</p>
        </div>
      </div>

      <div className="toolbar-card mb-6">
        <div className="mb-4 flex items-center gap-2">
          <Filter className="h-4 w-4 text-primary-600" />
          <h2 className="text-lg font-semibold text-gray-900">Filtros</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="xl:col-span-3">
            <label className="label">Buscar</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                className="input pl-10"
                placeholder="Buscar por descripcion, ID o usuario"
              />
            </div>
          </div>

          <div>
            <label className="label">Accion</label>
            <select
              value={filters.accion}
              onChange={(e) => setFilters((prev) => ({ ...prev, accion: e.target.value }))}
              className="input"
            >
              <option value="">Todas</option>
              {Object.entries(ACTION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Recurso</label>
            <select
              value={filters.recurso}
              onChange={(e) => setFilters((prev) => ({ ...prev, recurso: e.target.value }))}
              className="input"
            >
              <option value="">Todos</option>
              {Object.entries(RESOURCE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Usuario</label>
            <select
              value={filters.userId}
              onChange={(e) => setFilters((prev) => ({ ...prev, userId: e.target.value }))}
              className="input"
            >
              <option value="">Todos</option>
              {usuarios.map((usuario) => (
                <option key={usuario.id} value={usuario.id}>
                  {usuario.nombre} {usuario.apellido}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Desde</label>
            <input
              type="date"
              value={filters.fechaDesde}
              onChange={(e) => setFilters((prev) => ({ ...prev, fechaDesde: e.target.value }))}
              className="input"
            />
          </div>

          <div>
            <label className="label">Hasta</label>
            <input
              type="date"
              value={filters.fechaHasta}
              onChange={(e) => setFilters((prev) => ({ ...prev, fechaHasta: e.target.value }))}
              className="input"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setFilters({
                recurso: '',
                accion: '',
                userId: '',
                fechaDesde: '',
                fechaHasta: '',
                search: ''
              })}
              className="btn btn-secondary w-full"
            >
              Limpiar filtros
            </button>
          </div>
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
              <p className="text-gray-600">Cargando auditoria...</p>
            </div>
          </div>
        ) : logs.length > 0 ? (
          <Table columns={columns} data={logs} emptyMessage="No hay eventos de auditoria para los filtros elegidos" />
        ) : (
          <div className="py-16 text-center">
            <Activity className="mx-auto mb-4 h-12 w-12 text-gray-300" />
            <p className="text-gray-600">No hay eventos de auditoria para mostrar.</p>
          </div>
        )}
      </div>
    </div>
  );
}


