import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useToast } from '../components/ui/Toast';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import Input from '../components/ui/Input';
import Layout from '../components/layout/Layout';

const CATEGORIES = ['Office Supplies', 'Software', 'Travel', 'Utilities', 'Rent', 'Salaries', 'Marketing', 'Other'];

function validateField(field, value, form) {
  if (field === 'expense_date') return value ? '' : 'Date is required';
  if (field === 'category') return value ? '' : 'Category is required';
  if (field === 'custom_category') {
    if (form.category === 'Other' && !String(value).trim()) return 'Category is required';
    return '';
  }
  if (field === 'amount') {
    const amt = parseFloat(value);
    if (value === '' || isNaN(amt) || amt <= 0) return 'Amount must be greater than 0';
    return '';
  }
  return '';
}

export default function ExpenseForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    category: '',
    custom_category: '',
    description: '',
    amount: '',
    expense_date: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      const el = document.getElementById('expense-date');
      if (el) el.focus();
    }, 50);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    api.get(`/expenses/${id}`)
      .then(({ data }) => {
        if (cancelled) return;
        const e = data.expense || data;
        setForm({
          category: e.category || '',
          custom_category: '',
          description: e.description || '',
          amount: e.amount != null ? String(e.amount) : '',
          expense_date: e.expense_date ? e.expense_date.slice(0, 10) : '',
          notes: e.notes || '',
        });
      })
      .catch((err) => { console.error(err); if (!cancelled) toast.error('Failed to load expense'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, isEdit]);

  const set = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const err = validateField(field, value, next);
      queueMicrotask(() => setErrors((errs) => ({ ...errs, [field]: err || undefined })));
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
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const buildPayload = () => {
    const category = form.category === 'Other' ? form.custom_category.trim() : form.category;
    return {
      category,
      amount: parseFloat(form.amount),
      expense_date: form.expense_date,
      description: form.description,
    };
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/expenses/${id}`, buildPayload());
        toast.success('Expense updated');
        navigate('/expenses');
      } else {
        await api.post('/expenses', buildPayload());
        toast.success('Expense added');
        navigate('/expenses');
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndAddAnother = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await api.post('/expenses', buildPayload());
      toast.success('Expense added');
      setForm({
        category: '',
        custom_category: '',
        description: '',
        amount: '',
        expense_date: new Date().toISOString().slice(0, 10),
        notes: '',
      });
      setErrors({});
      const el = document.getElementById('expense-date');
      if (el) el.focus();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Layout title={isEdit ? 'Edit Expense' : 'New Expense'}>
        <div className="min-h-screen bg-gray-50 p-8">
          <div className="max-w-3xl mx-auto animate-pulse space-y-4">
            <div className="h-8 w-48 bg-gray-200 rounded" />
            <div className="h-40 bg-white rounded-xl border border-gray-200" />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={isEdit ? 'Edit Expense' : 'New Expense'}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit Expense' : 'New Expense'}</h1>
          <p className="text-sm text-gray-500">{isEdit ? `Expense #${id}` : 'Create a new expense'}</p>
        </div>
        <Link to="/expenses">
          <Button variant="secondary">← Back to Expenses</Button>
        </Link>
      </div>

      <Card className="max-w-3xl mx-auto">
        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              id="expense-date"
              label="Date *"
              type="date"
              value={form.expense_date}
              onChange={set('expense_date')}
              error={errors.expense_date}
            />
            <div>
              <label htmlFor="expense-category" className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
              <Select
                id="expense-category"
                value={form.category}
                onChange={set('category')}
                aria-required="true"
                aria-describedby={errors.category ? 'expense-category-error' : undefined}
                className={`w-full rounded-lg border min-h-[44px] text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${errors.category ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'}`}
              >
                <option value="">Select category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              {errors.category && <p id="expense-category-error" className="mt-1 text-sm text-red-600">{errors.category}</p>}
            </div>
            {form.category === 'Other' && (
              <div className="md:col-span-2">
                <Input
                  id="expense-custom-category"
                  label="Custom Category *"
                  value={form.custom_category}
                  onChange={set('custom_category')}
                  placeholder="e.g. Professional Development"
                  error={errors.category}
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
                  aria-describedby={errors.amount ? 'expense-amount-error' : undefined}
                  className={`block w-full rounded-lg border pl-7 pr-3 py-2 min-h-[44px] text-right tabular-nums text-gray-900 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${errors.amount ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'}`}
                />
              </div>
              {errors.amount && <p id="expense-amount-error" className="mt-1 text-sm text-red-600">{errors.amount}</p>}
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
              <textarea
                value={form.notes}
                onChange={set('notes')}
                rows={2}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 min-h-[44px] text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                placeholder="Additional notes"
              />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => navigate('/expenses')} disabled={saving}>Cancel</Button>
            <Button variant="primary" type="submit" loading={saving} disabled={saving}>Save Expense</Button>
            {!isEdit && (
              <Button variant="outline" type="button" loading={saving} disabled={saving} onClick={handleSaveAndAddAnother}>
                Save & Add Another
              </Button>
            )}
          </div>
        </form>
      </Card>
    </Layout>
  );
}