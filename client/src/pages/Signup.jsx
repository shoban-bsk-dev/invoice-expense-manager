import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import Input from '../components/ui/Input';
import Card from '../components/ui/Card';

export default function Signup() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'staff',
    rememberMe: false,
  });
  const [errors, setErrors] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const validateField = (name, value) => {
    if (name === 'fullName') {
      if (!value) return 'Full name is required';
      if (value.trim().length < 2) return 'Full name must be at least 2 characters';
      return '';
    }
    if (name === 'email') {
      if (!value) return 'Email is required';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
      return '';
    }
    if (name === 'password') {
      if (!value) return 'Password is required';
      if (value.length < 6) return 'Password must be at least 6 characters';
      return '';
    }
    if (name === 'confirmPassword') {
      if (!value) return 'Please confirm your password';
      if (value !== form.password) return 'Passwords do not match';
      return '';
    }
    return '';
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === 'checkbox' ? checked : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));
    const err = validateField(name, nextValue);
    setErrors((prev) => ({ ...prev, [name]: err }));
    if (name !== 'confirmPassword') {
      setServerError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailErr = validateField('email', form.email);
    const passwordErr = validateField('password', form.password);
    const confirmErr = validateField('confirmPassword', form.confirmPassword);
    const fullNameErr = validateField('fullName', form.fullName);
    setErrors({ fullName: fullNameErr, email: emailErr, password: passwordErr, confirmPassword: confirmErr });
    if (fullNameErr || emailErr || passwordErr || confirmErr) return;

    setLoading(true);
    setServerError('');
    try {
      const res = await api.post('/auth/signup', {
        email: form.email,
        password: form.password,
        fullName: form.fullName,
        role: form.role,
      });
      login(res.data.token, res.data.user, form.rememberMe);
      showToast('Account created successfully', 'success');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || 'Signup failed. Please try again.';
      setServerError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md mx-auto shadow-xl">
        <div className="px-6 py-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Create account</h1>
          <p className="text-gray-600 mb-6">Join Invoice & Expense Manager</p>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4" noValidate>
          <Input
            label="Full Name"
            type="text"
            name="fullName"
            value={form.fullName}
            onChange={handleChange}
            error={!!errors.fullName}
            required
            autoComplete="name"
          />
          <Input
            label="Email"
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            error={!!errors.email}
            required
            autoComplete="email"
          />
          <Input
            label="Password"
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            error={!!errors.password}
            required
            autoComplete="new-password"
            showPassword
          />
          <Input
            label="Confirm Password"
            type="password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={handleChange}
            error={!!errors.confirmPassword}
            required
            autoComplete="new-password"
            showPassword
          />
          <div className="mb-4">
            <label htmlFor="signup-role" className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <Select
              id="signup-role"
              name="role"
              value={form.role}
              onChange={handleChange}
              className="block w-full rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
            >
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </Select>
          </div>
          <p className="text-xs text-gray-500">
            Role selectable during account creation. Staff is the default for new accounts.
          </p>
          <div className="flex items-center gap-2 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="rememberMe"
                checked={form.rememberMe}
                onChange={handleChange}
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              Remember me
            </label>
          </div>
          {serverError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {serverError}
            </div>
          )}
          <Button type="submit" variant="primary" loading={loading} className="w-full">
            {loading ? 'Creating account…' : 'Create Account'}
          </Button>
        </form>
        <div className="px-6 py-4 text-center border-t border-gray-200">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-blue-600 hover:text-blue-700">
              Sign in
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
}
