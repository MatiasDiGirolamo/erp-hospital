import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useState } from 'react';
import { applyBrandingTheme, getSessionBranding } from '../utils/branding';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  const theme = useUiStore((state) => state.theme);

  useEffect(() => {
    const branding = getSessionBranding(user?.empresa, user?.role);
    applyBrandingTheme(branding, { preserveIdentity: true });
    const appName = branding.nombreAplicacion;
    document.title = `${appName} - Gestion`;
  }, [user]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
  }, [theme]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-48 bg-gradient-to-b from-primary-50/35 to-transparent dark:from-primary-950/10 dark:to-transparent" />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="relative z-10 min-h-screen lg:ml-72">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="p-3 sm:p-5 lg:p-8">
          <div className="page-shell">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
