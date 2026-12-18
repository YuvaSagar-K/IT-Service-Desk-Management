import { useEffect, useState } from 'react';
import { Ticket, Clock, CheckCircle2, Inbox } from 'lucide-react';
import apiClient from '../../api/client';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/ui/DataTable';

export default function SupportDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/dashboard/support')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  const m = data?.metrics || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Assigned to Me" value={loading ? '…' : m.my_total} icon={Ticket} />
        <StatCard label="Active Queue" value={loading ? '…' : m.my_active} icon={Clock} tone="warning" />
        <StatCard label="Resolved by Me" value={loading ? '…' : m.my_resolved} icon={CheckCircle2} tone="success" />
        <StatCard label="Unassigned Open" value={loading ? '…' : m.unassigned_open} icon={Inbox} tone="danger" />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-ag-text">Priority Queue (Assigned &amp; Unassigned Open)</h2>
        <DataTable
          loading={loading}
          data={data?.recentTickets || []}
          columns={[
            { key: 'ticket_number', label: 'Ticket #' },
            { key: 'title', label: 'Title' },
            { key: 'category', label: 'Category' },
            { key: 'requester_name', label: 'Requester' },
            { key: 'priority', label: 'Priority', render: (r) => <StatusBadge value={r.priority} /> },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
          ]}
        />
      </div>
    </div>
  );
}
