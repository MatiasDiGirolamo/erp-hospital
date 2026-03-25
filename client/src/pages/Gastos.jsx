import { useEffect, useState } from 'react';
import { gastoService } from '../services/gastoService';
import ConfirmDialog from '../components/ConfirmDialog';
import Table from '../components/Table';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import { Plus, Download, Filter, Trash2 } from 'lucide-react';
import { formatDate, formatCurrency, translateCategoria } from '../utils/formatters';
import { toast } from '../utils/toast';

export default function Gastos() {
  const [gastos, setGastos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [pendingDeleteGastoId, setPendingDeleteGastoId] = useState('');
  const [selectedGastos, setSelectedGastos] = useState([]);
  const [categoriaFilter, setCategoriaFilter] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [formData, setFormData] = useState({
    descripcion: '',
    monto: '',
    categoria: 'OTROS',
    fecha: new Date().toISOString().split('T')[0],
    comprobante: '',
    proveedor: '',
    observaciones: ''
  });

  useEffect(() => {
    loadGastos();
  }, [categoriaFilter, fechaDesde, fechaHasta]);

  const loadGastos = async () => {
    try {
      setLoading(true);
      const params = {};
      if (categoriaFilter) params.categoria = categoriaFilter;
      if (fechaDesde) params.fechaDesde = fechaDesde;
      if (fechaHasta) params.fechaHasta = fechaHasta;

      const response = await gastoService.getAll(params);
      setGastos(response.data);
      setSelectedGastos([]);
    } catch (error) {
      console.error('Error al cargar gastos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await gastoService.create({
        ...formData,
        monto: parseFloat(formData.monto)
      });
      setShowModal(false);
      loadGastos();
      resetForm();
      toast.success('Gasto registrado', 'El gasto ya quedo cargado en el sistema.');
    } catch (error) {
      console.error('Error:', error);
      toast.error('No pudimos registrar el gasto', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    }
  };

  const handleExportar = async () => {
    if (selectedGastos.length === 0) {
      toast.warning('No hay gastos seleccionados', 'Selecciona al menos un gasto para exportar.');
      return;
    }

    try {
      const response = await gastoService.exportar({
        ids: selectedGastos,
        fechaDesde,
        fechaHasta,
        categoria: categoriaFilter
      });

      // Crear link de descarga
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Gastos_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Gastos exportados', 'El archivo ya se descargo en tu equipo.');
    } catch (error) {
      console.error('Error al exportar:', error);
      toast.error('No pudimos exportar los gastos', 'Vuelve a intentarlo en unos segundos.');
    }
  };

  const handleDelete = async () => {
    if (!pendingDeleteGastoId) return;

    try {
      await gastoService.delete(pendingDeleteGastoId);
      loadGastos();
      toast.success('Gasto eliminado', 'El registro ya no figura en el listado.');
      setPendingDeleteGastoId('');
    } catch (error) {
      console.error('Error:', error);
      toast.error('No pudimos eliminar el gasto', 'Reintenta en unos segundos.');
    }
  };

  const resetForm = () => {
    setFormData({
      descripcion: '',
      monto: '',
      categoria: 'OTROS',
      fecha: new Date().toISOString().split('T')[0],
      comprobante: '',
      proveedor: '',
      observaciones: ''
    });
  };

  const toggleGastoSelection = (id) => {
    setSelectedGastos(prev =>
      prev.includes(id) ? prev.filter(gId => gId !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedGastos.length === gastos.length) {
      setSelectedGastos([]);
    } else {
      setSelectedGastos(gastos.map(g => g.id));
    }
  };

  const columns = [
      {
        header: (
          <input
            type="checkbox"
            checked={selectedGastos.length === gastos.length && gastos.length > 0}
            onChange={toggleSelectAll}
            className="rounded"
          />
        ),
        mobileLabel: 'Seleccion',
        render: (row) => (
        <input
          type="checkbox"
          checked={selectedGastos.includes(row.id)}
          onChange={() => toggleGastoSelection(row.id)}
          onClick={(e) => e.stopPropagation()}
          className="rounded"
        />
      )
    },
    {
      header: 'Fecha',
      render: (row) => <span className="text-sm">{formatDate(row.fecha)}</span>
    },
    {
      header: 'Descripción',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.descripcion}</p>
          {row.proveedor && (
            <p className="text-sm text-gray-500">Proveedor: {row.proveedor}</p>
          )}
        </div>
      )
    },
    {
      header: 'Categoría',
      render: (row) => (
        <Badge variant="info">{translateCategoria(row.categoria)}</Badge>
      )
    },
    {
      header: 'Monto',
      render: (row) => (
        <span className="font-medium text-gray-900">{formatCurrency(row.monto)}</span>
      )
    },
    {
      header: 'Comprobante',
      render: (row) => (
        <span className="text-sm text-gray-600">{row.comprobante || '-'}</span>
      )
    },
      {
        header: 'Acciones',
        mobileLabel: 'Acciones',
        render: (row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setPendingDeleteGastoId(row.id);
          }}
          className="text-danger-600 hover:text-danger-700"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )
    }
  ];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Gastos</h1>
          <p className="text-gray-600">Registro y exportación de gastos para contabilidad</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          {selectedGastos.length > 0 && (
            <button
              onClick={handleExportar}
              className="btn btn-success flex w-full items-center justify-center gap-2 sm:w-auto"
            >
              <Download className="w-5 h-5" />
              Exportar ({selectedGastos.length})
            </button>
          )}
          <button
            onClick={() => setShowModal(true)}
            className="btn btn-primary flex w-full items-center justify-center gap-2 sm:w-auto"
          >
            <Plus className="w-5 h-5" />
            Nuevo Gasto
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="toolbar-card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">
              <Filter className="w-4 h-4 inline mr-2" />
              Categoría
            </label>
            <select
              value={categoriaFilter}
              onChange={(e) => setCategoriaFilter(e.target.value)}
              className="input"
            >
              <option value="">Todas</option>
              <option value="SUELDOS">Sueldos</option>
              <option value="SERVICIOS">Servicios</option>
              <option value="INSUMOS_MEDICOS">Insumos Médicos</option>
              <option value="ALIMENTOS">Alimentos</option>
              <option value="MANTENIMIENTO">Mantenimiento</option>
              <option value="EQUIPAMIENTO">Equipamiento</option>
              <option value="IMPUESTOS">Impuestos</option>
              <option value="SEGUROS">Seguros</option>
              <option value="MARKETING">Marketing</option>
              <option value="CAPACITACION">Capacitación</option>
              <option value="OTROS">Otros</option>
            </select>
          </div>

          <div>
            <label className="label">Fecha Desde</label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="input"
            />
          </div>

          <div>
            <label className="label">Fecha Hasta</label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="input"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Cargando gastos...</p>
            </div>
          </div>
        ) : (
          <Table
            columns={columns}
            data={gastos}
            emptyMessage="No se encontraron gastos"
          />
        )}
      </div>

      {/* Summary */}
      {!loading && gastos.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Total Gastos</h3>
            <p className="text-3xl font-bold text-gray-900">{gastos.length}</p>
          </div>

          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Monto Total</h3>
            <p className="text-3xl font-bold text-gray-900">
              {formatCurrency(gastos.reduce((sum, gasto) => sum + gasto.monto, 0))}
            </p>
          </div>

          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Seleccionados</h3>
            <p className="text-3xl font-bold text-gray-900">{selectedGastos.length}</p>
          </div>
        </div>
      )}

      {/* Modal Nuevo Gasto */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title="Nuevo Gasto"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="label">Descripción *</label>
              <input
                type="text"
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">Monto *</label>
              <input
                type="number"
                value={formData.monto}
                onChange={(e) => setFormData({ ...formData, monto: e.target.value })}
                className="input"
                required
                min="0"
              />
            </div>

            <div>
              <label className="label">Categoría *</label>
              <select
                value={formData.categoria}
                onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                className="input"
                required
              >
                <option value="SUELDOS">Sueldos</option>
                <option value="SERVICIOS">Servicios</option>
                <option value="INSUMOS_MEDICOS">Insumos Médicos</option>
                <option value="ALIMENTOS">Alimentos</option>
                <option value="MANTENIMIENTO">Mantenimiento</option>
                <option value="EQUIPAMIENTO">Equipamiento</option>
                <option value="IMPUESTOS">Impuestos</option>
                <option value="SEGUROS">Seguros</option>
                <option value="MARKETING">Marketing</option>
                <option value="CAPACITACION">Capacitación</option>
                <option value="OTROS">Otros</option>
              </select>
            </div>

            <div>
              <label className="label">Fecha *</label>
              <input
                type="date"
                value={formData.fecha}
                onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">Comprobante</label>
              <input
                type="text"
                value={formData.comprobante}
                onChange={(e) => setFormData({ ...formData, comprobante: e.target.value })}
                className="input"
              />
            </div>

            <div className="md:col-span-2">
              <label className="label">Proveedor</label>
              <input
                type="text"
                value={formData.proveedor}
                onChange={(e) => setFormData({ ...formData, proveedor: e.target.value })}
                className="input"
              />
            </div>

            <div className="md:col-span-2">
              <label className="label">Observaciones</label>
              <textarea
                value={formData.observaciones}
                onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                className="input"
                rows={3}
              ></textarea>
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
              className="btn btn-secondary w-full sm:w-auto"
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto">
              Registrar Gasto
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(pendingDeleteGastoId)}
        onClose={() => setPendingDeleteGastoId('')}
        onConfirm={handleDelete}
        title="Eliminar gasto"
        description="Vas a quitar este gasto del listado. Si queres conservar trazabilidad, exportalo antes de eliminarlo."
        confirmLabel="Si, eliminar"
        tone="danger"
      />
    </div>
  );
}


