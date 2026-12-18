export function HorizontalBarChart({ title, data, labelKey, valueKey, colorResolver }) {
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));

  return (
    <div className="ag-card p-4">
      <h3 className="text-sm font-semibold text-ag-text mb-3">{title}</h3>
      {data.length === 0 ? (
        <p className="text-xs text-ag-text-muted py-6 text-center">No data available</p>
      ) : (
        <div className="space-y-2.5">
          {data.map((item) => {
            const val = Number(item[valueKey]) || 0;
            const pct = Math.round((val / max) * 100);
            const barColor = colorResolver ? colorResolver(item[labelKey]) : 'bg-ag-primary';
            return (
              <div key={item[labelKey]} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ag-text-muted">{item[labelKey]}</span>
                  <span className="text-ag-text font-medium tabular-nums">{val}</span>
                </div>
                <div className="h-2 w-full rounded bg-ag-bg border border-ag-border overflow-hidden">
                  <div className={`h-full rounded ${barColor}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MonthlyTrendChart({ title, data }) {
  const max = Math.max(1, ...data.map((d) => Number(d.total) || 0));

  return (
    <div className="ag-card p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-ag-text">{title}</h3>
        <div className="flex items-center gap-3 text-xs text-ag-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-ag-primary" /> Created
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-ag-success" /> Resolved
          </span>
        </div>
      </div>
      {data.length === 0 ? (
        <p className="text-xs text-ag-text-muted py-6 text-center">No trend data available</p>
      ) : (
        <div className="grid grid-cols-6 gap-2 items-end h-36 pt-4 border-b border-ag-border pb-2">
          {data.map((d) => {
            const totalH = Math.max(6, Math.round((Number(d.total) / max) * 100));
            const resH = Math.max(4, Math.round((Number(d.resolved) / max) * 100));
            return (
              <div key={d.month} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="flex items-end gap-1 h-full">
                  <div
                    className="w-3 rounded-t bg-ag-primary"
                    style={{ height: `${totalH}%` }}
                    title={`Created: ${d.total}`}
                  />
                  <div
                    className="w-3 rounded-t bg-ag-success"
                    style={{ height: `${resH}%` }}
                    title={`Resolved: ${d.resolved}`}
                  />
                </div>
                <span className="text-[11px] text-ag-text-muted truncate max-w-full">{d.month}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
