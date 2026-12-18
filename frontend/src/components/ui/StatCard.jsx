export default function StatCard({ label, value, icon: Icon, subtitle, tone = 'default' }) {
  const iconColor =
    tone === 'success'
      ? 'text-ag-success'
      : tone === 'warning'
        ? 'text-ag-warning'
        : tone === 'danger'
          ? 'text-ag-danger'
          : 'text-ag-primary';

  return (
    <div className="ag-card p-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-ag-text-muted">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold text-ag-text tabular-nums">{value ?? '—'}</p>
        {subtitle && <p className="mt-1 text-xs text-ag-text-muted truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`p-2 rounded-md bg-ag-bg border border-ag-border ${iconColor}`}>
          <Icon className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}
