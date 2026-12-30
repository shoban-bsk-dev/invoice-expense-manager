import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Invoice & Expense Manager</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h2 className="text-xl font-semibold mb-4">Dashboard</h2>
            <p className="text-gray-600 mb-4">View income, expenses, and profit.</p>
            <Link to="/dashboard" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Go to Dashboard</Link>
          </div>
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h2 className="text-xl font-semibold mb-4">Invoices</h2>
            <p className="text-gray-600 mb-4">Create and manage invoices.</p>
            <Link to="/invoices" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Manage Invoices</Link>
          </div>
        </div>
      </div>
    </div>
  );
}