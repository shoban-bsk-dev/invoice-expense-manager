import { useState, useEffect, useMemo } from 'react';
import { api } from '../api';
import Select from '../components/ui/Select';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Layout from '../components/layout/Layout';
import { BarChart, DonutChart, formatCurrency } from '../components/charts';

const PERIODS = [
  { key: 'month', label: 'This Month' },
  { key: '3mo', label: 'Last 3 Months' },
  { key: 'year', label: 'This Year' },
  { key: 'all', label: 'All Time' },
];

const STATUS_META = {
  paid: { label: 'Paid', bar: 'bg-green-500', badge: 'paid' },
  pending: { label: 'Pending', bar: 'bg-amber-500', badge: 'pending' },
  overdue: { label: 'Overdue', bar: 'bg-red-500', badge: 'overdue' },
  draft: { label: 'Draft', bar: 'bg-gray-400', badge: 'draft' },
  sent: { label: 'Sent', bar: 'bg-blue-500', badge: 'sent' },
};

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function previousMonthKey(date) {
  return monthKey(new Date(date.getFullYear(), date.getMonth() - 1, 1));
}

function StatusBadge({ status, type }) {
  if (type === 'expense') return <Badge variant="warning">Expense</Badge>;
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

function KpiCard({ label, value, format, accent, icon, hint }) {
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
    </Card>
  );
}

export default function Reports() {
  const [period, setPeriod] = useState('month');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [summary, setSummary] = useState(null);
  const [prevSummary, setPrevSummary] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [recent, setRecent] = useState([]);
  const [hovered, setHovered] = useState(-1);

  const periodMonth = useMemo(() => {
    const now = new Date();
    if (period === 'month' || period === '3mo') return monthKey(now);
    if (period === 'year') return String(now.getFullYear());
    return 'all';
  }, [period]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const get = (url, params) => api.get(url, { params }).then(({ data }) => data);

    Promise.all([
      get('/dashboard/summary', { month: periodMonth }),
      get('/dashboard/summary', { month: previousMonthKey(new Date()) }),
      get('/dashboard/chart', { month: periodMonth }),
      get('/dashboard/categories', { month: periodMonth }),
      get('/dashboard/invoices-by-status', { month: periodMonth }),
      get('/dashboard/recent', { limit: 8, month: periodMonth }),
    ])
      .then(([summary, prevSummary, chart, categories, statuses, recent]) => {
        if (cancelled) return;
        setSummary(summary);
        setPrevSummary(prevSummary);
        setChartData(chart.data || []);
        setCategories(categories.categories || []);
        setStatuses(statuses.statuses || []);
        setRecent(recent.recent || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.response?.data?.error || 'Failed to load reports.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [period, periodMonth, refresh]);

  const margin = useMemo(() => (summary && summary.income ? (summary.profit / summary.income) * 100 : 0), [summary]);
  const prevMargin = useMemo(() => (prevSummary && prevSummary.income ? (prevSummary.profit / prevSummary.income) * 100 : 0), [prevSummary]);
  const marginDiff = summary && prevSummary ? margin - prevMargin : null;

  const statusTotal = useMemo(() => statuses.reduce((s, x) => s + x.total, 0), [statuses]);
  const statusCount = useMemo(() => statuses.reduce((s, x) => s + x.count, 0), [statuses]);
  const maxStatusTotal = useMemo(() => Math.max(...statuses.map((s) => s.total), 1), [statuses]);

  const isEmpty = !summary || (summary.income === 0 && summary.expense === 0 && !chartData.length && !statuses.length && !categories.length);

  if (loading) {
    return (
      <Layout title="Reports">
        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {[0, 1, 2, 3].map((i) => (
              <Card key={i}>
                <Skeleton className="h-4 w-24 mb-4" />
                <Skeleton className="h-8 w-32 mb-2" />
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            <div className="lg:col-span-7"><Card header={<Skeleton className="h-5 w-40" />}><Skeleton className="h-48 w-full" /></Card></div>
            <div className="lg:col-span-5"><Card header={<Skeleton className="h-5 w-40" />}><Skeleton className="h-48 w-full" /></Card></div>
          </div>
          <Card header={<Skeleton className="h-5 w-48" />}><Skeleton className="h-40 w-full" /></Card>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="Reports">
        <div className="p-6">
          <Card>
            <EmptyState title="Couldn't load reports" message={error} action={<Button onClick={() => setRefresh((r) => r + 1)}>Try again</Button>} />
          </Card>
        </div>
      </Layout>
    );
  }

  const chartLabel = period === 'all' ? 'Last 12 months' : period === 'year' ? 'This year' : 'Last 3 months';

  return (
    <Layout title="Reports">
      {isEmpty && (
        <div className="mb-6">
          <Card>
            <EmptyState
              title="No data to report"
              message="Add invoices or expenses to generate reports."
              action={<Button onClick={() => (window.location.href = '/invoices/new')}>Add an invoice</Button>}
            />
          </Card>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <p className="text-sm text-gray-500">Financial overview and breakdowns for the selected period.</p>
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
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <KpiCard label="Income" value={summary?.income ?? 0} format={formatCurrency} accent="text-green-600" icon="&#128200;" />
        <KpiCard label="Expenses" value={summary?.expense ?? 0} format={formatCurrency} accent="text-red-600" icon="&#128202;" />
        <KpiCard label="Profit" value={summary?.profit ?? 0} format={formatCurrency} accent="text-blue-600" icon="&#128181;" />
        <KpiCard
          label="Profit Margin"
          value={margin}
          format={(v) => `${v.toFixed(1)}%`}
          accent="text-purple-600"
          icon="&#127974;"
          hint={marginDiff !== null ? `${marginDiff >= 0 ? '+' : ''}${marginDiff.toFixed(1)} pp vs last month` : undefined}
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
              <BarChart data={chartData} onHover={setHovered} onSelect={() => {}} hovered={hovered} />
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7">
          <Card
            header={
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Invoice Status Breakdown</h2>
                <span className="text-xs text-gray-500">{statusCount} invoice{statusCount === 1 ? '' : 's'}</span>
              </div>
            }
          >
            {statuses.length === 0 ? (
              <EmptyState title="No invoices in this period" message="Invoices will appear here once issued." />
            ) : (
              <ul className="space-y-3">
                {statuses.map((s) => {
                  const meta = STATUS_META[s.status] || { label: s.status, bar: 'bg-gray-400', badge: 'default' };
                  const pct = statusTotal ? (s.total / statusTotal) * 100 : 0;
                  return (
                    <li key={s.status}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="flex items-center gap-2 text-gray-700">
                          <Badge variant={meta.badge}>{meta.label}</Badge>
                          <span className="text-xs text-gray-500">{s.count} invoice{s.count === 1 ? '' : 's'}</span>
                        </span>
                        <span className="tabular-nums font-medium text-gray-900">{formatCurrency(s.total)}</span>
                      </div>
                      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full ${meta.bar} rounded-full`} style={{ width: `${Math.max(pct, 2)}%` }} />
                      </div>
                    </li>
                  );
                })}
                <li className="flex items-center justify-between border-t border-gray-100 pt-2 text-sm">
                  <span className="text-gray-500">Total</span>
                  <span className="tabular-nums font-semibold text-gray-900">{formatCurrency(statusTotal)}</span>
                </li>
              </ul>
            )}
          </Card>
        </div>
        <div className="lg:col-span-5">
          <Card
            header={
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Summary</h2>
              </div>
            }
          >
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Total income</dt>
                <dd className="tabular-nums font-medium text-gray-900">{formatCurrency(summary?.income ?? 0)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Total expenses</dt>
                <dd className="tabular-nums font-medium text-gray-900">{formatCurrency(summary?.expense ?? 0)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Profit</dt>
                <dd className={`tabular-nums font-medium ${(summary?.profit ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(summary?.profit ?? 0)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Profit margin</dt>
                <dd className="tabular-nums font-medium text-gray-900">{margin.toFixed(1)}%</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Invoices in period</dt>
                <dd className="tabular-nums font-medium text-gray-900">{statusCount}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Invoice value</dt>
                <dd className="tabular-nums font-medium text-gray-900">{formatCurrency(statusTotal)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <Card
        header={
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
            <span className="text-xs text-gray-500">{chartLabel}</span>
          </div>
        }
      >
        {recent.length === 0 ? (
          <EmptyState title="No recent activity" message="Nothing in this period yet." />
        ) : (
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
                {recent.map((item) => (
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
        )}
      </Card>
    </Layout>
  );
}