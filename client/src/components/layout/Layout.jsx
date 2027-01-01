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

function ChevronLeftIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
    </svg>
  );
}

function SidebarContent({ collapsed, onNavigate, onToggleCollapse }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const displayName = getDisplayName(user);
  const navItems = isAdmin ? [...NAV, { to: '/users', label: 'Users', icon: '👥' }] : NAV;
  return (
    <div className="flex flex-col h-full">
      <div className={`flex items-center px-2 pt-2 ${collapsed ? 'justify-center' : 'justify-end'}`}>
        <button
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
          title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
          className="p-1.5 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </button>
      </div>
      <nav className="flex-1 min-h-0 overflow-y-auto px-2 py-2 space-y-1" aria-label="Primary">
        {navItems.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/dashboard'}
            onClick={onNavigate}
            title={collapsed ? l.label : undefined}
            aria-label={collapsed ? l.label : undefined}
            className={({ isActive }) =>
              `group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                collapsed ? 'justify-center' : ''
              } ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <span className="text-lg leading-none" aria-hidden="true">{l.icon}</span>
            {!collapsed && <span className="text-sm font-medium">{l.label}</span>}
          </NavLink>
        ))}
      </nav>
      <div className={`p-3 border-t border-gray-800 ${collapsed ? 'text-center' : ''}`}>
        {!collapsed && (
          <div className="text-xs text-gray-400 mb-2 truncate">
            {displayName} · {user?.role || 'staff'}
          </div>
        )}
        <button
          onClick={() => { onNavigate?.(); logout(); navigate('/login'); }}
          className={`w-full text-left text-xs text-gray-300 hover:text-white px-2 py-1.5 rounded hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${collapsed ? 'text-center' : ''}`}
          aria-label={collapsed ? 'Logout' : undefined}
        >
          <span aria-hidden={!collapsed}>{collapsed ? '🚪' : 'Logout'}</span>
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const p = JSON.parse(localStorage.getItem('invoice_expense_prefs') || '{}');
      return window.innerWidth >= 1024 && !!p.sidebarCollapsed;
    } catch {
      return false;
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

  const onToggleCollapse = () => {
    if (window.innerWidth < 1024) setDrawerOpen(false);
    else setCollapsed((c) => !c);
  };

  const closeDrawer = () => setDrawerOpen(false);

  const [headerQuery, setHeaderQuery] = useState('');
  const onSearch = (e) => {
    e.preventDefault();
    const q = headerQuery.trim();
    navigate(q ? `/invoices?q=${encodeURIComponent(q)}` : '/invoices');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {drawerOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden anim-fade" onClick={closeDrawer} />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 h-full bg-gray-900 text-white transition-all duration-200 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed && !drawerOpen ? 'lg:w-16' : 'lg:w-64'} w-64`}
      >
        <SidebarContent collapsed={collapsed && !drawerOpen} onNavigate={closeDrawer} onToggleCollapse={onToggleCollapse} />
      </aside>

      <div className={`transition-all duration-200 ${collapsed && !drawerOpen ? 'lg:pl-16' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-gray-200 px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <HeaderLogo />
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shrink-0"
              aria-label="Open menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="text-xl font-bold text-gray-900 truncate">{title}</h1>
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

        <div className="px-4 sm:px-6 pt-4 pb-1">
          <Breadcrumb items={breadcrumbItems} />
        </div>

        <main className="p-4 sm:p-6 mt-2">{children}</main>
      </div>
    </div>
  );
}