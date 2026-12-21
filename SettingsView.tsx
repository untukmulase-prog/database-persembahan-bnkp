import { useState } from 'react';
import {
  ChevronRight,
  Plus,
  Save,
  Settings as SettingsIcon,
  Trash2,
} from 'lucide-react';
import { BackButton } from './BackButton';
import { SETTINGS_MENU_ITEMS } from '../data/defaults';
import type {
  ChurchSettings,
  ReceiptRecord,
  SettingsTabId,
  WeeklyRecord,
} from '../types/church';
import { AdminAccountsPanel } from './settings/AdminAccountsPanel';
import { OwnerAccountCard } from './settings/OwnerAccountCard';
import { HomeAppearanceEditor } from './settings/HomeAppearanceEditor';
import { LoginAppearanceEditor } from './settings/LoginAppearanceEditor';
import {
  LogoStampSettingsPage,
  OwnerPhotoSettingsPage,
} from './settings/MediaSettingsPages';
import {
  IdentitySettingsPage,
  OfficialsSettingsPage,
  SectorsSettingsPage,
  ServicesSettingsPage,
  TableStructureSettingsPage,
  CurrencySettingsPage,
} from './settings/SettingsPagesPart1';
import {
  AppearanceSecuritySettingsPage,
  BackupSettingsPage,
  ExcelSettingsPage,
  NumberingSettingsPage,
  PrintSettingsPage,
  ReceiptTemplateSettingsPage,
} from './settings/SettingsPagesPart2';

interface SettingsViewProps {
  activeTab: SettingsTabId;
  showMenuList?: boolean;
  settings: ChurchSettings;
  weeklyRecords: WeeklyRecord[];
  receipts: ReceiptRecord[];
  onSelectTab: (tab: SettingsTabId) => void;
  onShowMenuList?: () => void;
  onChange: (next: ChurchSettings) => void;
  onSaveSettings: () => void;
  onDownloadBackup: () => void;
  onImportBackup: (rawText: string) => void;
  onRequestFactoryReset: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onOpenFormatEditor?: (doc: 'weekly' | 'receipt') => void;
  onPreviewDocument?: (doc: 'weekly' | 'receipt') => void;
  activePeriodKey?: string;
  activePeriodLabel?: string;
  onBack?: () => void;
  isOwner?: boolean;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none focus:ring-2 focus:ring-[#164B8A]/15';
const labelCls = 'block text-[11px] font-semibold text-[#0B2D5B] mb-1';

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'Playfair Display',
  'Georgia',
  'Times New Roman',
  'Arial',
  'Verdana',
];

export function SettingsView({
  activeTab,
  showMenuList = false,
  settings,
  weeklyRecords,
  receipts,
  onSelectTab,
  onShowMenuList,
  onChange,
  onSaveSettings,
  onDownloadBackup,
  onImportBackup,
  onRequestFactoryReset,
  onNotify,
  onOpenFormatEditor,
  onPreviewDocument,
  activePeriodKey,
  activePeriodLabel,
  onBack,
  isOwner = false,
}: SettingsViewProps) {
  const [otherSubTab, setOtherSubTab] = useState<
    'sektor' | 'ibadah' | 'mata-uang' | 'penomoran' | 'cetak' | 'excel' | 'cadangan' | 'keamanan'
  >('sektor');
  const [appearancePageTab, setAppearancePageTab] = useState<'login' | 'home'>('login');

  const activeMeta =
    SETTINGS_MENU_ITEMS.find((m) => m.id === activeTab) ?? SETTINGS_MENU_ITEMS[0];

  const admins = settings.appearance.admins ?? [
    { id: 'adm-1', name: 'Hadirat Lase', role: 'Admin Utama / Bendahara', phone: '' },
    { id: 'adm-2', name: 'Admin 2', role: 'Sekretaris Jemaat', phone: '' },
    { id: 'adm-3', name: 'Admin 3', role: 'Kolektan / Pencatat', phone: '' },
  ];

  const updateAppearance = (patch: Partial<ChurchSettings['appearance']>) => {
    const prevLa = settings.appearance.loginAppearance ?? {};
    const laSync: Partial<NonNullable<ChurchSettings['appearance']['loginAppearance']>> = {};
    if (patch.loginBgDataUrl !== undefined) laSync.bgImageDataUrl = patch.loginBgDataUrl;
    if (patch.loginBgOverlayOpacity !== undefined) laSync.bgOverlayOpacity = patch.loginBgOverlayOpacity;
    if (patch.loginTitle !== undefined) laSync.loginTitleText = patch.loginTitle;
    if (patch.loginSubtitle !== undefined) laSync.loginSubtitleText = patch.loginSubtitle;
    if (patch.showOwnerPhotoOnLogin !== undefined) laSync.showOwnerPhoto = patch.showOwnerPhotoOnLogin;

    onChange({
      ...settings,
      appearance: {
        ...settings.appearance,
        ...patch,
        ...(Object.keys(laSync).length > 0
          ? { loginAppearance: { ...prevLa, ...laSync } }
          : {}),
      },
    });
  };

  const part2Props = {
    settings,
    weeklyRecords,
    receipts,
    onChange,
    onSaveSettings,
    onPreviewDocument,
    activePeriodKey,
    activePeriodLabel,
    onDownloadBackup,
    onImportBackup,
    onRequestFactoryReset,
    onNotify,
  };

  const renderPage = () => {
    switch (activeTab) {
      case 'identitas-pemilik':
        return (
          <OwnerPhotoSettingsPage
            settings={settings}
            weeklyRecords={weeklyRecords}
            onChange={onChange}
            onSave={onSaveSettings}
            onNotify={onNotify}
          />
        );

      case 'judul-huruf':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelCls}>Baris 1 — Nama Sinode</label>
                <input
                  type="text"
                  value={settings.identity.synodName}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      identity: { ...settings.identity, synodName: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Baris 2 — Nama Jemaat</label>
                <input
                  type="text"
                  value={settings.identity.churchName}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      identity: { ...settings.identity, churchName: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Baris 2 — Nama Resort</label>
                <input
                  type="text"
                  value={settings.identity.resortName}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      identity: { ...settings.identity, resortName: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Jenis Huruf Judul Aplikasi</label>
                <select
                  value={settings.appearance.appTitleFontFamily ?? 'Plus Jakarta Sans'}
                  onChange={(e) => updateAppearance({ appTitleFontFamily: e.target.value })}
                  className={inputCls}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Warna Huruf Judul</label>
                <input
                  type="color"
                  value={settings.appearance.appTitleColor ?? '#0A2463'}
                  onChange={(e) => updateAppearance({ appTitleColor: e.target.value })}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-1 py-1 cursor-pointer"
                />
              </div>
              <div>
                <label className={labelCls}>
                  Ukuran Huruf ({settings.appearance.appTitleSizePx ?? 18} px)
                </label>
                <input
                  type="range"
                  min={14}
                  max={28}
                  value={settings.appearance.appTitleSizePx ?? 18}
                  onChange={(e) => updateAppearance({ appTitleSizePx: Number(e.target.value) })}
                  className="w-full accent-[#0B2D5B] mt-2"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2D5B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.appearance.appTitleBold ?? true}
                    onChange={(e) => updateAppearance({ appTitleBold: e.target.checked })}
                    className="h-4 w-4 accent-[#0B2D5B]"
                  />
                  Tebalkan Huruf Judul (Bold)
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-[#C9DFF8] bg-[#F5FAFF] p-4 space-y-3">
              <div>
                <h4 className="text-xs font-bold text-[#0A2463]">
                  Tulisan Judul Khusus Halaman Login
                </h4>
                <p className="text-[11px] text-slate-600">
                  Ubah tulisan judul dan subjudul yang tampil di dalam kotak putih pada Halaman Login.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Judul Utama Halaman Login</label>
                  <input
                    type="text"
                    value={settings.appearance.loginTitle ?? 'Buku Catatan Persembahan Kebaktian Minggu'}
                    onChange={(e) => updateAppearance({ loginTitle: e.target.value })}
                    placeholder="Buku Catatan Persembahan Kebaktian Minggu"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Subjudul Halaman Login</label>
                  <input
                    type="text"
                    value={settings.appearance.loginSubtitle ?? 'Bukti Penerimaan Persembahan Kebaktian Minggu'}
                    onChange={(e) => updateAppearance({ loginSubtitle: e.target.value })}
                    placeholder="Bukti Penerimaan Persembahan Kebaktian Minggu"
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#1D70D5] bg-gradient-to-b from-[#4EA6F7] to-[#B6E0FF] p-4 text-center space-y-2">
              <p className="text-[10.5px] font-semibold text-white">Pratinjau Judul Header &amp; Halaman Login:</p>
              <div
                style={{
                  fontFamily: settings.appearance.appTitleFontFamily ?? 'Plus Jakarta Sans',
                  color: settings.appearance.appTitleColor ?? '#0A2463',
                  fontSize: `${settings.appearance.appTitleSizePx ?? 18}px`,
                  fontWeight: settings.appearance.appTitleBold ?? true ? 800 : 500,
                }}
                className="leading-snug"
              >
                <p>{settings.identity.synodName}</p>
                <p>{settings.identity.churchName} {settings.identity.resortName}</p>
              </div>
              <div className="mx-auto inline-flex flex-col rounded-lg border border-white/80 bg-white/95 px-4 py-1.5 shadow-sm">
                <span className="text-xs font-extrabold text-[#0A2463]">
                  {settings.appearance.loginTitle?.trim() || 'Buku Catatan Persembahan Kebaktian Minggu'}
                </span>
                <span className="text-[11px] font-bold text-[#0A3D91]">
                  {settings.appearance.loginSubtitle?.trim() || 'Bukti Penerimaan Persembahan Kebaktian Minggu'}
                </span>
              </div>
            </div>
          </div>
        );

      case 'kop-tabel':
        return (
          <div className="space-y-5">
            <IdentitySettingsPage settings={settings} onChange={onChange} onNotify={onNotify} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div>
                <label className={labelCls}>Jenis Huruf Kop</label>
                <select
                  value={settings.appearance.kopFontFamily ?? 'Playfair Display'}
                  onChange={(e) => updateAppearance({ kopFontFamily: e.target.value })}
                  className={inputCls}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Warna Kop</label>
                <input
                  type="color"
                  value={settings.appearance.kopFontColor ?? '#0A2463'}
                  onChange={(e) => updateAppearance({ kopFontColor: e.target.value })}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-1 py-1 cursor-pointer"
                />
              </div>
              <div>
                <label className={labelCls}>
                  Ukuran Kop ({settings.appearance.kopFontSizePx ?? 18} px)
                </label>
                <input
                  type="range"
                  min={14}
                  max={28}
                  value={settings.appearance.kopFontSizePx ?? 18}
                  onChange={(e) => updateAppearance({ kopFontSizePx: Number(e.target.value) })}
                  className="w-full accent-[#0B2D5B] mt-2"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2D5B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.appearance.kopFontBold ?? true}
                    onChange={(e) => updateAppearance({ kopFontBold: e.target.checked })}
                    className="h-4 w-4 accent-[#0B2D5B]"
                  />
                  Tebal (Bold)
                </label>
              </div>
            </div>
          </div>
        );

      case 'logo-kop':
        return (
          <LogoStampSettingsPage
            settings={settings}
            onChange={onChange}
            onNotify={onNotify}
          />
        );

      case 'gambar-header': {
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#8EC5FF] bg-[#EFF6FF] p-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setAppearancePageTab('login')}
                  className={`rounded-lg px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                    appearancePageTab === 'login'
                      ? 'bg-[#0A3D8F] text-[#FDE047] shadow-sm'
                      : 'border border-slate-300 bg-white text-[#0A2463] hover:bg-slate-50'
                  }`}
                >
                  A. Pengaturan Tampilan Halaman Login
                </button>
                <button
                  type="button"
                  onClick={() => setAppearancePageTab('home')}
                  className={`rounded-lg px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                    appearancePageTab === 'home'
                      ? 'bg-[#0A3D8F] text-[#FDE047] shadow-sm'
                      : 'border border-slate-300 bg-white text-[#0A2463] hover:bg-slate-50'
                  }`}
                >
                  B. Pengaturan Tampilan Halaman Utama / Beranda
                </button>
              </div>
              <span className="px-2 text-[10.5px] font-semibold text-[#0A3D8F]">
                Tersimpan terpisah — tidak saling memengaruhi
              </span>
            </div>

            {appearancePageTab === 'login' ? (
              <LoginAppearanceEditor
                settings={settings}
                weeklyRecords={weeklyRecords}
                onChange={onChange}
                onSave={onSaveSettings}
                onNotify={onNotify}
              />
            ) : (
              <HomeAppearanceEditor
                settings={settings}
                onChange={onChange}
                onSave={onSaveSettings}
                onNotify={onNotify}
              />
            )}
          </div>
        );
      }

      case 'admin-tambah':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-600">
                Kelola hingga <strong>3 orang Admin / Pengelola</strong> catatan persembahan jemaat.
              </p>
              {admins.length < 3 && (
                <button
                  type="button"
                  onClick={() => {
                    updateAppearance({
                      admins: [
                        ...admins,
                        { id: `adm-${Date.now()}`, name: '', role: 'Admin', phone: '' },
                      ],
                    });
                  }}
                  className="flex items-center gap-1 rounded-lg bg-[#0B2D5B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#164B8A] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Admin
                </button>
              )}
            </div>

            <div className="space-y-3">
              {admins.map((adm, idx) => (
                <div
                  key={adm.id}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                >
                  <div>
                    <label className={labelCls}>Nama Admin {idx + 1}</label>
                    <input
                      type="text"
                      value={adm.name}
                      onChange={(e) => {
                        const next = admins.map((a) =>
                          a.id === adm.id ? { ...a, name: e.target.value } : a
                        );
                        updateAppearance({ admins: next });
                      }}
                      placeholder="Nama lengkap..."
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Jabatan / Peran</label>
                    <input
                      type="text"
                      value={adm.role}
                      onChange={(e) => {
                        const next = admins.map((a) =>
                          a.id === adm.id ? { ...a, role: e.target.value } : a
                        );
                        updateAppearance({ admins: next });
                      }}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>No. HP / WhatsApp</label>
                    <input
                      type="text"
                      value={adm.phone}
                      onChange={(e) => {
                        const next = admins.map((a) =>
                          a.id === adm.id ? { ...a, phone: e.target.value } : a
                        );
                        updateAppearance({ admins: next });
                      }}
                      placeholder="08xx-xxxx-xxxx"
                      className={inputCls}
                    />
                  </div>
                </div>
              ))}
            </div>

            <AdminAccountsPanel isOwner={isOwner} onNotify={onNotify} />
          </div>
        );

      case 'admin-hapus':
        return (
          <div className="space-y-3">
            <p className="text-xs text-slate-600">
              Ubah nama atau hapus admin dari daftar pengelola aplikasi.
            </p>
            {admins.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                Belum ada admin terdaftar. Tambahkan di menu 06.
              </div>
            ) : (
              admins.map((adm, idx) => (
                <div
                  key={adm.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                >
                  <div className="flex-1 min-w-[200px]">
                    <p className="text-xs font-bold text-[#0B2D5B]">
                      Admin {idx + 1}: {adm.name || '(Belum diberi nama)'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {adm.role} {adm.phone ? `· ${adm.phone}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectTab('admin-tambah')}
                      className="rounded-lg border border-[#164B8A]/40 bg-[#F0F5FA] px-3 py-1.5 text-xs font-semibold text-[#164B8A] hover:bg-[#E3ECF5] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateAppearance({
                          admins: admins.filter((a) => a.id !== adm.id),
                        });
                        onNotify(`Admin "${adm.name || idx + 1}" dihapus.`, 'info');
                      }}
                      className="flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              ))
            )}

            <AdminAccountsPanel isOwner={isOwner} onNotify={onNotify} />
          </div>
        );

      case 'pengaturan-lainnya':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-[#F0F5FA] p-2">
              {(
                [
                  { id: 'sektor', label: 'Lingkungan 1–17' },
                  { id: 'ibadah', label: 'Jadwal Ibadah' },
                  { id: 'mata-uang', label: 'Mata Uang & Terbilang' },
                  { id: 'penomoran', label: 'Penomoran CP/BTT' },
                  { id: 'cetak', label: 'Cetak & Kertas' },
                  { id: 'excel', label: 'Ekspor Excel' },
                  { id: 'cadangan', label: 'Cadangan JSON' },
                  { id: 'keamanan', label: 'Tampilan & PIN' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setOtherSubTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    otherSubTab === t.id
                      ? 'bg-[#0B2D5B] text-white'
                      : 'bg-white text-[#0B2D5B] hover:bg-[#E3ECF5]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {otherSubTab === 'sektor' && (
              <SectorsSettingsPage settings={settings} onChange={onChange} onNotify={onNotify} />
            )}
            {otherSubTab === 'ibadah' && (
              <ServicesSettingsPage settings={settings} onChange={onChange} onNotify={onNotify} />
            )}
            {otherSubTab === 'mata-uang' && (
              <CurrencySettingsPage settings={settings} onChange={onChange} onNotify={onNotify} />
            )}
            {otherSubTab === 'penomoran' && <NumberingSettingsPage {...part2Props} />}
            {otherSubTab === 'cetak' && <PrintSettingsPage {...part2Props} />}
            {otherSubTab === 'excel' && <ExcelSettingsPage {...part2Props} />}
            {otherSubTab === 'cadangan' && <BackupSettingsPage {...part2Props} />}
            {otherSubTab === 'keamanan' && (
              <>
                <AppearanceSecuritySettingsPage {...part2Props} />
                {isOwner && <OwnerAccountCard onNotify={onNotify} />}
                <AdminAccountsPanel isOwner={isOwner} onNotify={onNotify} />
              </>
            )}
          </div>
        );

      case 'struktur-tabel':
        return (
          <div className="space-y-4">
            {onOpenFormatEditor && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DEC26B] bg-[#FBF5E1] px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-[#0B2D5B]">
                    Pengaturan Kertas, Margin, Huruf &amp; Warna Tabel Mingguan A–H
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Atur A4/F4/kustom, Portrait/Landscape, margin atas/bawah/kiri/kanan, font tiap bagian, garis, tinggi baris, dan lebar kolom.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenFormatEditor('weekly')}
                  className="rounded-lg bg-[#0B2D5B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#164B8A] cursor-pointer whitespace-nowrap"
                >
                  Atur Kertas &amp; Format Tabel
                </button>
              </div>
            )}
            <TableStructureSettingsPage settings={settings} onChange={onChange} onNotify={onNotify} />
          </div>
        );

      case 'ttd-mingguan':
        return <OfficialsSettingsPage settings={settings} onChange={onChange} onNotify={onNotify} />;

      case 'ttd-bukti':
        return (
          <div className="space-y-6">
            {onOpenFormatEditor && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DEC26B] bg-[#FBF5E1] px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-[#0B2D5B]">
                    Pengaturan Kertas, Margin &amp; Huruf Bukti Tanda Terima
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Atur ukuran kertas, margin, jenis huruf, ukuran, warna, tebal, miring, dan perataan setiap elemen Bukti Tanda Terima.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenFormatEditor('receipt')}
                  className="rounded-lg bg-[#0B2D5B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#164B8A] cursor-pointer whitespace-nowrap"
                >
                  Atur Kertas &amp; Format Bukti
                </button>
              </div>
            )}
            <ReceiptTemplateSettingsPage {...part2Props} />
            <div className="border-t border-slate-200 pt-4">
              <h4 className="text-xs font-bold text-[#0B2D5B] mb-3">
                Nama &amp; Tanda Tangan Digital Pejabat
              </h4>
              <OfficialsSettingsPage settings={settings} onChange={onChange} onNotify={onNotify} />
            </div>
          </div>
        );

      case 'ttd-rekap':
        return (
          <div className="space-y-4">
            <OfficialsSettingsPage settings={settings} onChange={onChange} onNotify={onNotify} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-200 pt-4">
              <div>
                <label className={labelCls}>Tempat Penandatanganan Laporan Rekap</label>
                <input
                  type="text"
                  value={settings.print.placeOfSigning}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      print: { ...settings.print, placeOfSigning: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Catatan Kaki Pengesahan Rekap</label>
                <input
                  type="text"
                  value={settings.print.footerNote}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      print: { ...settings.print, footerNote: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        );

      case 'tanggal-tahun': {
        const activeDateVal = settings.appearance.activeFromDate ?? '2026-01-01';
        const parsedDay = new Date(`${activeDateVal}T12:00:00`);
        const dayName = Number.isNaN(parsedDay.getTime())
          ? '-'
          : parsedDay.toLocaleDateString('id-ID', { weekday: 'long' });
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className={labelCls}>Hari</label>
                <input
                  type="text"
                  readOnly
                  value={dayName}
                  className={`${inputCls} bg-slate-50 font-semibold text-[#0A2463] capitalize`}
                />
              </div>
              <div>
                <label className={labelCls}>Tanggal</label>
                <input
                  type="date"
                  value={activeDateVal}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    const yr = parseInt(nextDate.slice(0, 4), 10);
                    updateAppearance({
                      activeFromDate: nextDate,
                      ...(Number.isFinite(yr) ? { activeYear: yr } : {}),
                    });
                  }}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tahun</label>
                <input
                  type="number"
                  min={2020}
                  max={2100}
                  value={settings.appearance.activeYear ?? 2026}
                  onChange={(e) =>
                    updateAppearance({
                      activeYear: parseInt(e.target.value || '2026', 10),
                    })
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
            <NumberingSettingsPage {...part2Props} />
          </div>
        );
      }
    }
  };

  if (showMenuList) {
    return (
      <div className="space-y-4">
        {onBack && <BackButton onClick={onBack} />}

        <div className="rounded-xl border-2 border-[#C9A227] bg-gradient-to-r from-[#0A2F7A] via-[#124DA8] to-[#0A2F7A] px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#FDE047] bg-white/15">
              <SettingsIcon className="h-5 w-5 text-[#FDE047]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-sans text-sm sm:text-base font-bold leading-snug">
                Daftar Semua Submenu Pengaturan ({SETTINGS_MENU_ITEMS.length} Menu)
              </h2>
              <p className="text-[11px] text-blue-100">
                Pilih salah satu submenu di bawah ini atau di panel menu sebelah kiri untuk membuka halaman pengaturannya.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSaveSettings}
            className="flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-[#0A2463] hover:bg-[#DEC26B] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Pengaturan
          </button>
        </div>

        <div className="rounded-xl border-2 border-[#1D70D5] bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {SETTINGS_MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[#C9DFF8] bg-[#F5FAFF] px-3.5 py-2.5 text-left hover:border-[#0C5BC4] hover:bg-[#E6F2FF] transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0A3D8F] text-[10.5px] font-bold text-[#FDE047]">
                    {item.number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0A2463] leading-snug">
                      {item.label}
                    </p>
                    <p className="text-[10.5px] text-slate-600 mt-0.5 leading-snug">
                      {item.shortDesc}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#0A3D8F] group-hover:translate-x-0.5 transition-transform" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {(onBack || onShowMenuList) && (
        <BackButton onClick={onBack ?? onShowMenuList!} />
      )}

      <div className="rounded-xl border-2 border-[#C9A227] bg-gradient-to-r from-[#0A2F7A] via-[#124DA8] to-[#0A2F7A] px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#FDE047] bg-white/15">
            <SettingsIcon className="h-5 w-5 text-[#FDE047]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-sans text-sm sm:text-base font-bold leading-snug truncate">
              {activeMeta.number}. {activeMeta.label}
            </h2>
            <p className="text-[11px] text-blue-100 truncate">{activeMeta.shortDesc}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSaveSettings}
            className="flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-[#0A2463] hover:bg-[#DEC26B] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Pengaturan
          </button>
        </div>
      </div>

      <div className="rounded-xl border-2 border-[#1D70D5] bg-white p-5 shadow-sm">
        {renderPage()}
      </div>
    </div>
  );
}
