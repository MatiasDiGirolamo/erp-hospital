import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authService } from '../services/authService';
import api from '../services/api';
import { applyBrandingTheme, DEFAULT_BRANDING } from '../utils/branding';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const empresaSlug = searchParams.get('empresa') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [branding, setBranding] = useState(DEFAULT_BRANDING);

  useEffect(() => {
    if (!empresaSlug) {
      setBranding(DEFAULT_BRANDING);
      return;
    }

    const timeoutId = setTimeout(async () => {
      try {
        const response = await api.get(`/empresas/branding/${empresaSlug}`);
        setBranding({
          ...DEFAULT_BRANDING,
          ...response.data,
          nombreAplicacion: response.data.nombreAplicacion || response.data.nombre || DEFAULT_BRANDING.nombreAplicacion
        });
      } catch {
        setBranding(DEFAULT_BRANDING);
      }
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [empresaSlug]);

  useEffect(() => {
    applyBrandingTheme(branding);
    document.title = `${branding.nombreAplicacion} - Nueva contrasena`;
  }, [branding]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('El enlace de recuperacion es invalido');
      return;
    }

    if (newPassword.length < 8) {
      setError('La nueva contrasena debe tener al menos 8 caracteres');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Las contrasenas no coinciden');
      return;
    }

    try {
      setLoading(true);
      const response = await authService.resetPassword({
        token,
        newPassword
      });
      setMessage(response.data.message);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo restablecer la contrasena');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center p-4"
      style={{
        backgroundImage: branding.portadaLoginDataUrl
          ? `linear-gradient(rgba(15, 23, 42, 0.72), rgba(15, 23, 42, 0.82)), url(${branding.portadaLoginDataUrl})`
          : 'linear-gradient(135deg, rgb(var(--color-primary-500)), rgb(var(--color-primary-800)))',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-white/40 bg-white/95 p-8 shadow-lg">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Definir nueva contrasena</h1>
          <p className="text-gray-500">Elegi una contrasena nueva para volver a ingresar.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-danger-700">{error}</div>}
          {message && <div className="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-success-700">{message}</div>}

          <div>
            <label className="label">Nueva contrasena</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input"
              placeholder="Minimo 8 caracteres"
              required
            />
          </div>

          <div>
            <label className="label">Confirmar contrasena</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input"
              placeholder="Repeti la contrasena"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? 'Guardando...' : 'Restablecer contrasena'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          <Link to="/login" className="font-medium text-primary-600 hover:text-primary-700">
            Volver al login
          </Link>
        </div>
      </div>
    </div>
  );
}


