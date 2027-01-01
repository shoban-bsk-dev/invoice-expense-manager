import { useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Card from '../components/ui/Card';
import Layout from '../components/layout/Layout';

function PasswordInput({ label, value, onChange, error, autoComplete, name }) {
  return (
    <Input
      label={label}
      type="password"
      name={name}
      value={value}
      onChange={onChange}
      error={error}
      autoComplete={autoComplete}
      showPassword
    />
  );
}

export default function Profile() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.currentPassword) e.currentPassword = 'Current password is required';
    if (form.newPassword.length < 6) e.newPassword = 'New password must be at least 6 characters';
    if (form.newPassword !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await api.put('/auth/password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      showToast('Password updated successfully', 'success');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setErrors({});
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to update password', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Profile">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Account information</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-gray-500">Email</dt>
              <dd className="font-medium text-gray-900 break-all">{user?.email || '—'}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-gray-500">Role</dt>
              <dd className="font-medium text-gray-900">{user?.role || 'staff'}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-gray-500">User ID</dt>
              <dd className="font-medium text-gray-900 tabular-nums">{user?.id ?? '—'}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-gray-500">
            Contact support if you need to change your email address.
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Change password</h2>
          <p className="text-sm text-gray-500 mb-4">Update your password to keep your account secure.</p>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <PasswordInput
              label="Current password"
              name="currentPassword"
              value={form.currentPassword}
              onChange={(e) => setForm((p) => ({ ...p, currentPassword: e.target.value }))}
              error={errors.currentPassword}
              autoComplete="current-password"
            />
            <PasswordInput
              label="New password"
              name="newPassword"
              value={form.newPassword}
              onChange={(e) => setForm((p) => ({ ...p, newPassword: e.target.value }))}
              error={errors.newPassword}
              autoComplete="new-password"
            />
            <PasswordInput
              label="Confirm new password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              error={errors.confirmPassword}
              autoComplete="new-password"
            />
            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" variant="primary" loading={loading}>
                {loading ? 'Updating…' : 'Update password'}
              </Button>
              <Button type="button" variant="ghost" onClick={() => { setForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); setErrors({}); }}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </Layout>
  );
}