import { useEffect, useState } from 'react';
import {
  Users,
  UserCheck,
  Wrench,
  Ticket,
  Clock,
  CheckCircle2,
  Laptop,
  PackageCheck,
} from 'lucide-react';
import apiClient from '../../api/client';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import DataTable from '../../components/ui/DataTable';
import { HorizontalBarChart, MonthlyTrendChart } from '../../components/ui/Charts';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiClient
      .get('/dashboard/admin')
      .then((res) => {
        if (active) setData(res.data.data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load dashboard metrics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="ag-card p-6 border-ag-danger text-ag-danger text-sm">
        {error}
      </div>
    );
  }

  const m = data?.metrics || {};
  const charts = data?.charts || {};

  const statusColor = (status) => {
    if (status === 'Resolved' || status === 'Closed') return 'bg-ag-success';
    if (status === 'In Progress' || status === 'Pending') return 'bg-ag-warning';
    return 'bg-ag-primary';
  };

  const priorityColor = (prio) => {
    if (prio === 'Critical') return 'bg-ag-danger';
    if (prio === 'High') return 'bg-ag-warning';
    if (prio === 'Medium') return 'bg-ag-primary';
    return 'bg-ag-text-muted';
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Employees"
          value={loading ? '…' : m.total_employees}
          subtitle={`${m.active_employees ?? 0} active accounts`}
          icon={Users}
        />
        <StatCard
          label="IT Support Staff"
          value={loading ? '…' : m.total_support_staff}
          subtitle="Active technicians"
          icon={Wrench}
        />
        <StatCard
          label="Total Tickets"
          value={loading ? '…' : m.total_tickets}
          subtitle={`${m.open_tickets ?? 0} open · ${m.in_progress_tickets ?? 0} in progress`}
          icon={Ticket}
          tone="warning"
        />
        <StatCard
          label="Resolved Tickets"
          value={loading ? '…' : m.resolved_tickets}
          subtitle="Resolved & closed"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Open Tickets"
          value={loading ? '…' : m.open_tickets}
          icon={Clock}
          tone="danger"
        />
        <StatCard
          label="Total IT Assets"
          value={loading ? '…' : m.total_assets}
          subtitle={`${m.maintenance_assets ?? 0} under maintenance`}
          icon={Laptop}
        />
        <StatCard
          label="Allocated Assets"
          value={loading ? '…' : m.allocated_assets}
          icon={UserCheck}
        />
        <StatCard
          label="Available Assets"
          value={loading ? '…' : m.available_assets}
          icon={PackageCheck}
          tone="success"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <HorizontalBarChart
          title="Tickets by Status"
          data={charts.ticketsByStatus || []}
          labelKey="status"
          valueKey="count"
          colorResolver={statusColor}
        />
        <HorizontalBarChart
          title="Tickets by Priority"
          data={charts.ticketsByPriority || []}
          labelKey="priority"
          valueKey="count"
          colorResolver={priorityColor}
        />
        <MonthlyTrendChart
          title="Monthly Ticket Trends"
          data={charts.monthlyTrends || []}
        />
        <HorizontalBarChart
          title="Technician Active Workload"
          data={charts.technicianWorkload || []}
          labelKey="technician_name"
          valueKey="active"
        />
      </div>

      {/* Recent Tickets */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-ag-text">Recent Support Tickets</h2>
        <DataTable
          loading={loading}
          data={data?.recentTickets || []}
          columns={[
            { key: 'ticket_number', label: 'Ticket #' },
            { key: 'title', label: 'Title' },
            { key: 'requester_name', label: 'Requester' },
            {
              key: 'priority',
              label: 'Priority',
              render: (r) => <StatusBadge value={r.priority} />,
            },
            {
              key: 'status',
              label: 'Status',
              render: (r) => <StatusBadge value={r.status} />,
            },
          ]}
        />
      </div>
    </div>
  );
}
