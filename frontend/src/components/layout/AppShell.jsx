import { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  Menu,
  X,
  CheckCheck,
  TerminalSquare,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';

export default function AppShell({ title, breadcrumbs = [], navItems = [], children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await apiClient.get('/notifications');
      setNotifications(res.data.data || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    await apiClient.patch('/notifications/read-all');
    loadNotifications();
  };

  const handleMarkOneRead = async (id) => {
    await apiClient.patch(`/notifications/${id}/read`);
    loadNotifications();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const roleLabel =
    user?.role === 'admin'
      ? 'Administrator Portal'
      : user?.role === 'it_support'
        ? 'IT Support Portal'
        : 'Employee Portal';

  return (
    <div className="min-h-screen bg-ag-bg text-ag-text flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-ag-sidebar border-r border-ag-border flex flex-col transition-transform duration-150 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-ag-border">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded bg-ag-primary-soft border border-ag-primary/40 flex items-center justify-center text-ag-primary shrink-0">
              <TerminalSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ag-text truncate">ServiceDesk</p>
              <p className="text-[11px] text-ag-text-muted truncate">{roleLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-ag-text-muted hover:text-ag-text"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `relative flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                    isActive
                      ? 'bg-ag-surface-active text-ag-text font-medium'
                      : 'text-ag-text-muted hover:bg-ag-surface-hover hover:text-ag-text'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-ag-primary" />
                    )}
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-ag-primary' : 'text-ag-text-muted'}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-ag-border">
          <div className="px-2 py-1.5 mb-2">
            <p className="text-xs font-medium text-ag-text truncate">{user?.full_name || user?.email}</p>
            <p className="text-[11px] text-ag-text-muted truncate">{user?.designation || user?.role}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-ag-text-muted hover:text-ag-danger hover:bg-ag-danger-soft/50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-14 bg-ag-sidebar border-b border-ag-border px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded text-ag-text-muted hover:text-ag-text hover:bg-ag-surface-hover"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {breadcrumbs.length > 0 && (
                <div className="flex items-center gap-1 text-[11px] text-ag-text-muted">
                  {breadcrumbs.map((b, i) => (
                    <span key={b} className="inline-flex items-center gap-1">
                      {i > 0 && <ChevronRight className="w-3 h-3" />}
                      <span>{b}</span>
                    </span>
                  ))}
                </div>
              )}
              <h1 className="text-sm sm:text-base font-semibold text-ag-text truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative p-2 rounded-md text-ag-text-muted hover:text-ag-text hover:bg-ag-surface-hover"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-ag-primary text-[10px] font-semibold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-11 w-80 ag-card shadow-2xl z-50 overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-ag-border flex items-center justify-between">
                  <span className="text-xs font-semibold text-ag-text">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-[11px] text-ag-primary hover:underline"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-ag-border">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-xs text-ag-text-muted text-center">No notifications</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleMarkOneRead(n.id)}
                        className={`w-full text-left px-3.5 py-2.5 hover:bg-ag-surface-hover transition-colors ${
                          n.is_read ? 'opacity-65' : 'bg-ag-primary-soft/25'
                        }`}
                      >
                        <p className="text-xs font-medium text-ag-text">{n.title}</p>
                        <p className="text-xs text-ag-text-muted mt-0.5">{n.message}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
