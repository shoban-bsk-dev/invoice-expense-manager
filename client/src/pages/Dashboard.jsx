import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';

const PERIODS = [
  { key: 'month', label: 'This Month' },
  { key: '3mo', label: 'Last 3 Months' },
  { key: 'year', label: 'This Year' },
  { key: 'all', label: 'All Time' },
];

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

function getTrend(current, previous) {
  if (previous === 0 || previous == null) return null;
  const pct = ((current - previous) / previous) * 100;
  return { value: Math.abs(pct).toFixed(1), up: current >= previous };
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function previousMonthKey(date) {
  return monthKey(new Date(date.getFullYear(), date.getMonth() - 1, 1));
}

function StatusBadge({ status, type }) {
  if (type === 'expense') {
    return <Badge variant="warning">Expense</Badge>;
  }
  const variants = { paid: 'paid', pending: 'pending', overdue: 'overdue', draft: 'draft', sent: 'sent' };
  return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
}

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

function BarChart({ data, onHover, onSelect, hovered }) {
  const max = Math.max(...data.flatMap((d) => [d.income, d.expense]), 1);
  const barWidth = data.length > 3 ? 28 : 44;
  const chartHeight = 200;
  const barHeight = (v) => Math.max((v / max) * chartHeight, 2);

  return (
    <div className="relative overflow-x-auto">
      <div className="flex items-end gap-3 min-w-[300px]">
        {data.map((d, i) => (
          <div
            key={d.key || i}
            className="flex flex-col items-center gap-1"
            onMouseEnter={() => onHover(i)}
            onMouseLeave={() => onHover(-1)}
            onClick={() => onSelect(d.key)}
            style={{ cursor: 'pointer' }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(d.key); } }}
          >
            <div className="flex items-end gap-1" style={{ height: chartHeight }}>
              <div
                className="rounded-t bg-blue-400 hover:bg-blue-500 transition-all"
                style={{ width: barWidth, height: barHeight(d.income) }}
                title={`Income: ${formatCurrency(d.income)}`}
              />
              <div
                className="rounded-t bg-red-400 hover:bg-red-500 transition-all"
                style={{ width: barWidth, height: barHeight(d.expense) }}
                title={`Expenses: ${formatCurrency(d.expense)}`}
              />
            </div>
            <span className="text-xs text-gray-600">{d.month}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 bg-blue-400 rounded" /> Income
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 bg-red-400 rounded" /> Expenses
        </span>
      </div>
      {hovered !== -1 && data[hovered] && (
        <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap">
          {data[hovered].month}: {formatCurrency(data[hovered].income)} income · {formatCurrency(data[hovered].expense)} expenses
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('month');
  const [filterMonth, setFilterMonth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [prevSummary, setPrevSummary] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [recent, setRecent] = useState([]);
  const [hovered, setHovered] = useState(-1);

  const isAdmin = user?.role === 'admin';

  const periodMonth = useMemo(() => {
    const now = new Date();
    if (period === 'month' || period === '3mo') return monthKey(now);
    if (period === 'year') return String(now.getFullYear());
    return 'all';
  }, [period]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFilterMonth(null);

    const fetchSummary = async (month) => {
      try {
        const { data } = await api.get('/dashboard/summary', { params: { month } });
        if (!cancelled) setSummary(data);
      } catch (err) {
        console.error(err);
      }
    };

    const fetchPrevSummary = async () => {
      try {
        const { data } = await api.get('/dashboard/summary', { params: { month: previousMonthKey(new Date()) } });
        if (!cancelled) setPrevSummary(data);
      } catch (err) {
        console.error(err);
      }
    };

    const fetchChart = async () => {
      try {
        const { data } = await api.get('/dashboard/chart', { params: { month: periodMonth } });
        if (!cancelled) setChartData(data.data || []);
      } catch (err) {
        console.error(err);
      }
    };

    const fetchRecent = async (month) => {
      try {
        const params = { limit: 5 };
        if (month) params.month = month;
        const { data } = await api.get('/dashboard/recent', { params });
        if (!cancelled) setRecent(data.recent || []);
      } catch (err) {
        console.error(err);
      }
    };

    Promise.all([
      fetchSummary(periodMonth),
      fetchPrevSummary(),
      fetchChart(),
      fetchRecent(null),
    ]).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [period, periodMonth]);

  useEffect(() => {
    if (!filterMonth) return;
    let cancelled = false;
    api.get('/dashboard/recent', { params: { limit: 5, month: filterMonth } })
      .then(({ data }) => { if (!cancelled) setRecent(data.recent || []); })
      .catch((err) => console.error(err));
    return () => { cancelled = true; };
  }, [filterMonth]);

  const incomeTrend = useMemo(() => (summary && prevSummary ? getTrend(summary.income, prevSummary.income) : null), [summary, prevSummary]);
  const expenseTrend = useMemo(() => (summary && prevSummary ? getTrend(summary.expense, prevSummary.expense) : null), [summary, prevSummary]);
  const profitTrend = useMemo(() => (summary && prevSummary ? getTrend(summary.profit, prevSummary.profit) : null), [summary, prevSummary]);

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <Sidebar active="dashboard" />
        <div className="flex-1 bg-gray-50">
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              {[0, 1, 2].map((i) => (
                <Card key={i}>
                  <Skeleton className="h-4 w-24 mb-4" />
                  <Skeleton className="h-8 w-32 mb-2" />
                  <Skeleton className="h-4 w-16" />
                </Card>
              ))}
            </div>
            <Card header={<Skeleton className="h-5 w-40" />}>
              <Skeleton className="h-48 w-full" />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const clearFilter = () => setFilterMonth(null);

  return (
    <div className="flex min-h-screen">
      <Sidebar active="dashboard" />
      <div className="flex-1 flex flex-col">
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-500">
              {isAdmin ? 'Overview of all users' : 'Your personal overview'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {PERIODS.map((p) => (
                <option key={p.key} value={p.key}>{p.label}</option>
              ))}
            </select>
            {isAdmin && (
              <select
                value={''}
                onChange={() => {}}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Users</option>
              </select>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <KpiCard
              label="Total Income"
              value={summary?.income ?? 0}
              format={formatCurrency}
              trend={incomeTrend}
              accent="text-green-600"
              icon="📈"
            />
            <KpiCard
              label="Total Expenses"
              value={summary?.expense ?? 0}
              format={formatCurrency}
              trend={expenseTrend}
              accent="text-red-600"
              icon="📉"
            />
            <KpiCard
              label="Profit"
              value={summary?.profit ?? 0}
              format={formatCurrency}
              trend={profitTrend}
              accent="text-blue-600"
              icon="💰"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <Card
              header={
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Income vs Expense</h2>
                  <span className="text-xs text-gray-500">Last 3 months</span>
                </div>
              }
            >
              <BarChart data={chartData} onHover={setHovered} onSelect={(key) => setFilterMonth(filterMonth === key ? null : key)} hovered={hovered} />
            </Card>

            <Card
              header={
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Recent Activity
                    {filterMonth && (
                      <span className="ml-2 text-xs font-normal text-blue-600">
                        {new Date(filterMonth + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                        <button onClick={clearFilter} className="ml-1 text-gray-400 hover:text-gray-600">(clear)</button>
                      </span>
                    )}
                  </h2>
                  <Button variant="ghost" size="sm" onClick={() => navigate('/invoices')}>
                    View All
                  </Button>
                </div>
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b border-gray-200">
                      <th className="pb-2 font-medium">Date</th>
                      <th className="pb-2 font-medium">Type</th>
                      <th className="pb-2 font-medium">Description</th>
                      <th className="pb-2 font-medium text-right">Amount</th>
                      <th className="pb-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.length === 0 && (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-gray-400">No recent activity</td>
                      </tr>
                    )}
                    {recent.map((item) => (
                      <tr key={`${item.type}-${item.id}`} className="border-b border-gray-100 last:border-0">
                        <td className="py-2 text-gray-700">{new Date(item.date).toLocaleDateString()}</td>
                        <td className="py-2">
                          <Badge variant={item.type === 'invoice' ? 'primary' : 'warning'}>
                            {item.type === 'invoice' ? 'Invoice' : 'Expense'}
                          </Badge>
                        </td>
                        <td className="py-2 text-gray-700">{item.description}</td>
                        <td className={`py-2 text-right font-medium tabular-nums ${item.amountColor}`}>
                          {item.amountPrefix}{formatCurrency(Math.abs(item.amount))}
                        </td>
                        <td className="py-2">
                          <StatusBadge status={item.status} type={item.type} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}

function KpiCard({ label, value, format, trend, accent, icon }) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className={`text-2xl font-bold mt-1 tabular-nums ${accent}`}>{format(value)}</p>
        </div>
        <span className="text-2xl">{icon}</span>
      </div>
      {trend && (
        <p className={`text-sm mt-2 ${trend.up ? 'text-green-600' : 'text-red-600'}`}>
          {trend.up ? '↑' : '↓'} {trend.value}% vs last month
        </p>
      )}
    </Card>
  );
}

function Sidebar({ active }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = [
    { key: 'dashboard', label: 'Dashboard', icon: '📊', to: '/dashboard' },
    { key: 'invoices', label: 'Invoices', icon: '🧾', to: '/invoices' },
    { key: 'expenses', label: 'Expenses', icon: '💳', to: '/expenses' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col">
      <div className="p-6">
        <h1 className="text-xl font-bold">Invoice & Expense Manager</h1>
      </div>
      <nav className="flex-1 px-4">
        {links.map((link) => (
          <Link
            key={link.key}
            to={link.to}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition-colors ${
              active === link.key ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <span>{link.icon}</span>
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="p-4">
        <div className="text-sm text-gray-300 mb-2">
          {user?.name || 'User'} · {user?.role || 'staff'}
        </div>
        <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full">
          Logout
        </Button>
      </div>
    </aside>
  );
}
