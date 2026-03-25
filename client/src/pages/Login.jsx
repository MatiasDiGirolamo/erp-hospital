import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  HeartPulse,
  Moon,
  ShieldCheck,
  SunMedium
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import { authService } from '../services/authService';
import { applyBrandingTheme, DEFAULT_BRANDING, getSessionBranding } from '../utils/branding';

const productHighlights = [
  {
    icon: ShieldCheck,
    title: 'Gestion segura por roles',
    description: 'Accesos segmentados para direccion, operacion clinica, admision y facturacion.'
  },
  {
    icon: CalendarDays,
    title: 'Operacion centralizada',
    description: 'Agenda, pacientes, historias, caja y seguimiento institucional en un mismo lugar.'
  },
  {
    icon: HeartPulse,
    title: 'Listo para crecer',
    description: 'Modelo multiempresa, branding por cliente y estructura pensada para escalar como ERP hospitalario.'
  }
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [branding] = useState(DEFAULT_BRANDING);

  const login = useAuthStore((state) => state.login);
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const navigate = useNavigate();

  useEffect(() => {
    applyBrandingTheme(branding);
    document.title = `${branding.nombreAplicacion} - Acceso`;
  }, [branding]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.login({ email, password });
      applyBrandingTheme(getSessionBranding(response.data.user?.empresa, response.data.user?.role), { preserveIdentity: true });
      login(response.data.user, response.data.token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Error al iniciar sesion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(circle at top left, rgb(var(--color-primary-500) / 0.16), transparent 28%),
            linear-gradient(145deg, rgb(248 250 252), rgb(226 232 240))
          `
        }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.04)_1px,transparent_1px)] bg-[size:32px_32px] dark:bg-[linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)]" />

      <button
        type="button"
        onClick={toggleTheme}
        className="absolute right-4 top-4 z-20 inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/90 px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-900 sm:right-6 sm:top-6"
      >
        {theme === 'dark' ? <SunMedium className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        {theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
      </button>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch">
          <section className="hidden rounded-[2rem] border border-white/50 bg-white/88 p-8 shadow-lg dark:border-slate-700/80 dark:bg-slate-900 lg:flex lg:flex-col lg:justify-between">
            <div>
              <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-primary-200 bg-primary-50/80 px-4 py-2 text-sm font-medium text-primary-700 dark:border-slate-700 dark:bg-slate-950/90 dark:text-primary-200">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-primary-500 dark:bg-primary-300" />
                Plataforma ERP para instituciones de salud
              </div>

              <div className="max-w-xl space-y-5">
                <h1 className="text-5xl font-black tracking-tight text-slate-950 dark:text-white">
                  {branding.nombreAplicacion}
                </h1>
                <p className="max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
                  {branding.loginSubtitulo}
                </p>
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
              {productHighlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/70 bg-white p-5 shadow-sm dark:border-slate-700/80 dark:bg-slate-950"
                  >
                    <div className="mb-4 inline-flex rounded-2xl bg-primary-50 p-3 text-primary-700 dark:bg-primary-950/40 dark:text-primary-200">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">{item.title}</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="surface-card mx-auto w-full max-w-xl overflow-hidden border-white/60 bg-white/96 shadow-lg dark:border-slate-700/70 dark:bg-slate-900">
            <div className="border-b border-slate-200/80 bg-gradient-to-r from-primary-50 via-white to-primary-50/60 px-6 py-6 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-primary-950/20 sm:px-8">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-primary-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-950">
                  {branding.logoDataUrl ? (
                    <img src={branding.logoDataUrl} alt={branding.nombreAplicacion} className="h-full w-full object-cover" />
                  ) : (
                    <div className="text-xl font-black tracking-tight text-primary-700 dark:text-primary-200">
                      {branding.nombreAplicacion.split(' ').map((chunk) => chunk[0]).join('').slice(0, 2)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-600 dark:text-primary-300">
                    Acceso seguro
                  </p>
                  <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
                    {branding.nombreAplicacion}
                  </h2>
                  <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                    {branding.loginTitulo}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-7 px-6 py-6 sm:px-8 sm:py-8">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-950 dark:text-white">Iniciar sesion</h3>
                <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
                  Ingresá con tu usuario institucional para acceder al panel asignado a tu rol.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="rounded-2xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700 dark:border-danger-900/40 dark:bg-danger-950/35 dark:text-danger-200">
                    {error}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="label">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input h-12 rounded-xl"
                    placeholder="tu@email.com"
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <label className="label !mb-0">Contrasena</label>
                    <Link
                      to="/forgot-password"
                      className="text-sm font-semibold text-primary-600 transition hover:text-primary-700 dark:text-primary-300 dark:hover:text-primary-200"
                    >
                      Olvide mi contrasena
                    </Link>
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input h-12 rounded-xl"
                    placeholder="********"
                    autoComplete="current-password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary h-12 w-full rounded-xl text-base font-semibold shadow-lg shadow-primary-600/20"
                >
                  {loading ? 'Ingresando...' : 'Ingresar al sistema'}
                  {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700 dark:bg-slate-950/55">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Credenciales de prueba</p>
                <div className="mt-3 grid gap-2">
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    admin@hospital.com / admin123
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    doctor1@hospital.com / doctor123
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    saas@plataforma.com / superadmin123
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}


