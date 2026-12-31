import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/invoices', label: 'Invoices', icon: '🧾' },
  { to: '/expenses', label: 'Expenses', icon: '💳' },
];

function SidebarContent({ collapsed, onNavigate }) {
  const { user, logout } = useAuth();
  return (
    <div className="flex flex-col h-full">
      <div className={`flex items-center gap-2 px-4 py-5 ${collapsed ? 'justify-center' : ''}`}>
        {!collapsed && <h1 className="text-lg font-bold whitespace-nowrap">Invoice & Expense Manager</h1>}
        {collapsed && <span className="text-2xl">🧾</span>}
      </div>
      <nav className="flex-1 px-2">
        {NAV.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/dashboard'}
            onClick={onNavigate}
            title={collapsed ? l.label : undefined}
            aria-label={collapsed ? l.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-3 rounded-lg mb-1 transition-colors ${
                collapsed ? 'justify-center' : ''
              } ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`
            }
          >
            <span className="text-lg" aria-hidden={!collapsed}>{l.icon}</span>
            {!collapsed && <span className="text-sm">{l.label}</span>}
          </NavLink>
        ))}
      </nav>
      <div className={`p-3 border-t border-gray-800 ${collapsed ? 'text-center' : ''}`}>
        {!collapsed && (
          <div className="text-xs text-gray-300 mb-2 truncate">
            {user?.name || 'User'} · {user?.role || 'staff'}
          </div>
        )}
        <button
          onClick={() => { logout(); }}
          className="w-full text-left text-xs text-gray-300 hover:text-white px-2 py-1 rounded hover:bg-gray-800 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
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
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={closeDrawer} />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 h-full bg-gray-900 text-white transition-all duration-200 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed && !drawerOpen ? 'lg:w-16' : 'lg:w-64'} w-64`}
      >
        <SidebarContent collapsed={collapsed && !drawerOpen} onNavigate={closeDrawer} />
      </aside>

      <div className={`transition-all duration-200 ${collapsed && !drawerOpen ? 'lg:pl-16' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleCollapse}
              className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Toggle navigation"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <nav className="text-sm text-gray-500 hidden sm:block" aria-label="Breadcrumb">
              {breadcrumbs.map((b, i) => (
                <span key={b} className="flex items-center gap-1">
                  {i > 0 && <span>/</span>}
                  <span className={i === breadcrumbs.length - 1 ? 'text-gray-900 font-medium' : ''}>{b}</span>
                </span>
              ))}
            </nav>
            <h1 className="text-xl font-bold text-gray-900">{title}</h1>
          </div>
          <div className="relative">
            <button
              onClick={() => setMenuOpen((m) => !m)}
              className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-haspopup="true"
              aria-expanded={menuOpen}
            >
              <span className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold" aria-hidden="true">
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:block text-sm text-gray-700">{user?.name || 'User'}</span>
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-40">
                  <NavLink to="/dashboard" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Profile</NavLink>
                  <button
                    onClick={() => { setMenuOpen(false); logout(); }}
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
