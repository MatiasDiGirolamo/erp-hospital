import { useEffect, useState } from 'react';
import { Plus, Building2, Pencil, Power, PowerOff, WalletCards, History, Layers3 } from 'lucide-react';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import { empresaService } from '../services/empresaService';
import { toast } from '../utils/toast';
import { formatCurrency, formatDate, getEstadoServicioBadge, translateEstadoServicio, translatePlanComercial } from '../utils/formatters';

const MODULE_OPTIONS = [
  ['moduloPacientes', 'Pacientes', 'precioModuloPacientes'],
  ['moduloFacturacion', 'Facturacion', 'precioModuloFacturacion'],
  ['moduloGastos', 'Gastos', 'precioModuloGastos'],
  ['moduloAuditoria', 'Auditoria', 'precioModuloAuditoria'],
  ['moduloBranding', 'Marca App', 'precioModuloBranding'],
  ['moduloReportes', 'Reportes', 'precioModuloReportes'],
  ['moduloAgenda', 'Agenda', 'precioModuloAgenda'],
  ['moduloCaja', 'Caja', 'precioModuloCaja']
];

const initialForm = {
  nombre: '',
  slug: '',
  razonSocial: '',
  cuit: '',
  email: '',
  telefono: '',
  direccion: '',
  planComercial: 'CLINICA',
  abonoBaseMensual: 0,
  proximoVencimientoAbono: '',
  observacionesComerciales: '',
  suspensionAutomaticaMora: true,
  diasGraciaMora: 5,
  adminNombre: '',
  adminApellido: '',
  adminEmail: '',
  adminPassword: ''
};

const buildInitialEditForm = () => ({
  nombre: '',
  slug: '',
  razonSocial: '',
  cuit: '',
  email: '',
  telefono: '',
  direccion: '',
  pieReportes: '',
  condicionesTexto: '',
  planComercial: 'CUSTOM',
  abonoBaseMensual: 0,
  proximoVencimientoAbono: '',
  ultimoPagoAbono: '',
  ultimoMontoCobrado: 0,
  observacionesComerciales: '',
  suspensionAutomaticaMora: false,
  diasGraciaMora: 5,
  moduloPacientes: true,
  moduloFacturacion: true,
  moduloGastos: true,
  moduloAuditoria: true,
  moduloBranding: true,
  moduloReportes: true,
  moduloAgenda: true,
  moduloCaja: true,
  precioModuloPacientes: 0,
  precioModuloFacturacion: 0,
  precioModuloGastos: 0,
  precioModuloAuditoria: 0,
  precioModuloBranding: 0,
  precioModuloReportes: 0,
  precioModuloAgenda: 0,
  precioModuloCaja: 0,
  activa: true
});

const estadoBadge = {
  AL_DIA: 'success',
  POR_VENCER: 'warning',
  VENCIDO: 'danger',
  SIN_CONFIGURAR: 'default',
  INACTIVA: 'default'
};

const estadoLabel = {
  AL_DIA: 'Al dia',
  POR_VENCER: 'Por vencer',
  VENCIDO: 'Vencido',
  SIN_CONFIGURAR: 'Sin configurar',
  INACTIVA: 'Inactiva'
};

export default function Empresas() {
  const [empresas, setEmpresas] = useState([]);
  const [planesComerciales, setPlanesComerciales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCobrosModal, setShowCobrosModal] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [editForm, setEditForm] = useState(buildInitialEditForm());
  const [selectedEmpresa, setSelectedEmpresa] = useState(null);
  const [collectingEmpresaId, setCollectingEmpresaId] = useState('');
  const [loadingCobros, setLoadingCobros] = useState(false);
  const [cobrosEmpresa, setCobrosEmpresa] = useState([]);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [empresasResponse, planesResponse] = await Promise.all([
        empresaService.getAll(),
        empresaService.getCommercialPlans()
      ]);
      setEmpresas(empresasResponse.data);
      setPlanesComerciales(planesResponse.data.planes || []);
    } catch (error) {
      console.error('Error al cargar empresas:', error);
      toast.error('No pudimos cargar las empresas', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setLoading(false);
    }
  };

  const loadEmpresas = async () => {
    const response = await empresaService.getAll();
    setEmpresas(response.data);
  };

  const resetForm = () => setFormData(initialForm);
  const resetEditForm = () => {
    setEditForm(buildInitialEditForm());
    setSelectedEmpresa(null);
  };

  const applyCommercialPlan = (planId, target = 'edit') => {
    const selectedPlan = planesComerciales.find((plan) => plan.id === planId);
    if (!selectedPlan) return;

    const patch = {
      planComercial: selectedPlan.planComercial,
      abonoBaseMensual: selectedPlan.abonoBaseMensual,
      suspensionAutomaticaMora: selectedPlan.suspensionAutomaticaMora,
      diasGraciaMora: selectedPlan.diasGraciaMora
    };

    selectedPlan.modulos.forEach((modulo) => {
      patch[modulo.key] = modulo.enabled;
      const priceKey = MODULE_OPTIONS.find(([flag]) => flag === modulo.key)?.[2];
      if (priceKey) patch[priceKey] = modulo.price;
    });

    if (target === 'create') {
      setFormData((current) => ({ ...current, ...patch }));
      return;
    }

    setEditForm((current) => ({ ...current, ...patch }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await empresaService.create(formData);
      setShowModal(false);
      resetForm();
      await loadEmpresas();
      toast.success('Empresa creada', 'La nueva empresa ya quedo disponible en el panel.');
    } catch (error) {
      console.error('Error al crear empresa:', error);
      toast.error('No pudimos crear la empresa', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (empresa) => {
    try {
      await empresaService.update(empresa.id, { activa: !empresa.activa });
      await loadEmpresas();
    } catch (error) {
      console.error('Error al actualizar empresa:', error);
      toast.error('No pudimos actualizar la empresa', error.response?.data?.error || 'Reintenta en unos segundos.');
    }
  };

  const handleRegistrarCobro = async (empresa) => {
    try {
      setCollectingEmpresaId(empresa.id);
      await empresaService.registrarCobro(empresa.id, {});
      await loadEmpresas();
      toast.success('Cobro registrado', `Se registro el cobro mensual de ${empresa.nombre}.`);
    } catch (error) {
      console.error('Error al registrar cobro:', error);
      toast.error('No pudimos registrar el cobro', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setCollectingEmpresaId('');
    }
  };

  const handleViewCobros = async (empresa) => {
    try {
      setLoadingCobros(true);
      setSelectedEmpresa(empresa);
      const response = await empresaService.getCobros(empresa.id);
      setCobrosEmpresa(response.data.cobros || []);
      setShowCobrosModal(true);
    } catch (error) {
      console.error('Error al cargar cobros:', error);
      toast.error('No pudimos cargar el historial', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setLoadingCobros(false);
    }
  };

  const handleEditClick = (empresa) => {
    setSelectedEmpresa(empresa);
    setEditForm({
      nombre: empresa.nombre || '',
      slug: empresa.slug || '',
      razonSocial: empresa.razonSocial || '',
      cuit: empresa.cuit || '',
      email: empresa.email || '',
      telefono: empresa.telefono || '',
      direccion: empresa.direccion || '',
      pieReportes: empresa.pieReportes || '',
      condicionesTexto: empresa.condicionesTexto || '',
      planComercial: empresa.planComercial || 'CUSTOM',
      abonoBaseMensual: empresa.abonoBaseMensual || 0,
      proximoVencimientoAbono: empresa.proximoVencimientoAbono ? new Date(empresa.proximoVencimientoAbono).toISOString().slice(0, 10) : '',
      ultimoPagoAbono: empresa.ultimoPagoAbono ? new Date(empresa.ultimoPagoAbono).toISOString().slice(0, 10) : '',
      ultimoMontoCobrado: empresa.ultimoMontoCobrado || 0,
      observacionesComerciales: empresa.observacionesComerciales || '',
      suspensionAutomaticaMora: Boolean(empresa.suspensionAutomaticaMora),
      diasGraciaMora: empresa.diasGraciaMora ?? 5,
      moduloPacientes: Boolean(empresa.moduloPacientes),
      moduloFacturacion: Boolean(empresa.moduloFacturacion),
      moduloGastos: Boolean(empresa.moduloGastos),
      moduloAuditoria: Boolean(empresa.moduloAuditoria),
      moduloBranding: Boolean(empresa.moduloBranding),
      moduloReportes: Boolean(empresa.moduloReportes),
      moduloAgenda: Boolean(empresa.moduloAgenda),
      moduloCaja: Boolean(empresa.moduloCaja),
      precioModuloPacientes: empresa.precioModuloPacientes || 0,
      precioModuloFacturacion: empresa.precioModuloFacturacion || 0,
      precioModuloGastos: empresa.precioModuloGastos || 0,
      precioModuloAuditoria: empresa.precioModuloAuditoria || 0,
      precioModuloBranding: empresa.precioModuloBranding || 0,
      precioModuloReportes: empresa.precioModuloReportes || 0,
      precioModuloAgenda: empresa.precioModuloAgenda || 0,
      precioModuloCaja: empresa.precioModuloCaja || 0,
      activa: Boolean(empresa.activa)
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    if (!selectedEmpresa) return;

    try {
      setSaving(true);
      await empresaService.update(selectedEmpresa.id, editForm);
      setShowEditModal(false);
      resetEditForm();
      await loadEmpresas();
      toast.success('Empresa actualizada', 'Los cambios ya quedaron guardados.');
    } catch (error) {
      console.error('Error al actualizar empresa:', error);
      toast.error('No pudimos actualizar la empresa', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    } finally {
      setSaving(false);
    }
  };

  const totalMensualSeleccionado = Number(editForm.abonoBaseMensual || 0) + MODULE_OPTIONS.reduce((sum, [flag, , priceField]) => {
    return sum + (editForm[flag] ? Number(editForm[priceField] || 0) : 0);
  }, 0);

  const columns = [
    {
      header: 'Empresa',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.nombre}</p>
          <p className="text-sm text-gray-500">{row.razonSocial || row.slug}</p>
        </div>
      )
    },
    {
      header: 'Estado SaaS',
      render: (row) => (
        <div className="space-y-2">
          <Badge variant={estadoBadge[row.resumenComercial?.estadoCobro] || 'default'}>
            {estadoLabel[row.resumenComercial?.estadoCobro] || row.resumenComercial?.estadoCobro}
          </Badge>
          <Badge variant={getEstadoServicioBadge(row.resumenComercial?.estadoServicio)}>
            {translateEstadoServicio(row.resumenComercial?.estadoServicio)}
          </Badge>
        </div>
      )
    },
    {
      header: 'Abono',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-gray-900">{formatCurrency(row.resumenComercial?.totalMensual || 0)}</p>
          <p className="text-xs text-gray-500">{translatePlanComercial(row.planComercial)}</p>
        </div>
      )
    },
    {
      header: 'Vencimiento',
      render: (row) => <span className="text-sm text-gray-700">{row.proximoVencimientoAbono ? formatDate(row.proximoVencimientoAbono) : '-'}</span>
    },
    {
      header: 'Uso',
      render: (row) => (
        <div>
          <p className="text-sm text-gray-700">{row._count?.users || 0} usuarios</p>
          <p className="text-xs text-gray-500">{row._count?.pacientes || 0} pacientes</p>
        </div>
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
            className="text-primary-600 hover:text-primary-700"
            title="Editar empresa"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleRegistrarCobro(row)}
            className="text-success-600 hover:text-success-700"
            title="Registrar cobro"
            disabled={collectingEmpresaId === row.id}
          >
            <WalletCards className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleViewCobros(row)}
            className="text-gray-600 hover:text-gray-800"
            title="Historial de cobros"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleToggleActive(row)}
            className={row.activa ? 'text-danger-600 hover:text-danger-700' : 'text-success-600 hover:text-success-700'}
            title={row.activa ? 'Desactivar empresa' : 'Activar empresa'}
          >
            {row.activa ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Empresas</h1>
          <p className="text-gray-600">Clientes SaaS, modulos, abonos mensuales y seguimiento comercial.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary flex w-full items-center justify-center gap-2 sm:w-auto"
        >
          <Plus className="w-5 h-5" />
          Nueva Empresa
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-4 mb-8">
        <div className="surface-card p-5 sm:p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Total Empresas</h3>
          <p className="text-3xl font-bold text-gray-900">{empresas.length}</p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Activas</h3>
          <p className="text-3xl font-bold text-gray-900">{empresas.filter((item) => item.activa).length}</p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">MRR estimado</h3>
          <p className="text-3xl font-bold text-gray-900">
            {formatCurrency(empresas.filter((empresa) => empresa.activa).reduce((total, empresa) => total + (empresa.resumenComercial?.totalMensual || 0), 0))}
          </p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Empresas vencidas</h3>
          <p className="text-3xl font-bold text-gray-900">
            {empresas.filter((empresa) => empresa.resumenComercial?.estadoCobro === 'VENCIDO').length}
          </p>
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Cargando empresas...</p>
            </div>
          </div>
        ) : (
          <Table columns={columns} data={empresas} emptyMessage="Todavia no hay empresas registradas" />
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title="Nueva Empresa"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-5 h-5 text-primary-600" />
              <h3 className="text-lg font-semibold text-gray-900">Datos de la empresa</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Nombre comercial *</label>
                <input type="text" value={formData.nombre} onChange={(e) => setFormData({ ...formData, nombre: e.target.value })} className="input" required />
              </div>
              <div>
                <label className="label">Slug *</label>
                <input type="text" value={formData.slug} onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} className="input" placeholder="clinica-centro" required />
              </div>
              <div>
                <label className="label">Razon social</label>
                <input type="text" value={formData.razonSocial} onChange={(e) => setFormData({ ...formData, razonSocial: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">CUIT</label>
                <input type="text" value={formData.cuit} onChange={(e) => setFormData({ ...formData, cuit: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Telefono</label>
                <input type="text" value={formData.telefono} onChange={(e) => setFormData({ ...formData, telefono: e.target.value })} className="input" />
              </div>
              <div className="md:col-span-2">
                <label className="label">Direccion</label>
                <input type="text" value={formData.direccion} onChange={(e) => setFormData({ ...formData, direccion: e.target.value })} className="input" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-100 pt-6">
            <div>
              <label className="label">Plan comercial</label>
              <select
                value={formData.planComercial}
                onChange={(e) => {
                  const nextPlan = e.target.value;
                  setFormData({ ...formData, planComercial: nextPlan });
                  if (nextPlan !== 'CUSTOM') {
                    applyCommercialPlan(nextPlan, 'create');
                  }
                }}
                className="input"
              >
                <option value="CUSTOM">Personalizado</option>
                {planesComerciales.map((plan) => (
                  <option key={plan.id} value={plan.id}>{plan.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Abono base mensual</label>
              <input type="number" min="0" value={formData.abonoBaseMensual} onChange={(e) => setFormData({ ...formData, abonoBaseMensual: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Primer vencimiento</label>
              <input type="date" value={formData.proximoVencimientoAbono} onChange={(e) => setFormData({ ...formData, proximoVencimientoAbono: e.target.value })} className="input" />
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3">
              <input
                id="suspensionAutomaticaMora"
                type="checkbox"
                checked={Boolean(formData.suspensionAutomaticaMora)}
                onChange={(e) => setFormData({ ...formData, suspensionAutomaticaMora: e.target.checked })}
              />
              <label htmlFor="suspensionAutomaticaMora" className="text-sm font-medium text-gray-800">Suspension automatica por mora</label>
            </div>
            <div>
              <label className="label">Dias de gracia</label>
              <input type="number" min="0" value={formData.diasGraciaMora} onChange={(e) => setFormData({ ...formData, diasGraciaMora: e.target.value })} className="input" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Observaciones comerciales</label>
              <textarea value={formData.observacionesComerciales} onChange={(e) => setFormData({ ...formData, observacionesComerciales: e.target.value })} className="input" rows={2}></textarea>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Admin inicial</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Nombre *</label>
                <input type="text" value={formData.adminNombre} onChange={(e) => setFormData({ ...formData, adminNombre: e.target.value })} className="input" required />
              </div>
              <div>
                <label className="label">Apellido *</label>
                <input type="text" value={formData.adminApellido} onChange={(e) => setFormData({ ...formData, adminApellido: e.target.value })} className="input" required />
              </div>
              <div>
                <label className="label">Email *</label>
                <input type="email" value={formData.adminEmail} onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })} className="input" required />
              </div>
              <div>
                <label className="label">Contrasena *</label>
                <input type="password" value={formData.adminPassword} onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })} className="input" minLength={8} required />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="btn btn-secondary w-full sm:w-auto">Cancelar</button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Creando...' : 'Crear Empresa'}</button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          resetEditForm();
        }}
        title="Editar Empresa"
        size="xl"
      >
        <form onSubmit={handleEditSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="label">Nombre comercial *</label>
              <input type="text" value={editForm.nombre} onChange={(e) => setEditForm({ ...editForm, nombre: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="label">Slug *</label>
              <input type="text" value={editForm.slug} onChange={(e) => setEditForm({ ...editForm, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} className="input" required />
            </div>
            <div>
              <label className="label">Razon social</label>
              <input type="text" value={editForm.razonSocial} onChange={(e) => setEditForm({ ...editForm, razonSocial: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">CUIT</label>
              <input type="text" value={editForm.cuit} onChange={(e) => setEditForm({ ...editForm, cuit: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Telefono</label>
              <input type="text" value={editForm.telefono} onChange={(e) => setEditForm({ ...editForm, telefono: e.target.value })} className="input" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Direccion</label>
              <input type="text" value={editForm.direccion} onChange={(e) => setEditForm({ ...editForm, direccion: e.target.value })} className="input" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-gray-100 pt-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <div className="mb-3 flex items-center gap-2">
                <Layers3 className="h-4 w-4 text-primary-600" />
                <p className="text-sm font-semibold text-gray-900">Contratacion</p>
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <div>
                  <label className="label">Plan comercial</label>
                  <select
                    value={editForm.planComercial}
                    onChange={(e) => {
                      const nextPlan = e.target.value;
                      setEditForm((current) => ({ ...current, planComercial: nextPlan }));
                      if (nextPlan !== 'CUSTOM') {
                        applyCommercialPlan(nextPlan, 'edit');
                      }
                    }}
                    className="input"
                  >
                    <option value="CUSTOM">Personalizado</option>
                    {planesComerciales.map((plan) => (
                      <option key={plan.id} value={plan.id}>{plan.nombre}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3">
                  <input
                    id="editSuspensionAutomatica"
                    type="checkbox"
                    checked={Boolean(editForm.suspensionAutomaticaMora)}
                    onChange={(e) => setEditForm({ ...editForm, suspensionAutomaticaMora: e.target.checked })}
                  />
                  <label htmlFor="editSuspensionAutomatica" className="text-sm font-medium text-gray-800">
                    Suspender por mora
                  </label>
                </div>
                <div>
                  <label className="label">Dias de gracia</label>
                  <input type="number" min="0" value={editForm.diasGraciaMora} onChange={(e) => setEditForm({ ...editForm, diasGraciaMora: e.target.value })} className="input" />
                </div>
              </div>
            </div>
            <div>
              <label className="label">Abono base mensual</label>
              <input type="number" min="0" value={editForm.abonoBaseMensual} onChange={(e) => setEditForm({ ...editForm, abonoBaseMensual: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Proximo vencimiento</label>
              <input type="date" value={editForm.proximoVencimientoAbono} onChange={(e) => setEditForm({ ...editForm, proximoVencimientoAbono: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Ultimo pago</label>
              <input type="date" value={editForm.ultimoPagoAbono} onChange={(e) => setEditForm({ ...editForm, ultimoPagoAbono: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Ultimo monto cobrado</label>
              <input type="number" min="0" value={editForm.ultimoMontoCobrado} onChange={(e) => setEditForm({ ...editForm, ultimoMontoCobrado: e.target.value })} className="input" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Observaciones comerciales</label>
              <textarea value={editForm.observacionesComerciales} onChange={(e) => setEditForm({ ...editForm, observacionesComerciales: e.target.value })} className="input" rows={2}></textarea>
            </div>
          </div>

          <div>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-gray-900">Modulos y precios</h3>
              <div className="rounded-xl bg-primary-50 px-4 py-3 text-right">
                <p className="text-xs uppercase tracking-wide text-primary-700">Total mensual</p>
                <p className="text-lg font-bold text-primary-900">{formatCurrency(totalMensualSeleccionado)}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {MODULE_OPTIONS.map(([flag, label, priceField]) => (
                <div key={flag} className="rounded-xl border border-gray-200 p-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
                    <input type="checkbox" checked={editForm[flag]} onChange={(e) => setEditForm({ ...editForm, [flag]: e.target.checked })} />
                    {label}
                  </label>
                  <div className="mt-3">
                    <label className="label">Precio mensual</label>
                    <input
                      type="number"
                      min="0"
                      value={editForm[priceField]}
                      onChange={(e) => setEditForm({ ...editForm, [priceField]: e.target.value })}
                      className="input"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-gray-100 pt-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="label">Pie de reportes</label>
              <textarea value={editForm.pieReportes} onChange={(e) => setEditForm({ ...editForm, pieReportes: e.target.value })} className="input" rows={2}></textarea>
            </div>
            <div className="md:col-span-2">
              <label className="label">Texto institucional</label>
              <textarea value={editForm.condicionesTexto} onChange={(e) => setEditForm({ ...editForm, condicionesTexto: e.target.value })} className="input" rows={3}></textarea>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => { setShowEditModal(false); resetEditForm(); }} className="btn btn-secondary w-full sm:w-auto">Cancelar</button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Guardando...' : 'Guardar Empresa'}</button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showCobrosModal}
        onClose={() => {
          setShowCobrosModal(false);
          setCobrosEmpresa([]);
        }}
        title={`Historial de cobros${selectedEmpresa ? ` - ${selectedEmpresa.nombre}` : ''}`}
        size="lg"
      >
        <div className="p-6">
          {loadingCobros ? (
            <div className="py-10 text-center text-sm text-gray-600">Cargando historial...</div>
          ) : cobrosEmpresa.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 text-sm text-gray-600">
              Todavia no hay cobros registrados para esta empresa.
            </div>
          ) : (
            <div className="space-y-3">
              {cobrosEmpresa.map((cobro) => (
                <div key={cobro.id} className="rounded-xl border border-gray-200 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{formatCurrency(cobro.monto)}</p>
                      <p className="text-sm text-gray-600">{cobro.periodoReferencia || 'Sin periodo de referencia'}</p>
                    </div>
                    <div className="text-sm text-gray-500">
                      <p>{formatDate(cobro.fechaPago)}</p>
                      <p>{cobro.proximoVencimiento ? `Proximo vencimiento ${formatDate(cobro.proximoVencimiento)}` : 'Sin vencimiento cargado'}</p>
                    </div>
                  </div>
                  {cobro.observaciones ? <p className="mt-3 text-sm text-gray-600">{cobro.observaciones}</p> : null}
                  {cobro.createdBy ? (
                    <p className="mt-2 text-xs text-gray-500">
                      Registrado por {cobro.createdBy.nombre} {cobro.createdBy.apellido}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}


