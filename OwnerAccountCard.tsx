import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import {
  changeOwnerCredentials,
  fetchCurrentSession,
  type OwnerAccountSummary,
} from '../../utils/auth';

interface OwnerAccountCardProps {
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function OwnerAccountCard({ onNotify }: OwnerAccountCardProps) {
  const [summary, setSummary] = useState<OwnerAccountSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetchCurrentSession()
      .then((res) => {
        if (!active) return;
        if (res.ok && res.ownerSummary) {
          setSummary(res.ownerSummary);
          setEmail(res.ownerSummary.email);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading || !summary) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const result = await changeOwnerCredentials({
        currentPassword,
        newEmail: email,
        newPassword,
        confirmPassword,
      });
      if (!result.ok) {
        setFeedback({ type: 'error', text: result.error || 'Gagal memperbarui password.' });
        return;
      }
      if (result.ownerSummary) {
        setSummary(result.ownerSummary);
        setEmail(result.ownerSummary.email);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({
        type: 'success',
        text: 'Email & Password akun pemilik berhasil diperbarui di server secara aman.',
      });
      onNotify('Password akun pemilik berhasil diperbarui.', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-5 rounded-xl border-2 border-[#1D70D5] bg-[#F5FAFF] p-4 space-y-3">
      <div className="flex items-center gap-2 border-b border-[#CFE3FA] pb-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A3D8F] text-[#FDE047]">
          <KeyRound className="h-4 w-4" />
        </div>
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-[#0A2463]">
            Pengaturan Akun Pemilik (Email &amp; Ganti Password)
          </h4>
          <p className="text-[11px] text-slate-600">
            Password dienkripsi di server dan hanya Pemilik Aplikasi yang dapat mengubahnya.
          </p>
        </div>
      </div>

      {summary.viaEnv ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          Kredensial Pemilik dikelola melalui pengaturan variabel environment server
          (<strong>OWNER_INITIAL_EMAIL</strong> / <strong>OWNER_INITIAL_PASSWORD</strong>).
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3" autoComplete="off">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Email Login Pemilik
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Password Saat Ini
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Verifikasi password lama"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Password Baru
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Konfirmasi Password Baru
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi password baru"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showPass}
                onChange={(e) => setShowPass(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#0A3D8F]"
              />
              Tampilkan password saat mengetik
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A3D8F] px-4 py-2 text-xs font-bold text-white hover:bg-[#135FC2] disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#FDE047]" />
              {saving ? 'Menyimpan...' : 'Perbarui Akun & Password'}
            </button>
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                feedback.type === 'success'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-red-300 bg-red-50 text-red-700'
              }`}
            >
              {feedback.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
              <span>{feedback.text}</span>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
