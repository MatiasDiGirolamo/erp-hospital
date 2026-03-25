const getMobileLabel = (column, index) => {
  if (column.mobileLabel) return column.mobileLabel;
  if (typeof column.header === 'string') return column.header;
  return `Campo ${index + 1}`;
};

export default function Table({ columns, data, onRowClick, emptyMessage = 'No hay datos para mostrar' }) {
  if (!data || data.length === 0) {
    return (
      <div className="empty-panel">
        <p className="text-gray-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 p-3 sm:p-4 lg:hidden">
        {data.map((row, rowIndex) => (
          <div
            key={rowIndex}
            onClick={() => onRowClick && onRowClick(row)}
            className={[
              'surface-card p-4',
              onRowClick ? 'cursor-pointer transition-colors hover:border-primary-300 hover:bg-primary-50/30' : ''
            ].join(' ')}
          >
            <div className="space-y-3">
              {columns.map((column, colIndex) => {
                if (column.mobileHidden) return null;

                const content = column.render ? column.render(row) : (
                  <div className="break-words text-sm text-gray-900">
                    {row[column.accessor]}
                  </div>
                );

                return (
                  <div key={colIndex} className="grid grid-cols-[110px_minmax(0,1fr)] items-start gap-3 border-b border-gray-100/80 pb-3 last:border-b-0 last:pb-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                      {getMobileLabel(column, colIndex)}
                    </p>
                    <div className="min-w-0 break-words text-sm text-gray-800">
                      {content}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto lg:block">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 dark:bg-slate-900">
            <tr>
              {columns.map((column, index) => (
                <th
                  key={index}
                  className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500 dark:text-slate-400 xl:px-6"
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white dark:divide-slate-800 dark:bg-slate-950/75">
            {data.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`${onRowClick ? 'cursor-pointer hover:bg-primary-50/40 dark:hover:bg-slate-900/80' : ''} transition-colors`}
                >
                  {columns.map((column, colIndex) => (
                  <td
                    key={colIndex}
                    className={`px-5 py-4 align-top text-sm text-gray-900 dark:text-slate-100 xl:px-6 ${column.noWrap ? 'whitespace-nowrap' : 'whitespace-normal break-words'}`}
                  >
                    {column.render ? column.render(row) : (
                      <div className="text-sm text-gray-900">
                        {row[column.accessor]}
                      </div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
