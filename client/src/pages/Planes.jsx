import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { planService } from '../services/planService';
import Table from '../components/Table';
import Badge from '../components/Badge';
import { Filter, Calendar, AlertCircle, CheckCircle } from 'lucide-react';
import {
  formatDate,
  formatCurrency,
  getEstadoPagoBadge,
  translateEstadoPago,
  translateDuracion,
  translateTipoPlan
} from '../utils/formatters';

const normalizeTab = (value) => (
  ['todos', 'por-vencer', 'vencidos'].includes(value) ? value : 'todos'
);

export default function Planes() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [planes, setPlanes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(() => normalizeTab(searchParams.get('tab') || 'todos'));
  const [tipoFilter, setTipoFilter] = useState('');

  useEffect(() => {
    const tabFromUrl = normalizeTab(searchParams.get('tab') || 'todos');
    if (tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams, activeTab]);

  useEffect(() => {
    loadPlanes();
  }, [activeTab, tipoFilter]);

  const updateTab = (tab) => {
    const normalized = normalizeTab(tab);
    setActiveTab(normalized);
    if (normalized === 'todos') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: normalized });
    }
  };

  const loadPlanes = async () => {
    try {
      setLoading(true);
      let response;

      if (activeTab === 'por-vencer') {
        response = await planService.getPorVencer();
      } else if (activeTab === 'vencidos') {
        response = await planService.getVencidos();
      } else {
        const params = {};
        if (tipoFilter) params.tipo = tipoFilter;
        response = await planService.getAll(params);
      }

      setPlanes(response.data);
    } catch (error) {
      console.error('Error al cargar planes:', error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      header: 'Paciente',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">
            {row.paciente.nombre} {row.paciente.apellido}
          </p>
          <p className="text-sm text-gray-500">{row.paciente.dni}</p>
        </div>
      )
    },
    {
      header: 'Doctor',
      render: (row) => (
        <div className="text-sm">
          {row.paciente.doctor ? (
            <p>Dr./Dra. {row.paciente.doctor.nombre} {row.paciente.doctor.apellido}</p>
          ) : (
            <span className="text-gray-400">Sin asignar</span>
          )}
        </div>
      )
    },
    {
      header: 'Tipo',
      render: (row) => (
        <Badge variant={row.tipo === 'PARTICULAR' ? 'info' : 'purple'}>
          {translateTipoPlan(row.tipo)}
        </Badge>
      )
    },
    {
      header: 'Duracion',
      render: (row) => <span className="text-sm">{translateDuracion(row.duracion)}</span>
    },
    {
      header: 'Monto',
      render: (row) => <span className="font-medium text-gray-900">{formatCurrency(row.monto)}</span>
    },
    {
      header: 'Inicio',
      render: (row) => <span className="text-sm text-gray-600">{formatDate(row.fechaInicio)}</span>
    },
    {
      header: 'Vencimiento',
      render: (row) => <span className="text-sm text-gray-600">{formatDate(row.fechaVencimiento)}</span>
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

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Planes de Tratamiento</h1>
        <p className="text-gray-600">Gestion de planes y pagos de pacientes</p>
      </div>

      <div className="mb-6 border-b border-gray-200">
        <div className="flex gap-3 overflow-x-auto whitespace-nowrap pb-1 sm:gap-6">
          <button
            onClick={() => updateTab('todos')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'todos'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <Calendar className="w-4 h-4 inline mr-2" />
            Todos los Planes
          </button>

          <button
            onClick={() => updateTab('por-vencer')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'por-vencer'
                ? 'border-warning-600 text-warning-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <AlertCircle className="w-4 h-4 inline mr-2" />
            Por Vencer (7 dias)
          </button>

          <button
            onClick={() => updateTab('vencidos')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'vencidos'
                ? 'border-danger-600 text-danger-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <CheckCircle className="w-4 h-4 inline mr-2" />
            Vencidos
          </button>
        </div>
      </div>

      {activeTab === 'todos' && (
        <div className="toolbar-card mb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="label">
              <Filter className="w-4 h-4 inline mr-2" />
              Filtrar por tipo
            </label>
            <select
              value={tipoFilter}
              onChange={(e) => setTipoFilter(e.target.value)}
              className="input w-full sm:w-64"
            >
              <option value="">Todos</option>
              <option value="PARTICULAR">Particular</option>
              <option value="OBRA_SOCIAL">Obra Social</option>
            </select>
          </div>
        </div>
      )}

      <div className="surface-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Cargando planes...</p>
            </div>
          </div>
        ) : (
          <Table
            columns={columns}
            data={planes}
            onRowClick={(plan) => navigate(`/pacientes/${plan.pacienteId}`)}
            emptyMessage={
              activeTab === 'por-vencer'
                ? 'No hay planes por vencer en los proximos 7 dias'
                : activeTab === 'vencidos'
                  ? 'No hay planes vencidos'
                  : 'No se encontraron planes'
            }
          />
        )}
      </div>

      {!loading && planes.length > 0 && (
        <div className="grid grid-cols-1 gap-6 mt-8 md:grid-cols-2 xl:grid-cols-4">
          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Total Planes</h3>
            <p className="text-3xl font-bold text-gray-900">{planes.length}</p>
          </div>
          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Monto Total</h3>
            <p className="text-3xl font-bold text-gray-900">
              {formatCurrency(planes.reduce((sum, plan) => sum + plan.monto, 0))}
            </p>
          </div>
          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Particulares</h3>
            <p className="text-3xl font-bold text-gray-900">
              {planes.filter((plan) => plan.tipo === 'PARTICULAR').length}
            </p>
          </div>
          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Obra Social</h3>
            <p className="text-3xl font-bold text-gray-900">
              {planes.filter((plan) => plan.tipo === 'OBRA_SOCIAL').length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}


