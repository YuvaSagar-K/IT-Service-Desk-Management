import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TerminalSquare, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const expired = searchParams.get('expired') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectByRole = (role) => {
    if (role === 'admin') return '/admin';
    if (role === 'it_support') return '/support';
    return '/employee';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(redirectByRole(user.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-ag-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md ag-card p-6 sm:p-7 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-md bg-ag-primary-soft border border-ag-primary/40 flex items-center justify-center text-ag-primary">
            <TerminalSquare className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-ag-text">IT Service Desk</h1>
            <p className="text-xs text-ag-text-muted">Enterprise Asset &amp; Incident Workspace</p>
          </div>
        </div>

        {expired && (
          <div className="mb-4 flex items-center gap-2 rounded-md border border-ag-warning bg-ag-warning-soft px-3 py-2 text-xs text-ag-warning">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Your session expired. Please sign in again.</span>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-md border border-ag-danger bg-ag-danger-soft px-3 py-2 text-xs text-ag-danger">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-ag-text-muted mb-1.5">
              Work Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-ag-text-disabled absolute left-3 top-2.5" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@servicedesk.local"
                className="ag-input pl-9"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-ag-text-muted mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ag-text-disabled absolute left-3 top-2.5" />
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="ag-input pl-9"
                required
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="ag-btn-primary w-full py-2.5">
            {submitting ? 'Signing in...' : 'Sign in to workspace'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-ag-border text-xs text-ag-text-muted space-y-1">
          <p className="font-medium text-ag-text">Development Seed Accounts</p>
          <p>Admin: <code className="text-ag-text">admin@servicedesk.local</code></p>
          <p>IT Support: <code className="text-ag-text">support1@servicedesk.local</code></p>
          <p>Employee: <code className="text-ag-text">employee1@servicedesk.local</code></p>
        </div>
      </div>
    </div>
  );
}
