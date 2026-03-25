import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { pacienteService } from '../services/pacienteService';
import { planService } from '../services/planService';
import { pagoService } from '../services/pagoService';
import { userService } from '../services/userService';
import { obraSocialService } from '../services/obraSocialService';
import { useAuthStore } from '../store/authStore';
import Badge from '../components/Badge';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';
import Table from '../components/Table';
import {
  ArrowLeft,
  User,
  FileText,
  CreditCard,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Plus,
  Pencil,
  ReceiptText,
  ClipboardCheck,
  Paperclip,
  Download,
  X,
  Clock3
} from 'lucide-react';
import {
  formatDate,
  formatDateTime,
  formatCurrency,
  calculateAge,
  getPacienteEstadoBadge,
  getEstadoPagoBadge,
  getEstadoFacturaBadge,
  getTipoIngresoBadge,
  translateEstadoPaciente,
  translateEstadoPago,
  translateDuracion,
  translateTipoPlan,
  translateEstadoFactura,
  translateTipoIngreso,
  translateModuloInstitucional
} from '../utils/formatters';
import { toast } from '../utils/toast';

const getPacienteFormData = (paciente = null) => ({
  nombre: paciente?.nombre || '',
  apellido: paciente?.apellido || '',
  dni: paciente?.dni || '',
  tipoIngreso: paciente?.tipoIngreso || 'PRIVADO',
  moduloInstitucional: paciente?.moduloInstitucional || 'AMBULATORIO',
  equipoAsignado: paciente?.equipoAsignado || '',
  fechaNacimiento: paciente?.fechaNacimiento ? new Date(paciente.fechaNacimiento).toISOString().slice(0, 10) : '',
  telefono: paciente?.telefono || '',
  email: paciente?.email || '',
  direccion: paciente?.direccion || '',
  contactoEmergencia: paciente?.contactoEmergencia || '',
  telefonoEmergencia: paciente?.telefonoEmergencia || '',
  doctorId: paciente?.doctorId || '',
  observaciones: paciente?.observaciones || '',
  contratoAdmisionFirmado: Boolean(paciente?.contratoAdmisionFirmado),
  consentimientoInformadoFirmado: Boolean(paciente?.consentimientoInformadoFirmado),
  cesionDerechosFirmada: Boolean(paciente?.cesionDerechosFirmada),
  hojaMedicacionCompleta: Boolean(paciente?.hojaMedicacionCompleta),
  fichaMedicaCompleta: Boolean(paciente?.fichaMedicaCompleta),
  montoIngreso: paciente?.montoIngreso ?? '',
  fechaVencimientoIngreso: paciente?.fechaVencimientoIngreso ? new Date(paciente.fechaVencimientoIngreso).toISOString().slice(0, 10) : '',
  actualizacionIndecActiva: Boolean(paciente?.actualizacionIndecActiva),
  ultimaActualizacionIndec: paciente?.ultimaActualizacionIndec ? new Date(paciente.ultimaActualizacionIndec).toISOString().slice(0, 10) : '',
  razonSocialFacturacion: paciente?.razonSocialFacturacion || '',
  cuitFacturacion: paciente?.cuitFacturacion || '',
  domicilioFacturacion: paciente?.domicilioFacturacion || '',
  condicionIvaFacturacion: paciente?.condicionIvaFacturacion || '',
  obraSocialId: paciente?.obrasSociales?.[0]?.obraSocialId || '',
  numeroAfiliado: paciente?.obrasSociales?.[0]?.numeroAfiliado || '',
  planCobertura: paciente?.obrasSociales?.[0]?.planCobertura || ''
});

const HISTORIA_ALLOWED_FILE_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const MAX_HISTORIA_ATTACHMENTS = 5;
const MAX_HISTORIA_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024;

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
  reader.readAsDataURL(file);
});

export default function PacienteDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const canEditPaciente = ['ADMIN', 'COORDINADOR', 'RECEPCION'].includes(user?.role);
  const canCreateHistoria = ['ADMIN', 'COORDINADOR', 'DOCTOR'].includes(user?.role);
  const canManagePlanes = ['ADMIN', 'COORDINADOR', 'FACTURACION'].includes(user?.role);
  const canManageFacturas = ['ADMIN', 'COORDINADOR', 'FACTURACION'].includes(user?.role);
  const [paciente, setPaciente] = useState(null);
  const [historias, setHistorias] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [facturas, setFacturas] = useState([]);
  const [doctores, setDoctores] = useState([]);
  const [obrasSociales, setObrasSociales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info');
  const [showEditPacienteModal, setShowEditPacienteModal] = useState(false);
  const [showHistoriaModal, setShowHistoriaModal] = useState(false);
  const [editingHistoria, setEditingHistoria] = useState(null);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showPagoModal, setShowPagoModal] = useState(false);
  const [showFacturaModal, setShowFacturaModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [downloadingHistoriaId, setDownloadingHistoriaId] = useState('');
  const [pendingDeleteHistoria, setPendingDeleteHistoria] = useState(null);

  const [historiaForm, setHistoriaForm] = useState({
    contenido: '',
    diagnostico: '',
    tratamiento: '',
    observaciones: '',
    adjuntos: []
  });

  const [planForm, setPlanForm] = useState({
    tipo: 'PARTICULAR',
    duracion: 'MENSUAL',
    monto: '',
    modalidadPago: 'EFECTIVO'
  });

  const [pagoForm, setPagoForm] = useState({
    monto: '',
    metodoPago: 'EFECTIVO',
    comprobante: '',
    observaciones: ''
  });

  const [facturaForm, setFacturaForm] = useState({
    numeroFactura: '',
    periodoInicio: '',
    periodoFin: '',
    fechaVencimiento: '',
    monto: '',
    estado: 'PENDIENTE',
    observaciones: ''
  });
  const [pacienteForm, setPacienteForm] = useState(getPacienteFormData());

  useEffect(() => {
    loadPaciente();
  }, [id]);

  useEffect(() => {
    loadSupportingData();
  }, [canEditPaciente]);

  const loadPaciente = async () => {
    try {
      setLoading(true);
      const pacienteRes = await pacienteService.getById(id);
      setPaciente(pacienteRes.data);
      setPacienteForm(getPacienteFormData(pacienteRes.data));
      setHistorias(pacienteRes.data.historiasClinicas || []);
      setPlanes(pacienteRes.data.planes || []);
      setFacturas(pacienteRes.data.facturas || []);
    } catch (error) {
      console.error('Error al cargar paciente:', error);
      toast.error('No pudimos cargar el paciente', 'Te llevamos de vuelta al listado para que puedas reintentar.');
      navigate('/pacientes');
    } finally {
      setLoading(false);
    }
  };

  const loadSupportingData = async () => {
    try {
      const [doctoresRes, obrasSocialesRes] = await Promise.all([
        userService.getDoctores(),
        canEditPaciente ? obraSocialService.getAll({ activa: true }) : Promise.resolve({ data: [] })
      ]);
      setDoctores(doctoresRes.data);
      setObrasSociales(obrasSocialesRes.data);
    } catch (error) {
      console.error('Error al cargar datos auxiliares:', error);
    }
  };

  const resetHistoriaForm = () => {
    setHistoriaForm({ contenido: '', diagnostico: '', tratamiento: '', observaciones: '', adjuntos: [] });
    setEditingHistoria(null);
  };

  const handleCreateHistoria = async (e) => {
    e.preventDefault();
    try {
      if (editingHistoria) {
        await pacienteService.updateHistoria(editingHistoria.id, historiaForm);
      } else {
        await pacienteService.createHistoria({
          pacienteId: id,
          ...historiaForm
        });
      }
      setShowHistoriaModal(false);
      loadPaciente();
      resetHistoriaForm();
      toast.success(
        editingHistoria ? 'Historia clinica actualizada' : 'Historia clinica creada',
        editingHistoria ? 'Los cambios ya quedaron guardados.' : 'La evolucion ya aparece en la ficha del paciente.'
      );
    } catch (error) {
      console.error('Error:', error);
      toast.error('No pudimos guardar la historia clinica', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    }
  };

  const handleHistoriaAttachmentsChange = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    if ((historiaForm.adjuntos?.length || 0) + files.length > MAX_HISTORIA_ATTACHMENTS) {
      toast.warning(
        'Se alcanzo el limite de adjuntos',
        `Solo podes adjuntar hasta ${MAX_HISTORIA_ATTACHMENTS} archivos por historia clinica.`
      );
      event.target.value = '';
      return;
    }

    try {
      const nuevosAdjuntos = await Promise.all(files.map(async (file) => {
        if (!HISTORIA_ALLOWED_FILE_TYPES.includes(file.type)) {
          throw new Error('Solo se permiten archivos PDF, PNG o JPG');
        }

        if (file.size > MAX_HISTORIA_ATTACHMENT_SIZE_BYTES) {
          throw new Error('Cada adjunto puede pesar hasta 5 MB');
        }

        return {
          nombreArchivo: file.name,
          mimeType: file.type,
          tamanoBytes: file.size,
          dataUrl: await readFileAsDataUrl(file)
        };
      }));

      setHistoriaForm((prev) => ({
        ...prev,
        adjuntos: [...(prev.adjuntos || []), ...nuevosAdjuntos]
      }));
    } catch (error) {
      console.error('Error al procesar adjuntos:', error);
      toast.error('No pudimos cargar los adjuntos', error.message || 'Prueba con otro archivo o vuelve a intentarlo.');
    } finally {
      event.target.value = '';
    }
  };

  const removeHistoriaAdjunto = (indexToRemove) => {
    setHistoriaForm((prev) => ({
      ...prev,
      adjuntos: prev.adjuntos.filter((_, index) => index !== indexToRemove)
    }));
  };

  const handleEditHistoria = (historia) => {
    setEditingHistoria(historia);
    setHistoriaForm({
      contenido: historia.contenido || '',
      diagnostico: historia.diagnostico || '',
      tratamiento: historia.tratamiento || '',
      observaciones: historia.observaciones || '',
      adjuntos: (historia.adjuntos || []).map((adjunto) => ({
        nombreArchivo: adjunto.nombreArchivo,
        mimeType: adjunto.mimeType,
        tamanoBytes: adjunto.tamanoBytes,
        dataUrl: adjunto.dataUrl
      }))
    });
    setShowHistoriaModal(true);
  };

  const handleDeleteHistoria = async (historia) => {
    setPendingDeleteHistoria(historia);
  };

  const confirmDeleteHistoria = async () => {
    if (!pendingDeleteHistoria) return;

    try {
      await pacienteService.deleteHistoria(pendingDeleteHistoria.id);
      await loadPaciente();
      toast.success('Historia clinica eliminada', 'La evolucion ya no figura en la ficha del paciente.');
      setPendingDeleteHistoria(null);
    } catch (error) {
      console.error('Error al eliminar historia:', error);
      toast.error('No pudimos eliminar la historia clinica', error.response?.data?.error || 'Reintenta en unos segundos.');
    }
  };

  const handleDownloadHistoriaPdf = async (historia) => {
    try {
      setDownloadingHistoriaId(historia.id);
      const response = await pacienteService.downloadHistoriaPdf(historia.id);
      const pdfBlob = new Blob([response.data], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(pdfBlob);
      const openedWindow = window.open(blobUrl, '_blank', 'noopener,noreferrer');

      if (!openedWindow) {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `historia-clinica-${paciente?.apellido || 'paciente'}-${paciente?.nombre || ''}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
    } catch (error) {
      console.error('Error al descargar PDF de historia clinica:', error);
      toast.error('No pudimos generar el PDF', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setDownloadingHistoriaId('');
    }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!canManagePlanes) return;
    try {
      await planService.create({
        pacienteId: id,
        ...planForm,
        monto: parseFloat(planForm.monto)
      });
      setShowPlanModal(false);
      loadPaciente();
      setPlanForm({ tipo: 'PARTICULAR', duracion: 'MENSUAL', monto: '', modalidadPago: 'EFECTIVO' });
      toast.success('Plan creado', 'El plan ya aparece en la ficha del paciente.');
    } catch (error) {
      console.error('Error:', error);
      toast.error('No pudimos crear el plan', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    }
  };

  const handleCreatePago = async (e) => {
    e.preventDefault();
    if (!canManagePlanes || !selectedPlan) return;
    try {
      await pagoService.create({
        pacienteId: id,
        planId: selectedPlan.id,
        ...pagoForm,
        monto: parseFloat(pagoForm.monto)
      });
      setShowPagoModal(false);
      setSelectedPlan(null);
      loadPaciente();
      setPagoForm({ monto: '', metodoPago: 'EFECTIVO', comprobante: '', observaciones: '' });
      toast.success('Pago registrado', 'El pago ya impacta en el plan del paciente.');
    } catch (error) {
      console.error('Error:', error);
      toast.error('No pudimos registrar el pago', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    }
  };

  const handleCreateFactura = async (e) => {
    e.preventDefault();
    if (!canManageFacturas) return;
    try {
      await pacienteService.createFactura(id, {
        ...facturaForm,
        monto: parseFloat(facturaForm.monto)
      });
      setShowFacturaModal(false);
      setFacturaForm({
        numeroFactura: '',
        periodoInicio: '',
        periodoFin: '',
        fechaVencimiento: '',
        monto: '',
        estado: 'PENDIENTE',
        observaciones: ''
      });
      loadPaciente();
      toast.success('Factura registrada', 'La factura ya aparece en el historial del paciente.');
    } catch (error) {
      console.error('Error:', error);
      toast.error('No pudimos registrar la factura', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    }
  };

  const handlePacienteCheckboxChange = (field) => {
    setPacienteForm((prev) => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const handleUpdatePaciente = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...pacienteForm,
        montoIngreso: pacienteForm.tipoIngreso === 'PRIVADO' && pacienteForm.montoIngreso !== ''
          ? Number(pacienteForm.montoIngreso)
          : null,
        fechaVencimientoIngreso: pacienteForm.tipoIngreso === 'PRIVADO'
          ? pacienteForm.fechaVencimientoIngreso || null
          : null,
        actualizacionIndecActiva: pacienteForm.tipoIngreso === 'PRIVADO'
          ? pacienteForm.actualizacionIndecActiva
          : false,
        ultimaActualizacionIndec: pacienteForm.tipoIngreso === 'PRIVADO' && pacienteForm.actualizacionIndecActiva
          ? pacienteForm.ultimaActualizacionIndec || null
          : null,
        obrasSociales: pacienteForm.tipoIngreso === 'OBRA_SOCIAL' && pacienteForm.obraSocialId && pacienteForm.numeroAfiliado
          ? [{
              obraSocialId: pacienteForm.obraSocialId,
              numeroAfiliado: pacienteForm.numeroAfiliado,
              planCobertura: pacienteForm.planCobertura || null
            }]
          : []
      };

      delete payload.obraSocialId;
      delete payload.numeroAfiliado;
      delete payload.planCobertura;

      await pacienteService.update(id, payload);
      setShowEditPacienteModal(false);
      await loadPaciente();
      toast.success('Paciente actualizado', 'Los cambios ya quedaron guardados.');
    } catch (error) {
      console.error('Error al actualizar paciente:', error);
      toast.error('No pudimos actualizar el paciente', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    }
  };

  const timelineItems = useMemo(() => {
    if (!paciente) return [];

    const items = [
      {
        id: `ingreso-${paciente.id}`,
        fecha: paciente.fechaIngreso || paciente.createdAt,
        tipo: 'INGRESO',
        titulo: 'Ingreso del paciente',
        detalle: `${translateTipoIngreso(paciente.tipoIngreso)} - ${translateModuloInstitucional(paciente.moduloInstitucional)}`
      },
      ...historias.map((historia) => ({
        id: `historia-${historia.id}`,
        fecha: historia.fecha,
        tipo: 'HISTORIA',
        titulo: 'Historia clinica',
        detalle: `${historia.diagnostico || 'Sin diagnostico'}${historia.doctor ? ` - Dr./Dra. ${historia.doctor.nombre} ${historia.doctor.apellido}` : ''}`
      })),
      ...planes.map((plan) => ({
        id: `plan-${plan.id}`,
        fecha: plan.fechaInicio,
        tipo: 'PLAN',
        titulo: 'Plan de tratamiento',
        detalle: `${translateTipoPlan(plan.tipo)} - ${translateDuracion(plan.duracion)} - ${formatCurrency(plan.monto)}`
      })),
      ...(paciente.pagos || []).map((pago) => ({
        id: `pago-${pago.id}`,
        fecha: pago.fecha,
        tipo: 'PAGO',
        titulo: 'Pago registrado',
        detalle: `${formatCurrency(pago.monto)} - ${pago.metodoPago || pago.metodoPago === '' ? pago.metodoPago : pago.modalidadPago || ''}`
      })),
      ...facturas.map((factura) => ({
        id: `factura-${factura.id}`,
        fecha: factura.fechaEmision || factura.createdAt,
        tipo: 'FACTURA',
        titulo: 'Factura / periodo',
        detalle: `${factura.numeroFactura || 'Sin numero'} - ${formatCurrency(factura.monto)} - ${translateEstadoFactura(factura.estado)}`
      }))
    ];

    return items.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  }, [facturas, historias, paciente, planes]);

  const planesColumns = [
    {
      header: 'Tipo',
      render: (row) => <span className="text-sm">{translateTipoPlan(row.tipo)}</span>
    },
    {
      header: 'Duracion',
      render: (row) => <span className="text-sm">{translateDuracion(row.duracion)}</span>
    },
    {
      header: 'Monto',
      render: (row) => <span className="font-medium">{formatCurrency(row.monto)}</span>
    },
    {
      header: 'Vencimiento',
      render: (row) => <span className="text-sm">{formatDate(row.fechaVencimiento)}</span>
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

  if (canManagePlanes) {
    planesColumns.push({
      header: 'Acciones',
      render: (row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedPlan(row);
            setPagoForm({ ...pagoForm, monto: row.monto.toString() });
            setShowPagoModal(true);
          }}
          className="text-sm font-medium text-primary-600 hover:text-primary-700"
        >
          Registrar Pago
        </button>
      )
    });
  }

  const facturasColumns = [
    {
      header: 'Periodo',
      render: (row) => (
        <span className="text-sm">{formatDate(row.periodoInicio)} - {formatDate(row.periodoFin)}</span>
      )
    },
    {
      header: 'Numero',
      render: (row) => <span className="text-sm">{row.numeroFactura || 'Sin numero'}</span>
    },
    {
      header: 'Monto',
      render: (row) => <span className="font-medium">{formatCurrency(row.monto)}</span>
    },
    {
      header: 'Vencimiento',
      render: (row) => <span className="text-sm">{formatDate(row.fechaVencimiento)}</span>
    },
    {
      header: 'Estado',
      render: (row) => (
        <Badge variant={getEstadoFacturaBadge(row.estado)}>
          {translateEstadoFactura(row.estado)}
        </Badge>
      )
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando paciente...</p>
        </div>
      </div>
    );
  }

  if (!paciente) return null;

  const checklist = [
    { key: 'contratoAdmisionFirmado', label: 'Contrato de Admision' },
    { key: 'consentimientoInformadoFirmado', label: 'Consentimiento Informado' },
    { key: 'cesionDerechosFirmada', label: 'Cesion de Derechos' },
    { key: 'hojaMedicacionCompleta', label: 'Hoja de Medicacion' },
    { key: 'fichaMedicaCompleta', label: 'Ficha Medica' },
    { key: 'historiasClinicas', label: 'Historia Clinica', value: historias.length > 0 }
  ];

  const tabs = [
    { key: 'info', label: 'Informacion', icon: User, count: null },
    { key: 'timeline', label: 'Timeline', icon: Clock3, count: timelineItems.length },
    { key: 'historias', label: 'Historias', icon: FileText, count: historias.length },
    { key: 'planes', label: 'Planes y Pagos', icon: CreditCard, count: planes.length },
    { key: 'facturas', label: 'Facturas', icon: ReceiptText, count: facturas.length }
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <button
          onClick={() => navigate('/pacientes')}
          className="inline-flex items-center gap-2 rounded-xl px-2 py-1 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a Pacientes
        </button>

        <div className="page-header">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-2xl font-bold text-primary-600 sm:h-20 sm:w-20 sm:text-3xl">
              {paciente.nombre.charAt(0)}{paciente.apellido.charAt(0)}
            </div>

            <div className="flex-1">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                    {paciente.nombre} {paciente.apellido}
                  </h1>
                  <p className="text-gray-600 mt-1">DNI: {paciente.dni}</p>
                  {paciente.doctor && (
                    <p className="mt-2 text-sm text-gray-600">
                      Profesional asignado: Dr./Dra. {paciente.doctor.nombre} {paciente.doctor.apellido}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canEditPaciente && (
                    <button
                      onClick={() => setShowEditPacienteModal(true)}
                      className="btn btn-secondary flex w-full items-center justify-center gap-2 sm:w-auto"
                    >
                      <Pencil className="w-4 h-4" />
                      Editar Paciente
                    </button>
                  )}
                  <Badge variant={getTipoIngresoBadge(paciente.tipoIngreso)}>
                    {translateTipoIngreso(paciente.tipoIngreso)}
                  </Badge>
                  <Badge variant={getPacienteEstadoBadge(paciente.estado)}>
                    {translateEstadoPaciente(paciente.estado)}
                  </Badge>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {paciente.fechaNacimiento && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="w-4 h-4" />
                    {calculateAge(paciente.fechaNacimiento)} anos
                  </div>
                )}
                {paciente.telefono && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-4 h-4" />
                    {paciente.telefono}
                  </div>
                )}
                {paciente.email && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mail className="w-4 h-4" />
                    {paciente.email}
                  </div>
                )}
                {paciente.direccion && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="w-4 h-4" />
                    {paciente.direccion}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="surface-card sticky top-[72px] z-10 overflow-hidden p-2 sm:top-[84px]">
        <div className="flex gap-2 overflow-x-auto whitespace-nowrap px-1 py-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`tab-chip ${isActive ? 'tab-chip-active' : 'tab-chip-idle'}`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${isActive ? 'bg-white/80 text-primary-700 dark:bg-primary-950/70 dark:text-primary-100' : 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'info' && (
        <div className="space-y-6">
          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-lg font-bold mb-4">Ingreso y Modulo</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Tipo de Ingreso</p>
                <p className="font-medium">{translateTipoIngreso(paciente.tipoIngreso)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Modulo</p>
                <p className="font-medium">{translateModuloInstitucional(paciente.moduloInstitucional)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Equipo</p>
                <p className="font-medium">{paciente.equipoAsignado || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Fecha de Ingreso</p>
                <p className="font-medium">{formatDate(paciente.fechaIngreso)}</p>
              </div>
              {paciente.tipoIngreso === 'PRIVADO' && (
                <>
                  <div>
                    <p className="text-sm text-gray-600">Monto</p>
                    <p className="font-medium">{formatCurrency(paciente.montoIngreso || 0)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Vencimiento</p>
                    <p className="font-medium">{formatDate(paciente.fechaVencimientoIngreso)}</p>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-primary-600" />
              Checklist de Documentacion
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {checklist.map((item) => {
                const checked = item.value !== undefined ? item.value : Boolean(paciente[item.key]);
                return (
                  <div key={item.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-medium">{item.label}</span>
                    <Badge variant={checked ? 'success' : 'warning'}>{checked ? 'Completo' : 'Pendiente'}</Badge>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="surface-card p-5 sm:p-6">
            <h3 className="text-lg font-bold mb-4">Facturacion</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Razon Social</p>
                <p className="font-medium">{paciente.razonSocialFacturacion || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">CUIT</p>
                <p className="font-medium">{paciente.cuitFacturacion || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Condicion IVA</p>
                <p className="font-medium">{paciente.condicionIvaFacturacion || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Domicilio Fiscal</p>
                <p className="font-medium">{paciente.domicilioFacturacion || '-'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'timeline' && (
        <div className="space-y-4">
          {timelineItems.length === 0 ? (
            <div className="surface-card p-10 text-center sm:p-12">
              <Clock3 className="mx-auto mb-3 h-12 w-12 text-gray-400" />
              <p className="text-gray-600">Todavia no hay actividad para este paciente.</p>
            </div>
          ) : (
            timelineItems.map((item) => (
              <div key={item.id} className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wide text-primary-600">{item.tipo}</p>
                    <h3 className="text-lg font-bold text-gray-900">{item.titulo}</h3>
                    <p className="mt-1 text-sm text-gray-600">{item.detalle}</p>
                  </div>
                  <p className="text-sm font-medium text-gray-500">{formatDateTime(item.fecha)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'historias' && (
        <div>
          <div className="flex justify-end mb-4">
            {canCreateHistoria && (
            <button onClick={() => setShowHistoriaModal(true)} className="btn btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Nueva Historia Clinica
            </button>
            )}
          </div>

          <div className="space-y-4">
            {historias.length === 0 ? (
              <div className="empty-panel">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">No hay historias clinicas registradas</p>
              </div>
            ) : (
              historias.map((historia) => (
                <div key={historia.id} className="surface-card p-5 sm:p-6">
                  <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-medium text-gray-900">Dr./Dra. {historia.doctor.nombre} {historia.doctor.apellido}</p>
                      <p className="text-sm text-gray-500">{formatDate(historia.fecha)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadHistoriaPdf(historia)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 hover:border-primary-300 hover:text-primary-700"
                        disabled={downloadingHistoriaId === historia.id}
                      >
                        {downloadingHistoriaId === historia.id ? 'Generando PDF...' : 'PDF'}
                      </button>
                      {(canCreateHistoria || user?.role === 'ADMIN') && (
                      <div className="flex items-center gap-2">
                        {canCreateHistoria && (
                          <button
                            type="button"
                            onClick={() => handleEditHistoria(historia)}
                            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 hover:border-primary-300 hover:text-primary-700"
                          >
                            Editar
                          </button>
                        )}
                        {user?.role === 'ADMIN' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteHistoria(historia)}
                            className="rounded-lg border border-danger-200 px-3 py-1.5 text-sm font-medium text-danger-600 hover:bg-danger-50"
                          >
                            Eliminar
                          </button>
                        )}
                      </div>
                      )}
                    </div>
                  </div>
                  <p className="text-gray-900 whitespace-pre-wrap">{historia.contenido}</p>
                  {historia.adjuntos?.length > 0 && (
                    <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                      <p className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
                        <Paperclip className="h-4 w-4" />
                        Adjuntos ({historia.adjuntos.length})
                      </p>
                      <div className="space-y-2">
                        {historia.adjuntos.map((adjunto) => (
                          <a
                            key={adjunto.id}
                            href={adjunto.dataUrl}
                            download={adjunto.nombreArchivo}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 hover:border-primary-300 hover:text-primary-700"
                          >
                            <span className="truncate pr-3">{adjunto.nombreArchivo}</span>
                            <span className="flex items-center gap-2 text-xs font-medium">
                              <Download className="h-4 w-4" />
                              Descargar
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'planes' && (
        <div>
          {canManagePlanes && (
            <div className="mb-4 flex justify-end">
              <button onClick={() => setShowPlanModal(true)} className="btn btn-primary flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Nuevo Plan
              </button>
            </div>
          )}

          <div className="surface-card overflow-hidden">
            {planes.length === 0 ? (
              <div className="p-12 text-center">
                <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">No hay planes registrados</p>
              </div>
            ) : (
              <Table columns={planesColumns} data={planes} />
            )}
          </div>
        </div>
      )}

      {activeTab === 'facturas' && (
        <div>
          {canManageFacturas && (
            <div className="flex justify-end mb-4">
              <button onClick={() => setShowFacturaModal(true)} className="btn btn-primary flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Nueva Factura
              </button>
            </div>
          )}

          <div className="surface-card overflow-hidden">
            {facturas.length === 0 ? (
              <div className="p-12 text-center">
                <ReceiptText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">No hay facturas registradas</p>
              </div>
            ) : (
              <Table columns={facturasColumns} data={facturas} />
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={showEditPacienteModal}
        onClose={() => {
          setShowEditPacienteModal(false);
          setPacienteForm(getPacienteFormData(paciente));
        }}
        title="Editar Paciente"
        size="lg"
      >
        <form onSubmit={handleUpdatePaciente} className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Datos Personales</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Nombre *</label>
                <input type="text" value={pacienteForm.nombre} onChange={(e) => setPacienteForm({ ...pacienteForm, nombre: e.target.value })} className="input" required />
              </div>
              <div>
                <label className="label">Apellido *</label>
                <input type="text" value={pacienteForm.apellido} onChange={(e) => setPacienteForm({ ...pacienteForm, apellido: e.target.value })} className="input" required />
              </div>
              <div>
                <label className="label">DNI *</label>
                <input type="text" value={pacienteForm.dni} onChange={(e) => setPacienteForm({ ...pacienteForm, dni: e.target.value })} className="input" required />
              </div>
              <div>
                <label className="label">Fecha de Nacimiento</label>
                <input type="date" value={pacienteForm.fechaNacimiento} onChange={(e) => setPacienteForm({ ...pacienteForm, fechaNacimiento: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Telefono</label>
                <input type="tel" value={pacienteForm.telefono} onChange={(e) => setPacienteForm({ ...pacienteForm, telefono: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" value={pacienteForm.email} onChange={(e) => setPacienteForm({ ...pacienteForm, email: e.target.value })} className="input" />
              </div>
              <div className="md:col-span-2">
                <label className="label">Direccion</label>
                <input type="text" value={pacienteForm.direccion} onChange={(e) => setPacienteForm({ ...pacienteForm, direccion: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Contacto de Emergencia</label>
                <input type="text" value={pacienteForm.contactoEmergencia} onChange={(e) => setPacienteForm({ ...pacienteForm, contactoEmergencia: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Telefono de Emergencia</label>
                <input type="text" value={pacienteForm.telefonoEmergencia} onChange={(e) => setPacienteForm({ ...pacienteForm, telefonoEmergencia: e.target.value })} className="input" />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Ingreso y Modulo</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Tipo de Ingreso *</label>
                <select value={pacienteForm.tipoIngreso} onChange={(e) => setPacienteForm({ ...pacienteForm, tipoIngreso: e.target.value })} className="input" required>
                  <option value="PRIVADO">A - Privado</option>
                  <option value="OBRA_SOCIAL">B - Obra Social</option>
                </select>
              </div>
              <div>
                <label className="label">Modulo Institucional *</label>
                <select value={pacienteForm.moduloInstitucional} onChange={(e) => setPacienteForm({ ...pacienteForm, moduloInstitucional: e.target.value })} className="input" required>
                  <option value="INTERNACION_HOSPITAL_DIA">Internacion / Hospital de Dia</option>
                  <option value="REINSERCION_SOCIAL">Reinsercion Social</option>
                  <option value="AMBULATORIO">Ambulatorio</option>
                </select>
              </div>
              <div>
                <label className="label">Equipo Asignado</label>
                <input type="text" value={pacienteForm.equipoAsignado} onChange={(e) => setPacienteForm({ ...pacienteForm, equipoAsignado: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Doctor Asignado *</label>
                <select value={pacienteForm.doctorId} onChange={(e) => setPacienteForm({ ...pacienteForm, doctorId: e.target.value })} className="input" required>
                  <option value="">Seleccione un doctor</option>
                  {doctores.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      Dr./Dra. {doctor.nombre} {doctor.apellido} - {doctor.especialidad}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {pacienteForm.tipoIngreso === 'OBRA_SOCIAL' && (
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4">Obra Social</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">Obra Social *</label>
                  <select value={pacienteForm.obraSocialId} onChange={(e) => setPacienteForm({ ...pacienteForm, obraSocialId: e.target.value })} className="input" required>
                    <option value="">Seleccione</option>
                    {obrasSociales.map((obraSocial) => (
                      <option key={obraSocial.id} value={obraSocial.id}>{obraSocial.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Numero de Afiliado *</label>
                  <input type="text" value={pacienteForm.numeroAfiliado} onChange={(e) => setPacienteForm({ ...pacienteForm, numeroAfiliado: e.target.value })} className="input" required />
                </div>
                <div>
                  <label className="label">Plan Cobertura</label>
                  <input type="text" value={pacienteForm.planCobertura} onChange={(e) => setPacienteForm({ ...pacienteForm, planCobertura: e.target.value })} className="input" />
                </div>
              </div>
            </div>
          )}

          {pacienteForm.tipoIngreso === 'PRIVADO' && (
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4">Datos Economicos</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">Monto *</label>
                  <input type="number" value={pacienteForm.montoIngreso} onChange={(e) => setPacienteForm({ ...pacienteForm, montoIngreso: e.target.value })} className="input" min="0" required />
                </div>
                <div>
                  <label className="label">Fecha de Vencimiento *</label>
                  <input type="date" value={pacienteForm.fechaVencimientoIngreso} onChange={(e) => setPacienteForm({ ...pacienteForm, fechaVencimientoIngreso: e.target.value })} className="input" required />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={pacienteForm.actualizacionIndecActiva} onChange={() => handlePacienteCheckboxChange('actualizacionIndecActiva')} />
                    Actualizacion cada 4 meses (INDEC)
                  </label>
                </div>
                {pacienteForm.actualizacionIndecActiva && (
                  <div>
                    <label className="label">Ultima Actualizacion INDEC</label>
                    <input type="date" value={pacienteForm.ultimaActualizacionIndec} onChange={(e) => setPacienteForm({ ...pacienteForm, ultimaActualizacionIndec: e.target.value })} className="input" />
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Documentacion</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={pacienteForm.contratoAdmisionFirmado} onChange={() => handlePacienteCheckboxChange('contratoAdmisionFirmado')} />Contrato de Admision</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={pacienteForm.consentimientoInformadoFirmado} onChange={() => handlePacienteCheckboxChange('consentimientoInformadoFirmado')} />Consentimiento Informado</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={pacienteForm.cesionDerechosFirmada} onChange={() => handlePacienteCheckboxChange('cesionDerechosFirmada')} />Cesion de Derechos</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={pacienteForm.hojaMedicacionCompleta} onChange={() => handlePacienteCheckboxChange('hojaMedicacionCompleta')} />Hoja de Medicacion</label>
              <label className="flex items-center gap-2 md:col-span-2"><input type="checkbox" checked={pacienteForm.fichaMedicaCompleta} onChange={() => handlePacienteCheckboxChange('fichaMedicaCompleta')} />Ficha Medica</label>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Datos de Facturacion</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Razon Social</label>
                <input type="text" value={pacienteForm.razonSocialFacturacion} onChange={(e) => setPacienteForm({ ...pacienteForm, razonSocialFacturacion: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">CUIT</label>
                <input type="text" value={pacienteForm.cuitFacturacion} onChange={(e) => setPacienteForm({ ...pacienteForm, cuitFacturacion: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Condicion IVA</label>
                <input type="text" value={pacienteForm.condicionIvaFacturacion} onChange={(e) => setPacienteForm({ ...pacienteForm, condicionIvaFacturacion: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Domicilio Fiscal</label>
                <input type="text" value={pacienteForm.domicilioFacturacion} onChange={(e) => setPacienteForm({ ...pacienteForm, domicilioFacturacion: e.target.value })} className="input" />
              </div>
            </div>
          </div>

          <div>
            <label className="label">Observaciones</label>
            <textarea value={pacienteForm.observaciones} onChange={(e) => setPacienteForm({ ...pacienteForm, observaciones: e.target.value })} className="input" rows={3}></textarea>
          </div>

          <div className="flex flex-col-reverse gap-3 justify-end border-t pt-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setShowEditPacienteModal(false);
                setPacienteForm(getPacienteFormData(paciente));
              }}
              className="btn btn-secondary w-full sm:w-auto"
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto">Guardar Cambios</button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showHistoriaModal}
        onClose={() => {
          setShowHistoriaModal(false);
          resetHistoriaForm();
        }}
        title={editingHistoria ? 'Editar Historia Clinica' : 'Nueva Historia Clinica'}
        size="lg"
      >
        <form onSubmit={handleCreateHistoria} className="p-6">
          <div className="space-y-4">
            <div>
              <label className="label">Diagnostico</label>
              <input
                type="text"
                value={historiaForm.diagnostico}
                onChange={(e) => setHistoriaForm({ ...historiaForm, diagnostico: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Contenido *</label>
              <textarea
                value={historiaForm.contenido}
                onChange={(e) => setHistoriaForm({ ...historiaForm, contenido: e.target.value })}
                className="input"
                rows={6}
                required
              ></textarea>
            </div>
            <div>
              <label className="label">Tratamiento</label>
              <textarea
                value={historiaForm.tratamiento}
                onChange={(e) => setHistoriaForm({ ...historiaForm, tratamiento: e.target.value })}
                className="input"
                rows={3}
              ></textarea>
            </div>
            <div>
              <label className="label">Observaciones</label>
              <textarea
                value={historiaForm.observaciones}
                onChange={(e) => setHistoriaForm({ ...historiaForm, observaciones: e.target.value })}
                className="input"
                rows={3}
              ></textarea>
            </div>
            <div>
              <label className="label">Adjuntos</label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 px-4 py-5 text-center transition-colors hover:border-primary-400 hover:bg-primary-50/40">
                <Paperclip className="mb-2 h-6 w-6 text-primary-600" />
                <span className="font-medium text-gray-800">Subir PDF, PNG o JPG</span>
                <span className="mt-1 text-sm text-gray-500">Hasta {MAX_HISTORIA_ATTACHMENTS} archivos de 5 MB cada uno</span>
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg"
                  multiple
                  className="hidden"
                  onChange={handleHistoriaAttachmentsChange}
                />
              </label>
              {historiaForm.adjuntos.length > 0 && (
                <div className="mt-3 space-y-2">
                  {historiaForm.adjuntos.map((adjunto, index) => (
                    <div key={`${adjunto.nombreArchivo}-${index}`} className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{adjunto.nombreArchivo}</p>
                        <p className="text-xs text-gray-500">{Math.round(adjunto.tamanoBytes / 1024)} KB</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeHistoriaAdjunto(index)}
                        className="rounded-lg p-1 text-gray-500 hover:bg-gray-200 hover:text-gray-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => {
                setShowHistoriaModal(false);
                resetHistoriaForm();
              }}
              className="btn btn-secondary w-full sm:w-auto"
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto">
              {editingHistoria ? 'Guardar Historia' : 'Crear Historia'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={canManagePlanes && showPlanModal} onClose={() => setShowPlanModal(false)} title="Nuevo Plan de Tratamiento">
        <form onSubmit={handleCreatePlan} className="p-6">
          <div className="space-y-4">
            <div>
              <label className="label">Tipo *</label>
              <select value={planForm.tipo} onChange={(e) => setPlanForm({ ...planForm, tipo: e.target.value })} className="input" required>
                <option value="PARTICULAR">Particular</option>
                <option value="OBRA_SOCIAL">Obra Social</option>
              </select>
            </div>
            <div>
              <label className="label">Duracion *</label>
              <select value={planForm.duracion} onChange={(e) => setPlanForm({ ...planForm, duracion: e.target.value })} className="input" required>
                <option value="MENSUAL">1 Mes</option>
                <option value="TRES_MESES">3 Meses</option>
                <option value="SEIS_MESES">6 Meses</option>
              </select>
            </div>
            <div>
              <label className="label">Monto *</label>
              <input
                type="number"
                value={planForm.monto}
                onChange={(e) => setPlanForm({ ...planForm, monto: e.target.value })}
                className="input"
                required
                min="0"
              />
            </div>
            <div>
              <label className="label">Modalidad de Pago *</label>
              <select value={planForm.modalidadPago} onChange={(e) => setPlanForm({ ...planForm, modalidadPago: e.target.value })} className="input" required>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="TARJETA_DEBITO">Tarjeta de Debito</option>
                <option value="TARJETA_CREDITO">Tarjeta de Credito</option>
                <option value="OBRA_SOCIAL">Obra Social</option>
              </select>
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setShowPlanModal(false)} className="btn btn-secondary w-full sm:w-auto">Cancelar</button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto">Crear Plan</button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={canManagePlanes && showPagoModal}
        onClose={() => {
          setShowPagoModal(false);
          setSelectedPlan(null);
        }}
        title="Registrar Pago"
      >
        <form onSubmit={handleCreatePago} className="p-6">
          <div className="space-y-4">
            <div>
              <label className="label">Monto *</label>
              <input
                type="number"
                value={pagoForm.monto}
                onChange={(e) => setPagoForm({ ...pagoForm, monto: e.target.value })}
                className="input"
                required
                min="0"
              />
            </div>
            <div>
              <label className="label">Metodo de Pago *</label>
              <select value={pagoForm.metodoPago} onChange={(e) => setPagoForm({ ...pagoForm, metodoPago: e.target.value })} className="input" required>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="TARJETA_DEBITO">Tarjeta de Debito</option>
                <option value="TARJETA_CREDITO">Tarjeta de Credito</option>
                <option value="OBRA_SOCIAL">Obra Social</option>
              </select>
            </div>
            <div>
              <label className="label">Comprobante</label>
              <input
                type="text"
                value={pagoForm.comprobante}
                onChange={(e) => setPagoForm({ ...pagoForm, comprobante: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Observaciones</label>
              <textarea
                value={pagoForm.observaciones}
                onChange={(e) => setPagoForm({ ...pagoForm, observaciones: e.target.value })}
                className="input"
                rows={3}
              ></textarea>
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => {
                setShowPagoModal(false);
                setSelectedPlan(null);
              }}
              className="btn btn-secondary w-full sm:w-auto"
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto">Registrar Pago</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={canManageFacturas && showFacturaModal} onClose={() => setShowFacturaModal(false)} title="Nueva Factura">
        <form onSubmit={handleCreateFactura} className="p-6">
          <div className="space-y-4">
            <div>
              <label className="label">Numero de Factura</label>
              <input
                type="text"
                value={facturaForm.numeroFactura}
                onChange={(e) => setFacturaForm({ ...facturaForm, numeroFactura: e.target.value })}
                className="input"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Periodo Inicio *</label>
                <input
                  type="date"
                  value={facturaForm.periodoInicio}
                  onChange={(e) => setFacturaForm({ ...facturaForm, periodoInicio: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Periodo Fin *</label>
                <input
                  type="date"
                  value={facturaForm.periodoFin}
                  onChange={(e) => setFacturaForm({ ...facturaForm, periodoFin: e.target.value })}
                  className="input"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Monto *</label>
                <input
                  type="number"
                  value={facturaForm.monto}
                  onChange={(e) => setFacturaForm({ ...facturaForm, monto: e.target.value })}
                  className="input"
                  min="0"
                  required
                />
              </div>
              <div>
                <label className="label">Fecha Vencimiento</label>
                <input
                  type="date"
                  value={facturaForm.fechaVencimiento}
                  onChange={(e) => setFacturaForm({ ...facturaForm, fechaVencimiento: e.target.value })}
                  className="input"
                />
              </div>
            </div>
            <div>
              <label className="label">Estado</label>
              <select value={facturaForm.estado} onChange={(e) => setFacturaForm({ ...facturaForm, estado: e.target.value })} className="input">
                <option value="PENDIENTE">Pendiente</option>
                <option value="EMITIDA">Emitida</option>
                <option value="PAGADA">Pagada</option>
                <option value="VENCIDA">Vencida</option>
                <option value="ANULADA">Anulada</option>
              </select>
            </div>
            <div>
              <label className="label">Observaciones</label>
              <textarea
                value={facturaForm.observaciones}
                onChange={(e) => setFacturaForm({ ...facturaForm, observaciones: e.target.value })}
                className="input"
                rows={3}
              ></textarea>
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setShowFacturaModal(false)} className="btn btn-secondary w-full sm:w-auto">Cancelar</button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto">Registrar Factura</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(pendingDeleteHistoria)}
        onClose={() => setPendingDeleteHistoria(null)}
        onConfirm={confirmDeleteHistoria}
        title="Eliminar historia clinica"
        description={
          pendingDeleteHistoria
            ? `Vas a eliminar la evolucion registrada el ${formatDateTime(pendingDeleteHistoria.fecha)}. Esta accion no se puede deshacer desde la app.`
            : ''
        }
        confirmLabel="Si, eliminar"
        tone="danger"
      />
    </div>
  );
}


