import { useEffect, useMemo, useState } from 'react';
import { Filter, Pencil, Plus, UserCheck, UserX } from 'lucide-react';
import Badge from '../components/Badge';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';
import Table from '../components/Table';
import { userService } from '../services/userService';
import { useAuthStore } from '../store/authStore';
import { ROLE_LABELS } from '../utils/access';
import { toast } from '../utils/toast';

const INITIAL_FORM = {
  email: '',
  password: '',
  nombre: '',
  apellido: '',
  role: 'DOCTOR',
  especialidad: '',
  telefono: ''
};

export default function Usuarios() {
  const currentUser = useAuthStore((state) => state.user);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [pendingToggleUser, setPendingToggleUser] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    loadUsuarios();
  }, [roleFilter, statusFilter]);

  const resumen = useMemo(() => ({
    total: usuarios.length,
    admins: usuarios.filter((user) => user.role === 'ADMIN').length,
    doctores: usuarios.filter((user) => user.role === 'DOCTOR').length,
    activos: usuarios.filter((user) => user.activo).length
  }), [usuarios]);

  const loadUsuarios = async () => {
    try {
      setLoading(true);
      const params = {};
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.activo = statusFilter === 'ACTIVO';

      const response = await userService.getAll(params);
      setUsuarios(response.data);
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
      toast.error('No pudimos cargar los usuarios', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(INITIAL_FORM);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    resetForm();
  };

  const closeEditModal = () => {
    setEditingUser(null);
    resetForm();
  };

  const handleCreateUser = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      await userService.create(formData);
      closeCreateModal();
      await loadUsuarios();
      toast.success('Usuario creado', 'El nuevo usuario ya puede ingresar segun su rol.');
    } catch (error) {
      console.error('Error al crear usuario:', error);
      toast.error('No pudimos crear el usuario', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (user) => {
    setEditingUser(user);
    setFormData({
      email: user.email || '',
      password: '',
      nombre: user.nombre || '',
      apellido: user.apellido || '',
      role: user.role || 'DOCTOR',
      especialidad: user.especialidad || '',
      telefono: user.telefono || ''
    });
  };

  const handleUpdateUser = async (event) => {
    event.preventDefault();
    if (!editingUser) return;

    const payload = {
      email: formData.email,
      nombre: formData.nombre,
      apellido: formData.apellido,
      role: formData.role,
      telefono: formData.telefono,
      especialidad: formData.role === 'DOCTOR' ? formData.especialidad : ''
    };

    try {
      setSaving(true);
      await userService.update(editingUser.id, payload);
      closeEditModal();
      await loadUsuarios();
      toast.success('Usuario actualizado', 'Los cambios ya quedaron guardados.');
    } catch (error) {
      console.error('Error al actualizar usuario:', error);
      toast.error('No pudimos actualizar el usuario', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user) => {
    setPendingToggleUser(user);
  };

  const confirmToggleActive = async () => {
    if (!pendingToggleUser) return;

    try {
      setSaving(true);
      if (pendingToggleUser.activo) {
        await userService.deactivate(pendingToggleUser.id);
      } else {
        await userService.update(pendingToggleUser.id, { activo: true });
      }
      await loadUsuarios();
      toast.success(
        pendingToggleUser.activo ? 'Usuario desactivado' : 'Usuario activado',
        pendingToggleUser.activo ? 'El usuario ya no podra ingresar.' : 'El usuario ya puede volver a ingresar.'
      );
      setPendingToggleUser(null);
    } catch (error) {
      console.error('Error al cambiar estado del usuario:', error);
      toast.error('No pudimos actualizar el usuario', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      header: 'Usuario',
      mobileLabel: 'Usuario',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 font-bold text-primary-700">
            {row.nombre?.charAt(0)}{row.apellido?.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium text-gray-900">
              {row.nombre} {row.apellido}
            </p>
            <p className="truncate text-sm text-gray-500">{row.email}</p>
          </div>
        </div>
      )
    },
    {
      header: 'Tipo',
      mobileLabel: 'Tipo',
      render: (row) => (
        <Badge variant={row.role === 'ADMIN' ? 'danger' : row.role === 'DOCTOR' ? 'info' : 'warning'}>
          {ROLE_LABELS[row.role] || row.role}
        </Badge>
      )
    },
    {
      header: 'Especialidad',
      mobileLabel: 'Especialidad',
      render: (row) => <span className="text-sm text-gray-600">{row.especialidad || '-'}</span>
    },
    {
      header: 'Telefono',
      mobileLabel: 'Telefono',
      render: (row) => <span className="text-sm text-gray-600">{row.telefono || '-'}</span>
    },
    {
      header: 'Pacientes',
      mobileLabel: 'Pacientes',
      render: (row) => (
        <span className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-full bg-gray-100 px-2 text-sm font-medium text-gray-700">
          {row.role === 'DOCTOR' ? row._count?.pacientesAsignados || 0 : '-'}
        </span>
      )
    },
    {
      header: 'Estado',
      mobileLabel: 'Estado',
      render: (row) => (
        <Badge variant={row.activo ? 'success' : 'default'}>
          {row.activo ? 'Activo' : 'Inactivo'}
        </Badge>
      )
    },
    {
      header: 'Acciones',
      mobileLabel: 'Acciones',
      render: (row) => (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleEditClick(row)}
            className="rounded-lg p-2 text-primary-600 transition hover:bg-primary-50 hover:text-primary-700"
            title="Editar usuario"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleToggleActive(row)}
            className={`rounded-lg p-2 transition ${
              row.activo
                ? 'text-danger-600 hover:bg-danger-50 hover:text-danger-700'
                : 'text-success-600 hover:bg-success-50 hover:text-success-700'
            }`}
            title={row.activo ? 'Desactivar usuario' : 'Activar usuario'}
            disabled={row.id === currentUser?.id && row.activo}
          >
            {row.activo ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Usuarios</h1>
          <p className="text-gray-600">Alta, edicion y control de administradores y doctores de tu empresa.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary flex w-full items-center justify-center gap-2 sm:w-auto"
        >
          <Plus className="h-5 w-5" />
          Nuevo Usuario
        </button>
      </div>

      <div className="toolbar-card mb-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="label">
              <Filter className="mr-2 inline h-4 w-4" />
              Filtrar por tipo
            </label>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input">
              <option value="">Todos</option>
              <option value="ADMIN">Administradores</option>
              <option value="COORDINADOR">Coordinadores</option>
              <option value="DOCTOR">Doctores</option>
              <option value="RECEPCION">Recepcion</option>
              <option value="FACTURACION">Facturacion</option>
            </select>
          </div>
          <div>
            <label className="label">Filtrar por estado</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input">
              <option value="">Todos</option>
              <option value="ACTIVO">Activos</option>
              <option value="INACTIVO">Inactivos</option>
            </select>
          </div>
          <div className="panel-muted">
            <p className="text-sm text-gray-500">Administradores</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">{resumen.admins}</p>
          </div>
          <div className="panel-muted">
            <p className="text-sm text-gray-500">Doctores</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">{resumen.doctores}</p>
          </div>
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
              <p className="text-gray-600">Cargando usuarios...</p>
            </div>
          </div>
        ) : (
          <Table columns={columns} data={usuarios} emptyMessage="No se encontraron usuarios" />
        )}
      </div>

      {!loading && (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="surface-card p-5 sm:p-6">
            <h3 className="mb-2 text-sm font-medium text-gray-600">Total usuarios</h3>
            <p className="text-3xl font-bold text-gray-900">{resumen.total}</p>
          </div>
          <div className="surface-card p-5 sm:p-6">
            <h3 className="mb-2 text-sm font-medium text-gray-600">Activos</h3>
            <p className="text-3xl font-bold text-gray-900">{resumen.activos}</p>
          </div>
          <div className="surface-card p-5 sm:p-6">
            <h3 className="mb-2 text-sm font-medium text-gray-600">Inactivos</h3>
            <p className="text-3xl font-bold text-gray-900">{resumen.total - resumen.activos}</p>
          </div>
        </div>
      )}

      <Modal isOpen={showCreateModal} onClose={closeCreateModal} title="Nuevo Usuario" size="lg">
        <UserForm
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleCreateUser}
          onCancel={closeCreateModal}
          saving={saving}
          submitLabel="Crear Usuario"
          showPassword
        />
      </Modal>

      <Modal isOpen={Boolean(editingUser)} onClose={closeEditModal} title="Editar Usuario" size="lg">
        <UserForm
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleUpdateUser}
          onCancel={closeEditModal}
          saving={saving}
          submitLabel="Guardar Cambios"
        />
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(pendingToggleUser)}
        onClose={() => setPendingToggleUser(null)}
        onConfirm={confirmToggleActive}
        title={pendingToggleUser?.activo ? 'Desactivar usuario' : 'Activar usuario'}
        description={
          pendingToggleUser
            ? pendingToggleUser.activo
              ? `Vas a bloquear el acceso de ${pendingToggleUser.nombre} ${pendingToggleUser.apellido}. Podras reactivarlo cuando quieras.`
              : `Vas a volver a habilitar el acceso de ${pendingToggleUser.nombre} ${pendingToggleUser.apellido}.`
            : ''
        }
        confirmLabel={pendingToggleUser?.activo ? 'Si, desactivar' : 'Si, activar'}
        tone={pendingToggleUser?.activo ? 'danger' : 'info'}
        loading={saving}
      />
    </div>
  );
}

function UserForm({
  formData,
  setFormData,
  onSubmit,
  onCancel,
  saving,
  submitLabel,
  showPassword = false
}) {
  return (
    <form onSubmit={onSubmit} className="p-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <label className="label">Nombre *</label>
          <input
            type="text"
            value={formData.nombre}
            onChange={(e) => setFormData((prev) => ({ ...prev, nombre: e.target.value }))}
            className="input"
            required
          />
        </div>

        <div>
          <label className="label">Apellido *</label>
          <input
            type="text"
            value={formData.apellido}
            onChange={(e) => setFormData((prev) => ({ ...prev, apellido: e.target.value }))}
            className="input"
            required
          />
        </div>

        <div>
          <label className="label">Email *</label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
            className="input"
            required
          />
        </div>

        {showPassword && (
          <div>
            <label className="label">Contrasena *</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
              className="input"
              required
              minLength={8}
            />
            <p className="mt-2 text-xs text-gray-500">Minimo 8 caracteres.</p>
          </div>
        )}

        <div>
          <label className="label">Tipo de usuario *</label>
          <select
            value={formData.role}
            onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value }))}
            className="input"
            required
          >
              <option value="DOCTOR">Doctor</option>
              <option value="ADMIN">Administrador</option>
              <option value="COORDINADOR">Coordinador</option>
              <option value="RECEPCION">Recepcion</option>
              <option value="FACTURACION">Facturacion</option>
            </select>
          </div>

        <div>
          <label className="label">Telefono</label>
          <input
            type="tel"
            value={formData.telefono}
            onChange={(e) => setFormData((prev) => ({ ...prev, telefono: e.target.value }))}
            className="input"
          />
        </div>

        {formData.role === 'DOCTOR' && (
          <div className="md:col-span-2">
            <label className="label">Especialidad</label>
            <input
              type="text"
              value={formData.especialidad}
              onChange={(e) => setFormData((prev) => ({ ...prev, especialidad: e.target.value }))}
              className="input"
              placeholder="Ej: Psiquiatria, Psicologia Clinica"
            />
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className="btn btn-secondary w-full sm:w-auto">
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>
          {saving ? 'Guardando...' : submitLabel}
        </button>
      </div>
    </form>
  );
}


