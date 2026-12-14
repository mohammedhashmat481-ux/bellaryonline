import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { apiPost, ApiError, setAdminToken } from '../../lib/api';
import { navigateAdmin } from '../adminRouter';
import { AdminUser, Field, TextInput } from '../components/AdminUI';
import { BrandMark, BrandWordmark } from '../../components/brand/BrandLogo';

export const AdminLoginPage: React.FC<{
  onLoginSuccess: (user: AdminUser) => void;
}> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiPost<{ token: string; user: AdminUser }>('/auth/admin/login', {
        email: email.trim(),
        password,
      });
      setAdminToken(res.token);
      onLoginSuccess(res.user);
      navigateAdmin('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[14px] border border-[#E5E1D8] p-6 sm:p-8 shadow-[var(--shadow-elevated)] space-y-6">
        <div className="flex items-center gap-3">
          <BrandMark size="lg" />
          <div>
            <h1 className="flex items-baseline gap-2">
              <BrandWordmark size="md" />
              <span className="text-sm font-bold text-[#64748B]">Admin</span>
            </h1>
            <p className="text-xs text-[#5B6372] mt-1">Sign in to manage products, delivery, and orders</p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-[10px] bg-[#C62828]/10 border border-[#C62828]/25 text-[#C62828] text-sm font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Admin Email" required>
            <TextInput
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@bellaryonline.in"
              autoComplete="email"
            />
          </Field>

          <Field label="Password" required>
            <div className="relative">
              <TextInput
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#5B6372] hover:text-[#14213D] cursor-pointer"
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-[10px] bg-[#F59E0B] hover:bg-[#D98806] text-[#14213D] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Lock size={16} />
            {submitting ? 'Signing in...' : 'Sign In to Admin Panel'}
          </button>
        </form>

        <div className="pt-2 border-t border-[#E5E1D8] text-center">
          <a href="/" className="text-xs font-semibold text-[#2456E6] hover:underline">
            ← Return to Storefront
          </a>
        </div>
      </div>
    </div>
  );
};
