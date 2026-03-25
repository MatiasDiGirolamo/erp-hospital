import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl',
    full: 'max-w-full mx-2 sm:mx-4'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center px-2 pb-2 pt-4 sm:px-4 sm:py-4 sm:items-center">
      <div
        className="fixed inset-0 bg-slate-950/55"
        onClick={onClose}
      ></div>

      <div className={`relative w-full overflow-hidden surface-card shadow-xl ${sizeClasses[size]} max-h-[94dvh] rounded-[28px] sm:max-h-[90vh]`}>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-r from-primary-100/40 to-transparent dark:from-primary-950/20 dark:to-transparent"></div>
        <div className="mx-auto mt-2 h-1.5 w-14 rounded-full bg-gray-200 sm:hidden"></div>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 py-4 sm:px-6 dark:bg-slate-900">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary-600 dark:text-primary-300">Formulario</p>
            <h3 className="text-base font-extrabold tracking-tight text-gray-900 sm:text-xl">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[calc(94dvh-78px)] overflow-y-auto sm:max-h-[calc(90vh-80px)]">
          {children}
        </div>
      </div>
    </div>
  );
}
