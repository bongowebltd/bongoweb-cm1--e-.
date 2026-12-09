import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, User } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { SeoHead } from '../../components/storefront/SeoHead';

export function AdminLoginPage() {
  const { admin, loading, needsBootstrap, login, bootstrap } = useAdminAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('MenStyle Admin');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && admin) {
    return <Navigate to="/bw-admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (needsBootstrap) {
        await bootstrap({ username, password, fullName, email });
      } else {
        await login(username, password);
      }
      navigate('/bw-admin', { replace: true });
    } catch (err: any) {
      setError(err.message || 'লগইন ব্যর্থ হয়েছে');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col items-center justify-center px-4 py-10">
      <SeoHead
        title="Admin Login – MenStyle"
        description="MenStyle অ্যাডমিন ড্যাশবোর্ড লগইন।"
      />

      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#173568] text-white font-bold text-xl flex items-center justify-center mx-auto">
            M
          </div>
          <h1 className="text-2xl font-bold text-[#173568]">
            {needsBootstrap ? 'Initial Admin Setup' : 'MenStyle Admin'}
          </h1>
          <p className="text-sm text-slate-500">
            {needsBootstrap
              ? 'প্রথমবার অ্যাডমিন অ্যাকাউন্ট তৈরি করুন (কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড)'
              : 'ড্যাশবোর্ডে প্রবেশ করতে আপনার অ্যাডমিন ক্রেডেনশিয়াল দিন'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {needsBootstrap && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#173568]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#173568]"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#173568]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                autoComplete={
                  needsBootstrap ? 'new-password' : 'current-password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#173568]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-[#173568] hover:bg-[#10264D] disabled:bg-slate-400 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            {submitting
              ? 'যাচাই হচ্ছে...'
              : needsBootstrap
                ? 'Create Admin Account'
                : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100">
          <Link
            to="/"
            className="text-xs font-medium text-slate-500 hover:text-[#173568]"
          >
            ← স্টোরফ্রন্টে ফিরে যান
          </Link>
        </div>
      </div>
    </div>
  );
}
