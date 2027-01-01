import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { useToast } from '../components/ui/Toast';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Layout from '../components/layout/Layout';

const STATUSES = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
];

const PAGE_SIZE = 10;

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(amount || 0);
}

function StatusBadge({ status }) {
  const variants = { paid: 'paid', pending: 'pending', overdue: 'overdue', draft: 'draft', sent: 'sent' };
  return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
}

function SkeletonRow() {
  return (
    <tr className="border-b border-gray-100">
      <td className="px-4 py-3"><div className="h-4 w-16 animate-pulse bg-gray-200 rounded" /></td>
      <td className="px-4 py-3"><div className="h-4 w-32 animate-pulse bg-gray-200 rounded" /></td>
      <td className="px-4 py-3"><div className="h-4 w-24 animate-pulse bg-gray-200 rounded" /></td>
      <td className="px-4 py-3"><div className="h-4 w-20 animate-pulse bg-gray-200 rounded" /></td>
      <td className="px-4 py-3"><div className="h-5 w-20 animate-pulse bg-gray-200 rounded-full" /></td>
      <td className="px-4 py-3"><div className="h-4 w-24 animate-pulse bg-gray-200 rounded" /></td>
    </tr>
  );
}

export default function InvoiceList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';
  const [searchParams] = useSearchParams();
  const qParam = searchParams.get('q') || '';

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(qParam);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get('/invoices')
      .then(({ data }) => { if (!cancelled) setInvoices(data.invoices || []); })
      .catch((err) => { console.error(err); if (!cancelled) toast.error('Failed to load invoices'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(id);
  }, [search]);

  const filtered = useMemo(() => {
    let rows = invoices;
    if (statusFilter !== 'all') rows = rows.filter((i) => i.status === statusFilter);
    if (dateFrom) rows = rows.filter((i) => new Date(i.due_date) >= new Date(dateFrom));
    if (dateTo) rows = rows.filter((i) => new Date(i.due_date) <= new Date(dateTo));
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.trim().toLowerCase();
      rows = rows.filter((i) =>
        i.client_name?.toLowerCase().includes(q) || String(i.id).includes(q)
      );
    }
    return rows;
  }, [invoices, statusFilter, dateFrom, dateTo, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    if (qParam) { setSearch(qParam); setPage(1); }
  }, [qParam]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/invoices/${deleteTarget.id}`);
      setInvoices((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success('Invoice deleted');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete invoice');
    } finally {
      setDeleting(false);
    }
  };

  const handlePdf = async (invoice) => {
    try {
      const res = await api.get(`/invoices/${invoice.id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${invoice.id}.pdf`;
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

  return (
    <Layout title="Invoices">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">
            {isAdmin ? 'All users invoices' : 'Your invoices'} · {filtered.length} total
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/invoices/new')}>
          + New Invoice
        </Button>
      </div>
      <Card>
            <div className="p-4 border-b border-gray-200">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[14rem]">
                <Input
                  label="Search"
                  placeholder="Search client or invoice #…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  clearable
                  onClear={() => setSearch('')}
                  noMargin
                  className="h-[42px]"
                />
              </div>
              <div className="w-40">
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-[42px] w-full rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </div>
              <div className="w-40">
                <label className="block text-sm font-medium text-gray-700 mb-1">Due From</label>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} noMargin className="h-[42px]" />
              </div>
              <div className="w-40">
                <label className="block text-sm font-medium text-gray-700 mb-1">Due To</label>
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} noMargin className="h-[42px]" />
              </div>
              {(search.trim() || statusFilter !== 'all' || dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => { setSearch(''); setStatusFilter('all'); setDateFrom(''); setDateTo(''); }}
                  className="flex items-center gap-1.5 h-[42px] px-3 text-sm font-medium text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                  </svg>
                  Reset
                </button>
              )}
            </div>
          </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-200 bg-gray-50">
                    <th className="px-4 py-3 font-medium">Invoice #</th>
                    <th className="px-4 py-3 font-medium">Client</th>
                    <th className="px-4 py-3 font-medium">Due Date</th>
                    <th className="px-4 py-3 font-medium text-right">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
                  {!loading && pageRows.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-4 py-12 text-center">
                        <div className="text-gray-400 mb-2">No invoices found</div>
                        <Button variant="secondary" size="sm" onClick={() => navigate('/invoices/new')}>
                          Create your first invoice
                        </Button>
                      </td>
                    </tr>
                  )}
                  {!loading && pageRows.map((inv) => (
                    <tr key={inv.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-700 invoice-id">INV-{String(inv.id).padStart(4, '0')}</td>
                      <td className="px-4 py-3 text-gray-900 font-medium">{inv.client_name}</td>
                      <td className="px-4 py-3 text-gray-700">{new Date(inv.due_date).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-gray-900">
                        {formatCurrency(Number(inv.amount) + Number(inv.tax || 0))}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="sm" onClick={() => navigate(`/invoices/${inv.id}`)} aria-label="View invoice" title="View"><span aria-hidden="true">👁</span></Button>
                          <Button variant="ghost" size="sm" onClick={() => navigate(`/invoices/${inv.id}/edit`)} aria-label="Edit invoice" title="Edit"><span aria-hidden="true">✏️</span></Button>
                          <Button variant="ghost" size="sm" onClick={() => handlePdf(inv)} aria-label="Download PDF" title="Download PDF"><span aria-hidden="true">📄</span></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(inv)} aria-label="Delete invoice" title="Delete" className="text-red-600 hover:bg-red-50"><span aria-hidden="true">🗑</span></Button>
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
                  <div className="h-4 w-16 animate-pulse bg-gray-200 rounded mb-2" />
                  <div className="h-4 w-28 animate-pulse bg-gray-200 rounded mb-1" />
                  <div className="h-4 w-20 animate-pulse bg-gray-200 rounded" />
                </Card>
              ))}
              {!loading && pageRows.length === 0 && (
                <div className="text-center py-8">
                  <div className="text-gray-400 mb-2">No invoices found</div>
                  <Button variant="secondary" size="sm" onClick={() => navigate('/invoices/new')}>
                    Create your first invoice
                  </Button>
                </div>
              )}
              {!loading && pageRows.map((inv) => (
                <Card key={inv.id} className="mb-3 border-l-4 border-blue-500 p-4 bg-white">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-gray-700 invoice-id">INV-{String(inv.id).padStart(4, '0')}</span>
                    <StatusBadge status={inv.status} />
                  </div>
                  <div className="flex justify-between items-baseline mb-2">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{inv.client_name}</p>
                      <p className="text-xs text-gray-500">Due {new Date(inv.due_date).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-bold tabular-nums text-gray-900">
                        {formatCurrency(Number(inv.amount) + Number(inv.tax || 0))}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/invoices/${inv.id}`)} aria-label="View invoice" className="flex-1">View</Button>
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/invoices/${inv.id}/edit`)} aria-label="Edit invoice" className="flex-1">Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => handlePdf(inv)} aria-label="Download PDF" className="flex-1">PDF</Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(inv)} aria-label="Delete invoice" className="flex-1 text-red-600 hover:bg-red-50">Delete</Button>
                  </div>
                </Card>
              ))}
            </div>

            <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
              <span className="text-sm text-gray-500">
                Page {currentPage} of {totalPages} ({filtered.length} invoices)
              </span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</Button>
                <Button variant="secondary" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</Button>
              </div>
            </div>
          </Card>
    <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Invoice">
      <p className="text-gray-700 mb-4">
        Are you sure you want to delete invoice <strong>#{deleteTarget?.id}</strong> ({deleteTarget?.client_name})?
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


