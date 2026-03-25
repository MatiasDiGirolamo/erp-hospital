export default function Card({ title, value, icon, color = 'blue', trend, subtitle, onClick }) {
  const iconBgClasses = {
    blue: 'border border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200',
    green: 'border border-green-200 bg-green-100 text-green-700 dark:border-green-900/60 dark:bg-green-950/40 dark:text-green-200',
    yellow: 'border border-yellow-200 bg-yellow-100 text-yellow-700 dark:border-yellow-900/60 dark:bg-yellow-950/40 dark:text-yellow-200',
    red: 'border border-red-200 bg-red-100 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200',
    purple: 'border border-purple-200 bg-purple-100 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/40 dark:text-purple-200',
    orange: 'border border-orange-200 bg-orange-100 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-200',
  };

  const accentClasses = {
    blue: 'from-blue-500/12 to-transparent',
    green: 'from-green-500/12 to-transparent',
    yellow: 'from-yellow-500/12 to-transparent',
    red: 'from-red-500/12 to-transparent',
    purple: 'from-purple-500/12 to-transparent',
    orange: 'from-orange-500/12 to-transparent'
  };

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      } : undefined}
      className={`surface-card relative overflow-hidden p-5 sm:p-6 transition-colors ${
        onClick ? 'cursor-pointer hover:border-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-200' : ''
      }`}
    >
      <div className={`pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-r ${accentClasses[color]}`} />
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className={`relative rounded-[20px] p-3 shadow-sm ${iconBgClasses[color]}`}>
          {icon}
        </div>
        {trend && (
          <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
            trend.includes('+')
              ? 'border-green-200 bg-green-100 text-green-700 dark:border-green-900/60 dark:bg-green-950/40 dark:text-green-200'
              : 'border-red-200 bg-red-100 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200'
          }`}>
            {trend}
          </span>
        )}
      </div>

      <div className="relative">
        <p className="mb-1 text-sm font-semibold uppercase tracking-[0.18em] text-gray-500">{title}</p>
        <p className="mb-2 break-words text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">{value}</p>
        {subtitle && (
          <p className="text-xs leading-5 text-gray-500">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
