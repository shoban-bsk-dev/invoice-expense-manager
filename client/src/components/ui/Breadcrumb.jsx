import { Link } from 'react-router-dom';

export function buildBreadcrumbs(pathname, params = {}) {
  const seg = pathname.split('/').filter(Boolean);
  const items = [{ label: 'Home', to: '/' }];
  if (seg.length === 0) return items;

  if (seg[0] === 'dashboard') {
    items.push({ label: 'Dashboard' });
    return items;
  }
  if (seg[0] === 'invoices') {
    items.push({ label: 'Invoices', to: '/invoices' });
    if (seg[1] === 'new') { items.push({ label: 'New Invoice' }); return items; }
    if (seg[1] && !Number.isNaN(Number(seg[1]))) {
      items.push({ label: seg[2] === 'edit' ? 'Edit Invoice' : `Invoice #${seg[1]}` });
      return items;
    }
    items.push({ label: 'Invoice' });
    return items;
  }
  if (seg[0] === 'expenses') {
    items.push({ label: 'Expenses', to: '/expenses' });
    if (seg[1] === 'new') { items.push({ label: 'New Expense' }); return items; }
    if (seg[1] && !Number.isNaN(Number(seg[1]))) {
      items.push({ label: seg[2] === 'edit' ? 'Edit Expense' : 'Expense' });
      return items;
    }
    items.push({ label: 'Expense' });
    return items;
  }
  if (seg[0] === 'reports') { items.push({ label: 'Reports' }); return items; }
  if (seg[0] === 'settings') { items.push({ label: 'Settings' }); return items; }
  if (seg[0] === 'users') { items.push({ label: 'Users' }); return items; }
  if (seg[0] === 'profile') { items.push({ label: 'Profile' }); return items; }

  seg.forEach((s, i) => {
    const label = s === 'new' ? 'New' : s === 'edit' ? 'Edit' : s.charAt(0).toUpperCase() + s.slice(1);
    const isLast = i === seg.length - 1;
    items.push({ label, to: isLast ? undefined : '/' + seg.slice(0, i + 1).join('/') });
  });
  return items;
}

export default function Breadcrumb({ items }) {
  if (!items || items.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1 text-sm text-gray-500 min-w-0">
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        return (
          <span key={`${item.label}-${i}`} className="flex items-center gap-1 min-w-0">
            {i > 0 && (
              <svg className="w-3.5 h-3.5 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            )}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-gray-900 transition-colors truncate">{item.label}</Link>
            ) : (
              <span aria-current={isLast ? 'page' : undefined} className={`${isLast ? 'text-gray-900 font-medium' : ''} truncate max-w-[60vw]`}>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}