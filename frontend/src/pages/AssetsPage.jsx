import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, UserPlus, RotateCcw, Edit2 } from 'lucide-react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';

const CATEGORIES = ['Laptop', 'Desktop', 'Monitor', 'Keyboard', 'Mouse', 'Printer', 'Router', 'Other'];
const CONDITIONS = ['New', 'Good', 'Fair', 'Damaged', 'Needs Repair'];
const STATUSES = ['Available', 'Allocated', 'Under Maintenance', 'Retired'];

export default function AssetsPage() {
  const { addToast } = useToast();
  const [assets, setAssets] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [employees, setEmployees] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [form, setForm] = useState({
    asset_code: '',
    asset_name: '',
    category: 'Laptop',
    brand: '',
    model: '',
    serial_number: '',
    purchase_date: '',
    warranty_expiry: '',
    condition: 'New',
    status: 'Available',
    description: '',
  });

  const [allocAsset, setAllocAsset] = useState(null);
  const [allocForm, setAllocForm] = useState({
    employee_id: '',
    expected_return_date: '',
    notes: '',
  });

  const [returnAssetRow, setReturnAssetRow] = useState(null);
  const [returnForm, setReturnForm] = useState({ condition_on_return: 'Good', notes: '' });

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/assets', {
        params: {
          page,
          limit: 10,
          search: search || undefined,
          category: categoryFilter || undefined,
          status: statusFilter || undefined,
        },
      });
      setAssets(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load assets', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, statusFilter, addToast]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  useEffect(() => {
    apiClient
      .get('/employees', { params: { limit: 100, status: 'active' } })
      .then((res) => setEmployees(res.data.data || []))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingAsset(null);
    setForm({
      asset_code: '',
      asset_name: '',
      category: 'Laptop',
      brand: '',
      model: '',
      serial_number: '',
      purchase_date: '',
      warranty_expiry: '',
      condition: 'New',
      status: 'Available',
      description: '',
    });
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditingAsset(row);
    setForm({
      asset_code: row.asset_code,
      asset_name: row.asset_name,
      category: row.category,
      brand: row.brand,
      model: row.model,
      serial_number: row.serial_number,
      purchase_date: row.purchase_date ? row.purchase_date.slice(0, 10) : '',
      warranty_expiry: row.warranty_expiry ? row.warranty_expiry.slice(0, 10) : '',
      condition: row.condition,
      status: row.status,
      description: row.description || '',
    });
    setFormOpen(true);
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        purchase_date: form.purchase_date || null,
        warranty_expiry: form.warranty_expiry || null,
      };
      if (editingAsset) {
        await apiClient.patch(`/assets/${editingAsset.id}`, payload);
        addToast('Asset updated', 'success');
      } else {
        await apiClient.post('/assets', payload);
        addToast('Asset added to inventory', 'success');
      }
      setFormOpen(false);
      fetchAssets();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save asset', 'error');
    }
  };

  const handleAllocate = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post(`/assets/${allocAsset.id}/allocate`, {
        employee_id: Number(allocForm.employee_id),
        expected_return_date: allocForm.expected_return_date || null,
        notes: allocForm.notes,
      });
      addToast('Asset allocated successfully', 'success');
      setAllocAsset(null);
      setAllocForm({ employee_id: '', expected_return_date: '', notes: '' });
      fetchAssets();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to allocate asset', 'error');
    }
  };

  const handleReturn = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post(`/assets/allocations/${returnAssetRow.active_allocation_id}/return`, returnForm);
      addToast('Asset return processed', 'success');
      setReturnAssetRow(null);
      setReturnForm({ condition_on_return: 'Good', notes: '' });
      fetchAssets();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to process return', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-ag-text-disabled absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search asset ID, name, serial..."
              className="ag-input pl-9"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="ag-input w-auto"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="ag-input w-auto"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <button type="button" onClick={openCreate} className="ag-btn-primary">
          <Plus className="w-4 h-4" />
          Add Asset
        </button>
      </div>

      <DataTable
        loading={loading}
        data={assets}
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
            key: 'allocated_to_name',
            label: 'Assigned To',
            render: (r) => r.allocated_to_name || <span className="text-ag-text-disabled">In Stock</span>,
          },
          {
            key: 'warranty_expiry',
            label: 'Warranty',
            render: (r) => (r.warranty_expiry ? r.warranty_expiry.slice(0, 10) : '—'),
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
          {
            key: 'actions',
            label: 'Actions',
            render: (r) => (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(r)}
                  className="ag-btn-secondary px-2 py-1 text-xs"
                  title="Edit asset"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                {r.status === 'Available' && (
                  <button
                    type="button"
                    onClick={() => setAllocAsset(r)}
                    className="ag-btn-primary px-2.5 py-1 text-xs"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Allocate
                  </button>
                )}
                {r.status === 'Allocated' && r.active_allocation_id && (
                  <button
                    type="button"
                    onClick={() => setReturnAssetRow(r)}
                    className="ag-btn-secondary px-2.5 py-1 text-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Return
                  </button>
                )}
              </div>
            ),
          },
        ]}
      />

      <Pagination pagination={pagination} onPageChange={setPage} />

      {/* Create/Edit Asset Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingAsset ? `Edit ${editingAsset.asset_code}` : 'Register IT Asset'}
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="ag-btn-secondary">
              Cancel
            </button>
            <button type="submit" form="asset-form" className="ag-btn-primary">
              Save Asset
            </button>
          </>
        }
      >
        <form id="asset-form" onSubmit={handleSaveAsset} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Asset ID</label>
              <input
                type="text"
                required
                disabled={Boolean(editingAsset)}
                value={form.asset_code}
                onChange={(e) => setForm({ ...form, asset_code: e.target.value })}
                placeholder="AST-0008"
                className="ag-input"
              />
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Serial Number</label>
              <input
                type="text"
                required
                disabled={Boolean(editingAsset)}
                value={form.serial_number}
                onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                className="ag-input"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-ag-text-muted mb-1">Asset Name</label>
            <input
              type="text"
              required
              value={form.asset_name}
              onChange={(e) => setForm({ ...form, asset_name: e.target.value })}
              className="ag-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="ag-input"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Brand</label>
              <input
                type="text"
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="ag-input"
              />
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Model</label>
              <input
                type="text"
                required
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="ag-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Purchase Date</label>
              <input
                type="date"
                value={form.purchase_date}
                onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
                className="ag-input"
              />
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Warranty Expiry</label>
              <input
                type="date"
                value={form.warranty_expiry}
                onChange={(e) => setForm({ ...form, warranty_expiry: e.target.value })}
                className="ag-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Condition</label>
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
                className="ag-input"
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Status</label>
              <select
                value={form.status}
                disabled={editingAsset?.status === 'Allocated'}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="ag-input"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Allocate Asset Modal */}
      <Modal
        isOpen={Boolean(allocAsset)}
        onClose={() => setAllocAsset(null)}
        title={`Allocate ${allocAsset?.asset_code || ''}`}
        footer={
          <>
            <button type="button" onClick={() => setAllocAsset(null)} className="ag-btn-secondary">
              Cancel
            </button>
            <button type="submit" form="alloc-form" className="ag-btn-primary">
              Confirm Allocation
            </button>
          </>
        }
      >
        <form id="alloc-form" onSubmit={handleAllocate} className="space-y-3">
          <div>
            <label className="block text-xs text-ag-text-muted mb-1">Employee</label>
            <select
              required
              value={allocForm.employee_id}
              onChange={(e) => setAllocForm({ ...allocForm, employee_id: e.target.value })}
              className="ag-input"
            >
              <option value="">Select employee...</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} ({emp.employee_code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ag-text-muted mb-1">Expected Return Date</label>
            <input
              type="date"
              value={allocForm.expected_return_date}
              onChange={(e) => setAllocForm({ ...allocForm, expected_return_date: e.target.value })}
              className="ag-input"
            />
          </div>
          <div>
            <label className="block text-xs text-ag-text-muted mb-1">Notes</label>
            <textarea
              rows={2}
              value={allocForm.notes}
              onChange={(e) => setAllocForm({ ...allocForm, notes: e.target.value })}
              className="ag-input"
            />
          </div>
        </form>
      </Modal>

      {/* Return Asset Modal */}
      <Modal
        isOpen={Boolean(returnAssetRow)}
        onClose={() => setReturnAssetRow(null)}
        title={`Process Return — ${returnAssetRow?.asset_code || ''}`}
        footer={
          <>
            <button type="button" onClick={() => setReturnAssetRow(null)} className="ag-btn-secondary">
              Cancel
            </button>
            <button type="submit" form="return-form" className="ag-btn-primary">
              Complete Return
            </button>
          </>
        }
      >
        <form id="return-form" onSubmit={handleReturn} className="space-y-3">
          <div>
            <label className="block text-xs text-ag-text-muted mb-1">Device Condition on Return</label>
            <select
              value={returnForm.condition_on_return}
              onChange={(e) => setReturnForm({ ...returnForm, condition_on_return: e.target.value })}
              className="ag-input"
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ag-text-muted mb-1">Return Notes</label>
            <textarea
              rows={2}
              value={returnForm.notes}
              onChange={(e) => setReturnForm({ ...returnForm, notes: e.target.value })}
              className="ag-input"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
