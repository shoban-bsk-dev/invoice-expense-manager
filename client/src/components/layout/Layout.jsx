import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api';
import Breadcrumb, { buildBreadcrumbs } from '../ui/Breadcrumb';
import { formatCurrency } from '../charts';
import { getDisplayName, getInitials } from '../../utils/user';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/invoices', label: 'Invoices', icon: '🧾' },
  { to: '/expenses', label: 'Expenses', icon: '💳' },
  { to: '/reports', label: 'Reports', icon: '📈' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

function HeaderLogo() {
  return (
    <span className="text-xl font-extrabold tracking-tight whitespace-nowrap" aria-label="InvExp">
      <span className="text-blue-600">Inv</span>
      <span className="text-emerald-600">Exp</span>
    </span>
  );
}

function NotificationsMenu({ items, loading, onClose, onMarkRead }) {
  const navigate = useNavigate();

  const go = (item) => {
    onMarkRead?.();
    onClose();
    if (item.type === 'invoice') navigate(`/invoices/${item.id}`);
    else navigate('/expenses');
  };

  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-40 anim-pop overflow-hidden">
        <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-900">Notifications</p>
          <span className="text-xs text-gray-500">Recent activity</span>
        </div>
        <div className="max-h-64 overflow-y-auto">
          {loading ? (
            <div className="p-2 space-y-1">
              {[0, 1, 2].map((i) => <div key={i} className="h-9 bg-gray-100 rounded animate-pulse" />)}
            </div>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-gray-500">No notifications yet</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((it) => (
                <li key={`${it.type}-${it.id}`}>
                  <button
                    onClick={() => go(it)}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-start gap-3 focus-visible:outline-none focus-visible:bg-gray-50"
                  >
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${it.type === 'invoice' ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-600'}`} aria-hidden="true">
                      {it.type === 'invoice' ? '🧾' : '💳'}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm text-gray-800 truncate">
                        {it.type === 'invoice' ? `Invoice to ${it.description}` : `Expense: ${it.description}`}
                      </span>
                      <span className="block text-xs text-gray-500">
                        {it.amountPrefix}{formatCurrency(Math.abs(it.amount))}
                        {it.status ? ` · ${it.status}` : ''} · {new Date(it.date).toLocaleDateString()}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="px-4 py-2 border-t border-gray-100 text-xs">
          <button onClick={onClose} className="text-blue-600 hover:text-blue-700 font-medium">Close</button>
        </div>
      </div>
    </>
  );
}

function SidebarContent({ onNavigate, collapsed }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const displayName = getDisplayName(user);
  const navItems = isAdmin ? [...NAV, { to: '/users', label: 'Users', icon: '👥' }] : NAV;
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 lg:hidden border-b border-slate-200">
        <span className="text-xs font-semibold text-gray-400">Menu</span>
        <button
          onClick={onNavigate}
          aria-label="Close navigation"
          className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <nav className="flex-1 min-h-0 overflow-y-auto px-2 py-3 space-y-1" aria-label="Primary">
        {navItems.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/dashboard'}
            onClick={onNavigate}
            title={collapsed ? l.label : undefined}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-150',
                isActive
                  ? 'bg-slate-200/60 text-gray-900 font-semibold'
                  : 'text-gray-500 font-normal hover:bg-slate-100 hover:text-gray-700',
                collapsed ? 'justify-center' : '',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <span className={`text-lg leading-none shrink-0 ${isActive ? 'text-blue-600' : 'text-gray-400'}`} aria-hidden="true">{l.icon}</span>
                <span className={`text-sm whitespace-nowrap transition-opacity duration-100 ${collapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'}`}>
                  {l.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className={`p-2 border-t border-slate-200 ${collapsed ? 'flex justify-center' : ''}`}>
        {!collapsed && (
          <div className="text-xs text-gray-400 mb-2 truncate px-1">
            {displayName} · {user?.role || 'staff'}
          </div>
        )}
        <button
          onClick={() => { onNavigate?.(); logout(); navigate('/login'); }}
          title="Logout"
          className={`text-xs text-gray-500 hover:text-gray-700 rounded hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${collapsed ? 'p-2' : 'w-full text-left px-2 py-1.5'}`}
        >
          {collapsed ? '⎋' : 'Logout'}
        </button>
      </div>
    </div>
  );
}

export default function Layout({ title, children }) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try {
      const p = JSON.parse(localStorage.getItem('invoice_expense_prefs') || '{}');
      if (window.innerWidth < 1024) return false;
      return !p.sidebarCollapsed;
    } catch {
      return window.innerWidth >= 1024;
    }
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifItems, setNotifItems] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [lastSeen, setLastSeen] = useState(() => {
    try { return localStorage.getItem('invoice_expense_nseen') || ''; } catch { return ''; }
  });
  const params = useParams();
  const breadcrumbItems = buildBreadcrumbs(location.pathname, params);
  const displayName = getDisplayName(user);
  const initials = getInitials(user);

  const loadNotifs = useCallback(() => {
    setNotifLoading(true);
    return api.get('/dashboard/recent', { params: { limit: 6 } })
      .then(({ data }) => { const items = data.recent || []; setNotifItems(items); return items; })
      .catch(() => { setNotifItems([]); return []; })
      .finally(() => setNotifLoading(false));
  }, []);

  useEffect(() => { loadNotifs(); }, [loadNotifs]);

  const saveLastSeen = (ts) => {
    try { localStorage.setItem('invoice_expense_nseen', ts); } catch {}
    setLastSeen(ts);
  };

  const markRead = (items) => {
    if (!items || !items.length) { saveLastSeen(new Date().toISOString()); return; }
    const max = Math.max(...items.map((it) => new Date(it.date).getTime()));
    saveLastSeen(new Date(max).toISOString());
  };

  const unreadCount = useMemo(() => {
    if (!notifItems.length) return 0;
    if (!lastSeen) return notifItems.length;
    const lt = new Date(lastSeen).getTime();
    return notifItems.filter((it) => new Date(it.date).getTime() > lt).length;
  }, [notifItems, lastSeen]);

  const toggleNotifs = async () => {
    if (notifOpen) { setNotifOpen(false); return; }
    setNotifOpen(true);
    const items = await loadNotifs();
    markRead(items);
  };

  const toggleSidebar = () => {
    setSidebarOpen((o) => {
      const next = !o;
      if (window.innerWidth >= 1024) {
        try {
          const p = JSON.parse(localStorage.getItem('invoice_expense_prefs') || '{}');
          localStorage.setItem('invoice_expense_prefs', JSON.stringify({ ...p, sidebarCollapsed: !next }));
        } catch {}
      }
      return next;
    });
  };

  const closeOnNav = () => {
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const [headerQuery, setHeaderQuery] = useState('');
  const onSearch = (e) => {
    e.preventDefault();
    const q = headerQuery.trim();
    navigate(q ? `/invoices?q=${encodeURIComponent(q)}` : '/invoices');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header: full width, fixed on top */}
      <header className="fixed top-0 left-0 right-0 h-16 z-40 bg-white border-b border-gray-200 flex items-center gap-3 px-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <HeaderLogo />
          <h1 className="text-lg font-bold text-gray-900 truncate">{title}</h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <form onSubmit={onSearch} className="hidden md:block relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="search"
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') { setHeaderQuery(''); e.target.value = ''; } }}
              placeholder="Search invoices..."
              className="w-48 lg:w-64 pl-8 pr-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Search invoices"
            />
          </form>

          <div className="relative">
            <button
              type="button"
              onClick={toggleNotifs}
              className="relative p-2 rounded-lg text-gray-600 hover:bg-gray-100 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Notifications"
              aria-haspopup="true"
              aria-expanded={notifOpen}
              title="Notifications"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center" aria-hidden="true">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {notifOpen && <NotificationsMenu items={notifItems} loading={notifLoading} onClose={() => setNotifOpen(false)} onMarkRead={() => markRead(notifItems)} />}
          </div>

          <div className="relative">
            <button
              onClick={() => { setNotifOpen(false); setMenuOpen((m) => !m); }}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-haspopup="true"
              aria-expanded={menuOpen}
            >
              <span className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold" aria-hidden="true">
                {initials}
              </span>
              <span className="hidden sm:block text-sm text-gray-700 max-w-[10rem] truncate">{displayName}</span>
              <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-40 anim-pop">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900 truncate">{displayName}</p>
                    <p className="text-xs text-gray-500">{user?.role || 'staff'}</p>
                  </div>
                  <NavLink to="/profile" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Profile</NavLink>
                  <NavLink to="/settings" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Settings</NavLink>
                  {isAdmin && (
                    <NavLink to="/users" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Users</NavLink>
                  )}
                  <button
                    onClick={() => { setMenuOpen(false); logout(); navigate('/login'); }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Sidebar: fixed BELOW the header; desktop always visible (icons-only when collapsed); mobile overlay drawer */}
      <aside
        className={`fixed top-16 bottom-0 left-0 z-30 bg-slate-50 border-r border-slate-200 overflow-hidden transition-[width] duration-[220ms] ease-[cubic-bezier(0.2,0,0,1)] ${
          sidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0 lg:w-16'
        }`}
      >
        <div className={`h-full overflow-y-auto ${sidebarOpen ? 'w-64' : 'w-16'}`}>
          <SidebarContent onNavigate={closeOnNav} collapsed={!sidebarOpen} />
        </div>
      </aside>

      {/* Floating toggle: hangs on sidebar right edge, vertically centered, always visible */}
      <button
        onClick={toggleSidebar}
        aria-label={sidebarOpen ? 'Collapse navigation' : 'Expand navigation'}
        title={sidebarOpen ? 'Collapse navigation' : 'Expand navigation'}
        className={`fixed top-1/2 -translate-y-1/2 z-50 w-5 h-10 bg-white border border-slate-200 rounded-r-md flex items-center justify-center shadow-sm hover:bg-slate-50 transition-[left] duration-[220ms] ease-[cubic-bezier(0.2,0,0,1)] ${
          sidebarOpen ? 'left-64' : 'left-0 lg:left-16'
        }`}
      >
        <svg className={`w-3.5 h-3.5 text-gray-500 transition-transform duration-200 ${sidebarOpen ? '' : 'rotate-180'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Body: below header, shifts right on desktop; no blur/overlay */}
      <div className={`pt-16 transition-[margin-left] duration-[220ms] ease-[cubic-bezier(0.2,0,0,1)] ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-16'}`}>
        <div className="px-4 sm:px-6 pt-4 pb-1">
          <Breadcrumb items={breadcrumbItems} />
        </div>
        <main className="p-4 sm:p-6 mt-2">{children}</main>
      </div>
    </div>
  );
}