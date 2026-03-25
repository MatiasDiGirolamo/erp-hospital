import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  DollarSign,
  Building2,
  UserCog,
  Activity,
  Briefcase,
  X,
  Settings2,
  ShieldCheck,
  BarChart3,
  CalendarDays,
  Wallet,
  Bell
} from 'lucide-react';
import { canAccessByRoleAndModule, ROLE_LABELS } from '../utils/access';
import { getSessionBranding } from '../utils/branding';

export default function Sidebar({ open, onClose }) {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const sessionBranding = getSessionBranding(user?.empresa, user?.role);
  const appName = sessionBranding.nombreAplicacion;
  const logoDataUrl = sessionBranding.logoDataUrl;

  const menuItems = [
    {
      section: user?.role === 'SUPERADMIN' ? 'Plataforma' : 'Principal',
      title: 'Dashboard',
      icon: LayoutDashboard,
      path: '/',
      roles: ['SUPERADMIN', 'ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'],
      moduleFlag: null
    },
    {
      section: 'Principal',
      title: 'Notificaciones',
      icon: Bell,
      path: '/notificaciones',
      roles: ['SUPERADMIN', 'ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION']
    },
    {
      section: 'Plataforma',
      title: 'Empresas',
      icon: Briefcase,
      path: '/empresas',
      roles: ['SUPERADMIN']
    },
    {
      section: 'Operacion Clinica',
      title: 'Pacientes',
      icon: Users,
      path: '/pacientes',
      roles: ['ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'],
      moduleFlag: 'moduloPacientes'
    },
    {
      section: 'Operacion Clinica',
      title: 'Agenda',
      icon: CalendarDays,
      path: '/agenda',
      roles: ['ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION'],
      moduleFlag: 'moduloAgenda'
    },
    {
      section: 'Operacion Clinica',
      title: 'Obras Sociales',
      icon: Building2,
      path: '/obras-sociales',
      roles: ['ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION'],
      moduleFlag: 'moduloPacientes'
    },
    {
      section: 'Administracion',
      title: 'Planes',
      icon: CreditCard,
      path: '/planes',
      roles: ['ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION'],
      moduleFlag: 'moduloFacturacion'
    },
    {
      section: 'Administracion',
      title: 'Caja',
      icon: Wallet,
      path: '/caja',
      roles: ['ADMIN', 'COORDINADOR', 'FACTURACION'],
      moduleFlag: 'moduloCaja'
    },
    {
      section: 'Administracion',
      title: 'Gastos',
      icon: DollarSign,
      path: '/gastos',
      roles: ['ADMIN', 'FACTURACION'],
      moduleFlag: 'moduloGastos'
    },
    {
      section: 'Configuracion',
      title: 'Usuarios',
      icon: UserCog,
      path: '/usuarios',
      roles: ['ADMIN']
    },
    {
      section: 'Configuracion',
      title: 'Marca App',
      icon: Settings2,
      path: '/configuracion-empresa',
      roles: ['ADMIN'],
      moduleFlag: 'moduloBranding'
    },
    {
      section: 'Analitica',
      title: 'Auditoria',
      icon: ShieldCheck,
      path: '/auditoria',
      roles: ['ADMIN', 'COORDINADOR'],
      moduleFlag: 'moduloAuditoria'
    },
    {
      section: 'Analitica',
      title: 'Reportes',
      icon: BarChart3,
      path: '/reportes',
      roles: ['ADMIN', 'COORDINADOR', 'FACTURACION'],
      moduleFlag: 'moduloReportes'
    }
  ];

  const filteredMenuItems = menuItems.filter((item) => canAccessByRoleAndModule(user, item.roles, item.moduleFlag));
  const groupedMenuItems = filteredMenuItems.reduce((acc, item) => {
    if (!acc[item.section]) {
      acc[item.section] = [];
    }
    acc[item.section].push(item);
    return acc;
  }, {});

  const companySubtitle = user?.role === 'SUPERADMIN'
    ? 'Plataforma SaaS multiempresa'
    : user?.empresa?.slug
      ? `Empresa: ${user.empresa.slug}`
      : 'Empresa activa';

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-slate-950/55 transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={onClose}
      />

      <aside
        className={[
          'fixed left-3 right-auto top-3 bottom-3 z-50 w-[calc(100vw-1.5rem)] max-w-sm rounded-[32px] border border-gray-200 bg-white text-slate-900 shadow-xl transition-transform duration-200 dark:border-slate-800 dark:bg-slate-950 dark:text-white',
          open ? 'translate-x-0' : '-translate-x-full',
          'lg:inset-y-0 lg:left-0 lg:right-auto lg:top-0 lg:bottom-0 lg:w-72 lg:max-w-none lg:translate-x-0 lg:rounded-none lg:border-r lg:border-l-0 lg:border-t-0 lg:border-b-0'
        ].join(' ')}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-5 dark:border-slate-800 lg:px-6 lg:py-6 lg:justify-start">
            <div className="min-w-0 flex items-center gap-3">
              {logoDataUrl ? (
                <img
                  src={logoDataUrl}
                  alt={appName}
                  className="h-11 w-11 shrink-0 rounded-2xl border border-gray-200 bg-white p-1.5 object-contain dark:border-slate-700"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary-200 bg-primary-50 text-primary-700 dark:border-primary-800 dark:bg-primary-950/60 dark:text-primary-200">
                  <Activity className="h-5 w-5 shrink-0" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-600 dark:text-primary-300/80">Conectado</p>
                <h1 className="truncate text-lg font-black leading-tight tracking-tight">{appName}</h1>
                <p className="truncate text-xs text-slate-500 dark:text-slate-300">{companySubtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-gray-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

            <div className="mx-4 mt-4 rounded-[24px] border border-gray-200 bg-slate-50 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-600 font-bold text-white shadow-lg shadow-primary-900/20">
                {user?.nombre?.charAt(0)}{user?.apellido?.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {user?.nombre} {user?.apellido}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-300">{user?.email}</p>
                <span className="mt-2 inline-flex rounded-full border border-primary-200 bg-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary-700 dark:border-primary-700 dark:bg-primary-950/70 dark:text-primary-200">
                  {ROLE_LABELS[user?.role] || 'Usuario'}
                </span>
              </div>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4">
            <div className="space-y-5 pb-4">
              {Object.entries(groupedMenuItems).map(([section, items]) => (
                <div key={section}>
                  <p className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                    {section}
                  </p>
                  <ul className="space-y-1">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.path);

                      return (
                        <li key={item.path}>
                          <Link
                            to={item.path}
                            onClick={onClose}
                            className={[
                              'group flex items-center gap-3 rounded-2xl px-4 py-3.5 transition-colors',
                              active
                                ? 'border border-primary-500/60 bg-primary-600 text-white shadow-sm font-semibold'
                                : 'border border-transparent text-slate-700 hover:border-gray-200 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-200 dark:hover:border-slate-800 dark:hover:bg-slate-900 dark:hover:text-white'
                            ].join(' ')}
                          >
                            <div
                              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                                active
                                  ? 'bg-white/15'
                                  : 'bg-slate-100 text-slate-700 group-hover:bg-white group-hover:text-slate-950 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-slate-700 dark:group-hover:text-white'
                              }`}
                            >
                              <Icon className="h-4.5 w-4.5 shrink-0" />
                            </div>
                            <span className="truncate">{item.title}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </nav>

          <div className="mx-4 mb-4 rounded-[22px] border border-gray-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/90 lg:mx-0 lg:mb-0 lg:rounded-none lg:border-0 lg:border-t lg:border-gray-200 lg:bg-transparent dark:lg:border-slate-800">
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">Conexa Salud · plataforma multiempresa</p>
          </div>
        </div>
      </aside>
    </>
  );
}
