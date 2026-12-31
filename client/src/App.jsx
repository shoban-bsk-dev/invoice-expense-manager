import { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useParams, useNavigate, useLocation } from 'react-router-dom';
import api, { setToken, getToken } from './api';

const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

const ToastContext = createContext(null);
const useToast = () => useContext(ToastContext);

const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 right-4 z-50 space-y-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded shadow-lg text-white ${t.type === 'success' ? 'bg-green-600' : t.type === 'error' ? 'bg-red-600' : 'bg-indigo-600'}`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

const AuthProvider = ({ children }) => {
  const [token, setTokenState] = useState(getToken());

  const login = (newToken) => {
    setToken(newToken);
    setTokenState(newToken);
  };

  const logout = () => {
    setToken(null);
    setTokenState(null);
  };

  return (
    <AuthContext.Provider value={{ token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const ProtectedRoute = ({ children }) => {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const { token } = useAuth();
  return token ? <Navigate to="/invoices" replace /> : children;
};

const Navbar = () => {
  const { token, logout } = useAuth();
  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <span className="font-bold text-xl text-indigo-600">InvExp</span>
            <span className="text-sm text-gray-500">Manager</span>
          </Link>
          <div className="flex items-center gap-4">
            {!token ? (
              <>
                <Link to="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-indigo-600">Login</Link>
                <Link to="/signup" className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded hover:bg-indigo-700">Signup</Link>
              </>
            ) : (
              <>
                <Link to="/invoices" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-indigo-600">Invoices</Link>
                <Link to="/expenses" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-indigo-600">Expenses</Link>
                <Link to="/dashboard" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-indigo-600">Dashboard</Link>
                <button onClick={logout} className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-800">Logout</button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

const Home = () => {
  const token = getToken();
  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8 text-center">
      <h1 className="text-3xl font-bold text-gray-900 mb-4">Invoice & Expense Manager</h1>
      <p className="text-gray-600 mb-8">Track your invoices and expenses with ease.</p>
      {token ? (
        <p className="text-green-600">You are logged in. Use the navigation to manage invoices, expenses, and view your dashboard.</p>
      ) : (
        <>
          <p className="text-gray-600 mb-6">Please log in or sign up to get started.</p>
          <Link to="/login" className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 mr-2">Login</Link>
          <Link to="/signup" className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50">Sign up</Link>
        </>
      )}
    </div>
  );
};

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      login(res.data.token);
      showToast('Login successful', 'success');
      navigate('/invoices');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="bg-white p-8 rounded shadow">
        <h2 className="text-2xl font-bold mb-6">Login</h2>
        {error && <p className="text-red-600 mb-4">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input type="email" className="w-full border border-gray-300 rounded px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} className="w-full border border-gray-300 rounded px-3 py-2 pr-10" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-gray-500 hover:text-gray-700">
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className={`w-full py-2 rounded ${loading ? 'bg-gray-400' : 'bg-indigo-600 text-white'} hover:${!loading ? 'bg-indigo-700' : 'none'}`}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p className="mt-4 text-sm text-center text-gray-600">
          Don't have an account?{' '}
          <Link to="/signup" className="text-indigo-600 hover:text-indigo-500">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

const Signup = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/signup', { email, password });
      login(res.data.token);
      showToast('Account created successfully', 'success');
      navigate('/invoices');
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="bg-white p-8 rounded shadow">
        <h2 className="text-2xl font-bold mb-6">Sign Up</h2>
        {error && <p className="text-red-600 mb-4">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input type="email" className="w-full border border-gray-300 rounded px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} className="w-full border border-gray-300 rounded px-3 py-2 pr-10" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-gray-500 hover:text-gray-700">
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className={`w-full py-2 rounded ${loading ? 'bg-gray-400' : 'bg-indigo-600 text-white'}`}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <p className="mt-4 text-sm text-center text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-600 hover:text-indigo-500">Log in</Link>
        </p>
      </div>
    </div>
  );
};

const InvoiceForm = ({ invoice, onSave }) => {
  const [clientName, setClientName] = useState(invoice?.client_name || '');
  const [amount, setAmount] = useState(invoice?.amount?.toString() || '');
  const [tax, setTax] = useState(invoice?.tax?.toString() || '');
  const [dueDate, setDueDate] = useState(invoice?.due_date || '');
  const [status, setStatus] = useState(invoice?.status || 'pending');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (invoice) {
        await api.put(`/invoices/${invoice.id}`, { client_name: clientName, amount: parseFloat(amount), tax: parseFloat(tax || 0), due_date: dueDate, status });
      } else {
        await api.post('/invoices', { client_name: clientName, amount: parseFloat(amount), tax: parseFloat(tax || 0), due_date: dueDate, status });
      }
      onSave();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save invoice');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded shadow">
      <h3 className="text-lg font-bold mb-4">{invoice ? 'Edit Invoice' : 'Create Invoice'}</h3>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Client Name</label>
          <input type="text" className="w-full border border-gray-300 rounded px-3 py-2" value={clientName} onChange={(e) => setClientName(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Amount</label>
          <input type="number" step="0.01" className="w-full border border-gray-300 rounded px-3 py-2" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Tax</label>
          <input type="number" step="0.01" className="w-full border border-gray-300 rounded px-3 py-2" value={tax} onChange={(e) => setTax(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Due Date</label>
          <input type="date" className="w-full border border-gray-300 rounded px-3 py-2" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Status</label>
          <select className="w-full border border-gray-300 rounded px-3 py-2" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className={`w-full py-2 rounded ${loading ? 'bg-gray-400' : 'bg-indigo-600 text-white'}`}>
          {loading ? 'Saving...' : 'Save Invoice'}
        </button>
      </form>
    </div>
  );
};

// Fix the broken UseState assignments above
const InvoicePage = () => {
  const [invoices, setInvoices] = useState([]);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    try {
      const res = await api.get('/invoices');
      setInvoices(res.data.invoices || []);
    } catch (err) {
      setError('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setCreating(false);
    setEditing(null);
    await loadInvoices();
  };

  if (loading) return <div className="max-w-7xl mx-auto py-8 px-4">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Invoices</h2>
        <button onClick={() => setCreating(true)} className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700">Create Invoice</button>
      </div>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {creating && <InvoiceForm invoice={null} onSave={handleSave} />}
      {editing && <InvoiceForm invoice={invoices.find((i) => i.id === editing)} onSave={handleSave} />}
      {!creating && !editing && (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Client</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Amount</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Due Date</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Status</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="border-b">
                  <td className="px-4 py-3">{inv.client_name}</td>
                  <td className="px-4 py-3">{Number(inv.amount).toFixed(2)}</td>
                  <td className="px-4 py-3">{inv.due_date}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-1 rounded text-xs ${inv.status === 'paid' ? 'bg-green-100 text-green-700' : inv.status === 'overdue' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{inv.status}</span></td>
                  <td className="px-4 py-3">
                    <button onClick={() => setEditing(inv.id)} className="text-indigo-600 hover:text-indigo-900 mr-2">Edit</button>
                    <button onClick={async () => { await api.delete(`/invoices/${inv.id}`); await loadInvoices(); }} className="text-red-600 hover:text-red-900">Delete</button>
                    <a href={`/api/invoices/${inv.id}/pdf`} target="_blank" rel="noopener noreferrer" className="ml-2 text-indigo-600 hover:text-indigo-900">PDF</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const ExpenseForm = ({ expense, onSave }) => {
  const [category, setCategory] = useState(expense?.category || '');
  const [amount, setAmount] = useState(expense?.amount?.toString() || '');
  const [date, setDate] = useState(expense?.expense_date || '');
  const [description, setDescription] = useState(expense?.description || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (expense) {
        await api.put(`/expenses/${expense.id}`, { category, amount: parseFloat(amount), expense_date: date, description });
      } else {
        await api.post('/expenses', { category, amount: parseFloat(amount), expense_date: date, description });
      }
      onSave();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded shadow">
      <h3 className="text-lg font-bold mb-4">{expense ? 'Edit Expense' : 'Create Expense'}</h3>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Category</label>
          <input type="text" className="w-full border border-gray-300 rounded px-3 py-2" value={category} onChange={(e) => setCategory(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Amount</label>
          <input type="number" step="0.01" className="w-full border border-gray-300 rounded px-3 py-2" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Date</label>
          <input type="date" className="w-full border border-gray-300 rounded px-3 py-2" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <input type="text" className="w-full border border-gray-300 rounded px-3 py-2" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <button type="submit" disabled={loading} className={`w-full py-2 rounded ${loading ? 'bg-gray-400' : 'bg-indigo-600 text-white'}`}>
          {loading ? 'Saving...' : 'Save Expense'}
        </button>
      </form>
    </div>
  );
};

const ExpensePage = () => {
  const [expenses, setExpenses] = useState([]);
  const [monthFilter, setMonthFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadExpenses();
  }, [monthFilter]);

  const loadExpenses = async () => {
    try {
      const url = monthFilter ? `/expenses?month=${monthFilter}` : '/expenses';
      const res = await api.get(url);
      setExpenses(res.data.expenses || []);
    } catch (err) {
      setError('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setCreating(false);
    setEditing(null);
    await loadExpenses();
  };

  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  if (loading) return <div className="max-w-7xl mx-auto py-8 px-4">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Expenses</h2>
          <p className="text-gray-600">Total: {total.toFixed(2)}</p>
        </div>
        <button onClick={() => setCreating(true)} className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700">Create Expense</button>
      </div>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      <div className="flex gap-4 mb-6">
        <input type="month" className="border border-gray-300 rounded px-3 py-2" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} />
        <button onClick={() => setMonthFilter('')} className="text-sm text-gray-600 hover:text-gray-900">Clear filter</button>
      </div>
      {creating && <ExpenseForm expense={null} onSave={handleSave} />}
      {editing && <ExpenseForm expense={expenses.find((e) => e.id === editing)} onSave={handleSave} />}
      {!creating && !editing && (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Category</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Amount</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Date</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Description</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((exp) => (
                <tr key={exp.id} className="border-b">
                  <td className="px-4 py-3">{exp.category}</td>
                  <td className="px-4 py-3">{Number(exp.amount).toFixed(2)}</td>
                  <td className="px-4 py-3">{exp.expense_date}</td>
                  <td className="px-4 py-3">{exp.description || '-'}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => setEditing(exp.id)} className="text-indigo-600 hover:text-indigo-900 mr-2">Edit</button>
                    <button onClick={async () => { await api.delete(`/expenses/${exp.id}`); await loadExpenses(); }} className="text-red-600 hover:text-red-900">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadSummary();
  }, []);

  const loadSummary = async () => {
    try {
      const res = await api.get('/dashboard/summary');
      setSummary(res.data);
    } catch (err) {
      setError('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="max-w-7xl mx-auto py-8 px-4">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h2>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {summary && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded shadow border border-gray-200">
              <p className="text-sm text-gray-500 uppercase">Total Income</p>
              <p className="text-2xl font-bold text-green-600">{summary.income?.toFixed(2) || '0.00'}</p>
            </div>
            <div className="bg-white p-6 rounded shadow border border-gray-200">
              <p className="text-sm text-gray-500 uppercase">Total Expenses</p>
              <p className="text-2xl font-bold text-red-600">{summary.expense?.toFixed(2) || '0.00'}</p>
            </div>
            <div className="bg-white p-6 rounded shadow border border-gray-200">
              <p className="text-sm text-gray-500 uppercase">Profit</p>
              <p className={`text-2xl font-bold ${summary.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{summary.profit?.toFixed(2) || '0.00'}</p>
            </div>
          </div>
          <p className="mt-4 text-sm text-gray-600">Month: {summary.month || 'Current'}</p>
        </>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Navbar />
          <Routes>
            <Route path="/" element={<PublicRoute><Home /></PublicRoute>} />
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
            <Route path="/invoices" element={<ProtectedRoute><InvoicePage /></ProtectedRoute>} />
            <Route path="/expenses" element={<ProtectedRoute><ExpensePage /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
