import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  loading = false
}) {
  const toneClasses = {
    danger: {
      icon: 'bg-danger-100 text-danger-700 ring-danger-200 dark:bg-danger-950/50 dark:text-danger-200 dark:ring-danger-900/70',
      button: 'btn btn-danger'
    },
    warning: {
      icon: 'bg-warning-100 text-warning-700 ring-warning-200 dark:bg-warning-950/50 dark:text-warning-200 dark:ring-warning-900/70',
      button: 'btn btn-warning'
    },
    info: {
      icon: 'bg-primary-100 text-primary-700 ring-primary-200 dark:bg-primary-950/50 dark:text-primary-200 dark:ring-primary-900/70',
      button: 'btn btn-primary'
    }
  };

  const palette = toneClasses[tone] || toneClasses.danger;

  return (
    <Modal isOpen={isOpen} onClose={loading ? undefined : onClose} title={title} size="sm">
      <div className="space-y-5 p-6">
        <div className="flex items-start gap-4">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ${palette.icon}`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{title}</p>
            <p className="text-sm leading-6 text-gray-600 dark:text-slate-300">{description}</p>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn btn-secondary w-full sm:w-auto" disabled={loading}>
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className={`${palette.button} w-full sm:w-auto`} disabled={loading}>
            {loading ? 'Procesando...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
