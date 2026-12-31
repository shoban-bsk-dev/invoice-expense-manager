import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { useToast } from '../components/ui/Toast';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Layout from '../components/layout/Layout';

const CATEGORY_COLORS = {
  'Office Supplies': 'bg-blue-500',
  Software: 'bg-green-500',
  Travel: 'bg-purple-500',
  Utilities: 'bg-yellow-500',
  Rent: 'bg-red-500',
  Salaries: 'bg-blue-500',
  Marketing: 'bg-pink-500',
  Other: 'bg-gray-500',
};

function categoryColor(name) {
  return CATEGORY_COLORS[name] || 'bg-gray-400';
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(amount || 0);
}

function monthLabel(ym) {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function SkeletonRows({ n = 5 }) {
  return (
    <>
      {Array.from({ length: n }).map((_, i) => (
        <tr key={i} className="border-b border-gray-100">
          <td className="px-4 py-3"><div className="h-4 w-24 animate-pulse bg-gray-200 rounded" /></td>
          <td className="px-4 py-3"><div className="h-4 w-28 animate-pulse bg-gray-200 rounded" /></td>
          <td className="px-4 py-3"><div className="h-4 w-40 animate-pulse bg-gray-200 rounded" /></td>
          <td className="px-4 py-3"><div className="h-4 w-20 animate-pulse bg-gray-200 rounded" /></td>
          <td className="px-4 py-3"><div className="h-4 w-20 animate-pulse bg-gray-200 rounded" /></td>
        </tr>
      ))}
    </>
  );
}

export default function ExpensePage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey());
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get('/expenses')
      .then(({ data }) => { if (!cancelled) setExpenses(data.expenses || []); })
      .catch((err) => { console.error(err); if (!cancelled) toast.error('Failed to load expenses'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

useEffect(() => {
    if (!formOpen) return;
    const t = setTimeout(() => {
      const el = document.getElementById('expense-date');
      if (el) el.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [formOpen]);

  const months = useMemo(() => {
    const set = new Set(expenses.map((e) => (e.expense_date || '').slice(0, 7)).filter(Boolean));
    set.add(currentMonthKey());
    return [...set].sort().reverse();
  }, [expenses]);

  const categories = useMemo(() => {
    const set = new Set(expenses.map((e) => e.category).filter(Boolean));
    return ['all', ...[...set].sort()];
  }, [expenses]);

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if ((e.expense_date || '').slice(0, 7) !== selectedMonth) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      return true;
    });
  }, [expenses, selectedMonth, categoryFilter]);

  const summary = useMemo(() => {
    const total = filtered.reduce((s, e) => s + Number(e.amount || 0), 0);
    return { count: filtered.length, total };
  }, [filtered]);

  const refresh = () => {
    api.get('/expenses')
      .then(({ data }) => setExpenses(data.expenses || []))
      .catch((err) => console.error(err));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/expenses/${deleteTarget.id}`);
      setExpenses((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success('Expense deleted');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete expense');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Layout title="Expenses">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-gray-500">{isAdmin ? 'All users expenses' : 'Your expenses'}</p>
        <Button variant="primary" onClick={() => navigate('/expenses/new')}>+ New Expense</Button>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-gray-700">Month</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </select>
            <label className="text-sm font-medium text-gray-700 ml-2">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {categories.map((c) => <option key={c} value={c}>{c === 'all' ? 'All Categories' : c}</option>)}
            </select>
          </div>

          <div className="mb-4 rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-sm text-blue-900">
            <strong>{monthLabel(selectedMonth)}</strong>: {summary.count} {summary.count === 1 ? 'expense' : 'expenses'} totaling <strong className="tabular-nums">{formatCurrency(summary.total)}</strong>
          </div>

          <Card>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-200 bg-gray-50">
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Description</th>
                    <th className="px-4 py-3 font-medium text-right">Amount</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && <SkeletonRows />}
                  {!loading && filtered.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-4 py-12 text-center">
                        <div className="text-gray-400 mb-2">No expenses {categoryFilter !== 'all' ? `in ${categoryFilter}` : ''} this month</div>
<Button variant="secondary" size="sm" onClick={() => navigate('/expenses/new')}>Add Expense</Button>
                      </td>
                    </tr>
                  )}
                  {!loading && filtered.map((exp) => (
                    <tr key={exp.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-700">{new Date(exp.expense_date).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2 text-gray-900">
                          <span className={`w-2 h-2 rounded-full ${categoryColor(exp.category)}`} />
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{exp.description || '—'}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-red-600">{formatCurrency(Number(exp.amount))}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="sm" onClick={() => navigate(`/expenses/${exp.id}/edit`)} aria-label="Edit expense" title="Edit"><span aria-hidden="true">✏️</span></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(exp)} aria-label="Delete expense" title="Delete" className="text-red-600 hover:bg-red-50"><span aria-hidden="true">🗑</span></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden">
              {loading && Array.from({ length: 5 }).map((_, i) => (
                <Card key={i} className="mb-3">
                  <div className="h-4 w-28 animate-pulse bg-gray-200 rounded mb-1" />
                  <div className="h-4 w-40 animate-pulse bg-gray-200 rounded mb-1" />
                  <div className="h-4 w-20 animate-pulse bg-gray-200 rounded" />
                </Card>
              ))}
              {!loading && filtered.length === 0 && (
                <div className="text-center py-8">
                  <div className="text-gray-400 mb-2">No expenses {categoryFilter !== 'all' ? `in ${categoryFilter}` : ''} this month</div>
                  <Button variant="secondary" size="sm" onClick={openCreate}>Add Expense</Button>
                </div>
              )}
              {!loading && filtered.map((exp) => (
                <Card key={exp.id} className="mb-3 border-l-4 border-red-500 p-4 bg-white">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-2 text-gray-900">
                      <span className={`w-2 h-2 rounded-full ${categoryColor(exp.category)}`} />
                      {exp.category}
                    </span>
                    <span className="text-right font-bold tabular-nums text-red-600">{formatCurrency(Number(exp.amount))}</span>
                  </div>
                  <div className="flex justify-between items-baseline mb-2">
                    <div className="text-gray-700">{exp.description || '—'}</div>
                    <p className="text-xs text-gray-500">{new Date(exp.expense_date).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/expenses/${exp.id}/edit`)} aria-label="Edit expense" className="flex-1">Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(exp)} aria-label="Delete expense" className="flex-1 text-red-600 hover:bg-red-50">Delete</Button>
                  </div>
                </Card>
              ))}
            </div>
          </Card>

      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Expense">
        <p className="text-gray-700 mb-4">
          Delete expense <strong>{deleteTarget?.category}</strong> ({deleteTarget?.description || 'no description'})?
          This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} loading={deleting}>Delete</Button>
        </div>
      </Modal>
  </Layout>
  );
}
