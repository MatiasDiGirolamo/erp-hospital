import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, CalendarDays, Clock3, Filter, Pencil, Plus, UserX } from 'lucide-react';
import Badge from '../components/Badge';
import Card from '../components/Card';
import Modal from '../components/Modal';
import Table from '../components/Table';
import { pacienteService } from '../services/pacienteService';
import { turnoService } from '../services/turnoService';
import { userService } from '../services/userService';
import { useAuthStore } from '../store/authStore';
import { formatDateTime, getEstadoTurnoBadge, translateEstadoTurno } from '../utils/formatters';
import { toast } from '../utils/toast';

const INITIAL_FORM = {
  tipoAsistente: 'PACIENTE_EXISTENTE',
  pacienteId: '',
  nombreContacto: '',
  apellidoContacto: '',
  dniContacto: '',
  telefonoContacto: '',
  emailContacto: '',
  profesionalId: '',
  fechaHora: '',
  duracionMinutos: 60,
  estado: 'PENDIENTE',
  tipoConsulta: '',
  motivo: '',
  observaciones: ''
};

export default function Agenda() {
  const user = useAuthStore((state) => state.user);
  const canCreate = ['ADMIN', 'COORDINADOR', 'RECEPCION'].includes(user?.role);
  const canEdit = ['ADMIN', 'COORDINADOR', 'RECEPCION', 'DOCTOR'].includes(user?.role);
  const [turnos, setTurnos] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [pacientes, setPacientes] = useState([]);
  const [doctores, setDoctores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingTurno, setEditingTurno] = useState(null);
  const [estadoFilter, setEstadoFilter] = useState('');
  const [profesionalFilter, setProfesionalFilter] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    loadCatalogos();
  }, []);

  useEffect(() => {
    loadTurnos();
  }, [estadoFilter, profesionalFilter, fechaDesde, fechaHasta]);

  const proximosTurnos = useMemo(() => (
    turnos.filter((turno) => new Date(turno.fechaHora) >= new Date()).slice(0, 5)
  ), [turnos]);

  const getTurnoPersona = (turno) => {
    if (turno.paciente) {
      return {
        titulo: `${turno.paciente.nombre} ${turno.paciente.apellido}`,
        subtitulo: turno.paciente.dni || turno.paciente.telefono || '-',
        variante: 'Paciente'
      };
    }

    const nombre = [turno.nombreContacto, turno.apellidoContacto].filter(Boolean).join(' ').trim() || 'Persona sin identificar';
    return {
      titulo: nombre,
      subtitulo: turno.telefonoContacto || turno.dniContacto || turno.emailContacto || '-',
      variante: 'Admision'
    };
  };

  const loadCatalogos = async () => {
    try {
      const [pacientesRes, doctoresRes] = await Promise.all([
        pacienteService.getAll(),
        userService.getDoctores()
      ]);
      setPacientes(pacientesRes.data);
      setDoctores(doctoresRes.data);
    } catch (error) {
      console.error('Error al cargar catalogos de agenda:', error);
    }
  };

  const loadTurnos = async () => {
    try {
      setLoading(true);
      const params = {};
      if (estadoFilter) params.estado = estadoFilter;
      if (profesionalFilter) params.profesionalId = profesionalFilter;
      if (fechaDesde) params.fechaDesde = fechaDesde;
      if (fechaHasta) params.fechaHasta = fechaHasta;

      const [turnosRes, resumenRes] = await Promise.all([
        turnoService.getAll(params),
        turnoService.getResumen()
      ]);

      setTurnos(turnosRes.data);
      setResumen(resumenRes.data);
    } catch (error) {
      console.error('Error al cargar agenda:', error);
      toast.error('No pudimos cargar la agenda', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingTurno(null);
    setFormData(INITIAL_FORM);
  };

  const openCreateModal = () => {
    setEditingTurno(null);
    setFormData({
      ...INITIAL_FORM,
      profesionalId: user?.role === 'DOCTOR' ? user.id : ''
    });
    setShowModal(true);
  };

  const openEditModal = (turno) => {
    setEditingTurno(turno);
    setFormData({
      tipoAsistente: turno.tipoAsistente || (turno.pacienteId ? 'PACIENTE_EXISTENTE' : 'ADMISION'),
      pacienteId: turno.pacienteId || '',
      nombreContacto: turno.nombreContacto || '',
      apellidoContacto: turno.apellidoContacto || '',
      dniContacto: turno.dniContacto || '',
      telefonoContacto: turno.telefonoContacto || '',
      emailContacto: turno.emailContacto || '',
      profesionalId: turno.profesionalId || '',
      fechaHora: turno.fechaHora ? new Date(turno.fechaHora).toISOString().slice(0, 16) : '',
      duracionMinutos: turno.duracionMinutos || 60,
      estado: turno.estado || 'PENDIENTE',
      tipoConsulta: turno.tipoConsulta || '',
      motivo: turno.motivo || '',
      observaciones: turno.observaciones || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      const payload = {
        ...formData,
        pacienteId: formData.tipoAsistente === 'PACIENTE_EXISTENTE' ? formData.pacienteId || '' : '',
        duracionMinutos: Number(formData.duracionMinutos)
      };

      if (editingTurno) {
        await turnoService.update(editingTurno.id, payload);
      } else {
        await turnoService.create(payload);
      }

      closeModal();
      await loadTurnos();
      toast.success(
        editingTurno ? 'Turno actualizado' : 'Turno creado',
        editingTurno ? 'Los cambios ya quedaron guardados.' : 'El turno ya figura en la agenda.'
      );
    } catch (error) {
      console.error('Error al guardar turno:', error);
      toast.error('No pudimos guardar el turno', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      header: 'Fecha',
      render: (row) => <span className="text-sm text-gray-700">{formatDateTime(row.fechaHora)}</span>,
      noWrap: true
    },
    {
      header: 'Persona / Paciente',
      render: (row) => (
        <div>
          <div className="flex items-center gap-2">
            <p className="font-medium text-gray-900">{getTurnoPersona(row).titulo}</p>
            <Badge variant={row.tipoAsistente === 'ADMISION' ? 'warning' : 'info'}>
              {getTurnoPersona(row).variante}
            </Badge>
          </div>
          <p className="text-sm text-gray-500">{getTurnoPersona(row).subtitulo}</p>
        </div>
      )
    },
    {
      header: 'Profesional',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">
            {row.profesional ? `Dr./Dra. ${row.profesional.nombre} ${row.profesional.apellido}` : 'Sin asignar'}
          </p>
          <p className="text-sm text-gray-500">{row.profesional?.especialidad || '-'}</p>
        </div>
      )
    },
    {
      header: 'Motivo',
      render: (row) => <span className="text-sm text-gray-700">{row.tipoConsulta || row.motivo || '-'}</span>
    },
    {
      header: 'Estado',
      render: (row) => (
        <Badge variant={getEstadoTurnoBadge(row.estado)}>
          {translateEstadoTurno(row.estado)}
        </Badge>
      )
    },
    {
      header: 'Acciones',
      mobileLabel: 'Acciones',
      render: (row) => canEdit ? (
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
      ) : null
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Agenda</h1>
          <p className="text-gray-600">Organizacion de turnos, consultas y seguimiento diario.</p>
        </div>
        {canCreate && (
          <button type="button" onClick={openCreateModal} className="btn btn-primary flex w-full items-center justify-center gap-2 sm:w-auto">
            <Plus className="h-5 w-5" />
            Nuevo turno
          </button>
        )}
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Turnos hoy" value={resumen?.hoy || 0} icon={<CalendarDays className="h-6 w-6" />} color="blue" />
        <Card title="Pendientes" value={resumen?.pendientes || 0} icon={<Clock3 className="h-6 w-6" />} color="yellow" />
        <Card title="Confirmados" value={resumen?.confirmados || 0} icon={<CalendarCheck2 className="h-6 w-6" />} color="green" />
        <Card title="Ausentes" value={resumen?.ausentes || 0} icon={<UserX className="h-6 w-6" />} color="red" />
      </div>

      <div className="toolbar-card mb-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="label">
              <Filter className="mr-2 inline h-4 w-4" /> Estado
            </label>
            <select value={estadoFilter} onChange={(e) => setEstadoFilter(e.target.value)} className="input">
              <option value="">Todos</option>
              <option value="PENDIENTE">Pendiente</option>
              <option value="CONFIRMADO">Confirmado</option>
              <option value="ATENDIDO">Atendido</option>
              <option value="CANCELADO">Cancelado</option>
              <option value="AUSENTE">Ausente</option>
            </select>
          </div>
          <div>
            <label className="label">Profesional</label>
            <select value={profesionalFilter} onChange={(e) => setProfesionalFilter(e.target.value)} className="input" disabled={user?.role === 'DOCTOR'}>
              <option value="">Todos</option>
              {doctores.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>Dr./Dra. {doctor.nombre} {doctor.apellido}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Desde</label>
            <input type="date" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Hasta</label>
            <input type="date" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} className="input" />
          </div>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="surface-card overflow-hidden">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="text-center">
                <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
                <p className="text-gray-600">Cargando turnos...</p>
              </div>
            </div>
          ) : (
            <Table columns={columns} data={turnos} emptyMessage="No hay turnos cargados" />
          )}
        </div>

        <div className="surface-card p-5 sm:p-6">
          <h2 className="text-xl font-bold text-gray-900">Proximos turnos</h2>
          <div className="mt-4 space-y-3">
            {proximosTurnos.length === 0 && <p className="text-sm text-gray-500">No hay proximos turnos programados.</p>}
            {proximosTurnos.map((turno) => (
              <div key={turno.id} className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-gray-900">{getTurnoPersona(turno).titulo}</p>
                  <Badge variant={turno.tipoAsistente === 'ADMISION' ? 'warning' : 'info'}>
                    {getTurnoPersona(turno).variante}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-gray-600">{formatDateTime(turno.fechaHora)}</p>
                <p className="mt-1 text-xs text-gray-500">{getTurnoPersona(turno).subtitulo}</p>
                <p className="mt-1 text-xs text-gray-500">{turno.profesional ? `Dr./Dra. ${turno.profesional.nombre} ${turno.profesional.apellido}` : 'Profesional sin asignar'}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal isOpen={showModal} onClose={closeModal} title={editingTurno ? 'Editar turno' : 'Nuevo turno'} size="lg">
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="label">Tipo de turno</label>
              <select
                value={formData.tipoAsistente}
                onChange={(e) => setFormData((prev) => ({
                  ...prev,
                  tipoAsistente: e.target.value,
                  pacienteId: e.target.value === 'PACIENTE_EXISTENTE' ? prev.pacienteId : '',
                  nombreContacto: e.target.value === 'ADMISION' ? prev.nombreContacto : '',
                  apellidoContacto: e.target.value === 'ADMISION' ? prev.apellidoContacto : '',
                  dniContacto: e.target.value === 'ADMISION' ? prev.dniContacto : '',
                  telefonoContacto: e.target.value === 'ADMISION' ? prev.telefonoContacto : '',
                  emailContacto: e.target.value === 'ADMISION' ? prev.emailContacto : ''
                }))}
                className="input"
                disabled={user?.role === 'DOCTOR'}
              >
                <option value="PACIENTE_EXISTENTE">Paciente existente</option>
                <option value="ADMISION">Consulta de admision</option>
              </select>
            </div>
            <div>
              <label className="label">Profesional</label>
              <select
                value={formData.profesionalId}
                onChange={(e) => setFormData((prev) => ({ ...prev, profesionalId: e.target.value }))}
                className="input"
                disabled={user?.role === 'DOCTOR'}
              >
                <option value="">Sin asignar</option>
                {doctores.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>Dr./Dra. {doctor.nombre} {doctor.apellido}</option>
                ))}
              </select>
            </div>
            {formData.tipoAsistente === 'PACIENTE_EXISTENTE' ? (
              <div className="md:col-span-2">
                <label className="label">Paciente *</label>
                <select
                  value={formData.pacienteId}
                  onChange={(e) => setFormData((prev) => ({ ...prev, pacienteId: e.target.value }))}
                  className="input"
                  disabled={user?.role === 'DOCTOR'}
                  required
                >
                  <option value="">Seleccione un paciente</option>
                  {pacientes.map((paciente) => (
                    <option key={paciente.id} value={paciente.id}>{paciente.nombre} {paciente.apellido} - {paciente.dni}</option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div>
                  <label className="label">Nombre *</label>
                  <input
                    type="text"
                    value={formData.nombreContacto}
                    onChange={(e) => setFormData((prev) => ({ ...prev, nombreContacto: e.target.value }))}
                    className="input"
                    required
                    disabled={user?.role === 'DOCTOR'}
                  />
                </div>
                <div>
                  <label className="label">Apellido *</label>
                  <input
                    type="text"
                    value={formData.apellidoContacto}
                    onChange={(e) => setFormData((prev) => ({ ...prev, apellidoContacto: e.target.value }))}
                    className="input"
                    required
                    disabled={user?.role === 'DOCTOR'}
                  />
                </div>
                <div>
                  <label className="label">Telefono</label>
                  <input
                    type="text"
                    value={formData.telefonoContacto}
                    onChange={(e) => setFormData((prev) => ({ ...prev, telefonoContacto: e.target.value }))}
                    className="input"
                    disabled={user?.role === 'DOCTOR'}
                  />
                </div>
                <div>
                  <label className="label">DNI</label>
                  <input
                    type="text"
                    value={formData.dniContacto}
                    onChange={(e) => setFormData((prev) => ({ ...prev, dniContacto: e.target.value }))}
                    className="input"
                    disabled={user?.role === 'DOCTOR'}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Email</label>
                  <input
                    type="email"
                    value={formData.emailContacto}
                    onChange={(e) => setFormData((prev) => ({ ...prev, emailContacto: e.target.value }))}
                    className="input"
                    disabled={user?.role === 'DOCTOR'}
                  />
                </div>
              </>
            )}
            <div>
              <label className="label">Fecha y hora *</label>
              <input
                type="datetime-local"
                value={formData.fechaHora}
                onChange={(e) => setFormData((prev) => ({ ...prev, fechaHora: e.target.value }))}
                className="input"
                required={user?.role !== 'DOCTOR'}
                disabled={user?.role === 'DOCTOR'}
              />
            </div>
            <div>
              <label className="label">Duracion (minutos)</label>
              <input
                type="number"
                value={formData.duracionMinutos}
                onChange={(e) => setFormData((prev) => ({ ...prev, duracionMinutos: e.target.value }))}
                className="input"
                min="15"
                step="15"
                disabled={user?.role === 'DOCTOR'}
              />
            </div>
            <div>
              <label className="label">Estado</label>
              <select value={formData.estado} onChange={(e) => setFormData((prev) => ({ ...prev, estado: e.target.value }))} className="input">
                <option value="PENDIENTE">Pendiente</option>
                <option value="CONFIRMADO">Confirmado</option>
                <option value="ATENDIDO">Atendido</option>
                <option value="CANCELADO">Cancelado</option>
                <option value="AUSENTE">Ausente</option>
              </select>
            </div>
            <div>
              <label className="label">Tipo de consulta</label>
              <input
                type="text"
                value={formData.tipoConsulta}
                onChange={(e) => setFormData((prev) => ({ ...prev, tipoConsulta: e.target.value }))}
                className="input"
                disabled={user?.role === 'DOCTOR'}
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Motivo</label>
              <textarea value={formData.motivo} onChange={(e) => setFormData((prev) => ({ ...prev, motivo: e.target.value }))} className="input" rows={3}></textarea>
            </div>
            <div className="md:col-span-2">
              <label className="label">Observaciones</label>
              <textarea value={formData.observaciones} onChange={(e) => setFormData((prev) => ({ ...prev, observaciones: e.target.value }))} className="input" rows={3}></textarea>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeModal} className="btn btn-secondary w-full sm:w-auto">Cancelar</button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Guardando...' : editingTurno ? 'Guardar cambios' : 'Crear turno'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}


