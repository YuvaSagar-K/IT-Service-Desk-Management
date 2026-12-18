import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Clock, CheckCircle2, Laptop, Plus } from 'lucide-react';
import apiClient from '../../api/client';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/ui/DataTable';

export default function EmployeeDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/dashboard/employee')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  const m = data?.metrics || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ag-text-muted">
          Track your IT support requests and assigned company hardware.
        </p>
        <Link to="/employee/tickets" className="ag-btn-primary">
          <Plus className="w-4 h-4" />
          New Support Ticket
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="My Total Tickets" value={loading ? '…' : m.total_tickets} icon={Ticket} />
        <StatCard label="Open / In Progress" value={loading ? '…' : (m.open_tickets || 0) + (m.in_progress_tickets || 0)} icon={Clock} tone="warning" />
        <StatCard label="Resolved" value={loading ? '…' : m.resolved_tickets} icon={CheckCircle2} tone="success" />
        <StatCard label="Assigned Assets" value={loading ? '…' : m.assigned_assets} icon={Laptop} />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-ag-text">My Recent Tickets</h2>
        <DataTable
          loading={loading}
          data={data?.recentTickets || []}
          columns={[
            { key: 'ticket_number', label: 'Ticket #' },
            { key: 'title', label: 'Title' },
            { key: 'category', label: 'Category' },
            { key: 'technician_name', label: 'Technician', render: (r) => r.technician_name || 'Unassigned' },
            { key: 'priority', label: 'Priority', render: (r) => <StatusBadge value={r.priority} /> },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
          ]}
        />
      </div>
    </div>
  );
}
