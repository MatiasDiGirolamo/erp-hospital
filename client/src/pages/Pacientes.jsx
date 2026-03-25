import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { pacienteService } from '../services/pacienteService';
import { userService } from '../services/userService';
import { obraSocialService } from '../services/obraSocialService';
import { useAuthStore } from '../store/authStore';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import { Search, Plus, Filter, User } from 'lucide-react';
import {
  formatDate,
  calculateAge,
  getPacienteEstadoBadge,
  getTipoIngresoBadge,
  translateEstadoPaciente,
  translateTipoIngreso,
  translateModuloInstitucional,
  formatCurrency
} from '../utils/formatters';
import { toast } from '../utils/toast';

const getInitialFormData = () => ({
  nombre: '',
  apellido: '',
  dni: '',
  tipoIngreso: 'PRIVADO',
  moduloInstitucional: 'AMBULATORIO',
  equipoAsignado: '',
  fechaNacimiento: '',
  telefono: '',
  email: '',
  direccion: '',
  contactoEmergencia: '',
  telefonoEmergencia: '',
  doctorId: '',
  observaciones: '',
  contratoAdmisionFirmado: false,
  consentimientoInformadoFirmado: false,
  cesionDerechosFirmada: false,
  hojaMedicacionCompleta: false,
  fichaMedicaCompleta: false,
  montoIngreso: '',
  fechaVencimientoIngreso: '',
  actualizacionIndecActiva: true,
  ultimaActualizacionIndec: '',
  razonSocialFacturacion: '',
  cuitFacturacion: '',
  domicilioFacturacion: '',
  condicionIvaFacturacion: '',
  obraSocialId: '',
  numeroAfiliado: '',
  planCobertura: ''
});

export default function Pacientes() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const canManagePacientes = ['ADMIN', 'COORDINADOR', 'RECEPCION'].includes(user?.role);
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  const [tipoIngresoFilter, setTipoIngresoFilter] = useState('');
  const [moduloFilter, setModuloFilter] = useState('');
  const [doctores, setDoctores] = useState([]);
  const [obrasSociales, setObrasSociales] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(getInitialFormData());

  useEffect(() => {
    loadPacientes();
  }, [search, estadoFilter, doctorFilter, tipoIngresoFilter, moduloFilter]);

  useEffect(() => {
    loadDoctores();
    if (canManagePacientes) {
      loadObrasSociales();
    }
  }, [canManagePacientes]);

  const loadPacientes = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (estadoFilter) params.estado = estadoFilter;
      if (doctorFilter) params.doctorId = doctorFilter;
      if (tipoIngresoFilter) params.tipoIngreso = tipoIngresoFilter;
      if (moduloFilter) params.moduloInstitucional = moduloFilter;

      const response = await pacienteService.getAll(params);
      setPacientes(response.data);
    } catch (error) {
      console.error('Error al cargar pacientes:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDoctores = async () => {
    try {
      const response = await userService.getDoctores();
      setDoctores(response.data);
    } catch (error) {
      console.error('Error al cargar doctores:', error);
    }
  };

  const loadObrasSociales = async () => {
    try {
      const response = await obraSocialService.getAll({ activa: true });
      setObrasSociales(response.data);
    } catch (error) {
      console.error('Error al cargar obras sociales:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        montoIngreso: formData.tipoIngreso === 'PRIVADO' && formData.montoIngreso ? Number(formData.montoIngreso) : null,
        fechaVencimientoIngreso: formData.tipoIngreso === 'PRIVADO' ? formData.fechaVencimientoIngreso || null : null,
        actualizacionIndecActiva: formData.tipoIngreso === 'PRIVADO' ? formData.actualizacionIndecActiva : false,
        ultimaActualizacionIndec: formData.tipoIngreso === 'PRIVADO' && formData.actualizacionIndecActiva
          ? formData.ultimaActualizacionIndec || null
          : null,
        obrasSociales: formData.tipoIngreso === 'OBRA_SOCIAL' && formData.obraSocialId && formData.numeroAfiliado
          ? [{
              obraSocialId: formData.obraSocialId,
              numeroAfiliado: formData.numeroAfiliado,
              planCobertura: formData.planCobertura || null
            }]
          : []
      };

      delete payload.obraSocialId;
      delete payload.numeroAfiliado;
      delete payload.planCobertura;

      await pacienteService.create(payload);
      setShowModal(false);
      resetForm();
      loadPacientes();
      toast.success('Paciente creado', 'El paciente ya quedo registrado en el sistema.');
    } catch (error) {
      console.error('Error al crear paciente:', error);
      toast.error('No pudimos crear el paciente', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    }
  };

  const resetForm = () => {
    setFormData(getInitialFormData());
  };

  const handleCheckboxChange = (field) => {
    setFormData((prev) => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const columns = [
    {
      header: 'Paciente',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-bold">
            {row.nombre.charAt(0)}{row.apellido.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-gray-900">
              {row.nombre} {row.apellido}
            </p>
            <p className="text-sm text-gray-500">{row.dni}</p>
          </div>
        </div>
      )
    },
    {
      header: 'Ingreso / Modulo',
      render: (row) => (
        <div className="space-y-1">
          <Badge variant={getTipoIngresoBadge(row.tipoIngreso)}>
            {translateTipoIngreso(row.tipoIngreso)}
          </Badge>
          <p className="text-xs text-gray-600">{translateModuloInstitucional(row.moduloInstitucional)}</p>
        </div>
      )
    },
    {
      header: 'Edad',
      render: (row) => (
        <div className="text-sm">
          {row.fechaNacimiento ? `${calculateAge(row.fechaNacimiento)} anos` : '-'}
        </div>
      )
    },
    {
      header: 'Doctor Asignado',
      render: (row) => (
        <div className="text-sm">
          {row.doctor ? (
            <>
              <p className="font-medium">Dr./Dra. {row.doctor.nombre} {row.doctor.apellido}</p>
              <p className="text-gray-500">{row.doctor.especialidad}</p>
            </>
          ) : (
            <span className="text-gray-400">Sin asignar</span>
          )}
        </div>
      )
    },
    {
      header: 'Estado',
      render: (row) => (
        <Badge variant={getPacienteEstadoBadge(row.estado)}>
          {translateEstadoPaciente(row.estado)}
        </Badge>
      )
    },
    {
      header: 'Privado (Monto/Vto)',
      render: (row) => (
        <div className="text-sm text-gray-600">
          {row.tipoIngreso === 'PRIVADO' ? (
            <>
              <p className="font-medium text-gray-900">{formatCurrency(row.montoIngreso || 0)}</p>
              <p>{formatDate(row.fechaVencimientoIngreso)}</p>
            </>
          ) : (
            <span>-</span>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Pacientes</h1>
          <p className="text-gray-600">Ingreso A/B, documentacion, modulo institucional y facturacion</p>
        </div>
        {canManagePacientes && (
          <button
            onClick={() => setShowModal(true)}
            className="btn btn-primary flex w-full items-center justify-center gap-2 sm:w-auto"
          >
            <Plus className="w-5 h-5" />
            Nuevo Paciente
          </button>
        )}
      </div>

      <div className="surface-card mb-6 p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Filter className="h-4 w-4 text-primary-600" />
          <h2 className="section-title text-base sm:text-lg">Filtros</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label className="label">
              <Search className="w-4 h-4 inline mr-2" />
              Buscar
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nombre, apellido o DNI..."
              className="input input-compact"
            />
          </div>

          <div>
            <label className="label">
              <Filter className="w-4 h-4 inline mr-2" />
              Estado
            </label>
            <select
              value={estadoFilter}
              onChange={(e) => setEstadoFilter(e.target.value)}
              className="input input-compact"
            >
              <option value="">Todos</option>
              <option value="ACTIVO">Activo</option>
              <option value="ALTA_MEDICA">Alta Medica</option>
              <option value="ABANDONO">Abandono</option>
              <option value="DERIVADO">Derivado</option>
              <option value="SUSPENDIDO">Suspendido</option>
            </select>
          </div>

          <div>
            <label className="label">Tipo Ingreso</label>
            <select
              value={tipoIngresoFilter}
              onChange={(e) => setTipoIngresoFilter(e.target.value)}
              className="input input-compact"
            >
              <option value="">Todos</option>
              <option value="PRIVADO">Privado</option>
              <option value="OBRA_SOCIAL">Obra Social</option>
            </select>
          </div>

          <div>
            <label className="label">Modulo</label>
            <select
              value={moduloFilter}
              onChange={(e) => setModuloFilter(e.target.value)}
              className="input input-compact"
            >
              <option value="">Todos</option>
              <option value="INTERNACION_HOSPITAL_DIA">Internacion / H. de Dia</option>
              <option value="REINSERCION_SOCIAL">Reinsercion Social</option>
              <option value="AMBULATORIO">Ambulatorio</option>
            </select>
          </div>

          <div>
            <label className="label">
              <User className="w-4 h-4 inline mr-2" />
              Doctor
            </label>
            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className="input input-compact"
            >
              <option value="">Todos</option>
              {doctores.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  Dr./Dra. {doc.nombre} {doc.apellido}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Cargando pacientes...</p>
            </div>
          </div>
        ) : (
          <Table
            columns={columns}
            data={pacientes}
            onRowClick={(paciente) => navigate(`/pacientes/${paciente.id}`)}
            emptyMessage="No se encontraron pacientes"
          />
        )}
      </div>

      <Modal
        isOpen={canManagePacientes && showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title="Nuevo Paciente"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6 p-4 sm:p-6">
          <div>
            <h3 className="mb-4 text-lg font-bold text-gray-900">Datos Personales</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <label className="label">Apellido *</label>
                <input
                  type="text"
                  value={formData.apellido}
                  onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="label">DNI *</label>
                <input
                  type="text"
                  value={formData.dni}
                  onChange={(e) => setFormData({ ...formData, dni: e.target.value })}
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="label">Fecha de Nacimiento</label>
                <input
                  type="date"
                  value={formData.fechaNacimiento}
                  onChange={(e) => setFormData({ ...formData, fechaNacimiento: e.target.value })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Telefono</label>
                <input
                  type="tel"
                  value={formData.telefono}
                  onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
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

              <div className="md:col-span-2">
                <label className="label">Direccion</label>
                <input
                  type="text"
                  value={formData.direccion}
                  onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Contacto de Emergencia</label>
                <input
                  type="text"
                  value={formData.contactoEmergencia}
                  onChange={(e) => setFormData({ ...formData, contactoEmergencia: e.target.value })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Telefono de Emergencia</label>
                <input
                  type="tel"
                  value={formData.telefonoEmergencia}
                  onChange={(e) => setFormData({ ...formData, telefonoEmergencia: e.target.value })}
                  className="input"
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Ingreso y Modulo</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Tipo de Ingreso *</label>
                <select
                  value={formData.tipoIngreso}
                  onChange={(e) => setFormData({ ...formData, tipoIngreso: e.target.value })}
                  className="input"
                  required
                >
                  <option value="PRIVADO">A - Privado</option>
                  <option value="OBRA_SOCIAL">B - Obra Social</option>
                </select>
              </div>

              <div>
                <label className="label">Modulo Institucional *</label>
                <select
                  value={formData.moduloInstitucional}
                  onChange={(e) => setFormData({ ...formData, moduloInstitucional: e.target.value })}
                  className="input"
                  required
                >
                  <option value="INTERNACION_HOSPITAL_DIA">Internacion / Hospital de Dia</option>
                  <option value="REINSERCION_SOCIAL">Reinsercion Social</option>
                  <option value="AMBULATORIO">Ambulatorio</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="label">Equipo Asignado</label>
                <input
                  type="text"
                  value={formData.equipoAsignado}
                  onChange={(e) => setFormData({ ...formData, equipoAsignado: e.target.value })}
                  className="input"
                  placeholder="Ej: Equipo Internacion 1"
                />
              </div>

              <div className="md:col-span-2">
                <label className="label">Doctor Asignado *</label>
                <select
                  value={formData.doctorId}
                  onChange={(e) => setFormData({ ...formData, doctorId: e.target.value })}
                  className="input"
                  required
                >
                  <option value="">Seleccione un doctor</option>
                  {doctores.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      Dr./Dra. {doc.nombre} {doc.apellido} - {doc.especialidad}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {formData.tipoIngreso === 'OBRA_SOCIAL' && (
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4">Obra Social (B)</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">Obra Social *</label>
                  <select
                    value={formData.obraSocialId}
                    onChange={(e) => setFormData({ ...formData, obraSocialId: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="">Seleccione</option>
                    {obrasSociales.map((os) => (
                      <option key={os.id} value={os.id}>{os.nombre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Numero de Afiliado *</label>
                  <input
                    type="text"
                    value={formData.numeroAfiliado}
                    onChange={(e) => setFormData({ ...formData, numeroAfiliado: e.target.value })}
                    className="input"
                    required
                  />
                </div>

                <div>
                  <label className="label">Plan Cobertura</label>
                  <input
                    type="text"
                    value={formData.planCobertura}
                    onChange={(e) => setFormData({ ...formData, planCobertura: e.target.value })}
                    className="input"
                  />
                </div>
              </div>
            </div>
          )}

          {formData.tipoIngreso === 'PRIVADO' && (
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4">Datos Economicos (A)</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">Monto *</label>
                  <input
                    type="number"
                    value={formData.montoIngreso}
                    onChange={(e) => setFormData({ ...formData, montoIngreso: e.target.value })}
                    className="input"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label className="label">Fecha de Vencimiento *</label>
                  <input
                    type="date"
                    value={formData.fechaVencimientoIngreso}
                    onChange={(e) => setFormData({ ...formData, fechaVencimientoIngreso: e.target.value })}
                    className="input"
                    required
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={formData.actualizacionIndecActiva}
                      onChange={() => handleCheckboxChange('actualizacionIndecActiva')}
                    />
                    Actualizacion cada 4 meses (INDEC)
                  </label>
                </div>

                {formData.actualizacionIndecActiva && (
                  <div>
                    <label className="label">Ultima Actualizacion INDEC</label>
                    <input
                      type="date"
                      value={formData.ultimaActualizacionIndec}
                      onChange={(e) => setFormData({ ...formData, ultimaActualizacionIndec: e.target.value })}
                      className="input"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Documentacion</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.contratoAdmisionFirmado}
                  onChange={() => handleCheckboxChange('contratoAdmisionFirmado')}
                />
                Contrato de Admision
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.consentimientoInformadoFirmado}
                  onChange={() => handleCheckboxChange('consentimientoInformadoFirmado')}
                />
                Consentimiento Informado
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.cesionDerechosFirmada}
                  onChange={() => handleCheckboxChange('cesionDerechosFirmada')}
                />
                Cesion de Derechos
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.hojaMedicacionCompleta}
                  onChange={() => handleCheckboxChange('hojaMedicacionCompleta')}
                />
                Hoja de Medicacion
              </label>

              <label className="flex items-center gap-2 md:col-span-2">
                <input
                  type="checkbox"
                  checked={formData.fichaMedicaCompleta}
                  onChange={() => handleCheckboxChange('fichaMedicaCompleta')}
                />
                Ficha Medica
              </label>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Datos de Facturacion</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Razon Social</label>
                <input
                  type="text"
                  value={formData.razonSocialFacturacion}
                  onChange={(e) => setFormData({ ...formData, razonSocialFacturacion: e.target.value })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">CUIT</label>
                <input
                  type="text"
                  value={formData.cuitFacturacion}
                  onChange={(e) => setFormData({ ...formData, cuitFacturacion: e.target.value })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Condicion IVA</label>
                <input
                  type="text"
                  value={formData.condicionIvaFacturacion}
                  onChange={(e) => setFormData({ ...formData, condicionIvaFacturacion: e.target.value })}
                  className="input"
                  placeholder="Ej: Consumidor Final"
                />
              </div>

              <div>
                <label className="label">Domicilio Fiscal</label>
                <input
                  type="text"
                  value={formData.domicilioFacturacion}
                  onChange={(e) => setFormData({ ...formData, domicilioFacturacion: e.target.value })}
                  className="input"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="label">Observaciones</label>
            <textarea
              value={formData.observaciones}
              onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
              className="input"
              rows={3}
            ></textarea>
          </div>

          <div className="flex flex-col-reverse gap-3 justify-end border-t pt-3 sm:flex-row">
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
              Crear Paciente
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}


