import { useState, useEffect } from 'react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Select from '../components/ui/Select';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import Layout from '../components/layout/Layout';

const PREF_KEY = 'invoice_expense_prefs';

const defaultPrefs = {
  currency: 'USD',
  emailNotifications: true,
  sidebarCollapsed: false,
};

function loadPrefs() {
  try {
    return { ...defaultPrefs, ...(JSON.parse(localStorage.getItem(PREF_KEY) || '{}')) };
  } catch {
    return defaultPrefs;
  }
}

export default function Settings() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [prefs, setPrefs] = useState(defaultPrefs);

  useEffect(() => {
    setPrefs(loadPrefs());
  }, []);

  const update = (patch) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    localStorage.setItem(PREF_KEY, JSON.stringify(next));
    showToast('Preferences saved', 'success');
  };

  const reset = () => {
    localStorage.removeItem(PREF_KEY);
    setPrefs(defaultPrefs);
    showToast('Preferences reset to defaults', 'success');
  };

  return (
    <Layout title="Settings">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Preferences</h2>
          <p className="text-sm text-gray-500 mb-4">These are saved on this device.</p>
          <div className="space-y-4">
            <div>
              <label htmlFor="currency" className="block text-sm font-medium text-gray-700 mb-1">Default currency</label>
              <Select
                id="currency"
                value={prefs.currency}
                onChange={(e) => update({ currency: e.target.value })}
                className="block w-full rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
                <option value="INR">INR - Indian Rupee</option>
              </Select>
            </div>
            <label className="flex items-center justify-between text-sm">
              <span className="text-gray-700">Email notifications</span>
              <input
                type="checkbox"
                checked={prefs.emailNotifications}
                onChange={(e) => update({ emailNotifications: e.target.checked })}
                className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span className="text-gray-700">Collapse sidebar by default</span>
              <input
                type="checkbox"
                checked={prefs.sidebarCollapsed}
                onChange={(e) => update({ sidebarCollapsed: e.target.checked })}
                className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
            </label>
          </div>
          <div className="mt-6 flex items-center gap-3">
            <Button variant="ghost" onClick={reset}>Reset to defaults</Button>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Account</h2>
          <p className="text-sm text-gray-500 mb-4">Manage your session.</p>
          <dl className="space-y-3 text-sm mb-6">
            <div className="flex items-center justify-between">
              <dt className="text-gray-500">Email</dt>
              <dd className="font-medium text-gray-900 break-all">{user?.email || '—'}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-gray-500">Role</dt>
              <dd className="font-medium text-gray-900">{user?.role || 'staff'}</dd>
            </div>
          </dl>
          <Button variant="ghost" onClick={() => { logout(); window.location.href = '/login'; }}>Sign out</Button>
        </Card>
      </div>
    </Layout>
  );
}