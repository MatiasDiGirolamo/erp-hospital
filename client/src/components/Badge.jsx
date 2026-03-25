export default function Badge({ children, variant = 'default' }) {
  const variants = {
    default: 'border border-gray-200 bg-gray-100 text-gray-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
    success: 'border border-success-200 bg-success-100 text-success-800 dark:border-success-900/60 dark:bg-success-950/40 dark:text-success-200',
    warning: 'border border-warning-200 bg-warning-100 text-warning-800 dark:border-warning-900/60 dark:bg-warning-950/40 dark:text-warning-200',
    danger: 'border border-danger-200 bg-danger-100 text-danger-800 dark:border-danger-900/60 dark:bg-danger-950/40 dark:text-danger-200',
    info: 'border border-primary-200 bg-primary-100 text-primary-800 dark:border-primary-900/60 dark:bg-primary-950/40 dark:text-primary-200',
    purple: 'border border-purple-200 bg-purple-100 text-purple-800 dark:border-purple-900/60 dark:bg-purple-950/40 dark:text-purple-200',
  };

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${variants[variant]}`}>
      {children}
    </span>
  );
}
