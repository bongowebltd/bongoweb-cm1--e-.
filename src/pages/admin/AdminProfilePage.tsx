import React, { useEffect, useState } from 'react';
import { KeyRound, Save } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { apiFetch } from '../../lib/api';

export function AdminProfilePage() {
  const { admin, refreshSession } = useAdminAuth();
  const [fullName, setFullName] = useState(admin?.fullName || '');
  const [email, setEmail] = useState(admin?.email || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    if (admin) {
      setFullName(admin.fullName);
      setEmail(admin.email || '');
    }
  }, [admin]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    await apiFetch('/api/admin/profile', {
      method: 'PATCH',
      body: JSON.stringify({ fullName, email }),
    });
    await refreshSession();
    setProfileMsg('প্রোফাইল তথ্য আপডেট হয়েছে');
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwError(null);
    try {
      await apiFetch('/api/admin/profile/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      await refreshSession();
      setPwMsg('পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে (Argon2id)');
    } catch (err: any) {
      setPwError(err.message || 'পাসওয়ার্ড পরিবর্তনে ত্রুটি');
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl space-y-6">
        <h1 className="text-2xl font-bold text-[#181818]">Admin Profile</h1>

        <form
          onSubmit={saveProfile}
          className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4"
        >
          <h2 className="font-bold text-base text-[#173568]">Account Details</h2>
          {profileMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">
              {profileMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Username
            </label>
            <input
              type="text"
              disabled
              value={admin?.username || ''}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173568] text-white text-sm font-bold"
          >
            <Save className="w-4 h-4" />
            Save Profile
          </button>
        </form>

        <form
          onSubmit={changePassword}
          className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4"
        >
          <h2 className="font-bold text-base text-[#173568] flex items-center gap-2">
            <KeyRound className="w-4 h-4" />
            Change Password
          </h2>
          {pwMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">
              {pwMsg}
            </div>
          )}
          {pwError && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">
              {pwError}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              New Strong Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173568] text-white text-sm font-bold"
          >
            Update Password
          </button>
        </form>
      </div>
    </AdminLayout>
  );
}
