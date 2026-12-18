import { useEffect, useState } from 'react';
import apiClient from '../api/client';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';

const TABS = [
  { id: 'ticketStatusReport', label: 'Ticket Status' },
  { id: 'technicianPerformanceReport', label: 'Technician Performance' },
  { id: 'employeeTicketReport', label: 'Employee Tickets' },
  { id: 'assetAllocationReport', label: 'Asset Allocations' },
  { id: 'availableAssetReport', label: 'Available Assets' },
  { id: 'monthlyTicketReport', label: 'Monthly Trends' },
];

export default function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ticketStatusReport');

  useEffect(() => {
    apiClient
      .get('/dashboard/reports')
      .then((res) => setReports(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  const columnsByTab = {
    ticketStatusReport: [
      { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
      { key: 'priority', label: 'Priority', render: (r) => <StatusBadge value={r.priority} /> },
      { key: 'count', label: 'Ticket Count' },
    ],
    technicianPerformanceReport: [
      { key: 'employee_code', label: 'Emp ID' },
      { key: 'technician_name', label: 'Technician' },
      { key: 'total_assigned', label: 'Total Assigned' },
      { key: 'open_count', label: 'Active' },
      { key: 'resolved_count', label: 'Resolved' },
    ],
    employeeTicketReport: [
      { key: 'employee_code', label: 'Emp ID' },
      { key: 'employee_name', label: 'Employee' },
      { key: 'department_name', label: 'Department' },
      { key: 'total_tickets', label: 'Total Submitted' },
      { key: 'resolved_tickets', label: 'Resolved' },
    ],
    assetAllocationReport: [
      { key: 'asset_code', label: 'Asset ID' },
      { key: 'asset_name', label: 'Device' },
      { key: 'category', label: 'Category' },
      { key: 'employee_name', label: 'Allocated To' },
      { key: 'allocation_date', label: 'Allocated Date', render: (r) => r.allocation_date?.slice(0, 10) },
    ],
    availableAssetReport: [
      { key: 'asset_code', label: 'Asset ID' },
      { key: 'asset_name', label: 'Device' },
      { key: 'category', label: 'Category' },
      { key: 'brand', label: 'Brand' },
      { key: 'serial_number', label: 'Serial #' },
      { key: 'condition', label: 'Condition' },
    ],
    monthlyTicketReport: [
      { key: 'month', label: 'Month' },
      { key: 'total_created', label: 'Tickets Created' },
      { key: 'total_resolved', label: 'Tickets Resolved' },
    ],
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 border-b border-ag-border pb-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-ag-primary text-white'
                : 'bg-ag-surface text-ag-text-muted hover:text-ag-text hover:bg-ag-surface-hover'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <DataTable
        loading={loading}
        data={reports?.[activeTab] || []}
        columns={columnsByTab[activeTab]}
      />
    </div>
  );
}
