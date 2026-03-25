import { CheckCircle2, CircleAlert, Info, X, TriangleAlert } from 'lucide-react';
import { useToastStore } from '../utils/toast';

const VARIANT_STYLES = {
  success: {
    container: 'border-green-200 bg-white',
    iconWrap: 'bg-green-100 text-green-700',
    icon: CheckCircle2
  },
  error: {
    container: 'border-red-200 bg-white',
    iconWrap: 'bg-red-100 text-red-700',
    icon: CircleAlert
  },
  warning: {
    container: 'border-yellow-200 bg-white',
    iconWrap: 'bg-yellow-100 text-yellow-700',
    icon: TriangleAlert
  },
  info: {
    container: 'border-primary-200 bg-white',
    iconWrap: 'bg-primary-100 text-primary-700',
    icon: Info
  }
};

export default function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);
  const removeToast = useToastStore((state) => state.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3">
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant] || VARIANT_STYLES.info;
        const Icon = style.icon;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-2xl border p-4 shadow-md ${style.container}`}
          >
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${style.iconWrap}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">{toast.title}</p>
                {toast.description ? (
                  <p className="mt-1 text-sm text-gray-600">{toast.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
