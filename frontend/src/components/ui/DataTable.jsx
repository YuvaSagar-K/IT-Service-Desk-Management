import { Loader2, Inbox } from 'lucide-react';

export default function DataTable({
  columns,
  data,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  onRowClick,
}) {
  if (loading) {
    return (
      <div className="ag-card p-10 flex flex-col items-center justify-center gap-2 text-ag-text-muted">
        <Loader2 className="w-5 h-5 animate-spin text-ag-primary" />
        <span className="text-sm">Loading records...</span>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="ag-card p-10 flex flex-col items-center justify-center gap-2 text-center">
        <Inbox className="w-7 h-7 text-ag-text-disabled" />
        <p className="text-sm font-medium text-ag-text">{emptyTitle}</p>
        <p className="text-xs text-ag-text-muted">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className="ag-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-ag-border bg-ag-sidebar/60">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-ag-text-muted whitespace-nowrap"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ag-border">
            {data.map((row, idx) => (
              <tr
                key={row.id || idx}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition-colors ${
                  onRowClick ? 'cursor-pointer hover:bg-ag-surface-hover' : 'hover:bg-ag-surface-hover/60'
                }`}
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3 text-ag-text align-middle">
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
