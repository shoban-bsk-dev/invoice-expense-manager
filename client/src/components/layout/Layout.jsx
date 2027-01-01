import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/invoices', label: 'Invoices', icon: '🧾' },
  { to: '/expenses', label: 'Expenses', icon: '💳' },
];

function Logo({ collapsed }) {
  if (collapsed) {
    return (
      <span className="text-xl font-extrabold tracking-tight" aria-label="InvExp">
        <span className="text-blue-400">I</span>
        <span className="text-emerald-400">E</span>
      </span>
    );
  }
  return (
    <span className="text-xl font-extrabold tracking-tight whitespace-nowrap" aria-label="InvExp">
      <span className="text-blue-400">Inv</span>
      <span className="text-emerald-400">Exp</span>
    </span>
  );
}

function SidebarContent({ collapsed, onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="flex flex-col h-full">
      <div className={`flex items-center gap-2 px-4 py-5 ${collapsed ? 'justify-center' : ''}`}>
        <Logo collapsed={collapsed} />
      </div>
      <nav className="flex-1 px-2 space-y-1" aria-label="Primary">
        {NAV.map((l) => (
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
            {user?.name || 'User'} · {user?.role || 'staff'}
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
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleCollapse = () => {
    if (window.innerWidth >= 1024) setCollapsed((c) => !c);
    else setDrawerOpen(true);
  };

  const closeDrawer = () => setDrawerOpen(false);

  const breadcrumbs = location.pathname.split('/').filter(Boolean);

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
        <SidebarContent collapsed={collapsed && !drawerOpen} onNavigate={closeDrawer} />
      </aside>

      <div className={`transition-all duration-200 ${collapsed && !drawerOpen ? 'lg:pl-16' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleCollapse}
              className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Toggle navigation"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <nav className="text-sm text-gray-500 hidden sm:flex items-center gap-1" aria-label="Breadcrumb">
              {breadcrumbs.map((b, i) => (
                <span key={b} className="flex items-center gap-1">
                  {i > 0 && <span className="text-gray-400">/</span>}
                  <span className={i === breadcrumbs.length - 1 ? 'text-gray-900 font-medium capitalize' : 'capitalize'}>{b}</span>
                </span>
              ))}
            </nav>
            <h1 className="text-xl font-bold text-gray-900">{title}</h1>
          </div>
          <div className="relative">
            <button
              onClick={() => setMenuOpen((m) => !m)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-haspopup="true"
              aria-expanded={menuOpen}
            >
              <span className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold" aria-hidden="true">
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:block text-sm text-gray-700">{user?.name || 'User'}</span>
              <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-40 anim-pop">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">{user?.name || 'User'}</p>
                    <p className="text-xs text-gray-500">{user?.role || 'staff'}</p>
                  </div>
                  <NavLink to="/dashboard" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Profile</NavLink>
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
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}