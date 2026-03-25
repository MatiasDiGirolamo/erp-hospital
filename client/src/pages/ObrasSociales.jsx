import { useEffect, useState } from 'react';
import { Plus, Pencil, Power, PowerOff, Building2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { obraSocialService } from '../services/obraSocialService';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import { toast } from '../utils/toast';

const initialForm = {
  nombre: '',
  codigo: '',
  telefono: '',
  email: '',
  direccion: ''
};

export default function ObrasSociales() {
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === 'ADMIN';
  const [obrasSociales, setObrasSociales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingObraSocial, setEditingObraSocial] = useState(null);
  const [estadoFilter, setEstadoFilter] = useState('todas');
  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    loadObrasSociales();
  }, [estadoFilter]);

  const loadObrasSociales = async () => {
    try {
      setLoading(true);
      const params = {};
      if (estadoFilter === 'activas') params.activa = true;
      if (estadoFilter === 'inactivas') params.activa = false;

      const response = await obraSocialService.getAll(params);
      setObrasSociales(response.data);
    } catch (error) {
      console.error('Error al cargar obras sociales:', error);
      toast.error('No pudimos cargar las obras sociales', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingObraSocial(null);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (obraSocial) => {
    setEditingObraSocial(obraSocial);
    setFormData({
      nombre: obraSocial.nombre || '',
      codigo: obraSocial.codigo || '',
      telefono: obraSocial.telefono || '',
      email: obraSocial.email || '',
      direccion: obraSocial.direccion || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingObraSocial) {
        await obraSocialService.update(editingObraSocial.id, formData);
        toast.success('Obra social actualizada', 'Los cambios ya quedaron guardados.');
      } else {
        await obraSocialService.create(formData);
        toast.success('Obra social creada', 'La obra social ya aparece en el padron.');
      }

      setShowModal(false);
      resetForm();
      await loadObrasSociales();
    } catch (error) {
      console.error('Error al guardar obra social:', error);
      toast.error('No pudimos guardar la obra social', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    }
  };

  const handleToggleActive = async (obraSocial) => {
    try {
      if (obraSocial.activa) {
        await obraSocialService.deactivate(obraSocial.id);
      } else {
        await obraSocialService.update(obraSocial.id, { activa: true });
      }
      await loadObrasSociales();
    } catch (error) {
      console.error('Error al actualizar obra social:', error);
      toast.error('No pudimos actualizar la obra social', error.response?.data?.error || 'Reintenta en unos segundos.');
    }
  };

  const columns = [
    {
      header: 'Obra Social',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.nombre}</p>
          <p className="text-sm text-gray-500">{row.codigo || 'Sin codigo'}</p>
        </div>
      )
    },
    {
      header: 'Contacto',
      render: (row) => (
        <div>
          <p className="text-sm text-gray-700">{row.email || '-'}</p>
          <p className="text-xs text-gray-500">{row.telefono || '-'}</p>
        </div>
      )
    },
    {
      header: 'Direccion',
      render: (row) => <span className="text-sm text-gray-700">{row.direccion || '-'}</span>
    },
    {
      header: 'Pacientes',
      render: (row) => <span className="text-sm text-gray-700">{row._count?.pacientes || 0}</span>
    },
    {
      header: 'Estado',
      render: (row) => (
        <Badge variant={row.activa ? 'success' : 'danger'}>
          {row.activa ? 'Activa' : 'Inactiva'}
        </Badge>
      )
    }
  ];

  if (isAdmin) {
    columns.push({
      header: 'Acciones',
      mobileLabel: 'Acciones',
      render: (row) => (
        <div className="flex items-center gap-3">
          <button
            onClick={() => openEditModal(row)}
            className="text-primary-600 hover:text-primary-700"
            title="Editar obra social"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleToggleActive(row)}
            className={row.activa ? 'text-danger-600 hover:text-danger-700' : 'text-success-600 hover:text-success-700'}
            title={row.activa ? 'Desactivar obra social' : 'Activar obra social'}
          >
            {row.activa ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
          </button>
        </div>
      )
    });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Obras Sociales</h1>
          <p className="text-gray-600">Padron de obras sociales y cobertura vigente por empresa</p>
        </div>
        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="btn btn-primary flex w-full items-center justify-center gap-2 sm:w-auto"
          >
            <Plus className="w-5 h-5" />
            Nueva Obra Social
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="surface-card p-5 sm:p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Total Obras Sociales</h3>
          <p className="text-3xl font-bold text-gray-900">{obrasSociales.length}</p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Activas</h3>
          <p className="text-3xl font-bold text-gray-900">{obrasSociales.filter((item) => item.activa).length}</p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Pacientes Cubiertos</h3>
          <p className="text-3xl font-bold text-gray-900">
            {obrasSociales.reduce((total, item) => total + (item._count?.pacientes || 0), 0)}
          </p>
        </div>
      </div>

      <div className="toolbar-card mb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="label">Estado</label>
          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value)}
            className="input w-full sm:w-64"
          >
            <option value="todas">Todas</option>
            <option value="activas">Solo activas</option>
            <option value="inactivas">Solo inactivas</option>
          </select>
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Cargando obras sociales...</p>
            </div>
          </div>
        ) : (
          <Table
            columns={columns}
            data={obrasSociales}
            emptyMessage="No se encontraron obras sociales"
          />
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingObraSocial ? 'Editar Obra Social' : 'Nueva Obra Social'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2 flex items-center gap-2 text-gray-700">
              <Building2 className="w-5 h-5 text-primary-600" />
              <span className="font-medium">Datos de la obra social</span>
            </div>
            <div>
              <label className="label">Nombre *</label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Codigo</label>
              <input
                type="text"
                value={formData.codigo}
                onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Telefono</label>
              <input
                type="text"
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                className="input"
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Direccion</label>
              <input
                type="text"
                value={formData.direccion}
                onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                className="input"
              />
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
              {editingObraSocial ? 'Guardar Cambios' : 'Crear Obra Social'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}


