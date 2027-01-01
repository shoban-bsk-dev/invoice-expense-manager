import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import Layout from '../components/layout/Layout';

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

export default function Users() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const isAdmin = user?.role === 'admin';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/users');
      setUsers(data.users || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
    else setLoading(false);
  }, [isAdmin, load]);

  const toggleRole = async (target) => {
    const nextRole = target.role === 'admin' ? 'staff' : 'admin';
    const action = nextRole === 'admin' ? 'Make admin' : 'Demote to staff';
    if (!window.confirm(`${action} ${target.email}?`)) return;
    setBusyId(target.id);
    try {
      await api.patch(`/users/${target.id}/role`, { role: nextRole });
      showToast(`Updated ${target.email}`, 'success');
      load();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to update user', 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (!isAdmin) {
    return (
      <Layout title="Users">
        <Card>
          <div className="py-10 text-center">
            <p className="text-base font-medium text-gray-900">Admin access required</p>
            <p className="mt-1 text-sm text-gray-500">Only administrators can manage users.</p>
          </div>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout title="Users">
      <Card
        header={
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Users</h2>
            <Button variant="ghost" size="sm" onClick={load} disabled={loading}>Refresh</Button>
          </div>
        }
      >
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <Button className="mt-3" onClick={load}>Try again</Button>
          </div>
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-200">
                  <th className="pb-2 font-medium">ID</th>
                  <th className="pb-2 font-medium">Email</th>
                  <th className="pb-2 font-medium">Role</th>
                  <th className="pb-2 font-medium">Created</th>
                  <th className="pb-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-gray-100 last:border-0">
                    <td className="py-2 text-gray-700 tabular-nums">{u.id}</td>
                    <td className="py-2 text-gray-700">{u.email}</td>
                    <td className="py-2">
                      <Badge variant={u.role === 'admin' ? 'primary' : 'default'}>{u.role}</Badge>
                    </td>
                    <td className="py-2 text-gray-500">{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
                    <td className="py-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busyId === u.id || u.id === user?.id}
                        onClick={() => toggleRole(u)}
                      >
                        {busyId === u.id ? 'Saving…' : u.role === 'admin' ? 'Demote' : 'Make admin'}
                      </Button>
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