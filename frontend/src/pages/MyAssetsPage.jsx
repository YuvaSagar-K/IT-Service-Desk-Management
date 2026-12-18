import { useEffect, useState } from 'react';
import apiClient from '../api/client';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';

export default function MyAssetsPage() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/assets/my-assets')
      .then((res) => setAssets(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <p className="text-sm text-ag-text-muted">
        Hardware and equipment currently or previously allocated to your account.
      </p>
      <DataTable
        loading={loading}
        data={assets}
        emptyTitle="No assets assigned"
        emptyDescription="You currently have no company IT assets allocated."
        columns={[
          { key: 'asset_code', label: 'Asset ID' },
          {
            key: 'asset_name',
            label: 'Device',
            render: (r) => (
              <div>
                <p className="font-medium text-ag-text">{r.asset_name}</p>
                <p className="text-xs text-ag-text-muted">{r.brand} {r.model} · SN: {r.serial_number}</p>
              </div>
            ),
          },
          { key: 'category', label: 'Category' },
          {
            key: 'allocation_date',
            label: 'Allocated On',
            render: (r) => (r.allocation_date ? r.allocation_date.slice(0, 10) : '—'),
          },
          { key: 'condition_on_issue', label: 'Condition' },
          { key: 'allocation_status', label: 'Status', render: (r) => <StatusBadge value={r.allocation_status} /> },
        ]}
      />
    </div>
  );
}
