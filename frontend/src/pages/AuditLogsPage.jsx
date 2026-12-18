import { useState, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';
import apiClient from '../api/client';
import DataTable from '../components/ui/DataTable';
import Pagination from '../components/ui/Pagination';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/audit-logs', {
        params: { page, limit: 15, action: actionFilter || undefined },
      });
      setLogs(res.data.data || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-xs">
        <Search className="w-4 h-4 text-ag-text-disabled absolute left-3 top-2.5" />
        <input
          type="text"
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by action (e.g. TICKET)..."
          className="ag-input pl-9"
        />
      </div>

      <DataTable
        loading={loading}
        data={logs}
        columns={[
          {
            key: 'created_at',
            label: 'Timestamp',
            render: (r) => new Date(r.created_at).toLocaleString(),
          },
          {
            key: 'actor_name',
            label: 'Actor',
            render: (r) => r.actor_name || r.actor_email || 'System',
          },
          { key: 'action', label: 'Action' },
          { key: 'entity_type', label: 'Entity' },
          {
            key: 'details',
            label: 'Details',
            render: (r) => (
              <code className="text-xs text-ag-text-muted">{JSON.stringify(r.details)}</code>
            ),
          },
        ]}
      />

      <Pagination pagination={pagination} onPageChange={setPage} />
    </div>
  );
}
