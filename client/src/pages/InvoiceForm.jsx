import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useToast } from '../components/ui/Toast';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(amount || 0);
}

export default function InvoiceForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    client_name: '',
    amount: '',
    tax: '',
    due_date: '',
    status: 'pending',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    api.get(`/invoices/${id}`)
      .then(({ data }) => {
        if (cancelled) return;
        const inv = data.invoice;
        setForm({
          client_name: inv.client_name || '',
          amount: inv.amount != null ? String(inv.amount) : '',
          tax: inv.tax != null ? String(inv.tax) : '',
          due_date: inv.due_date ? inv.due_date.slice(0, 10) : '',
          status: inv.status || 'pending',
        });
      })
      .catch((err) => { console.error(err); if (!cancelled) toast.error('Failed to load invoice'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, isEdit]);

  const set = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (!form.client_name.trim()) errs.client_name = 'Client name is required';
    const amt = parseFloat(form.amount);
    if (form.amount === '' || isNaN(amt) || amt <= 0) errs.amount = 'Amount must be greater than 0';
    if (!form.due_date) errs.due_date = 'Due date is required';
    else if (isNaN(new Date(form.due_date).getTime())) errs.due_date = 'Due date is invalid';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        client_name: form.client_name.trim(),
        amount: parseFloat(form.amount),
        tax: form.tax === '' ? 0 : parseFloat(form.tax),
        due_date: form.due_date,
        status: form.status,
      };
      if (isEdit) {
        await api.put(`/invoices/${id}`, payload);
        toast.success('Invoice updated');
        navigate(`/invoices/${id}`);
      } else {
        const { data } = await api.post('/invoices', payload);
        toast.success('Invoice created');
        navigate(`/invoices/${data.invoice.id}`);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-3xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-48 bg-gray-200 rounded" />
            <div className="h-40 bg-white rounded-xl border border-gray-200" />
          </div>
        </div>
      </div>
    );
  }

  const subtotal = parseFloat(form.amount) || 0;
  const taxAmt = parseFloat(form.tax) || 0;
  const total = subtotal + taxAmt;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit Invoice' : 'New Invoice'}</h1>
          <p className="text-sm text-gray-500">{isEdit ? `Invoice #${id}` : 'Create a new invoice'}</p>
        </div>
        <Link to="/invoices">
          <Button variant="secondary">← Back to Invoices</Button>
        </Link>
      </header>

      <main className="max-w-3xl mx-auto p-6">
        <form onSubmit={handleSubmit} noValidate>
          <Card>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Input
                  label="Client Name *"
                  value={form.client_name}
                  onChange={set('client_name')}
                  error={errors.client_name}
                  placeholder="e.g. Acme Corp"
                />
              </div>
              <Input
                label="Amount *"
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={set('amount')}
                error={errors.amount}
                placeholder="0.00"
              />
              <Input
                label="Tax"
                type="number"
                min="0"
                step="0.01"
                value={form.tax}
                onChange={set('tax')}
                placeholder="0.00"
              />
              <Input
                label="Due Date *"
                type="date"
                value={form.due_date}
                onChange={set('due_date')}
                error={errors.due_date}
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={set('status')}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Subtotal</p>
                <p className="text-lg font-bold tabular-nums text-gray-900">{formatCurrency(subtotal)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Tax</p>
                <p className="text-lg font-bold tabular-nums text-gray-900">{formatCurrency(taxAmt)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Total</p>
                <p className="text-xl font-bold tabular-nums text-indigo-600">{formatCurrency(total)}</p>
              </div>
            </div>
          </Card>

          <div className="mt-6 flex justify-end gap-2">
            <Link to={isEdit ? `/invoices/${id}` : '/invoices'}>
              <Button variant="secondary">Cancel</Button>
            </Link>
            <Button variant="primary" type="submit" loading={saving}>
              {isEdit ? 'Update Invoice' : 'Create Invoice'}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
