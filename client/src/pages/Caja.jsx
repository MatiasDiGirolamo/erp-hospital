import { useEffect, useMemo, useState } from 'react';
import { CreditCard, DollarSign, Filter, ListFilter, Pencil, Plus, Wallet } from 'lucide-react';
import Badge from '../components/Badge';
import Card from '../components/Card';
import Modal from '../components/Modal';
import Table from '../components/Table';
import { cajaService } from '../services/cajaService';
import { pacienteService } from '../services/pacienteService';
import { formatCurrency, formatDateTime, translateMetodoMovimientoCaja, translateTipoMovimientoCaja } from '../utils/formatters';
import { toast } from '../utils/toast';

const INITIAL_FORM = {
  tipo: 'INGRESO',
  concepto: '',
  categoria: '',
  monto: '',
  fecha: new Date().toISOString().slice(0, 16),
  metodo: 'EFECTIVO',
  pacienteId: '',
  referencia: '',
  observaciones: ''
};

const getMovimientoBadge = (tipo) => ({
  INGRESO: 'success',
  EGRESO: 'danger',
  AJUSTE: 'warning'
}[tipo] || 'default');

export default function Caja() {
  const [movimientos, setMovimientos] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingMovimiento, setEditingMovimiento] = useState(null);
  const [tipoFilter, setTipoFilter] = useState('');
  const [metodoFilter, setMetodoFilter] = useState('');
  const [search, setSearch] = useState('');
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    loadPacientes();
  }, []);

  useEffect(() => {
    loadCaja();
  }, [tipoFilter, metodoFilter, search]);

  const totalPeriodo = useMemo(() => movimientos.reduce((sum, item) => {
    const factor = item.tipo === 'EGRESO' ? -1 : 1;
    return sum + (Number(item.monto || 0) * factor);
  }, 0), [movimientos]);

  const loadPacientes = async () => {
    try {
      const response = await pacienteService.getAll();
      setPacientes(response.data);
    } catch (error) {
      console.error('Error al cargar pacientes para caja:', error);
    }
  };

  const loadCaja = async () => {
    try {
      setLoading(true);
      const params = {};
      if (tipoFilter) params.tipo = tipoFilter;
      if (metodoFilter) params.metodo = metodoFilter;
      if (search) params.search = search;

      const [movimientosRes, resumenRes] = await Promise.all([
        cajaService.getAll(params),
        cajaService.getResumen()
      ]);

      setMovimientos(movimientosRes.data);
      setResumen(resumenRes.data);
    } catch (error) {
      console.error('Error al cargar caja:', error);
      toast.error('No pudimos cargar caja', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingMovimiento(null);
    setFormData(INITIAL_FORM);
  };

  const openCreateModal = () => {
    setEditingMovimiento(null);
    setFormData(INITIAL_FORM);
    setShowModal(true);
  };

  const openEditModal = (movimiento) => {
    setEditingMovimiento(movimiento);
    setFormData({
      tipo: movimiento.tipo,
      concepto: movimiento.concepto || '',
      categoria: movimiento.categoria || '',
      monto: movimiento.monto || '',
      fecha: movimiento.fecha ? new Date(movimiento.fecha).toISOString().slice(0, 16) : '',
      metodo: movimiento.metodo || 'EFECTIVO',
      pacienteId: movimiento.pacienteId || '',
      referencia: movimiento.referencia || '',
      observaciones: movimiento.observaciones || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      const payload = {
        ...formData,
        monto: Number(formData.monto)
      };

      if (editingMovimiento) {
        await cajaService.update(editingMovimiento.id, payload);
      } else {
        await cajaService.create(payload);
      }

      closeModal();
      await loadCaja();
      toast.success(
        editingMovimiento ? 'Movimiento actualizado' : 'Movimiento registrado',
        editingMovimiento ? 'La caja ya refleja los cambios.' : 'El movimiento ya impacta en el resumen.'
      );
    } catch (error) {
      console.error('Error al guardar movimiento:', error);
      toast.error('No pudimos guardar el movimiento', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      header: 'Fecha',
      render: (row) => <span className="text-sm text-gray-700">{formatDateTime(row.fecha)}</span>,
      noWrap: true
    },
    {
      header: 'Tipo',
      render: (row) => (
        <Badge variant={getMovimientoBadge(row.tipo)}>
          {translateTipoMovimientoCaja(row.tipo)}
        </Badge>
      )
    },
    {
      header: 'Concepto',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.concepto}</p>
          <p className="text-sm text-gray-500">{row.categoria || '-'}</p>
        </div>
      )
    },
    {
      header: 'Paciente',
      render: (row) => <span className="text-sm text-gray-700">{row.paciente ? `${row.paciente.nombre} ${row.paciente.apellido}` : '-'}</span>
    },
    {
      header: 'Metodo',
      render: (row) => <span className="text-sm text-gray-700">{translateMetodoMovimientoCaja(row.metodo)}</span>
    },
    {
      header: 'Monto',
      render: (row) => (
        <span className={`font-semibold ${row.tipo === 'EGRESO' ? 'text-danger-700' : 'text-success-700'}`}>
          {row.tipo === 'EGRESO' ? '-' : '+'}{formatCurrency(row.monto)}
        </span>
      ),
      noWrap: true
    },
    {
      header: 'Acciones',
      mobileLabel: 'Acciones',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openEditModal(row);
          }}
          className="rounded-lg p-2 text-primary-600 transition hover:bg-primary-50 hover:text-primary-700"
        >
          <Pencil className="h-4 w-4" />
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Caja</h1>
          <p className="text-gray-600">Control simple de ingresos, egresos y ajustes de caja.</p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn btn-primary flex w-full items-center justify-center gap-2 sm:w-auto">
          <Plus className="h-5 w-5" />
          Nuevo movimiento
        </button>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Ingresos" value={formatCurrency(resumen?.ingresos || 0)} icon={<DollarSign className="h-6 w-6" />} color="green" />
        <Card title="Egresos" value={formatCurrency(resumen?.egresos || 0)} icon={<CreditCard className="h-6 w-6" />} color="red" />
        <Card title="Saldo estimado" value={formatCurrency(resumen?.saldoEstimado || 0)} icon={<Wallet className="h-6 w-6" />} color={(resumen?.saldoEstimado || 0) >= 0 ? 'blue' : 'yellow'} />
        <Card title="Movimientos filtrados" value={movimientos.length} icon={<ListFilter className="h-6 w-6" />} subtitle={`Balance del listado: ${formatCurrency(totalPeriodo)}`} />
      </div>

      <div className="toolbar-card mb-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className="label">
              <Filter className="mr-2 inline h-4 w-4" /> Tipo
            </label>
            <select value={tipoFilter} onChange={(e) => setTipoFilter(e.target.value)} className="input">
              <option value="">Todos</option>
              <option value="INGRESO">Ingreso</option>
              <option value="EGRESO">Egreso</option>
              <option value="AJUSTE">Ajuste</option>
            </select>
          </div>
          <div>
            <label className="label">Metodo</label>
            <select value={metodoFilter} onChange={(e) => setMetodoFilter(e.target.value)} className="input">
              <option value="">Todos</option>
              <option value="EFECTIVO">Efectivo</option>
              <option value="TRANSFERENCIA">Transferencia</option>
              <option value="TARJETA">Tarjeta</option>
              <option value="OTRO">Otro</option>
            </select>
          </div>
          <div>
            <label className="label">Buscar</label>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="input" placeholder="Concepto, categoria o paciente" />
          </div>
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
              <p className="text-gray-600">Cargando caja...</p>
            </div>
          </div>
        ) : (
          <Table columns={columns} data={movimientos} emptyMessage="No hay movimientos registrados" />
        )}
      </div>

      <Modal isOpen={showModal} onClose={closeModal} title={editingMovimiento ? 'Editar movimiento' : 'Nuevo movimiento de caja'} size="lg">
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="label">Tipo *</label>
              <select value={formData.tipo} onChange={(e) => setFormData((prev) => ({ ...prev, tipo: e.target.value }))} className="input" required>
                <option value="INGRESO">Ingreso</option>
                <option value="EGRESO">Egreso</option>
                <option value="AJUSTE">Ajuste</option>
              </select>
            </div>
            <div>
              <label className="label">Metodo *</label>
              <select value={formData.metodo} onChange={(e) => setFormData((prev) => ({ ...prev, metodo: e.target.value }))} className="input" required>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="TARJETA">Tarjeta</option>
                <option value="OTRO">Otro</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="label">Concepto *</label>
              <input type="text" value={formData.concepto} onChange={(e) => setFormData((prev) => ({ ...prev, concepto: e.target.value }))} className="input" required />
            </div>
            <div>
              <label className="label">Categoria</label>
              <input type="text" value={formData.categoria} onChange={(e) => setFormData((prev) => ({ ...prev, categoria: e.target.value }))} className="input" placeholder="Ej: Caja diaria, proveedores" />
            </div>
            <div>
              <label className="label">Monto *</label>
              <input type="number" value={formData.monto} onChange={(e) => setFormData((prev) => ({ ...prev, monto: e.target.value }))} className="input" min="0" step="0.01" required />
            </div>
            <div>
              <label className="label">Fecha *</label>
              <input type="datetime-local" value={formData.fecha} onChange={(e) => setFormData((prev) => ({ ...prev, fecha: e.target.value }))} className="input" required />
            </div>
            <div>
              <label className="label">Paciente relacionado</label>
              <select value={formData.pacienteId} onChange={(e) => setFormData((prev) => ({ ...prev, pacienteId: e.target.value }))} className="input">
                <option value="">Sin paciente</option>
                {pacientes.map((paciente) => (
                  <option key={paciente.id} value={paciente.id}>{paciente.nombre} {paciente.apellido} - {paciente.dni}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="label">Referencia</label>
              <input type="text" value={formData.referencia} onChange={(e) => setFormData((prev) => ({ ...prev, referencia: e.target.value }))} className="input" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Observaciones</label>
              <textarea value={formData.observaciones} onChange={(e) => setFormData((prev) => ({ ...prev, observaciones: e.target.value }))} className="input" rows={3}></textarea>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeModal} className="btn btn-secondary w-full sm:w-auto">Cancelar</button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Guardando...' : editingMovimiento ? 'Guardar cambios' : 'Registrar movimiento'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}


