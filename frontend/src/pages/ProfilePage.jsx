import { useState } from 'react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { addToast } = useToast();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.patch('/auth/profile', { full_name: fullName, phone });
      await refreshUser();
      addToast('Profile updated successfully', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-4">
      <div className="ag-card p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-ag-text">Account &amp; Profile</h2>
          <p className="text-xs text-ag-text-muted">Update your permitted contact details.</p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Employee ID</label>
              <input type="text" disabled value={user?.employee_code || ''} className="ag-input opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Work Email</label>
              <input type="email" disabled value={user?.email || ''} className="ag-input opacity-60" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Department</label>
              <input type="text" disabled value={user?.department_name || 'N/A'} className="ag-input opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-ag-text-muted mb-1">Designation</label>
              <input type="text" disabled value={user?.designation || ''} className="ag-input opacity-60" />
            </div>
          </div>

          <div>
            <label className="block text-xs text-ag-text-muted mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="ag-input"
            />
          </div>

          <div>
            <label className="block text-xs text-ag-text-muted mb-1">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="ag-input"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="ag-btn-primary">
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
