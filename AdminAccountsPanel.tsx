import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  ADMIN_SLOT_IDS,
  DEFAULT_ADMIN_PERMISSIONS,
  deleteAdminAccount,
  fetchAdminAccounts,
  fetchAuditLogs,
  saveAdminAccount,
  type AdminAccountSummary,
  type AdminPermissions,
  type AdminSlotId,
  type AuditLogEntry,
} from '../../utils/auth';

interface AdminAccountsPanelProps {
  isOwner: boolean;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const PERMISSION_LABELS: Array<{
  key: Exclude<keyof AdminPermissions, 'canManageSettings'>;
  label: string;
  desc: string;
}> = [
  {
    key: 'canInputWeekly',
    label: 'Input & Simpan Tabel Mingguan',
    desc: 'Membuka Beranda, melihat Format Tabel A–H, menginput dan menyimpan persembahan.',
  },
  {
    key: 'canViewRecap',
    label: 'Lihat Data Rekap (Mingguan / Bulanan / Tahunan)',
    desc: 'Membuka menu Data Rekap dan melihat/mencetak ringkasan sesuai data tersimpan.',
  },
  {
    key: 'canManageReceipts',
    label: 'Buka, Input & Cetak Bukti Tanda Terima',
    desc: 'Membuat, menyimpan, dan mencetak Bukti Tanda Terima persembahan.',
  },
  {
    key: 'canDeleteRecords',
    label: 'Hapus Data Permanen (Izin Khusus)',
    desc: 'Secara bawaan dinonaktifkan. Hanya aktif jika Pemilik mengizinkan.',
  },
  {
    key: 'canBackupRestore',
    label: 'Cadangan & Pemulihan Data (Izin Khusus)',
    desc: 'Secara bawaan dinonaktifkan. Hanya aktif jika Pemilik mengizinkan.',
  },
];

export function AdminAccountsPanel({ isOwner, onNotify }: AdminAccountsPanelProps) {
  const [accounts, setAccounts] = useState<AdminAccountSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingSlot, setEditingSlot] = useState<AdminSlotId>('admin-1');

  const existing = accounts.find((a) => a.id === editingSlot);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [active, setActive] = useState(true);
  const [permissions, setPermissions] = useState<AdminPermissions>({
    ...DEFAULT_ADMIN_PERMISSIONS,
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  const syncFormToSlot = useCallback((list: AdminAccountSummary[], slot: AdminSlotId) => {
    const found = list.find((a) => a.id === slot);
    setName(found?.name ?? '');
    setEmail(found?.email ?? '');
    setPassword('');
    setConfirmPassword('');
    setActive(found?.active ?? true);
    setPermissions(
      found?.permissions
        ? { ...found.permissions, canManageSettings: false }
        : { ...DEFAULT_ADMIN_PERMISSIONS }
    );
  }, []);

  const loadData = useCallback(async () => {
    if (!isOwner) return;
    setLoading(true);
    try {
      const [admRes, logRes] = await Promise.all([fetchAdminAccounts(), fetchAuditLogs()]);
      if (admRes.ok) {
        setAccounts(admRes.admins);
        syncFormToSlot(admRes.admins, editingSlot);
      }
      if (logRes.ok) {
        setAuditLogs(logRes.logs);
      }
    } finally {
      setLoading(false);
    }
  }, [isOwner, editingSlot, syncFormToSlot]);

  useEffect(() => {
    if (!isOwner) return;
    let mounted = true;
    setLoading(true);
    Promise.all([fetchAdminAccounts(), fetchAuditLogs()])
      .then(([admRes, logRes]) => {
        if (!mounted) return;
        if (admRes.ok) {
          setAccounts(admRes.admins);
          syncFormToSlot(admRes.admins, 'admin-1');
        }
        if (logRes.ok) {
          setAuditLogs(logRes.logs);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [isOwner, syncFormToSlot]);

  const selectSlot = (slot: AdminSlotId) => {
    setEditingSlot(slot);
    setFeedback(null);
    syncFormToSlot(accounts, slot);
  };

  if (!isOwner) {
    return (
      <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
        <Lock className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
        <div>
          <p className="font-bold">Akses Terbatas — Khusus Pemilik Aplikasi</p>
          <p className="mt-0.5">
            Hanya Pemilik Aplikasi yang dapat membuat, mengubah izin, mengatur password, melihat
            riwayat aktivitas, atau menghapus ketiga akun Admin resmi.
          </p>
        </div>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const result = await saveAdminAccount({
        slotId: editingSlot,
        name,
        email,
        password: password || undefined,
        confirmPassword: confirmPassword || undefined,
        permissions: { ...permissions, canManageSettings: false },
        active,
      });
      if (!result.ok) {
        setFeedback({ type: 'error', text: result.error || 'Gagal menyimpan akun admin.' });
        return;
      }
      await loadData();
      setPassword('');
      setConfirmPassword('');
      setFeedback({
        type: 'success',
        text: `Akun ${editingSlot.replace('admin-', 'Admin ')} (${name}) berhasil disimpan dan diamankan di server.`,
      });
      onNotify(`Akun ${name} berhasil disimpan.`, 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slot: AdminSlotId) => {
    const found = accounts.find((a) => a.id === slot);
    if (!found) return;
    setSaving(true);
    try {
      const res = await deleteAdminAccount(slot);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error || 'Gagal menghapus akun admin.' });
        return;
      }
      await loadData();
      if (editingSlot === slot) {
        setName('');
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setActive(true);
        setPermissions({ ...DEFAULT_ADMIN_PERMISSIONS });
      }
      setFeedback({
        type: 'success',
        text: `Akun Admin "${found.name}" telah dihapus dan seluruh sesinya dicabut.`,
      });
      onNotify(`Akun Admin "${found.name}" dihapus.`, 'info');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-5 space-y-5">
      <div className="rounded-xl border-2 border-[#1D70D5] bg-[#F5FAFF] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE3FA] pb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A3D8F] text-[#FDE047]">
              <UserCheck className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#0A2463]">
                Akun &amp; Hak Akses 3 Admin Resmi (Maksimal 3 Akun)
              </h4>
              <p className="text-[11px] text-slate-600">
                Hak akses diperiksa langsung di server. Admin tidak dapat membuka menu Pengaturan atau mengubah desain/format tabel A–H.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-[#6EA5E3] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0A3D8F] hover:bg-blue-50 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>

        {/* 3 Slot Selector */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {ADMIN_SLOT_IDS.map((slot, idx) => {
            const acc = accounts.find((a) => a.id === slot);
            const isSelected = editingSlot === slot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => selectSlot(slot)}
                className={`rounded-lg border-2 p-2.5 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#C9A227] bg-[#0A3D8F] text-white shadow-sm'
                    : 'border-[#BDD7F5] bg-white text-[#0A2463] hover:bg-[#EBF4FF]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">Admin {idx + 1}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      acc
                        ? acc.active
                          ? isSelected
                            ? 'bg-emerald-400/25 text-emerald-100'
                            : 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                        : isSelected
                        ? 'bg-white/20 text-blue-100'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {acc ? (acc.active ? 'Aktif' : 'Nonaktif') : 'Kosong'}
                  </span>
                </div>
                <p
                  className={`mt-1 truncate text-[11px] font-semibold ${
                    isSelected ? 'text-[#FDE047]' : 'text-[#0A3D91]'
                  }`}
                >
                  {acc ? acc.name : 'Belum dibuat'}
                </p>
                {acc && (
                  <p
                    className={`truncate text-[10px] ${
                      isSelected ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {acc.email}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Form for Selected Slot */}
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-xl border border-[#CFE3FA] bg-white p-3.5"
          autoComplete="off"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#0A2463]">
              Atur Akun {editingSlot.replace('admin-', 'Admin ')}
            </p>
            {existing && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(editingSlot)}
                className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-800 disabled:opacity-60 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                Hapus Akun Ini
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2D5B]">
                Nama Lengkap Admin
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama admin..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2D5B]">
                Email Login Admin
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email login admin..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2D5B]">
                {existing ? 'Password Baru (kosongkan jika tidak diganti)' : 'Password Admin'}
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
                required={!existing}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2D5B]">
                Konfirmasi Password
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi password"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
                required={!existing || Boolean(password)}
              />
            </div>
          </div>

          {/* Permissions */}
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-[#0B2D5B]">
                Hak Akses Operasional Admin Ini:
              </p>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B2D5B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#0A3D8F]"
                />
                Akun Aktif (diizinkan login)
              </label>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PERMISSION_LABELS.map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 cursor-pointer hover:border-[#6EA5E3]"
                >
                  <input
                    type="checkbox"
                    checked={permissions[perm.key]}
                    onChange={(e) =>
                      setPermissions((prev) => ({
                        ...prev,
                        [perm.key]: e.target.checked,
                        canManageSettings: false,
                      }))
                    }
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#0A3D8F]"
                  />
                  <span>
                    <span className="block font-bold text-[#0A2463]">{perm.label}</span>
                    <span className="block text-[10.5px] text-slate-500">{perm.desc}</span>
                  </span>
                </label>
              ))}
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              <p>
                <strong>Dikunci Permanen untuk Seluruh Admin:</strong> Pengaturan utama aplikasi,
                desain/warna, format tabel A–H, ukuran kertas/huruf, kop/logo/stempel, tanda
                tangan, identitas Pemilik, dan pengelolaan akun Admin hanya dapat diakses oleh
                Pemilik Aplikasi.
              </p>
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
              {saving ? 'Menyimpan...' : `Simpan Akun ${editingSlot.replace('admin-', 'Admin ')}`}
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
      </div>

      {/* Owner-Only Activity / Audit Log */}
      <div className="rounded-xl border-2 border-[#1D70D5] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE3FA] bg-[#EFF6FF] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#0A3D8F]" />
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#0A2463]">
                Riwayat Aktivitas Pengguna ({auditLogs.length})
              </h4>
              <p className="text-[10.5px] text-slate-600">
                Catatan otomatis siapa yang masuk, menginput, mengubah, menghapus data, atau ditolak oleh server.
              </p>
            </div>
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto">
          {auditLogs.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-500">
              Belum ada aktivitas tercatat.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-[11px]">
                <thead className="sticky top-0 bg-[#F8FBFF] text-[#0A2463]">
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-2 font-bold">Waktu</th>
                    <th className="px-3 py-2 font-bold">Pengguna</th>
                    <th className="px-3 py-2 font-bold">Aktivitas</th>
                    <th className="px-3 py-2 font-bold">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.slice(0, 80).map((entry) => (
                    <tr
                      key={entry.id}
                      className={entry.status === 'denied' ? 'bg-red-50/70' : 'hover:bg-slate-50'}
                    >
                      <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[10.5px] text-slate-600">
                        {new Date(entry.timestamp).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: '2-digit',
                          year: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-3 py-1.5">
                        <span className="font-bold text-[#0A2463]">{entry.actorName}</span>
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase text-slate-600">
                          {entry.actorRole === 'owner'
                            ? 'Pemilik'
                            : entry.actorRole === 'admin'
                            ? entry.actorId.replace('admin-', 'Admin ')
                            : 'Tamu'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            entry.status === 'denied'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-blue-100 text-[#0A3D8F]'
                          }`}
                        >
                          {entry.action}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 text-slate-700">
                        <span className="font-semibold">{entry.target}:</span> {entry.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
