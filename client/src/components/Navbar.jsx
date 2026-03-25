import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import { notificationService } from '../services/notificationService';
import { Bell, LogOut, ChevronDown, Building2, Menu, MoonStar, SunMedium, AlertCircle, CalendarClock } from 'lucide-react';
import { formatDate } from '../utils/formatters';
import { applyBrandingTheme, DEFAULT_BRANDING, getSessionBranding } from '../utils/branding';

const roleDescription = (user) => {
  if (user?.role === 'SUPERADMIN') return 'Superadmin de plataforma';
  if (user?.role === 'ADMIN') return 'Administrador de empresa';
  if (user?.role === 'COORDINADOR') return 'Coordinacion operativa';
  if (user?.role === 'RECEPCION') return 'Recepcion y admisiones';
  if (user?.role === 'FACTURACION') return 'Facturacion y cobranzas';
  return `Doctor - ${user?.especialidad || 'Medicina'}`;
};

export default function Navbar({ onMenuClick }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const sessionBranding = getSessionBranding(user?.empresa, user?.role);
  const appName = sessionBranding.nombreAplicacion;
  const logoDataUrl = sessionBranding.logoDataUrl;
  const notificationCount = notifications.length;

  const notificationItems = useMemo(() => notifications.slice(0, 6), [notifications]);

  useEffect(() => {
    let intervalId;

    const loadNotifications = async () => {
      try {
        const response = await notificationService.getAll();
        setNotifications((response.data.items || []).map((item) => ({
          id: item.id,
          title: item.titulo,
          description: item.descripcion,
          route: item.route || '/notificaciones',
          meta: item.meta || (item.createdAt ? `Actualizada el ${formatDate(item.createdAt)}` : ''),
          level: item.nivel
        })));
      } catch (error) {
        console.error('Error al cargar notificaciones:', error);
      }
    };

    if (user) {
      loadNotifications();
      intervalId = window.setInterval(loadNotifications, 60_000);
    }

    return () => {
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, [user]);

  const handleLogout = () => {
    applyBrandingTheme(DEFAULT_BRANDING);
    logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-30 border-b border-white/70 bg-white/96 shadow-sm dark:border-slate-800 dark:bg-slate-950/96">
      <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onMenuClick}
            className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 shadow-sm hover:bg-gray-100 lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>
          {logoDataUrl && (
            <img src={logoDataUrl} alt={appName} className="hidden h-11 w-11 rounded-2xl border border-gray-200 bg-white p-1.5 object-contain shadow-sm sm:block" />
          )}
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold uppercase tracking-[0.18em] text-primary-600 dark:text-primary-300">Panel activo</p>
            <h2 className="truncate text-xl font-black tracking-tight text-gray-800 sm:text-2xl">{appName}</h2>
            <p className="truncate text-sm text-gray-500">{roleDescription(user)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 shadow-sm transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {theme === 'dark' ? <SunMedium className="w-5 h-5" /> : <MoonStar className="w-5 h-5" />}
          </button>

          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setShowNotifications((prev) => !prev);
                setShowDropdown(false);
              }}
              className="relative rounded-xl border border-transparent p-2 text-gray-600 transition-colors hover:border-gray-200 hover:bg-gray-100 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-900"
            >
              <Bell className="w-5 h-5" />
              {notificationCount > 0 && (
                <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-bold text-white">
                  {notificationCount > 9 ? '9+' : notificationCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowNotifications(false)}></div>
                <div className="absolute right-0 z-20 mt-2 w-96 max-w-[calc(100vw-2rem)] rounded-[24px] border border-gray-200 bg-white py-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">Notificaciones</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {notificationCount > 0 ? `${notificationCount} alertas activas` : 'Sin novedades por ahora'}
                    </p>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notificationItems.length === 0 ? (
                      <div className="px-4 py-6 text-sm text-gray-500">No hay alertas pendientes.</div>
                    ) : (
                      notificationItems.map((notification) => (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() => {
                            setShowNotifications(false);
                            navigate(notification.route);
                          }}
                          className="w-full border-b border-gray-100 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:border-slate-800 dark:hover:bg-slate-950"
                        >
                          <div className="flex items-start gap-3">
                            {notification.level === 'success' ? (
                              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-success-600" />
                            ) : user?.role === 'SUPERADMIN' ? (
                              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" />
                            ) : (
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900">{notification.title}</p>
                              <p className="mt-1 text-sm text-gray-600">{notification.description}</p>
                              {notification.meta ? <p className="mt-2 text-xs text-gray-500">{notification.meta}</p> : null}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifications(false);
                        navigate('/notificaciones');
                      }}
                      className="text-sm font-medium text-primary-600 hover:text-primary-700"
                    >
                      Ver todas
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => {
                setShowDropdown(!showDropdown);
                setShowNotifications(false);
              }}
              className="flex items-center gap-3 rounded-2xl border border-transparent px-2 py-2 transition-colors hover:border-gray-200 hover:bg-gray-100 dark:hover:border-slate-700 dark:hover:bg-slate-900 sm:px-4"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-100 font-bold text-primary-600 shadow-sm shrink-0 dark:bg-primary-950/40 dark:text-primary-200">
                {user?.nombre?.charAt(0)}{user?.apellido?.charAt(0)}
              </div>
              <div className="text-left hidden md:block">
                <p className="text-sm font-medium text-gray-700 truncate max-w-44">
                  {user?.nombre} {user?.apellido}
                </p>
                <p className="text-xs text-gray-500 truncate max-w-44">{user?.email}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-500 hidden sm:block" />
            </button>

            {showDropdown && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowDropdown(false)}
                ></div>
                <div className="absolute right-0 z-20 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-[24px] border border-gray-200 bg-white py-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">
                      {user?.nombre} {user?.apellido}
                    </p>
                    <p className="text-xs text-gray-500 mt-1 break-all">{user?.email}</p>
                  </div>

                  <div className="flex items-start gap-2 px-4 py-3 text-sm text-gray-600">
                    {logoDataUrl ? (
                      <img src={logoDataUrl} alt={appName} className="h-8 w-8 rounded-xl border border-gray-200 bg-white p-1 object-contain shrink-0" />
                    ) : (
                      <Building2 className="w-4 h-4 mt-0.5 text-gray-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-gray-800 truncate">{appName}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.empresa?.slug || 'Sin empresa asignada'}</p>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 mt-2 pt-2">
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-sm text-danger-600 hover:bg-danger-50 flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Cerrar sesion
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
