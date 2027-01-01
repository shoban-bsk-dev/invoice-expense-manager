import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import GlobalToaster from './components/GlobalToaster';
import ErrorBoundary from './components/ErrorBoundary';
import Login from './pages/Login';
import Signup from './pages/Signup';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Reports = lazy(() => import('./pages/Reports'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));
const Users = lazy(() => import('./pages/Users'));
const InvoiceList = lazy(() => import('./pages/InvoiceList'));
const InvoiceForm = lazy(() => import('./pages/InvoiceForm'));
const InvoiceDetail = lazy(() => import('./pages/InvoiceDetail'));
const ExpensePage = lazy(() => import('./pages/ExpensePage'));
const ExpenseForm = lazy(() => import('./pages/ExpenseForm'));

const RouteSkeleton = () => (
  <div className="min-h-screen bg-gray-50 p-8">
    <div className="max-w-3xl mx-auto animate-pulse space-y-6">
      <div className="h-8 w-40 bg-gray-200 rounded" />
      <div className="h-96 bg-white rounded-xl border border-gray-200" />
    </div>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const { token } = useAuth();
  return token ? <Navigate to="/dashboard" replace /> : children;
};

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <GlobalToaster />
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteSkeleton />}>
              <Routes>
                <Route path="/" element={<PublicRoute><Navigate to="/dashboard" replace /></PublicRoute>} />
                <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
                <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
                <Route path="*" element={<Navigate to="/login" replace />} />
                <Route path="/invoices" element={<ProtectedRoute><InvoiceList /></ProtectedRoute>} />
                <Route path="/invoices/new" element={<ProtectedRoute><InvoiceForm /></ProtectedRoute>} />
                <Route path="/invoices/:id" element={<ProtectedRoute><InvoiceDetail /></ProtectedRoute>} />
                <Route path="/invoices/:id/edit" element={<ProtectedRoute><InvoiceForm /></ProtectedRoute>} />
                <Route path="/expenses" element={<ProtectedRoute><ExpensePage /></ProtectedRoute>} />
<Route path="/expenses/new" element={<ProtectedRoute><ExpenseForm /></ProtectedRoute>} />
<Route path="/expenses/:id/edit" element={<ProtectedRoute><ExpenseForm /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                <Route path="/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
