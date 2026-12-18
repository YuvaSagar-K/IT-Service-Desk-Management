import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, MessageSquare, History, UserPlus } from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';

const CATEGORIES = ['Hardware', 'Software', 'Network', 'Email', 'Account Access', 'Printer', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Assigned', 'In Progress', 'Pending', 'Resolved', 'Closed'];

export default function TicketsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [myAssets, setMyAssets] = useState([]);
  const [newTicket, setNewTicket] = useState({
    title: '',
    description: '',
    category: 'Hardware',
    priority: 'Medium',
    issue_type: 'Incident',
    asset_id: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [technicians, setTechnicians] = useState([]);

  const [commentBody, setCommentBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [updateForm, setUpdateForm] = useState({ status: '', priority: '', resolution_notes: '', note: '' });
  const [assignTechId, setAssignTechId] = useState('');

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/tickets', {
        params: {
          page,
          limit: 10,
          search: search || undefined,
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
        },
      });
      setTickets(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load tickets', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, priorityFilter, addToast]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  useEffect(() => {
    apiClient
      .get('/assets/my-assets')
      .then((res) => setMyAssets(res.data.data || []))
      .catch(() => {});

    if (user?.role === 'admin') {
      apiClient
        .get('/employees/support-staff', { params: { limit: 100 } })
        .then((res) => setTechnicians(res.data.data || []))
        .catch(() => {});
    }
  }, [user]);

  const openDetail = async (ticketId) => {
    setSelectedId(ticketId);
    setDetailLoading(true);
    try {
      const res = await apiClient.get(`/tickets/${ticketId}`);
      const d = res.data.data;
      setDetail(d);
      setUpdateForm({
        status: d.status,
        priority: d.priority,
        resolution_notes: d.resolution_notes || '',
        note: '',
      });
      setAssignTechId(d.assigned_to ? String(d.assigned_to) : '');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load ticket details', 'error');
      setSelectedId(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient.post('/tickets', {
        ...newTicket,
        asset_id: newTicket.asset_id ? Number(newTicket.asset_id) : null,
      });
      addToast('Ticket created successfully', 'success');
      setCreateOpen(false);
      setNewTicket({
        title: '',
        description: '',
        category: 'Hardware',
        priority: 'Medium',
        issue_type: 'Incident',
        asset_id: '',
      });
      fetchTickets();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create ticket', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async (techUserId) => {
    try {
      await apiClient.post(`/tickets/${selectedId}/assign`, { technician_id: Number(techUserId) });
      addToast('Ticket assigned', 'success');
      openDetail(selectedId);
      fetchTickets();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to assign ticket', 'error');
    }
  };

  const handleUpdateTicket = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        status: updateForm.status,
        resolution_notes: updateForm.resolution_notes,
        note: updateForm.note,
      };
      if (user?.role === 'admin') {
        payload.priority = updateForm.priority;
      }
      await apiClient.patch(`/tickets/${selectedId}`, payload);
      addToast('Ticket updated', 'success');
      openDetail(selectedId);
      fetchTickets();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update ticket', 'error');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    try {
      await apiClient.post(`/tickets/${selectedId}/comments`, {
        body: commentBody,
        is_internal: isInternal,
      });
      setCommentBody('');
      setIsInternal(false);
      openDetail(selectedId);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to post comment', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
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
              placeholder="Search ticket # or title..."
              className="ag-input pl-9"
            />
          </div>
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
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="ag-input w-auto"
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <button type="button" onClick={() => setCreateOpen(true)} className="ag-btn-primary">
          <Plus className="w-4 h-4" />
          New Ticket
        </button>
      </div>

      <DataTable
        loading={loading}
        data={tickets}
        onRowClick={(row) => openDetail(row.id)}
        columns={[
          { key: 'ticket_number', label: 'Ticket #' },
          {
            key: 'title',
            label: 'Subject',
            render: (r) => (
              <div>
                <p className="font-medium text-ag-text">{r.title}</p>
                <p className="text-xs text-ag-text-muted">{r.category} · {r.issue_type}</p>
              </div>
            ),
          },
          { key: 'requester_name', label: 'Requester' },
          {
            key: 'technician_name',
            label: 'Assigned To',
            render: (r) => r.technician_name || <span className="text-ag-text-disabled">Unassigned</span>,
          },
          { key: 'priority', label: 'Priority', render: (r) => <StatusBadge value={r.priority} /> },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
        ]}
      />

      <Pagination pagination={pagination} onPageChange={setPage} />

      {/* Create Ticket Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Submit Support Ticket"
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="ag-btn-secondary">
              Cancel
            </button>
            <button type="submit" form="create-ticket-form" disabled={submitting} className="ag-btn-primary">
              {submitting ? 'Submitting...' : 'Create Ticket'}
            </button>
          </>
        }
      >
        <form id="create-ticket-form" onSubmit={handleCreateTicket} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ag-text-muted mb-1">Title</label>
            <input
              type="text"
              required
              minLength={4}
              value={newTicket.title}
              onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
              placeholder="Brief summary of the issue"
              className="ag-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-ag-text-muted mb-1">Category</label>
              <select
                value={newTicket.category}
                onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
                className="ag-input"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ag-text-muted mb-1">Priority</label>
              <select
                value={newTicket.priority}
                onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
                className="ag-input"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ag-text-muted mb-1">Issue Type</label>
              <select
                value={newTicket.issue_type}
                onChange={(e) => setNewTicket({ ...newTicket, issue_type: e.target.value })}
                className="ag-input"
              >
                <option value="Incident">Incident</option>
                <option value="Service Request">Service Request</option>
                <option value="Access Request">Access Request</option>
              </select>
            </div>
          </div>

          {myAssets.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-ag-text-muted mb-1">
                Related Asset (Optional)
              </label>
              <select
                value={newTicket.asset_id}
                onChange={(e) => setNewTicket({ ...newTicket, asset_id: e.target.value })}
                className="ag-input"
              >
                <option value="">None</option>
                {myAssets.map((a) => (
                  <option key={a.asset_id} value={a.asset_id}>
                    {a.asset_code} — {a.asset_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-ag-text-muted mb-1">Description</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={newTicket.description}
              onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
              placeholder="Describe the steps to reproduce or exact error message..."
              className="ag-input"
            />
          </div>
        </form>
      </Modal>

      {/* Ticket Detail Modal */}
      <Modal
        isOpen={Boolean(selectedId)}
        onClose={() => {
          setSelectedId(null);
          setDetail(null);
        }}
        title={detail ? `${detail.ticket_number} — ${detail.title}` : 'Ticket Details'}
        maxWidth="max-w-3xl"
      >
        {detailLoading || !detail ? (
          <p className="text-sm text-ag-text-muted py-6 text-center">Loading ticket details...</p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={detail.status} />
              <StatusBadge value={detail.priority} />
              <span className="text-xs text-ag-text-muted">
                {detail.category} · {detail.issue_type}
              </span>
              {detail.asset_code && (
                <span className="text-xs px-2 py-0.5 rounded bg-ag-bg border border-ag-border text-ag-text-muted">
                  Asset: {detail.asset_code} ({detail.asset_name})
                </span>
              )}
            </div>

            <div className="p-3.5 rounded-md bg-ag-bg border border-ag-border text-sm text-ag-text whitespace-pre-wrap">
              {detail.description}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-ag-text-muted">
              <div>
                Requester: <strong className="text-ag-text">{detail.requester_name}</strong> ({detail.requester_department || 'N/A'})
              </div>
              <div>
                Assigned Technician:{' '}
                <strong className="text-ag-text">{detail.technician_name || 'Unassigned'}</strong>
              </div>
            </div>

            {/* Assignment & Workflow Controls */}
            {user?.role === 'it_support' && !detail.assigned_to && (
              <div className="flex items-center justify-between p-3 rounded-md bg-ag-primary-soft/30 border border-ag-primary/40">
                <span className="text-xs text-ag-text">This ticket is currently unassigned.</span>
                <button
                  type="button"
                  onClick={() => handleAssign(user.id)}
                  className="ag-btn-primary text-xs py-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Assign to Me
                </button>
              </div>
            )}

            {user?.role === 'admin' && (
              <div className="flex flex-wrap items-end gap-2.5 p-3 rounded-md bg-ag-bg border border-ag-border">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs text-ag-text-muted mb-1">Assign Technician</label>
                  <select
                    value={assignTechId}
                    onChange={(e) => setAssignTechId(e.target.value)}
                    className="ag-input"
                  >
                    <option value="">Select technician...</option>
                    {technicians.map((t) => (
                      <option key={t.user_id} value={t.user_id}>
                        {t.full_name} ({t.active_tickets} active)
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  disabled={!assignTechId}
                  onClick={() => handleAssign(assignTechId)}
                  className="ag-btn-primary"
                >
                  Assign
                </button>
              </div>
            )}

            {(user?.role === 'admin' || (user?.role === 'it_support' && detail.assigned_to === user.id)) && (
              <form onSubmit={handleUpdateTicket} className="p-3.5 rounded-md bg-ag-bg border border-ag-border space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-ag-text-muted">
                  Update Workflow &amp; Resolution
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-ag-text-muted mb-1">Status</label>
                    <select
                      value={updateForm.status}
                      onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                      className="ag-input"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  {user?.role === 'admin' && (
                    <div>
                      <label className="block text-xs text-ag-text-muted mb-1">Priority</label>
                      <select
                        value={updateForm.priority}
                        onChange={(e) => setUpdateForm({ ...updateForm, priority: e.target.value })}
                        className="ag-input"
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs text-ag-text-muted mb-1">Resolution / Troubleshooting Notes</label>
                  <textarea
                    rows={2}
                    value={updateForm.resolution_notes}
                    onChange={(e) => setUpdateForm({ ...updateForm, resolution_notes: e.target.value })}
                    placeholder="Document root cause and resolution steps..."
                    className="ag-input"
                  />
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="ag-btn-primary text-xs">
                    Save Changes
                  </button>
                </div>
              </form>
            )}

            {/* Comments */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ag-text-muted flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" /> Comments ({detail.comments?.length || 0})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {detail.comments?.map((c) => (
                  <div
                    key={c.id}
                    className={`p-2.5 rounded border text-xs ${
                      c.is_internal
                        ? 'bg-ag-warning-soft/40 border-ag-warning/40'
                        : 'bg-ag-bg border-ag-border'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-ag-text">
                        {c.author_name} {c.is_internal && <span className="text-ag-warning">(Internal Note)</span>}
                      </span>
                      <span className="text-ag-text-disabled">
                        {new Date(c.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-ag-text-muted whitespace-pre-wrap">{c.body}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddComment} className="space-y-2">
                <textarea
                  rows={2}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Write a reply..."
                  className="ag-input"
                />
                <div className="flex items-center justify-between">
                  {user?.role !== 'employee' ? (
                    <label className="inline-flex items-center gap-2 text-xs text-ag-text-muted cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isInternal}
                        onChange={(e) => setIsInternal(e.target.checked)}
                        className="rounded border-ag-border bg-ag-bg"
                      />
                      Internal IT note (hidden from employee)
                    </label>
                  ) : (
                    <span />
                  )}
                  <button type="submit" className="ag-btn-secondary text-xs">
                    Post Comment
                  </button>
                </div>
              </form>
            </div>

            {/* History */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ag-text-muted flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Activity History
              </h4>
              <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs text-ag-text-muted">
                {detail.history?.map((h) => (
                  <div key={h.id} className="flex items-center justify-between py-1 border-b border-ag-border/50">
                    <span>
                      <strong className="text-ag-text">{h.changed_by_name}</strong> changed{' '}
                      <code>{h.field_name}</code>: {h.old_value || '—'} → <strong className="text-ag-text">{h.new_value}</strong>
                    </span>
                    <span className="text-ag-text-disabled shrink-0 ml-2">
                      {new Date(h.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
