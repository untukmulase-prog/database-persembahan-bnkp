import { useRef, useState } from 'react';
import {
  Eye,
  Image as ImageIcon,
  LayoutTemplate,
  Palette,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import type { ChurchSettings } from '../../types/church';
import {
  ALIGN_PRESETS_9,
  DEFAULT_HOME_APPEARANCE,
  HOME_THEME_PRESETS,
  buildBgImageStyle,
  mergeHomeAppearance,
  type HomeAlignX,
  type HomeAppearanceConfig,
  type HomeBgFitMode,
  type HomeFontScale,
  type HomePhotoShape,
} from '../../types/homeAppearance';
import { hexToRgba } from '../../types/loginAppearance';
import { readImageFileAsDataUrl } from '../../utils/format';
import { ChurchLogo } from '../ChurchLogo';
import { ReferenceWelcomePanel } from '../ReferenceWelcomePanel';

interface HomeAppearanceEditorProps {
  settings: ChurchSettings;
  onChange: (next: ChurchSettings) => void;
  onSave?: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type HomeEditorTab = 'header-bg' | 'welcome-bg' | 'colors' | 'media' | 'layout' | 'sidebar-theme';

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0C5BC4] focus:outline-none focus:ring-2 focus:ring-[#0C5BC4]/15';
const labelCls = 'block text-[11px] font-semibold text-[#0A2463] mb-1';

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#0A2463';
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-10 shrink-0 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} font-mono`}
        />
      </div>
    </div>
  );
}

function RangeNumField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = 'px',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <label className={labelCls}>
        {label} ({value}
        {unit})
      </label>
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 accent-[#0A3D8F]"
        />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) onChange(Math.max(min, Math.min(max, v)));
          }}
          className="w-16 rounded-md border border-slate-300 bg-white px-1.5 py-1 text-[11px] font-mono text-right text-[#0A2463]"
        />
      </div>
    </div>
  );
}

export function HomeAppearanceEditor({
  settings,
  onChange,
  onSave,
  onNotify,
}: HomeAppearanceEditorProps) {
  const [activeTab, setActiveTab] = useState<HomeEditorTab>('header-bg');
  const [showPreview, setShowPreview] = useState(true);
  const headerBgRef = useRef<HTMLInputElement>(null);
  const welcomeBgRef = useRef<HTMLInputElement>(null);

  const ha = mergeHomeAppearance(settings);

  // Strictly only modifies homeAppearance (+ legacy headerBannerDataUrl) — NEVER touches loginAppearance!
  const patch = (partial: Partial<HomeAppearanceConfig>) => {
    const nextHa: HomeAppearanceConfig = { ...ha, ...partial };
    onChange({
      ...settings,
      appearance: {
        ...settings.appearance,
        ...(partial.headerBgImageDataUrl !== undefined
          ? { headerBannerDataUrl: nextHa.headerBgImageDataUrl }
          : {}),
        homeAppearance: nextHa,
      },
    });
  };

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'headerBgImageDataUrl' | 'welcomeBgImageDataUrl',
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, atau WEBP).', 'error');
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 1440, 0.85, false);
      patch({ [field]: dataUrl });
      onNotify(`${label} dimuat. Klik SIMPAN PERUBAHAN agar tersimpan permanen.`, 'success');
    } catch {
      onNotify(`Gagal memuat ${label.toLowerCase()}.`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = () => {
    onChange({
      ...settings,
      appearance: {
        ...settings.appearance,
        headerBannerDataUrl: '',
        homeAppearance: { ...DEFAULT_HOME_APPEARANCE },
      },
    });
    onNotify(
      'Tampilan Halaman Utama / Beranda dikembalikan ke standar (Halaman Login, Logo Gereja, dan Foto Pemilik tetap aman).',
      'info'
    );
  };

  const tabs: Array<{ id: HomeEditorTab; label: string; icon: typeof ImageIcon }> = [
    { id: 'sidebar-theme', label: '1. Tema & Sidebar', icon: Palette },
    { id: 'header-bg', label: '2. Latar Header', icon: ImageIcon },
    { id: 'welcome-bg', label: '3. Latar Beranda', icon: ImageIcon },
    { id: 'colors', label: '4. Warna Latar', icon: Palette },
    { id: 'media', label: '5. Logo & Foto Pemilik', icon: User },
    { id: 'layout', label: '6. Jarak & Tata Letak', icon: LayoutTemplate },
  ];

  const previewSettings: ChurchSettings = {
    ...settings,
    appearance: {
      ...settings.appearance,
      headerBannerDataUrl: ha.headerBgImageDataUrl,
      homeAppearance: ha,
    },
  };

  const ownerShapeCls =
    ha.ownerPhotoShape === 'circle'
      ? 'rounded-full'
      : ha.ownerPhotoShape === 'square'
      ? 'rounded-sm'
      : 'rounded-xl';

  return (
    <div className="space-y-4 rounded-xl border-2 border-[#8EC5FF] bg-[#F4F9FF] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE4FC] pb-3">
        <div>
          <h4 className="text-sm font-extrabold text-[#0A2463]">
            Pengaturan Tampilan Halaman Utama / Beranda Aplikasi
          </h4>
          <p className="text-[11px] text-slate-600">
            Terpisah sepenuhnya dari pengaturan Halaman Login. Mengubah tampilan Beranda tidak mengubah Halaman Login.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0C5BC4] bg-white px-3 py-1.5 text-xs font-bold text-[#0A3D8F] hover:bg-[#EFF6FF] cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPreview ? 'Sembunyikan Pratinjau' : 'Pratinjau Beranda'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            KEMBALIKAN PENGATURAN
          </button>
          <button
            type="button"
            onClick={() => {
              if (onSave) {
                onSave();
              } else {
                onNotify('Klik Simpan Pengaturan di bagian atas untuk menyimpan permanen.', 'info');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-3.5 py-1.5 text-xs font-extrabold text-[#0A2463] hover:bg-[#DEC26B] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            SIMPAN PERUBAHAN
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0A3D8F] text-[#FDE047] shadow-sm'
                  : 'border border-slate-300 bg-white text-[#0A2463] hover:bg-[#EFF6FF]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        {/* TAB 1: Header Background */}
        {activeTab === 'header-bg' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#0A2463]">Gambar Latar Header Beranda</p>
                <p className="text-[11px] text-slate-600">
                  Pilih cara gambar tampil (cover, contain, atau ukuran khusus), zoom, serta posisinya tanpa mengubah proporsi.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => headerBgRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A3D8F] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-[#FDE047]" />
                  {ha.headerBgImageDataUrl ? 'Ganti Gambar Header' : 'Unggah Gambar Header'}
                </button>
                {ha.headerBgImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => patch({ headerBgImageDataUrl: '' })}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                )}
              </div>
              <input
                ref={headerBgRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload(e, 'headerBgImageDataUrl', 'Gambar Latar Header')}
              />
            </div>

            {ha.headerBgImageDataUrl && (
              <div className="space-y-3 border-t border-slate-200 pt-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className={labelCls}>Mode Tampilan Gambar</label>
                    <select
                      value={ha.headerBgFit}
                      onChange={(e) => patch({ headerBgFit: e.target.value as HomeBgFitMode })}
                      className={inputCls}
                    >
                      <option value="cover">Penuh Proporsional (Cover)</option>
                      <option value="contain">Utuh Tanpa Terpotong (Contain)</option>
                      <option value="custom">Ukuran Khusus (Custom %)</option>
                    </select>
                  </div>
                  <ColorField
                    label="Warna Lapisan Header"
                    value={ha.headerBgOverlayColor}
                    onChange={(v) => patch({ headerBgOverlayColor: v })}
                  />
                  <RangeNumField
                    label="Kepekatan Lapisan"
                    value={ha.headerBgOverlayOpacity}
                    min={0}
                    max={95}
                    unit="%"
                    onChange={(v) => patch({ headerBgOverlayOpacity: v })}
                  />
                </div>

                {ha.headerBgFit === 'custom' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-[#C9DFF8] bg-[#F5FAFF] p-3">
                    <RangeNumField
                      label="Lebar Gambar Khusus"
                      value={ha.headerBgWidthPercent}
                      min={20}
                      max={250}
                      unit="%"
                      onChange={(v) => patch({ headerBgWidthPercent: v })}
                    />
                    <RangeNumField
                      label="Tinggi Gambar (0 = Otomatis Proporsional)"
                      value={ha.headerBgHeightPercent}
                      min={0}
                      max={250}
                      unit="%"
                      onChange={(v) => patch({ headerBgHeightPercent: v })}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <RangeNumField
                    label="Zoom Gambar"
                    value={ha.headerBgZoomPercent}
                    min={50}
                    max={250}
                    unit="%"
                    onChange={(v) => patch({ headerBgZoomPercent: v })}
                  />
                  <RangeNumField
                    label="Posisi Kiri–Kanan (X)"
                    value={ha.headerBgPosX}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => patch({ headerBgPosX: v })}
                  />
                  <RangeNumField
                    label="Posisi Atas–Bawah (Y)"
                    value={ha.headerBgPosY}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => patch({ headerBgPosY: v })}
                  />
                </div>

                <div>
                  <p className={labelCls}>Perataan Cepat Gambar Header</p>
                  <div className="grid grid-cols-3 gap-1.5 max-w-sm">
                    {ALIGN_PRESETS_9.map((pt) => {
                      const active = ha.headerBgPosX === pt.x && ha.headerBgPosY === pt.y;
                      return (
                        <button
                          key={pt.label}
                          type="button"
                          onClick={() => patch({ headerBgPosX: pt.x, headerBgPosY: pt.y })}
                          className={`rounded-md border px-2 py-1 text-[10.5px] font-bold cursor-pointer ${
                            active
                              ? 'border-[#0A3D8F] bg-[#0A3D8F] text-[#FDE047]'
                              : 'border-slate-300 bg-white text-[#0A2463] hover:bg-[#EFF6FF]'
                          }`}
                        >
                          {pt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Welcome / Main Beranda Background */}
        {activeTab === 'welcome-bg' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#0A2463]">Gambar Latar Panel Utama Beranda</p>
                <p className="text-[11px] text-slate-600">
                  Opsional. Tampil khusus pada panel kanan halaman awal Beranda setelah login (terpisah dari Header &amp; Halaman Login).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => welcomeBgRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A3D8F] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-[#FDE047]" />
                  {ha.welcomeBgImageDataUrl ? 'Ganti Gambar Beranda' : 'Unggah Gambar Beranda'}
                </button>
                {ha.welcomeBgImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => patch({ welcomeBgImageDataUrl: '' })}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                )}
              </div>
              <input
                ref={welcomeBgRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload(e, 'welcomeBgImageDataUrl', 'Gambar Latar Beranda')}
              />
            </div>

            {ha.welcomeBgImageDataUrl && (
              <div className="space-y-3 border-t border-slate-200 pt-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className={labelCls}>Mode Tampilan Gambar</label>
                    <select
                      value={ha.welcomeBgFit}
                      onChange={(e) => patch({ welcomeBgFit: e.target.value as HomeBgFitMode })}
                      className={inputCls}
                    >
                      <option value="cover">Penuh Proporsional (Cover)</option>
                      <option value="contain">Utuh Tanpa Terpotong (Contain)</option>
                      <option value="custom">Ukuran Khusus (Custom %)</option>
                    </select>
                  </div>
                  <ColorField
                    label="Warna Lapisan Beranda"
                    value={ha.welcomeBgOverlayColor}
                    onChange={(v) => patch({ welcomeBgOverlayColor: v })}
                  />
                  <RangeNumField
                    label="Kepekatan Lapisan"
                    value={ha.welcomeBgOverlayOpacity}
                    min={0}
                    max={95}
                    unit="%"
                    onChange={(v) => patch({ welcomeBgOverlayOpacity: v })}
                  />
                </div>

                {ha.welcomeBgFit === 'custom' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-[#C9DFF8] bg-[#F5FAFF] p-3">
                    <RangeNumField
                      label="Lebar Gambar Khusus"
                      value={ha.welcomeBgWidthPercent}
                      min={20}
                      max={250}
                      unit="%"
                      onChange={(v) => patch({ welcomeBgWidthPercent: v })}
                    />
                    <RangeNumField
                      label="Tinggi Gambar (0 = Otomatis Proporsional)"
                      value={ha.welcomeBgHeightPercent}
                      min={0}
                      max={250}
                      unit="%"
                      onChange={(v) => patch({ welcomeBgHeightPercent: v })}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <RangeNumField
                    label="Zoom Gambar"
                    value={ha.welcomeBgZoomPercent}
                    min={50}
                    max={250}
                    unit="%"
                    onChange={(v) => patch({ welcomeBgZoomPercent: v })}
                  />
                  <RangeNumField
                    label="Posisi Kiri–Kanan (X)"
                    value={ha.welcomeBgPosX}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => patch({ welcomeBgPosX: v })}
                  />
                  <RangeNumField
                    label="Posisi Atas–Bawah (Y)"
                    value={ha.welcomeBgPosY}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => patch({ welcomeBgPosY: v })}
                  />
                </div>

                <div>
                  <p className={labelCls}>Perataan Cepat Gambar Beranda</p>
                  <div className="grid grid-cols-3 gap-1.5 max-w-sm">
                    {ALIGN_PRESETS_9.map((pt) => {
                      const active = ha.welcomeBgPosX === pt.x && ha.welcomeBgPosY === pt.y;
                      return (
                        <button
                          key={pt.label}
                          type="button"
                          onClick={() => patch({ welcomeBgPosX: pt.x, welcomeBgPosY: pt.y })}
                          className={`rounded-md border px-2 py-1 text-[10.5px] font-bold cursor-pointer ${
                            active
                              ? 'border-[#0A3D8F] bg-[#0A3D8F] text-[#FDE047]'
                              : 'border-slate-300 bg-white text-[#0A2463] hover:bg-[#EFF6FF]'
                          }`}
                        >
                          {pt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Background Colors */}
        {activeTab === 'colors' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-[#0A2463] mb-2">Warna Latar Luar Halaman &amp; Bingkai</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <ColorField label="Latar Atas" value={ha.pageBgTop} onChange={(v) => patch({ pageBgTop: v })} />
                <ColorField label="Latar Tengah" value={ha.pageBgMid} onChange={(v) => patch({ pageBgMid: v })} />
                <ColorField label="Latar Bawah" value={ha.pageBgBottom} onChange={(v) => patch({ pageBgBottom: v })} />
                <ColorField label="Latar Dalam Bingkai" value={ha.frameBgColor} onChange={(v) => patch({ frameBgColor: v })} />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-[#0A2463] mb-2">Warna Gradasi Header Beranda</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <ColorField label="Header Atas" value={ha.headerBgTop} onChange={(v) => patch({ headerBgTop: v })} />
                <ColorField label="Header Tengah" value={ha.headerBgMid} onChange={(v) => patch({ headerBgMid: v })} />
                <ColorField label="Header Bawah" value={ha.headerBgBottom} onChange={(v) => patch({ headerBgBottom: v })} />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-[#0A2463] mb-2">Warna Gradasi Panel Beranda</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <ColorField label="Panel Atas" value={ha.welcomeBgTop} onChange={(v) => patch({ welcomeBgTop: v })} />
                <ColorField label="Panel Tengah" value={ha.welcomeBgMid} onChange={(v) => patch({ welcomeBgMid: v })} />
                <ColorField label="Panel Bawah" value={ha.welcomeBgBottom} onChange={(v) => patch({ welcomeBgBottom: v })} />
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Logo & Owner Photo (separate from Login) */}
        {activeTab === 'media' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-[#DEC26B] bg-[#FFFBEB]/60 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-[#0A2463]">Logo Gereja di Beranda</p>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0A2463] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ha.showChurchLogo}
                    onChange={(e) => patch({ showChurchLogo: e.target.checked })}
                    className="accent-[#0A3D8F]"
                  />
                  Tampilkan
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <RangeNumField label="Ukuran Logo" value={ha.logoSizePx} min={28} max={130} onChange={(v) => patch({ logoSizePx: v })} />
                <div>
                  <label className={labelCls}>Posisi Logo</label>
                  <select
                    value={ha.logoPosition}
                    onChange={(e) => patch({ logoPosition: e.target.value as HomeAlignX })}
                    className={inputCls}
                  >
                    <option value="left">Kiri</option>
                    <option value="center">Tengah</option>
                    <option value="right">Kanan</option>
                  </select>
                </div>
                <RangeNumField label="Geser Logo X" value={ha.logoOffsetX} min={-200} max={200} onChange={(v) => patch({ logoOffsetX: v })} />
                <RangeNumField label="Geser Logo Y" value={ha.logoOffsetY} min={-80} max={80} onChange={(v) => patch({ logoOffsetY: v })} />
              </div>
            </section>

            <section className="rounded-xl border border-[#C9DFF8] bg-[#F5FAFF] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-[#0A2463]">Foto Pemilik di Beranda</p>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0A2463] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ha.showOwnerPhoto}
                    onChange={(e) => patch({ showOwnerPhoto: e.target.checked })}
                    className="accent-[#0A3D8F]"
                  />
                  Tampilkan
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <RangeNumField label="Ukuran Foto" value={ha.ownerPhotoSizePx} min={44} max={140} onChange={(v) => patch({ ownerPhotoSizePx: v })} />
                <div>
                  <label className={labelCls}>Bentuk Foto</label>
                  <select
                    value={ha.ownerPhotoShape}
                    onChange={(e) => patch({ ownerPhotoShape: e.target.value as HomePhotoShape })}
                    className={inputCls}
                  >
                    <option value="rounded">Membulat</option>
                    <option value="circle">Lingkaran</option>
                    <option value="square">Kotak</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Posisi Foto</label>
                  <select
                    value={ha.ownerPhotoPosition}
                    onChange={(e) => patch({ ownerPhotoPosition: e.target.value as HomeAlignX })}
                    className={inputCls}
                  >
                    <option value="left">Kiri (Standar)</option>
                    <option value="center">Tengah (Atas Judul)</option>
                    <option value="right">Kanan</option>
                  </select>
                </div>
                <RangeNumField label="Geser Foto X" value={ha.ownerPhotoOffsetX} min={-200} max={200} onChange={(v) => patch({ ownerPhotoOffsetX: v })} />
                <RangeNumField label="Geser Foto Y" value={ha.ownerPhotoOffsetY} min={-80} max={80} onChange={(v) => patch({ ownerPhotoOffsetY: v })} />
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: Spacing & Layout */}
        {activeTab === 'layout' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <RangeNumField label="Jarak Tepi Luar Halaman" value={ha.pagePaddingPx} min={0} max={40} onChange={(v) => patch({ pagePaddingPx: v })} />
              <RangeNumField label="Padding Vertikal Header" value={ha.headerPaddingY} min={6} max={48} onChange={(v) => patch({ headerPaddingY: v })} />
              <RangeNumField label="Jarak Antar Panel" value={ha.contentGapPx} min={4} max={32} onChange={(v) => patch({ contentGapPx: v })} />
              <RangeNumField label="Padding Isi Beranda" value={ha.contentPaddingPx} min={4} max={32} onChange={(v) => patch({ contentPaddingPx: v })} />
            </div>
            <div className="flex flex-wrap gap-5 pt-2 border-t border-slate-200">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ha.showDefaultHeaderWaves}
                  onChange={(e) => patch({ showDefaultHeaderWaves: e.target.checked })}
                  className="accent-[#0A3D8F]"
                />
                Tampilkan Gelombang Awan/Emas Header
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ha.showDefaultChurchSketch}
                  onChange={(e) => patch({ showDefaultChurchSketch: e.target.checked })}
                  className="accent-[#0A3D8F]"
                />
                Tampilkan Ilustrasi Gedung Gereja
              </label>
            </div>
          </div>
        )}

        {/* TAB 6: Theme Presets, Sidebar, Header Text & UI Font Scale */}
        {activeTab === 'sidebar-theme' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-[#0A2463] mb-2">
                Pilihan Tema Warna Cepat (Navy, Biru Terang, Emas, Putih)
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {HOME_THEME_PRESETS.map((preset) => {
                  const active = ha.themePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => patch(preset.patch)}
                      className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#C9A227] bg-[#FFFBEB] ring-1 ring-[#C9A227]'
                          : 'border-slate-200 bg-white hover:border-[#164B8A] hover:bg-[#F5F9FF]'
                      }`}
                    >
                      <div className="flex w-full items-center gap-1.5">
                        <span
                          className="h-5 w-5 rounded border border-white/40 shadow-sm"
                          style={{ backgroundColor: preset.patch.sidebarBgColor }}
                        />
                        <span
                          className="h-5 w-5 rounded border border-slate-200"
                          style={{ backgroundColor: preset.patch.welcomeBgMid }}
                        />
                        <span
                          className="h-5 w-5 rounded border border-slate-200"
                          style={{ backgroundColor: preset.patch.sidebarAccentColor }}
                        />
                        <span
                          className="h-5 w-5 rounded border border-slate-200"
                          style={{ backgroundColor: preset.patch.frameBgColor }}
                        />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#0B2D5B]">{preset.label}</p>
                        <p className="mt-0.5 text-[10.5px] leading-snug text-slate-600">
                          {preset.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <p className="text-xs font-bold text-[#0A2463] mb-2">
                Pengaturan Sidebar Kiri &amp; Header Atas
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <ColorField
                  label="Warna Sidebar Kiri"
                  value={ha.sidebarBgColor}
                  onChange={(v) => patch({ sidebarBgColor: v })}
                />
                <ColorField
                  label="Warna Teks Sidebar"
                  value={ha.sidebarTextColor}
                  onChange={(v) => patch({ sidebarTextColor: v })}
                />
                <ColorField
                  label="Warna Aksen Emas / Aktif"
                  value={ha.sidebarAccentColor}
                  onChange={(v) => patch({ sidebarAccentColor: v })}
                />
                <ColorField
                  label="Warna Teks Header"
                  value={ha.headerTextColor}
                  onChange={(v) => patch({ headerTextColor: v })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-slate-200 pt-4">
              <RangeNumField
                label="Lebar Sidebar (Desktop)"
                value={ha.sidebarWidthPx}
                min={220}
                max={340}
                onChange={(v) => patch({ sidebarWidthPx: v })}
              />
              <div>
                <label className={labelCls}>Skala Ukuran Tulisan Aplikasi</label>
                <select
                  value={ha.uiFontScale}
                  onChange={(e) => patch({ uiFontScale: e.target.value as HomeFontScale })}
                  className={inputCls}
                >
                  <option value="compact">Ringkas (Lebih Banyak Data Terlihat)</option>
                  <option value="normal">Normal (Standar Nyaman)</option>
                  <option value="comfortable">Besar &amp; Jelas (Mudah Dibaca)</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Live Preview BEFORE Saving */}
      {showPreview && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-[#0A2463]">
              Pratinjau Langsung Header &amp; Beranda (Sebelum Disimpan)
            </p>
            <span className="text-[10.5px] text-slate-500">
              Terpisah dari pratinjau Halaman Login
            </span>
          </div>
          <div
            className="overflow-hidden rounded-xl border-2 border-[#0C5BC4] shadow-md"
            style={{
              background: `linear-gradient(180deg, ${ha.pageBgTop} 0%, ${ha.pageBgMid} 50%, ${ha.pageBgBottom} 100%)`,
              padding: `${Math.min(20, ha.pagePaddingPx)}px`,
            }}
          >
            <div
              className="overflow-hidden rounded-lg border border-[#0C5BC4]"
              style={{ backgroundColor: ha.frameBgColor }}
            >
              {/* Preview Header */}
              <div
                className="relative overflow-hidden border-b-2 border-[#1D70D5]"
                style={{
                  background: `linear-gradient(180deg, ${ha.headerBgTop} 0%, ${ha.headerBgMid} 55%, ${ha.headerBgBottom} 100%)`,
                  paddingTop: `${ha.headerPaddingY}px`,
                  paddingBottom: `${ha.headerPaddingY}px`,
                  paddingLeft: '14px',
                  paddingRight: '14px',
                }}
              >
                {ha.headerBgImageDataUrl && (
                  <>
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={buildBgImageStyle({
                        src: ha.headerBgImageDataUrl,
                        fit: ha.headerBgFit,
                        widthPercent: ha.headerBgWidthPercent,
                        heightPercent: ha.headerBgHeightPercent,
                        zoomPercent: ha.headerBgZoomPercent,
                        posX: ha.headerBgPosX,
                        posY: ha.headerBgPosY,
                      })}
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundColor: hexToRgba(ha.headerBgOverlayColor, ha.headerBgOverlayOpacity),
                      }}
                    />
                  </>
                )}
                <div className="relative z-10 flex items-center justify-between gap-3">
                  {ha.showOwnerPhoto && ha.ownerPhotoPosition === 'left' && (
                    <div
                      className={`shrink-0 overflow-hidden border-2 border-[#0C5BC4] bg-white ${ownerShapeCls}`}
                      style={{
                        width: Math.min(80, ha.ownerPhotoSizePx),
                        height: Math.min(80, ha.ownerPhotoSizePx),
                        transform: `translate(${ha.ownerPhotoOffsetX}px, ${ha.ownerPhotoOffsetY}px)`,
                      }}
                    >
                      {settings.media.ownerPhotoDataUrl ? (
                        <img src={settings.media.ownerPhotoDataUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[9px] font-bold text-[#0A2463]">
                          Foto
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex-1 text-center">
                    <p className="text-[11px] font-extrabold uppercase text-[#0A2463] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
                      {settings.identity.synodName}
                    </p>
                    <p className="text-sm font-extrabold uppercase text-[#0A2463] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
                      {settings.identity.churchName} {settings.identity.resortName}
                    </p>
                    {ha.showChurchLogo && (
                      <div
                        className={`mt-1 flex ${
                          ha.logoPosition === 'left'
                            ? 'justify-start'
                            : ha.logoPosition === 'right'
                            ? 'justify-end'
                            : 'justify-center'
                        }`}
                        style={{ transform: `translate(${ha.logoOffsetX}px, ${ha.logoOffsetY}px)` }}
                      >
                        <ChurchLogo logoDataUrl={settings.media.logoDataUrl} size={Math.min(72, ha.logoSizePx)} />
                      </div>
                    )}
                  </div>
                  {ha.showOwnerPhoto && ha.ownerPhotoPosition === 'right' && (
                    <div
                      className={`shrink-0 overflow-hidden border-2 border-[#0C5BC4] bg-white ${ownerShapeCls}`}
                      style={{
                        width: Math.min(80, ha.ownerPhotoSizePx),
                        height: Math.min(80, ha.ownerPhotoSizePx),
                        transform: `translate(${ha.ownerPhotoOffsetX}px, ${ha.ownerPhotoOffsetY}px)`,
                      }}
                    >
                      {settings.media.ownerPhotoDataUrl ? (
                        <img src={settings.media.ownerPhotoDataUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[9px] font-bold text-[#0A2463]">
                          Foto
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Preview Welcome Panel */}
              <div style={{ padding: `${Math.min(18, ha.contentPaddingPx)}px` }}>
                <ReferenceWelcomePanel
                  settings={previewSettings}
                  onOpenWeeklyTable={() => {}}
                  onOpenReceipt={() => {}}
                  onOpenReports={() => {}}
                  onExportExcel={() => {}}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
