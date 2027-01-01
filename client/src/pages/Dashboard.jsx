import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import Select from '../components/ui/Select';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Layout from '../components/layout/Layout';

const PERIODS = [
  { key: 'month', label: 'This Month' },
  { key: '3mo', label: 'Last 3 Months' },
  { key: 'year', label: 'This Year' },
  { key: 'all', label: 'All Time' },
];

const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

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

function EmptyState({ title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3" aria-hidden="true">
        <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 008.586 13H4" />
        </svg>
      </div>
      <p className="text-sm font-medium text-gray-900">{title}</p>
      {message && <p className="text-sm text-gray-500 mt-1 max-w-sm">{message}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

function BarChart({ data, onHover, onSelect, hovered }) {
  const max = Math.max(...data.flatMap((d) => [d.income, d.expense]), 1);
  const barWidth = data.length > 6 ? 18 : data.length > 3 ? 28 : 44;
  const chartHeight = 200;
  const barHeight = (v) => Math.max((v / max) * chartHeight, 2);

  return (
    <div className="relative overflow-x-auto">
      <div className="flex items-end gap-2 min-w-[280px]">
        {data.map((d, i) => (
          <div
            key={d.key || i}
            className="flex flex-col items-center gap-1 cursor-pointer"
            onMouseEnter={() => onHover(i)}
            onMouseLeave={() => onHover(-1)}
            onClick={() => onSelect(d.key)}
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
          {data[hovered].month}: {formatCurrency(data[hovered].income)} income &#183; {formatCurrency(data[hovered].expense)} expenses
        </div>
      )}
    </div>
  );
}

function DonutChart({ data }) {
  const total = data.reduce((s, d) => s + d.total, 0);
  if (!total) {
    return <EmptyState title="No expenses yet" message="Add an expense to see the category breakdown." />;
  }
  const r = 52;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const slices = data.map((d, i) => {
    const len = (d.total / total) * circumference;
    const slice = {
      ...d,
      dash: `${len} ${circumference - len}`,
      offset: -offset,
      color: COLORS[i % COLORS.length],
    };
    offset += len;
    return slice;
  });

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <svg viewBox="0 0 120 120" className="w-36 h-36 shrink-0" role="img" aria-label="Expenses by category">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E5E7EB" strokeWidth="18" />
        {slices.map((s, i) => (
          <circle
            key={i}
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={s.color}
            strokeWidth="18"
            strokeDasharray={s.dash}
            strokeDashoffset={s.offset}
            transform="rotate(-90 60 60)"
          >
            <title>{`${s.category}: ${formatCurrency(s.total)}`}</title>
          </circle>
        ))}
        <text x="60" y="58" textAnchor="middle" className="fill-gray-900 text-xs font-bold">{formatCurrency(total)}</text>
        <text x="60" y="74" textAnchor="middle" className="fill-gray-500 text-[10px]">Total</text>
      </svg>
      <ul className="flex-1 space-y-1 min-w-0 w-full">
        {data.slice(0, 6).map((s, i) => (
          <li key={s.category} className="flex items-center gap-2 text-sm">
            <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} aria-hidden="true" />
            <span className="flex-1 truncate text-gray-700">{s.category}</span>
            <span className="tabular-nums text-gray-900 font-medium">{formatCurrency(s.total)}</span>
          </li>
        ))}
        {data.length > 6 && <li className="text-xs text-gray-500">+{data.length - 6} more</li>}
      </ul>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('month');
  const [filterMonth, setFilterMonth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [summary, setSummary] = useState(null);
  const [prevSummary, setPrevSummary] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recent, setRecent] = useState([]);
  const [hovered, setHovered] = useState(-1);
  const [sort, setSort] = useState({ key: 'date', dir: 'desc' });

  const isAdmin = user?.role === 'admin';

  const periodMonth = useMemo(() => {
    const now = new Date();
    if (period === 'month' || period === '3mo') return monthKey(now);
    if (period === 'year') return String(now.getFullYear());
    return 'all';
  }, [period]);

  const loadData = () => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setFilterMonth(null);

    const fetchSummary = async (month) => {
      const { data } = await api.get('/dashboard/summary', { params: { month } });
      if (!cancelled) setSummary(data);
    };

    const fetchPrevSummary = async () => {
      const { data } = await api.get('/dashboard/summary', { params: { month: previousMonthKey(new Date()) } });
      if (!cancelled) setPrevSummary(data);
    };

    const fetchChart = async () => {
      const { data } = await api.get('/dashboard/chart', { params: { month: periodMonth } });
      if (!cancelled) setChartData(data.data || []);
    };

    const fetchCategories = async () => {
      const { data } = await api.get('/dashboard/categories', { params: { month: periodMonth } });
      if (!cancelled) setCategories(data.categories || []);
    };

    const fetchRecent = async (month) => {
      const params = { limit: 5 };
      if (month) params.month = month;
      const { data } = await api.get('/dashboard/recent', { params });
      if (!cancelled) setRecent(data.recent || []);
    };

    Promise.all([
      fetchSummary(periodMonth),
      fetchPrevSummary(),
      fetchChart(),
      fetchCategories(),
      fetchRecent(null),
    ]).catch((err) => {
      if (!cancelled) setError(err?.response?.data?.error || 'Failed to load dashboard data.');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  };

  useEffect(() => {
    loadData();
    return () => {};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, periodMonth, refresh]);

  useEffect(() => {
    if (!filterMonth) return;
    let cancelled = false;
    api.get('/dashboard/recent', { params: { limit: 5, month: filterMonth } })
      .then(({ data }) => { if (!cancelled) setRecent(data.recent || []); })
      .catch((err) => { if (!cancelled) setError(err?.response?.data?.error || 'Failed to load recent activity.'); });
    return () => { cancelled = true; };
  }, [filterMonth]);

  const incomeTrend = useMemo(() => (summary && prevSummary ? getTrend(summary.income, prevSummary.income) : null), [summary, prevSummary]);
  const expenseTrend = useMemo(() => (summary && prevSummary ? getTrend(summary.expense, prevSummary.expense) : null), [summary, prevSummary]);
  const profitTrend = useMemo(() => (summary && prevSummary ? getTrend(summary.profit, prevSummary.profit) : null), [summary, prevSummary]);

  const margin = useMemo(() => {
    if (!summary || !summary.income) return 0;
    return (summary.profit / summary.income) * 100;
  }, [summary]);

  const prevMargin = useMemo(() => {
    if (!prevSummary || !prevSummary.income) return 0;
    return (prevSummary.profit / prevSummary.income) * 100;
  }, [prevSummary]);

  const marginTrend = useMemo(() => {
    if (!summary || !prevSummary) return null;
    const diff = margin - prevMargin;
    return { value: Math.abs(diff).toFixed(1), up: diff >= 0 };
  }, [margin, prevSummary, summary]);

  const sortedRecent = useMemo(() => {
    const dir = sort.dir === 'asc' ? 1 : -1;
    const k = sort.key;
    return [...recent].sort((a, b) => {
      let va = a[k];
      let vb = b[k];
      if (k === 'amount') {
        va = Math.abs(va || 0);
        vb = Math.abs(vb || 0);
      } else if (k === 'date') {
        va = new Date(va).getTime();
        vb = new Date(vb).getTime();
      } else if (k === 'status' || k === 'type') {
        va = String(va || '').toLowerCase();
        vb = String(vb || '').toLowerCase();
      } else {
        va = String(va || '').toLowerCase();
        vb = String(vb || '').toLowerCase();
      }
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return 0;
    });
  }, [recent, sort]);

  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));
  };

  const SortHeader = ({ label, k, className = '' }) => (
    <th className={`${className} whitespace-nowrap`}>
      <button
        onClick={() => toggleSort(k)}
        className="inline-flex items-center gap-1 font-medium text-gray-500 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
        aria-label={`Sort by ${label}`}
      >
        {label}
        <span aria-hidden="true" className="text-[10px]">{sort.key === k ? (sort.dir === 'asc' ? '\u25B2' : '\u25BC') : '\u2195'}</span>
      </button>
    </th>
  );

  const clearFilter = () => setFilterMonth(null);

  const chartLabel = period === 'all' ? 'Last 12 months' : 'Last 3 months';

  if (loading) {
    return (
      <Layout title="Dashboard">
        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {[0, 1, 2, 3].map((i) => (
              <Card key={i}>
                <Skeleton className="h-4 w-24 mb-4" />
                <Skeleton className="h-8 w-32 mb-2" />
                <Skeleton className="h-4 w-16" />
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            <div className="lg:col-span-7"><Card header={<Skeleton className="h-5 w-40" />}><Skeleton className="h-48 w-full" /></Card></div>
            <div className="lg:col-span-5"><Card header={<Skeleton className="h-5 w-40" />}><Skeleton className="h-48 w-full" /></Card></div>
          </div>
          <Card header={<Skeleton className="h-5 w-40" />}><Skeleton className="h-40 w-full" /></Card>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="Dashboard">
        <div className="p-6">
          <Card>
            <EmptyState
              title="Couldn't load the dashboard"
              message={error}
              action={<Button onClick={loadData}>Try again</Button>}
            />
          </Card>
        </div>
      </Layout>
    );
  }

  const isEmpty = !summary || (summary.income === 0 && summary.expense === 0 && !chartData.length && !categories.length && !recent.length);

  return (
    <Layout title="Dashboard">
      {isEmpty && (
        <div className="mb-6">
          <Card>
            <EmptyState
              title="No data yet"
              message="Once you add invoices or expenses, your revenue and expense overview will appear here."
              action={<Button onClick={() => navigate('/expenses/new')}>Add an expense</Button>}
            />
          </Card>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <p className="text-sm text-gray-500">{isAdmin ? 'Overview of all users' : 'Your personal overview'}</p>
        </div>
        <div className="flex items-center gap-3">
          <Select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Period"
          >
            {PERIODS.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </Select>
          {isAdmin && (
            <Select
              value="all"
              className="border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Users"
            >
              <option value="all">All Users</option>
            </Select>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <KpiCard
          label="Total Income"
          value={summary?.income ?? 0}
          format={formatCurrency}
          trend={incomeTrend}
          accent="text-green-600"
          icon="&#128200;"
        />
        <KpiCard
          label="Total Expenses"
          value={summary?.expense ?? 0}
          format={formatCurrency}
          trend={expenseTrend}
          accent="text-red-600"
          icon="&#128202;"
        />
        <KpiCard
          label="Profit"
          value={summary?.profit ?? 0}
          format={formatCurrency}
          trend={profitTrend}
          accent="text-blue-600"
          icon="&#128181;"
        />
        <KpiCard
          label="Profit Margin"
          value={margin}
          format={(v) => `${v.toFixed(1)}%`}
          trend={marginTrend}
          trendSuffix="pp"
          accent="text-purple-600"
          icon="&#127974;"
          hint={`of ${formatCurrency(summary?.income ?? 0)} revenue`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7">
          <Card
            header={
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Income vs Expense</h2>
                <span className="text-xs text-gray-500">{chartLabel}</span>
              </div>
            }
          >
            {chartData.length === 0 ? (
              <EmptyState title="No chart data" message="No activity for this period." />
            ) : (
              <BarChart data={chartData} onHover={setHovered} onSelect={(key) => setFilterMonth(filterMonth === key ? null : key)} hovered={hovered} />
            )}
          </Card>
        </div>
        <div className="lg:col-span-5">
          <Card
            header={
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Expenses by Category</h2>
                <span className="text-xs text-gray-500">{chartLabel}</span>
              </div>
            }
          >
            {categories.length === 0 ? (
              <EmptyState title="No expenses yet" message="Add an expense to see the category breakdown." />
            ) : (
              <DonutChart data={categories} />
            )}
          </Card>
        </div>
      </div>

      <Card
        header={
          <div className="flex flex-wrap items-center justify-between gap-2">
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
        {recent.length === 0 ? (
          <EmptyState title="No recent activity" message="Nothing in this period yet." />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-200">
                    <SortHeader label="Date" k="date" />
                    <SortHeader label="Type" k="type" />
                    <SortHeader label="Description" k="description" />
                    <SortHeader label="Amount" k="amount" className="text-right" />
                    <SortHeader label="Status" k="status" />
                  </tr>
                </thead>
                <tbody>
                  {sortedRecent.map((item) => (
                    <tr key={`${item.type}-${item.id}`} className="border-b border-gray-100 last:border-0">
                      <td className="py-2 text-gray-700 whitespace-nowrap">{new Date(item.date).toLocaleDateString()}</td>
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
            <div className="md:hidden">
              {sortedRecent.map((item) => (
                <Card key={`${item.type}-${item.id}`} className="mb-3 border-l-4 border-blue-500 p-3 bg-white">
                  <div className="flex items-center justify-between mb-1">
                    <Badge variant={item.type === 'invoice' ? 'primary' : 'warning'}>
                      {item.type === 'invoice' ? 'Invoice' : 'Expense'}
                    </Badge>
                    <StatusBadge status={item.status} type={item.type} />
                  </div>
                  <div className="text-gray-700 mb-1">{item.description}</div>
                  <div className="flex justify-between items-baseline text-sm">
                    <span className="text-gray-500">{new Date(item.date).toLocaleDateString()}</span>
                    <span className={`font-medium tabular-nums ${item.amountColor}`}>
                      {item.amountPrefix}{formatCurrency(Math.abs(item.amount))}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </Card>
    </Layout>
  );
}

function KpiCard({ label, value, format, trend, accent, icon, hint, trendSuffix = '%' }) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className={`text-2xl font-bold mt-1 tabular-nums ${accent}`}>{format(value)}</p>
        </div>
        <span className="text-2xl" aria-hidden="true">{icon}</span>
      </div>
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
      {trend && (
        <p className={`text-sm mt-2 ${trend.up ? 'text-green-600' : 'text-red-600'}`}>
          {trend.up ? '\u2191' : '\u2193'} {trend.value}{trendSuffix} vs last month
        </p>
      )}
    </Card>
  );
}