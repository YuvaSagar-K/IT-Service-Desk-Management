import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { user } = useAuth();
  const home =
    user?.role === 'admin' ? '/admin' : user?.role === 'it_support' ? '/support' : '/employee';

  return (
    <div className="min-h-screen bg-ag-bg flex items-center justify-center p-4">
      <div className="ag-card max-w-md w-full p-6 text-center space-y-4">
        <div className="w-10 h-10 rounded-md bg-ag-danger-soft border border-ag-danger/40 text-ag-danger flex items-center justify-center mx-auto">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <h1 className="text-lg font-semibold text-ag-text">Access Restricted</h1>
        <p className="text-sm text-ag-text-muted">
          Your account role does not have permission to view this portal section.
        </p>
        <Link to={home} className="ag-btn-primary inline-flex">
          Return to my dashboard
        </Link>
      </div>
    </div>
  );
}
