import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  CircleDot,
  PauseCircle,
  ShieldAlert,
} from 'lucide-react';

const STATUS_MAP = {
  Open: { bg: 'bg-ag-info-soft', text: 'text-ag-info', border: 'border-ag-info/30', icon: CircleDot },
  Assigned: { bg: 'bg-ag-primary-soft', text: 'text-ag-primary', border: 'border-ag-primary/30', icon: Clock },
  'In Progress': { bg: 'bg-ag-warning-soft', text: 'text-ag-warning', border: 'border-ag-warning/30', icon: Clock },
  Pending: { bg: 'bg-ag-warning-soft', text: 'text-ag-warning', border: 'border-ag-warning/30', icon: PauseCircle },
  Resolved: { bg: 'bg-ag-success-soft', text: 'text-ag-success', border: 'border-ag-success/30', icon: CheckCircle2 },
  Closed: { bg: 'bg-ag-surface-active', text: 'text-ag-text-muted', border: 'border-ag-border', icon: CheckCircle2 },
  active: { bg: 'bg-ag-success-soft', text: 'text-ag-success', border: 'border-ag-success/30', icon: CheckCircle2 },
  Active: { bg: 'bg-ag-success-soft', text: 'text-ag-success', border: 'border-ag-success/30', icon: CheckCircle2 },
  inactive: { bg: 'bg-ag-danger-soft', text: 'text-ag-danger', border: 'border-ag-danger/30', icon: XCircle },
  Returned: { bg: 'bg-ag-surface-active', text: 'text-ag-text-muted', border: 'border-ag-border', icon: CheckCircle2 },
  Available: { bg: 'bg-ag-success-soft', text: 'text-ag-success', border: 'border-ag-success/30', icon: CheckCircle2 },
  Allocated: { bg: 'bg-ag-info-soft', text: 'text-ag-info', border: 'border-ag-info/30', icon: CircleDot },
  'Under Maintenance': { bg: 'bg-ag-warning-soft', text: 'text-ag-warning', border: 'border-ag-warning/30', icon: AlertTriangle },
  Retired: { bg: 'bg-ag-danger-soft', text: 'text-ag-danger', border: 'border-ag-danger/30', icon: XCircle },
  Low: { bg: 'bg-ag-surface-active', text: 'text-ag-text-muted', border: 'border-ag-border', icon: CircleDot },
  Medium: { bg: 'bg-ag-info-soft', text: 'text-ag-info', border: 'border-ag-info/30', icon: CircleDot },
  High: { bg: 'bg-ag-warning-soft', text: 'text-ag-warning', border: 'border-ag-warning/30', icon: AlertTriangle },
  Critical: { bg: 'bg-ag-danger-soft', text: 'text-ag-danger', border: 'border-ag-danger/30', icon: ShieldAlert },
};

export default function StatusBadge({ value }) {
  const cfg = STATUS_MAP[value] || {
    bg: 'bg-ag-surface-active',
    text: 'text-ag-text-muted',
    border: 'border-ag-border',
    icon: CircleDot,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium border ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{value}</span>
    </span>
  );
}
