import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, AlertTriangle, CircleCheck, Info, CalendarClock } from 'lucide-react';
import { notificationService } from '../services/notificationService';
import { formatDateTime } from '../utils/formatters';
import { toast } from '../utils/toast';

const levelStyles = {
  critical: 'border-red-200 bg-red-50 text-red-800',
  warning: 'border-yellow-200 bg-yellow-50 text-yellow-800',
  success: 'border-green-200 bg-green-50 text-green-800',
  info: 'border-blue-200 bg-blue-50 text-blue-800'
};

const getIcon = (item) => {
  if (item.nivel === 'critical' || item.nivel === 'warning') return <AlertTriangle className="h-5 w-5" />;
  if (item.nivel === 'success') return <CircleCheck className="h-5 w-5" />;
  if (item.tipo === 'COBRANZA') return <CalendarClock className="h-5 w-5" />;
  return <Info className="h-5 w-5" />;
};

export default function Notificaciones() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        setLoading(true);
        const response = await notificationService.getAll();
        setItems(response.data.items || []);
      } catch (error) {
        console.error('Error al cargar notificaciones:', error);
        toast.error('No pudimos cargar las notificaciones', error.response?.data?.error || 'Reintenta en unos segundos.');
      } finally {
        setLoading(false);
      }
    };

    loadNotifications();
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">Notificaciones</h1>
        <p className="text-gray-600">Alertas comerciales y operativas ordenadas en un solo lugar.</p>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
            <p className="text-gray-600">Cargando notificaciones...</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {items.length === 0 && (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-sm text-green-700">
              No hay novedades pendientes. Todo sigue en orden.
            </div>
          )}

          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.route || '/')}
              className={`w-full rounded-2xl border p-5 text-left transition hover:shadow-sm ${levelStyles[item.nivel] || levelStyles.info}`}
            >
              <div className="flex items-start gap-4">
                <div className="mt-0.5 shrink-0">{getIcon(item)}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-base font-semibold">{item.titulo}</p>
                    <span className="text-xs font-medium opacity-80">{formatDateTime(item.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm opacity-90">{item.descripcion}</p>
                  {item.meta ? <p className="mt-3 text-xs font-medium opacity-80">{item.meta}</p> : null}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-600 shadow-sm">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary-600" />
            Este centro concentra alertas del sistema, cobranzas SaaS y actividad reciente.
          </div>
        </div>
      )}
    </div>
  );
}


