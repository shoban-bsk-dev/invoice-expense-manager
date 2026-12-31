import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { useToast } from '../components/ui/Toast';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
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

function emptyForm() {
  return { category: '', custom_category: '', description: '', amount: '', expense_date: new Date().toISOString().slice(0, 10), notes: '' };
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
  const isAdmin = user?.role === 'admin';

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey());
  const [categoryFilter, setCategoryFilter] = useState('all');
  const keepOpenRef = useRef(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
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

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormErrors({});
    keepOpenRef.current = false;
    setFormOpen(true);
  };

  const openEdit = (exp) => {
    setEditing(exp);
    setForm({
      category: exp.category || '',
      custom_category: '',
      description: exp.description || '',
      amount: exp.amount != null ? String(exp.amount) : '',
      expense_date: exp.expense_date ? exp.expense_date.slice(0, 10) : '',
      notes: '',
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateField = (field, value, currentForm) => {
    const f = currentForm || form;
    if (field === 'expense_date') return value ? '' : 'Date is required';
    if (field === 'category') return value ? '' : 'Category is required';
    if (field === 'custom_category') {
      if (f.category === 'Other' && !String(value).trim()) return 'Category is required';
      return '';
    }
    if (field === 'amount') {
      const amt = parseFloat(value);
      if (value === '' || isNaN(amt) || amt <= 0) return 'Amount must be greater than 0';
      return '';
    }
    return '';
  };

  const set = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const err = validateField(field, value, next);
      queueMicrotask(() => setFormErrors((errs) => ({ ...errs, [field]: err || undefined })));
      return next;
    });
  };

  const validate = () => {
    const errs = {};
    if (!form.expense_date) errs.expense_date = 'Date is required';
    const cat = form.category === 'Other' ? form.custom_category.trim() : form.category;
    if (!cat) errs.category = 'Category is required';
    const amt = parseFloat(form.amount);
    if (form.amount === '' || isNaN(amt) || amt <= 0) errs.amount = 'Amount must be greater than 0';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const category = form.category === 'Other' ? form.custom_category.trim() : form.category;
    const payload = {
      category,
      amount: parseFloat(form.amount),
      expense_date: form.expense_date,
      description: form.description,
    };
    try {
      if (editing) {
        await api.put(`/expenses/${editing.id}`, payload);
        toast.success('Expense updated');
        setFormOpen(false);
        refresh();
      } else {
        await api.post('/expenses', payload);
        toast.success('Expense added');
        if (keepOpenRef.current) {
          setForm(emptyForm());
          setFormErrors({});
          keepOpenRef.current = false;
        } else {
          setFormOpen(false);
        }
        refresh();
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  };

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
        <Button variant="primary" onClick={openCreate}>+ New Expense</Button>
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
                        <Button variant="secondary" size="sm" onClick={openCreate}>Add Expense</Button>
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
                          <Button variant="ghost" size="sm" onClick={() => openEdit(exp)} aria-label="Edit expense" title="Edit"><span aria-hidden="true">✏️</span></Button>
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
                    <Button variant="ghost" size="sm" onClick={() => openEdit(exp)} aria-label="Edit expense" className="flex-1">Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(exp)} aria-label="Delete expense" className="flex-1 text-red-600 hover:bg-red-50">Delete</Button>
                  </div>
                </Card>
              ))}
            </div>
          </Card>

      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Expense' : 'New Expense'}>
        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              id="expense-date"
              label="Date *"
              type="date"
              value={form.expense_date}
              onChange={set('expense_date')}
              error={formErrors.expense_date}
            />
            <div>
              <label htmlFor="expense-category" className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
              <select
                id="expense-category"
                value={form.category}
                onChange={set('category')}
                aria-required="true"
                aria-describedby={formErrors.category ? 'expense-category-error' : undefined}
                className={`w-full rounded-lg border px-3 py-2 min-h-[44px] text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${formErrors.category ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'}`}
              >
                <option value="">Select category</option>
                {categories.filter((c) => c !== 'all').map((c) => <option key={c} value={c}>{c}</option>)}
                <option value="Other">Other</option>
              </select>
              {formErrors.category && <p id="expense-category-error" className="mt-1 text-sm text-red-600">{formErrors.category}</p>}
            </div>
            {form.category === 'Other' && (
              <div className="md:col-span-2">
                <Input
                  id="expense-custom-category"
                  label="Custom Category *"
                  value={form.custom_category}
                  onChange={set('custom_category')}
                  placeholder="e.g. Professional Development"
                  error={formErrors.category}
                />
              </div>
            )}
            <div className="md:col-span-2">
              <Input
                label="Description"
                value={form.description}
                onChange={set('description')}
                placeholder="What was this for?"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="expense-amount" className="block text-sm font-medium text-gray-700 mb-1">Amount *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <input
                  id="expense-amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={set('amount')}
                  placeholder="0.00"
                  aria-required="true"
                  aria-describedby={formErrors.amount ? 'expense-amount-error' : undefined}
                  className={`block w-full rounded-lg border pl-7 pr-3 py-2 min-h-[44px] text-right tabular-nums text-gray-900 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${formErrors.amount ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'}`}
                />
              </div>
              {formErrors.amount && <p id="expense-amount-error" className="mt-1 text-sm text-red-600">{formErrors.amount}</p>}
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
              <textarea
                value={form.notes}
                onChange={set('notes')}
                rows={2}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Additional notes"
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" type="submit" loading={saving} onClick={() => { keepOpenRef.current = false; }}>
              {editing ? 'Update Expense' : 'Save Expense'}
            </Button>
            {!editing && (
              <Button variant="outline" type="submit" loading={saving} onClick={() => { keepOpenRef.current = true; }}>
                Save & Add Another
              </Button>
            )}
          </div>
        </form>
      </Modal>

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
