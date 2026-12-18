import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, UserX, UserCheck } from 'lucide-react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';

const CATEGORIES = ['Hardware', 'Software', 'Network', 'Email', 'Account Access', 'Printer', 'Other'];

export default function SupportStaffPage() {
  const { addToast } = useToast();
  const [staff, setStaff] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [form, setForm] = useState({
    employee_code: '',
    full_name: '',
    email: '',
    password: '',
    phone: '',
    department_id: '',
    designation: 'IT Support Specialist',
    support_categories: ['Hardware', 'Software'],
  });

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/employees/support-staff', {
        params: { search: search || undefined, limit: 50 },
      });
      setStaff(res.data.data || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load support staff', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, addToast]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  useEffect(() => {
    apiClient.get('/employees/departments').then((res) => {
      const list = res.data.data || [];
      setDepartments(list);
      const itDept = list.find((d) => d.name.toLowerCase().includes('it')) || list[0];
      if (itDept) setForm((f) => ({ ...f, department_id: String(itDept.id) }));
    });
  }, []);

  const toggleCategory = (cat) => {
    setForm((prev) => ({
      ...prev,
      support_categories: prev.support_categories.includes(cat)
        ? prev.support_categories.filter((c) => c !== cat)
        : [...prev.support_categories, cat],
    }));
  };

  const openCreate = () => {
    const itDept = departments.find((d) => d.name.toLowerCase().includes('it')) || departments[0];
    setEditing(null);
    setForm({
      employee_code: '',
      full_name: '',
      email: '',
      password: '',
      phone: '',
      department_id: itDept ? String(itDept.id) : '',
      designation: 'IT Support Specialist',
      support_categories: ['Hardware', 'Software'],
    });
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      employee_code: row.employee_code,
      full_name: row.full_name,
      email: row.email,
      password: '',
      phone: row.phone || '',
      department_id: row.department_id ? String(row.department_id) : '',
      designation: row.designation || 'IT Support Specialist',
      support_categories: Array.isArray(row.support_categories) ? row.support_categories : [],
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null,
      };
      if (editing) {
        delete payload.password;
        delete payload.email;
        delete payload.employee_code;
        await apiClient.patch(`/employees/${editing.id}`, payload);
        addToast('Support technician updated', 'success');
      } else {
        await apiClient.post('/employees', { ...payload, role: 'it_support' });
        addToast('IT Support technician created', 'success');
      }
      setFormOpen(false);
      fetchStaff();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save technician', 'error');
    }
  };

  const handleToggleStatus = async () => {
    const nextStatus = statusTarget.account_status === 'active' ? 'inactive' : 'active';
    try {
      await apiClient.patch(`/employees/${statusTarget.id}/status`, { account_status: nextStatus });
      addToast(`Technician marked ${nextStatus}`, 'success');
      setStatusTarget(null);
      fetchStaff();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 text-ag-text-disabled absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search technician..."
            className="ag-input pl-9"
          />
        </div>
        <button type="button" onClick={openCreate} className="ag-btn-primary">
          <Plus className="w-4 h-4" />
          Add Support Technician
        </button>
      </div>

      <DataTable
        loading={loading}
        data={staff}
        columns={[
          { key: 'employee_code', label: 'Emp ID' },
          {
            key: 'full_name',
            label: 'Technician',
            render: (r) => (
              <div>
                <p className="font-medium text-ag-text">{r.full_name}</p>
                <p className="text-xs text-ag-text-muted">{r.email}</p>
              </div>
            ),
          },
          {
            key: 'support_categories',
            label: 'Specialties',
            render: (r) =>
              r.support_categories?.length ? r.support_categories.join(', ') : 'General Support',
          },
          { key: 'active_tickets', label: 'Active Queue' },
          { key: 'resolved_tickets', label: 'Resolved' },
          { key: 'account_status', label: 'Status', render: (r) => <StatusBadge value={r.account_status} /> },
          {
            key: 'actions',
            label: 'Actions',
            render: (r) => (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(r)}
                  className="ag-btn-secondary px-2 py-1 text-xs"
                  title="Edit technician"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStatusTarget(r)}
                  className={r.account_status === 'active' ? 'ag-btn-danger px-2 py-1 text-xs' : 'ag-btn-secondary px-2 py-1 text-xs'}
                  title={r.account_status === 'active' ? 'Deactivate' : 'Reactivate'}
                >
                  {r.account_status === 'active' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                </button>
              </div>
            ),
          },
        ]}
      />

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.full_name}` : 'Add IT Support Technician'}
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="ag-btn-secondary">
              Cancel
            </button>
            <button type="submit" form="tech-form" className="ag-btn-primary">
              {editing ? 'Save Changes' : 'Create Technician'}
            </button>
          </>
        }
      >
        <form id="tech-form" onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Employee ID</label>
              <input
                type="text"
                required
                disabled={Boolean(editing)}
                value={form.employee_code}
                onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
                placeholder="EMP-1004"
                className="ag-input"
              />
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="ag-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Email</label>
              <input
                type="email"
                required
                disabled={Boolean(editing)}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="ag-input"
              />
            </div>
            {!editing && (
              <div>
                <label className="block text-xs text-ag-text-muted mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="ag-input"
                />
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Department</label>
              <select
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                className="ag-input"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Designation</label>
              <input
                type="text"
                required
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="ag-input"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-ag-text-muted mb-1.5">Support Categories</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => {
                const active = form.support_categories.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCategory(c)}
                    className={`px-2.5 py-1 rounded text-xs border transition-colors ${
                      active
                        ? 'bg-ag-primary-soft border-ag-primary text-ag-primary'
                        : 'bg-ag-bg border-ag-border text-ag-text-muted'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        danger={statusTarget?.account_status === 'active'}
        title={statusTarget?.account_status === 'active' ? 'Deactivate Technician' : 'Reactivate Technician'}
        message={`Are you sure you want to ${
          statusTarget?.account_status === 'active' ? 'deactivate' : 'reactivate'
        } ${statusTarget?.full_name}?`}
        confirmLabel={statusTarget?.account_status === 'active' ? 'Deactivate' : 'Reactivate'}
      />
    </div>
  );
}
