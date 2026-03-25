import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { useAuthStore } from './store/authStore';
import { useUiStore } from './store/uiStore';
import { authService } from './services/authService';

import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Pacientes from './pages/Pacientes';
import PacienteDetalle from './pages/PacienteDetalle';
import Planes from './pages/Planes';
import Agenda from './pages/Agenda';
import Caja from './pages/Caja';
import Gastos from './pages/Gastos';
import Usuarios from './pages/Usuarios';
import ObrasSociales from './pages/ObrasSociales';
import Empresas from './pages/Empresas';
import ConfiguracionEmpresa from './pages/ConfiguracionEmpresa';
import Auditoria from './pages/Auditoria';
import Reportes from './pages/Reportes';
import Notificaciones from './pages/Notificaciones';
import Layout from './components/Layout';
import ToastViewport from './components/ToastViewport';
import { canAccessByRoleAndModule } from './utils/access';

const ProtectedRoute = ({ children, allowedRoles, moduleFlag }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!canAccessByRoleAndModule(user, allowedRoles, moduleFlag)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const token = useAuthStore((state) => state.token);
  const updateUser = useAuthStore((state) => state.updateUser);
  const theme = useUiStore((state) => state.theme);
  const syncInFlight = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !token || syncInFlight.current) {
      return;
    }

    syncInFlight.current = true;

    authService.getProfile()
      .then((response) => {
        updateUser(response.data);
      })
      .catch((error) => {
        console.error('Error al sincronizar perfil:', error);
      })
      .finally(() => {
        syncInFlight.current = false;
      });
  }, [isAuthenticated, token, updateUser]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
  }, [theme]);

  return (
    <BrowserRouter>
      <ToastViewport />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <ProtectedRoute allowedRoles={['SUPERADMIN', 'ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION']}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="notificaciones"
            element={
              <ProtectedRoute allowedRoles={['SUPERADMIN', 'ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION']}>
                <Notificaciones />
              </ProtectedRoute>
            }
          />
          <Route
            path="empresas"
            element={
              <ProtectedRoute allowedRoles={['SUPERADMIN']}>
                <Empresas />
              </ProtectedRoute>
            }
          />
          <Route
            path="configuracion-empresa"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']} moduleFlag="moduloBranding">
                <ConfiguracionEmpresa />
              </ProtectedRoute>
            }
          />
          <Route
            path="pacientes"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION']} moduleFlag="moduloPacientes">
                <Pacientes />
              </ProtectedRoute>
            }
          />
          <Route
            path="pacientes/:id"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION']} moduleFlag="moduloPacientes">
                <PacienteDetalle />
              </ProtectedRoute>
            }
          />
          <Route
            path="planes"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'COORDINADOR', 'DOCTOR', 'FACTURACION']} moduleFlag="moduloFacturacion">
                <Planes />
              </ProtectedRoute>
            }
          />
          <Route
            path="agenda"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION']} moduleFlag="moduloAgenda">
                <Agenda />
              </ProtectedRoute>
            }
          />
          <Route
            path="obras-sociales"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'COORDINADOR', 'DOCTOR', 'RECEPCION', 'FACTURACION']} moduleFlag="moduloPacientes">
                <ObrasSociales />
              </ProtectedRoute>
            }
          />
          <Route
            path="caja"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'COORDINADOR', 'FACTURACION']} moduleFlag="moduloCaja">
                <Caja />
              </ProtectedRoute>
            }
          />
          <Route
            path="gastos"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'FACTURACION']} moduleFlag="moduloGastos">
                <Gastos />
              </ProtectedRoute>
            }
          />
          <Route
            path="usuarios"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Usuarios />
              </ProtectedRoute>
            }
          />
          <Route
            path="auditoria"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'COORDINADOR']} moduleFlag="moduloAuditoria">
                <Auditoria />
              </ProtectedRoute>
            }
          />
          <Route
            path="reportes"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'COORDINADOR', 'FACTURACION']} moduleFlag="moduloReportes">
                <Reportes />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
