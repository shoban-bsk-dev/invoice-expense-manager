import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useToast } from '../components/ui/Toast';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Layout from '../components/layout/Layout';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(amount || 0);
}

function StatusBadge({ status }) {
  const variants = { paid: 'paid', pending: 'pending', overdue: 'overdue', draft: 'draft', sent: 'sent' };
  return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
}

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.get(`/invoices/${id}`)
      .then(({ data }) => { if (!cancelled) setInvoice(data.invoice); })
      .catch((err) => { console.error(err); if (!cancelled) toast.error('Failed to load invoice'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  const handlePdf = async () => {
    try {
      const res = await api.get(`/invoices/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('PDF downloaded');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate PDF');
    }
  };

  const handleMarkPaid = async () => {
    setMarking(true);
    try {
      await api.put(`/invoices/${id}`, { status: 'paid' });
      setInvoice((prev) => ({ ...prev, status: 'paid' }));
      toast.success('Invoice marked as paid');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update status');
    } finally {
      setMarking(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Invoice">
        <div className="max-w-3xl mx-auto animate-pulse space-y-4">
          <div className="h-8 w-40 bg-gray-200 rounded" />
          <div className="h-96 bg-white rounded-xl border border-gray-200" />
        </div>
      </Layout>
    );
  }

  if (!invoice) {
    return (
      <Layout title="Invoice">
        <div className="max-w-3xl mx-auto text-center py-12">
          <p className="text-gray-500 mb-4">Invoice not found.</p>
          <Link to="/invoices"><Button variant="secondary">← Back to Invoices</Button></Link>
        </div>
      </Layout>
    );
  }

  const total = Number(invoice.amount) + Number(invoice.tax || 0);

  return (
    <Layout title={`Invoice #${invoice.id}`}>
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
          <Link to="/invoices"><Button variant="secondary">← Back to Invoices</Button></Link>
          <div className="flex gap-2">
            <Button variant="primary" onClick={handlePdf}>Download PDF</Button>
            <Link to={`/invoices/${id}/edit`}><Button variant="secondary">Edit</Button></Link>
            {invoice.status !== 'paid' && (
              <Button variant="secondary" onClick={handleMarkPaid} loading={marking}>Mark as Paid</Button>
            )}
          </div>
        </div>

        <Card>
          <div className="flex items-start justify-between border-b border-gray-200 pb-6">
            <div>
              <p className="text-3xl font-bold text-gray-900">INVOICE</p>
              <p className="text-sm text-gray-500 mt-1 invoice-id">#{invoice.id}</p>
            </div>
            <div className="text-right">
              <StatusBadge status={invoice.status} />
              <p className="text-sm text-gray-500 mt-1">Due: {new Date(invoice.due_date).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="py-6 grid grid-cols-2 gap-6">
            <div>
              <p className="text-xs text-gray-500 uppercase">Client</p>
              <p className="text-lg font-medium text-gray-900 mt-1">{invoice.client_name}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase">Amount</p>
              <p className="text-2xl font-bold tabular-nums text-gray-900 mt-1">{formatCurrency(Number(invoice.amount))}</p>
            </div>
          </div>

          {invoice.line_items && invoice.line_items.length > 0 && (
            <div className="py-6">
              <p className="text-sm font-semibold text-gray-700 mb-2">Line Items</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Description</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Qty</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Rate</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {invoice.line_items.map((item) => (
                      <tr key={item.id} className="text-gray-700">
                        <td className="px-4 py-3">{item.description}</td>
                        <td className="px-4 py-3">{Number(item.quantity).toLocaleString()}</td>
                        <td className="px-4 py-3">{formatCurrency(Number(item.rate))}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(Number(item.amount))}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-gray-200 font-bold">
                    <tr>
                      <td colSpan="3" className="px-4 py-3 text-right">Line Items Total</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(invoice.line_items.reduce((s, i) => s + Number(i.amount || 0), 0))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          <div className="py-4 border-t border-gray-200 flex justify-between text-sm">
            <span className="text-gray-500">Tax</span>
            <span className="tabular-nums text-gray-900">{formatCurrency(Number(invoice.tax || 0))}</span>
          </div>
          <div className="pb-6 flex justify-between text-base font-bold">
            <span className="text-gray-900">Total</span>
            <span className="tabular-nums text-blue-600">{formatCurrency(total)}</span>
          </div>
        </Card>

        <p className="text-center text-xs text-gray-400 mt-6">Generated by Invoice & Expense Manager</p>
        </div>
      </Layout>
  );
}
