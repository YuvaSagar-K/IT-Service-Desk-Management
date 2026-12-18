import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, UserX, UserCheck } from 'lucide-react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';

export default function EmployeesPage() {
  const { addToast } = useToast();
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    employee_code: '',
    full_name: '',
    email: '',
    password: '',
    phone: '',
    department_id: '',
    designation: '',
    joining_date: '',
    role: 'employee',
  });

  const [statusTarget, setStatusTarget] = useState(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/employees', {
        params: {
          page,
          limit: 10,
          search: search || undefined,
          department_id: deptFilter || undefined,
          status: statusFilter || undefined,
        },
      });
      setEmployees(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load employees', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, deptFilter, statusFilter, addToast]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    apiClient.get('/employees/departments').then((res) => setDepartments(res.data.data || []));
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      employee_code: '',
      full_name: '',
      email: '',
      password: '',
      phone: '',
      department_id: departments[0]?.id ? String(departments[0].id) : '',
      designation: '',
      joining_date: new Date().toISOString().slice(0, 10),
      role: 'employee',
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
      designation: row.designation,
      joining_date: row.joining_date ? row.joining_date.slice(0, 10) : '',
      role: row.role,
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
        addToast('Employee updated', 'success');
      } else {
        await apiClient.post('/employees', payload);
        addToast('Employee account created', 'success');
      }
      setFormOpen(false);
      fetchEmployees();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save employee', 'error');
    }
  };

  const handleToggleStatus = async () => {
    const nextStatus = statusTarget.account_status === 'active' ? 'inactive' : 'active';
    try {
      await apiClient.patch(`/employees/${statusTarget.id}/status`, { account_status: nextStatus });
      addToast(`Employee marked ${nextStatus}`, 'success');
      setStatusTarget(null);
      fetchEmployees();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update status', 'error');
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
              placeholder="Search name, ID, email..."
              className="ag-input pl-9"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            className="ag-input w-auto"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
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
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <button type="button" onClick={openCreate} className="ag-btn-primary">
          <Plus className="w-4 h-4" />
          Add Employee
        </button>
      </div>

      <DataTable
        loading={loading}
        data={employees}
        columns={[
          { key: 'employee_code', label: 'Emp ID' },
          {
            key: 'full_name',
            label: 'Employee',
            render: (r) => (
              <div>
                <p className="font-medium text-ag-text">{r.full_name}</p>
                <p className="text-xs text-ag-text-muted">{r.email}</p>
              </div>
            ),
          },
          { key: 'department_name', label: 'Department' },
          { key: 'designation', label: 'Designation' },
          { key: 'role', label: 'Role' },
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
                  title="Edit employee"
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

      <Pagination pagination={pagination} onPageChange={setPage} />

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.full_name}` : 'Create Employee Account'}
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="ag-btn-secondary">
              Cancel
            </button>
            <button type="submit" form="emp-form" className="ag-btn-primary">
              Save
            </button>
          </>
        }
      >
        <form id="emp-form" onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Employee ID</label>
              <input
                type="text"
                required
                disabled={Boolean(editing)}
                value={form.employee_code}
                onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
                placeholder="EMP-2004"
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
                <label className="block text-xs text-ag-text-muted mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 8 characters"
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
                <option value="">Select department</option>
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="ag-input"
              />
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Joining Date</label>
              <input
                type="date"
                value={form.joining_date}
                onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
                className="ag-input"
              />
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="ag-input"
              >
                <option value="employee">Employee</option>
                <option value="it_support">IT Support</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        danger={statusTarget?.account_status === 'active'}
        title={statusTarget?.account_status === 'active' ? 'Deactivate Account' : 'Reactivate Account'}
        message={`Are you sure you want to ${
          statusTarget?.account_status === 'active' ? 'deactivate' : 'reactivate'
        } ${statusTarget?.full_name}? Historical tickets and asset records will be preserved.`}
        confirmLabel={statusTarget?.account_status === 'active' ? 'Deactivate' : 'Reactivate'}
      />
    </div>
  );
}
