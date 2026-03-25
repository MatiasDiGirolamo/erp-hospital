import { useEffect, useMemo, useState } from 'react';
import { Building2, ImagePlus, Palette, Save, Trash2, Type } from 'lucide-react';
import { empresaService } from '../services/empresaService';
import { useAuthStore } from '../store/authStore';
import { applyBrandingTheme, DEFAULT_BRANDING, getSessionBranding, normalizeBranding } from '../utils/branding';
import { toast } from '../utils/toast';

const MAX_LOGO_SIZE_BYTES = 1024 * 1024;
const MAX_FAVICON_SIZE_BYTES = 512 * 1024;
const MAX_PORTADA_SIZE_BYTES = 2 * 1024 * 1024;

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
  reader.readAsDataURL(file);
});

const readImageField = async (event, maxSize, onSuccess) => {
  const file = event.target.files?.[0];
  if (!file) return;

  if (!['image/png', 'image/jpeg'].includes(file.type)) {
    toast.warning('Formato no permitido', 'Solo se permiten archivos PNG o JPG.');
    event.target.value = '';
    return;
  }

  if (file.size > maxSize) {
    toast.warning('Archivo demasiado grande', 'El archivo supera el tamano maximo permitido.');
    event.target.value = '';
    return;
  }

  try {
    const dataUrl = await readFileAsDataUrl(file);
    onSuccess(dataUrl);
  } catch (error) {
    console.error('Error al leer archivo:', error);
    toast.error('No pudimos procesar el archivo', 'Prueba con otra imagen o vuelve a intentarlo.');
  } finally {
    event.target.value = '';
  }
};

const buildBrandingFormFromEmpresa = (empresa, role) => {
  const sessionBranding = getSessionBranding(empresa, role);

  return {
    nombreAplicacion: empresa?.nombreAplicacion || sessionBranding.nombreAplicacion || empresa?.nombre || '',
    colorPrimario: empresa?.colorPrimario || sessionBranding.colorPrimario || DEFAULT_BRANDING.colorPrimario,
    logoDataUrl: empresa?.logoDataUrl ?? null,
    faviconDataUrl: empresa?.faviconDataUrl ?? null,
    portadaLoginDataUrl: empresa?.portadaLoginDataUrl ?? null,
    loginTitulo: empresa?.loginTitulo || sessionBranding.loginTitulo || DEFAULT_BRANDING.loginTitulo,
    loginSubtitulo: empresa?.loginSubtitulo || sessionBranding.loginSubtitulo || DEFAULT_BRANDING.loginSubtitulo
  };
};

const buildConfigFormFromEmpresa = (empresa) => ({
  razonSocial: empresa?.razonSocial || '',
  cuit: empresa?.cuit || '',
  email: empresa?.email || '',
  telefono: empresa?.telefono || '',
  direccion: empresa?.direccion || '',
  pieReportes: empresa?.pieReportes || '',
  condicionesTexto: empresa?.condicionesTexto || ''
});

export default function ConfiguracionEmpresa() {
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [empresa, setEmpresa] = useState(null);
  const [formData, setFormData] = useState({
    nombreAplicacion: '',
    colorPrimario: DEFAULT_BRANDING.colorPrimario,
    logoDataUrl: null,
    faviconDataUrl: null,
    portadaLoginDataUrl: null,
    loginTitulo: DEFAULT_BRANDING.loginTitulo,
    loginSubtitulo: DEFAULT_BRANDING.loginSubtitulo
  });
  const [configForm, setConfigForm] = useState({
    razonSocial: '',
    cuit: '',
    email: '',
    telefono: '',
    direccion: '',
    pieReportes: '',
    condicionesTexto: ''
  });

  useEffect(() => {
    loadEmpresa();
  }, []);

  const brandingPreview = useMemo(() => normalizeBranding({
    ...getSessionBranding({
      nombre: empresa?.nombre,
      ...formData
    }),
    ...formData
  }), [empresa?.nombre, formData]);

  useEffect(() => {
    applyBrandingTheme(brandingPreview);
  }, [brandingPreview]);

  const loadEmpresa = async () => {
    try {
      setLoading(true);
      const response = await empresaService.getMyEmpresa();
      setEmpresa(response.data);
      setFormData(buildBrandingFormFromEmpresa(response.data, user?.role));
      setConfigForm(buildConfigFormFromEmpresa(response.data));
    } catch (error) {
      console.error('Error al cargar configuracion de empresa:', error);
      toast.error('No pudimos cargar la configuracion', error.response?.data?.error || 'Reintenta en unos segundos.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const response = await empresaService.updateBranding(formData);
      setEmpresa(response.data.empresa);
      setFormData(buildBrandingFormFromEmpresa(response.data.empresa, user?.role));
      updateUser({
        ...user,
        empresa: {
          ...user.empresa,
          ...response.data.empresa,
          razonSocial: response.data.empresa.razonSocial,
          cuit: response.data.empresa.cuit,
          email: response.data.empresa.email,
          telefono: response.data.empresa.telefono,
          direccion: response.data.empresa.direccion,
          pieReportes: response.data.empresa.pieReportes,
          condicionesTexto: response.data.empresa.condicionesTexto,
          moduloPacientes: response.data.empresa.moduloPacientes,
          moduloFacturacion: response.data.empresa.moduloFacturacion,
          moduloGastos: response.data.empresa.moduloGastos,
          moduloAuditoria: response.data.empresa.moduloAuditoria,
          moduloBranding: response.data.empresa.moduloBranding,
          moduloReportes: response.data.empresa.moduloReportes,
          moduloAgenda: response.data.empresa.moduloAgenda,
          moduloCaja: response.data.empresa.moduloCaja
        }
      });

      toast.success('Marca app actualizada', 'La identidad visual de la empresa ya quedo guardada.');
    } catch (error) {
      console.error('Error al guardar branding:', error);
      toast.error('No pudimos guardar la marca app', error.response?.data?.error || 'Revisa los datos e intenta otra vez.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfig = async (event) => {
    event.preventDefault();

    try {
      setSavingConfig(true);
      const response = await empresaService.updateConfiguracion(configForm);
      setEmpresa(response.data.empresa);
      setConfigForm(buildConfigFormFromEmpresa(response.data.empresa));
      updateUser({
        ...user,
        empresa: {
          ...user.empresa,
          razonSocial: response.data.empresa.razonSocial,
          cuit: response.data.empresa.cuit,
          email: response.data.empresa.email,
          telefono: response.data.empresa.telefono,
          direccion: response.data.empresa.direccion,
          pieReportes: response.data.empresa.pieReportes,
          condicionesTexto: response.data.empresa.condicionesTexto
        }
      });
      toast.success('Datos institucionales guardados', 'La configuracion de la empresa ya fue actualizada.');
    } catch (error) {
      console.error('Error al guardar configuracion institucional:', error);
      toast.error('No pudimos guardar los datos institucionales', error.response?.data?.error || 'Revisa la informacion e intenta otra vez.');
    } finally {
      setSavingConfig(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
          <p className="text-gray-600">Cargando configuracion...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">Configuracion de la App</h1>
        <p className="text-gray-600">Personaliza la identidad visual y la portada de acceso de tu empresa.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <form onSubmit={handleSubmit} className="surface-card space-y-6 p-5 sm:p-6">
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Type className="h-5 w-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Identidad principal</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="label">Nombre visible de la app *</label>
                <input
                  type="text"
                  value={formData.nombreAplicacion}
                  onChange={(e) => setFormData((prev) => ({ ...prev, nombreAplicacion: e.target.value }))}
                  className="input"
                  placeholder="Ej: Centro Integral Salud"
                  required
                />
              </div>

              <div>
                <label className="label">Titulo del login</label>
                <input
                  type="text"
                  value={formData.loginTitulo}
                  onChange={(e) => setFormData((prev) => ({ ...prev, loginTitulo: e.target.value }))}
                  className="input"
                  placeholder="Mensaje principal"
                />
              </div>

              <div>
                <label className="label">Subtitulo del login</label>
                <input
                  type="text"
                  value={formData.loginSubtitulo}
                  onChange={(e) => setFormData((prev) => ({ ...prev, loginSubtitulo: e.target.value }))}
                  className="input"
                  placeholder="Texto secundario"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-gray-100 pt-6">
            <div className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Tema visual</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-[120px_1fr]">
              <div>
                <label className="label">Color principal</label>
                <input
                  type="color"
                  value={formData.colorPrimario}
                  onChange={(e) => setFormData((prev) => ({ ...prev, colorPrimario: e.target.value }))}
                  className="h-12 w-full rounded-lg border border-gray-300 bg-white p-1"
                />
              </div>
              <div>
                <label className="label">Hex</label>
                <input
                  type="text"
                  value={formData.colorPrimario}
                  onChange={(e) => setFormData((prev) => ({ ...prev, colorPrimario: e.target.value }))}
                  className="input font-mono"
                  placeholder="#2563eb"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-gray-100 pt-6">
            <div className="flex items-center gap-2">
              <ImagePlus className="h-5 w-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Imagenes</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-xl border border-dashed border-gray-300 p-4">
                <p className="mb-3 font-medium text-gray-800">Logo</p>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 px-4 py-6 text-center transition-colors hover:border-primary-400 hover:bg-primary-50/50">
                  <ImagePlus className="mb-3 h-8 w-8 text-primary-600" />
                  <span className="font-medium text-gray-800">Subir logo</span>
                  <span className="mt-1 text-sm text-gray-500">PNG/JPG hasta 1 MB</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(event) => readImageField(event, MAX_LOGO_SIZE_BYTES, (value) => {
                      setFormData((prev) => ({ ...prev, logoDataUrl: value }));
                    })}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, logoDataUrl: null }))}
                  className="mt-3 text-sm font-medium text-gray-500 hover:text-gray-800"
                >
                  Quitar logo
                </button>
              </div>

              <div className="rounded-xl border border-dashed border-gray-300 p-4">
                <p className="mb-3 font-medium text-gray-800">Favicon</p>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 px-4 py-6 text-center transition-colors hover:border-primary-400 hover:bg-primary-50/50">
                  <ImagePlus className="mb-3 h-8 w-8 text-primary-600" />
                  <span className="font-medium text-gray-800">Subir favicon</span>
                  <span className="mt-1 text-sm text-gray-500">PNG/JPG hasta 512 KB</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(event) => readImageField(event, MAX_FAVICON_SIZE_BYTES, (value) => {
                      setFormData((prev) => ({ ...prev, faviconDataUrl: value }));
                    })}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, faviconDataUrl: null }))}
                  className="mt-3 text-sm font-medium text-gray-500 hover:text-gray-800"
                >
                  Quitar favicon
                </button>
              </div>

              <div className="rounded-xl border border-dashed border-gray-300 p-4">
                <p className="mb-3 font-medium text-gray-800">Portada login</p>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 px-4 py-6 text-center transition-colors hover:border-primary-400 hover:bg-primary-50/50">
                  <ImagePlus className="mb-3 h-8 w-8 text-primary-600" />
                  <span className="font-medium text-gray-800">Subir portada</span>
                  <span className="mt-1 text-sm text-gray-500">PNG/JPG hasta 2 MB</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(event) => readImageField(event, MAX_PORTADA_SIZE_BYTES, (value) => {
                      setFormData((prev) => ({ ...prev, portadaLoginDataUrl: value }));
                    })}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, portadaLoginDataUrl: null }))}
                  className="mt-3 text-sm font-medium text-gray-500 hover:text-gray-800"
                >
                  Quitar portada
                </button>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 border-t border-gray-100 pt-6 text-sm text-gray-600 md:grid-cols-2">
            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-gray-400">Empresa</p>
              <p className="font-medium text-gray-900">{empresa?.nombre}</p>
            </div>
            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-gray-400">Slug</p>
              <p className="font-medium text-gray-900">{empresa?.slug}</p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => {
                setFormData(buildBrandingFormFromEmpresa(empresa || {}, user?.role));
              }}
              className="btn btn-secondary w-full sm:w-auto"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Restaurar Cambios
            </button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Guardando...' : 'Guardar Configuracion'}
            </button>
          </div>
        </form>

        <form onSubmit={handleSaveConfig} className="surface-card space-y-6 p-5 sm:p-6">
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Datos institucionales</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="label">Razon social</label>
                <input
                  type="text"
                  value={configForm.razonSocial}
                  onChange={(e) => setConfigForm((prev) => ({ ...prev, razonSocial: e.target.value }))}
                  className="input"
                />
              </div>
              <div>
                <label className="label">CUIT</label>
                <input
                  type="text"
                  value={configForm.cuit}
                  onChange={(e) => setConfigForm((prev) => ({ ...prev, cuit: e.target.value }))}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Email institucional</label>
                <input
                  type="email"
                  value={configForm.email}
                  onChange={(e) => setConfigForm((prev) => ({ ...prev, email: e.target.value }))}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Telefono</label>
                <input
                  type="text"
                  value={configForm.telefono}
                  onChange={(e) => setConfigForm((prev) => ({ ...prev, telefono: e.target.value }))}
                  className="input"
                />
              </div>
              <div className="md:col-span-2">
                <label className="label">Direccion</label>
                <input
                  type="text"
                  value={configForm.direccion}
                  onChange={(e) => setConfigForm((prev) => ({ ...prev, direccion: e.target.value }))}
                  className="input"
                />
              </div>
              <div className="md:col-span-2">
                <label className="label">Pie de reportes</label>
                <textarea
                  value={configForm.pieReportes}
                  onChange={(e) => setConfigForm((prev) => ({ ...prev, pieReportes: e.target.value }))}
                  className="input"
                  rows={2}
                  placeholder="Texto que aparecera en reportes y exportes."
                ></textarea>
              </div>
              <div className="md:col-span-2">
                <label className="label">Texto institucional</label>
                <textarea
                  value={configForm.condicionesTexto}
                  onChange={(e) => setConfigForm((prev) => ({ ...prev, condicionesTexto: e.target.value }))}
                  className="input"
                  rows={3}
                  placeholder="Notas internas, condiciones o mensaje institucional."
                ></textarea>
              </div>
            </div>
          </section>

          <section className="space-y-3 border-t border-gray-100 pt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Modulos habilitados</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ['moduloPacientes', 'Pacientes'],
                ['moduloFacturacion', 'Facturacion'],
                ['moduloGastos', 'Gastos'],
                ['moduloAuditoria', 'Auditoria'],
                ['moduloBranding', 'Marca App'],
                ['moduloReportes', 'Reportes'],
                ['moduloAgenda', 'Agenda'],
                ['moduloCaja', 'Caja']
              ].map(([key, label]) => (
                <div key={key} className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                  <span className="font-medium">{label}:</span> {empresa?.[key] ? 'habilitado' : 'deshabilitado'}
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-500">Los modulos se administran desde el panel SaaS del superadmin.</p>
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setConfigForm(buildConfigFormFromEmpresa(empresa))}
              className="btn btn-secondary w-full sm:w-auto"
            >
              Restaurar Datos
            </button>
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={savingConfig}>
              <Save className="mr-2 h-4 w-4" />
              {savingConfig ? 'Guardando...' : 'Guardar Datos Institucionales'}
            </button>
          </div>
        </form>

        <div className="space-y-6">
          <div className="surface-card p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Vista previa interna</h2>
            <div className="overflow-hidden rounded-2xl border border-gray-200">
              <div className="bg-gradient-to-br from-primary-600 to-primary-800 p-5 text-white">
                <div className="flex items-center gap-3">
                  {brandingPreview.logoDataUrl ? (
                    <img src={brandingPreview.logoDataUrl} alt={brandingPreview.nombreAplicacion} className="h-14 w-14 rounded-xl bg-white p-2 object-contain" />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/20 bg-white/15 text-xs font-semibold">
                      Sin logo
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold">{brandingPreview.nombreAplicacion}</p>
                    <p className="truncate text-sm text-primary-100">Empresa: {empresa?.slug}</p>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 p-5">
                <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
                  <p className="text-sm text-gray-500">El color, logo y favicon se reflejan en toda la aplicacion.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="surface-card overflow-hidden">
            <div
              className="p-5 text-white"
              style={{
                backgroundImage: brandingPreview.portadaLoginDataUrl
                  ? `linear-gradient(rgba(15, 23, 42, 0.72), rgba(15, 23, 42, 0.82)), url(${brandingPreview.portadaLoginDataUrl})`
                  : 'linear-gradient(135deg, rgb(var(--color-primary-500)), rgb(var(--color-primary-800)))',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            >
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-white/70">Preview Login</p>
              <div className="rounded-2xl bg-white p-5 text-gray-900 shadow-sm">
                <div className="text-center">
                  {brandingPreview.logoDataUrl && (
                    <img
                      src={brandingPreview.logoDataUrl}
                      alt={brandingPreview.nombreAplicacion}
                      className="mx-auto mb-4 h-16 w-16 rounded-2xl border border-gray-200 bg-gray-50 p-2 object-contain"
                    />
                  )}
                  <h3 className="text-2xl font-bold">{brandingPreview.nombreAplicacion}</h3>
                  <p className="mt-2 text-sm font-medium text-gray-700">{brandingPreview.loginTitulo}</p>
                  <p className="mt-1 text-sm text-gray-500">{brandingPreview.loginSubtitulo}</p>
                </div>
              </div>
            </div>
            <div className="border-t border-gray-200 p-4 text-sm text-gray-500">
              Favicon: {brandingPreview.faviconDataUrl ? 'configurado' : 'por defecto'}.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


