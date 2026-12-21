import { useRef, useState } from 'react';
import {
  Eye,
  Image as ImageIcon,
  LayoutTemplate,
  Palette,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Square,
  Trash2,
  Type,
  Upload,
  User,
} from 'lucide-react';
import type { ChurchSettings, WeeklyRecord } from '../../types/church';
import {
  DEFAULT_LOGIN_APPEARANCE,
  mergeLoginAppearance,
  type LoginAlignX,
  type LoginAlignY,
  type LoginAppearanceConfig,
  type LoginImageFit,
  type LoginLayoutMode,
  type LoginPhotoShape,
} from '../../types/loginAppearance';
import { ALIGN_PRESETS_9 } from '../../types/homeAppearance';
import { FONT_FAMILY_OPTIONS } from '../../utils/documentFormat';
import { readImageFileAsDataUrl } from '../../utils/format';
import { LoginScreen } from '../LoginScreen';

interface LoginAppearanceEditorProps {
  settings: ChurchSettings;
  weeklyRecords?: WeeklyRecord[];
  onChange: (next: ChurchSettings) => void;
  onSave?: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type EditorTab = 'bg' | 'media' | 'text' | 'card' | 'controls' | 'layout' | 'global';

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

export function LoginAppearanceEditor({
  settings,
  weeklyRecords = [],
  onChange,
  onSave,
  onNotify,
}: LoginAppearanceEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('bg');
  const [showPreview, setShowPreview] = useState(true);
  const bgFileRef = useRef<HTMLInputElement>(null);
  const ownerPhotoFileRef = useRef<HTMLInputElement>(null);

  const la = mergeLoginAppearance(settings);

  const patch = (partial: Partial<LoginAppearanceConfig>) => {
    const nextLa: LoginAppearanceConfig = { ...la, ...partial };
    // Keep legacy fields synchronized so older settings screens & views stay consistent
    onChange({
      ...settings,
      media: {
        ...settings.media,
        ...(partial.ownerPhotoShape ? { ownerPhotoShape: partial.ownerPhotoShape } : {}),
      },
      appearance: {
        ...settings.appearance,
        loginBgDataUrl: nextLa.bgImageDataUrl,
        loginBgOverlayOpacity: nextLa.bgOverlayOpacity,
        loginTitle: nextLa.loginTitleText,
        loginSubtitle: nextLa.loginSubtitleText,
        showOwnerPhotoOnLogin: nextLa.showOwnerPhoto,
        loginAppearance: nextLa,
      },
    });
  };

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, atau WEBP).', 'error');
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 1440, 0.82, false);
      patch({ bgImageDataUrl: dataUrl });
      onNotify('Gambar latar belakang login dimuat. Klik SIMPAN PERUBAHAN agar tersimpan permanen.', 'success');
    } catch {
      onNotify('Gagal memuat gambar latar login.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleOwnerPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, atau WEBP).', 'error');
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 520, 0.88, false);
      onChange({
        ...settings,
        media: { ...settings.media, ownerPhotoDataUrl: dataUrl },
      });
      onNotify('Foto pemilik diperbarui (terpisah dari Logo Gereja). Klik SIMPAN PERUBAHAN.', 'success');
    } catch {
      onNotify('Gagal memuat foto pemilik.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const applyGlobalToAll = () => {
    patch({
      synodFontFamily: la.globalFontFamily,
      churchTitleFontFamily: la.globalFontFamily,
      loginTitleFontFamily: la.globalFontFamily,
      loginSubtitleFontFamily: la.globalFontFamily,
      loginTitleColor: la.globalTextColor,
      cardHeadingColor: la.globalTextColor,
      labelColor: la.globalTextColor,
      inputTextColor: la.globalTextColor,
      synodBold: la.globalBold || la.synodBold,
      churchTitleBold: la.globalBold || la.churchTitleBold,
      loginTitleBold: la.globalBold || la.loginTitleBold,
      cardRingColor: la.accentColor,
      ownerPhotoRingColor: la.accentColor,
      logoRingColor: la.accentColor,
    });
    onNotify('Pengaturan global diterapkan ke seluruh teks & aksen halaman login.', 'info');
  };

  const handleReset = () => {
    const preserved = {
      ...DEFAULT_LOGIN_APPEARANCE,
      // Never delete church logo or owner photo; keep existing uploaded assets intact
      bgImageDataUrl: '',
      showChurchLogo: true,
      showOwnerPhoto: true,
    };
    onChange({
      ...settings,
      appearance: {
        ...settings.appearance,
        loginBgDataUrl: '',
        loginBgOverlayOpacity: DEFAULT_LOGIN_APPEARANCE.bgOverlayOpacity,
        loginTitle: DEFAULT_LOGIN_APPEARANCE.loginTitleText,
        loginSubtitle: DEFAULT_LOGIN_APPEARANCE.loginSubtitleText,
        showOwnerPhotoOnLogin: true,
        loginAppearance: preserved,
      },
    });
    onNotify('Tampilan halaman login dikembalikan ke standar (Logo Gereja & Foto Pemilik tetap aman). Klik SIMPAN PERUBAHAN untuk menyimpan.', 'info');
  };

  const tabs: Array<{ id: EditorTab; label: string; icon: typeof ImageIcon }> = [
    { id: 'bg', label: '1. Latar & Warna', icon: ImageIcon },
    { id: 'media', label: '2. Foto Pemilik & Logo', icon: User },
    { id: 'text', label: '3. Judul, Teks & Huruf', icon: Type },
    { id: 'card', label: '4. Kotak Panel Login', icon: Square },
    { id: 'controls', label: '5. Tombol & Input', icon: SlidersHorizontal },
    { id: 'layout', label: '6. Ikon & Tata Letak', icon: LayoutTemplate },
    { id: 'global', label: 'Global (Opsional)', icon: Palette },
  ];

  return (
    <div className="space-y-4 rounded-xl border-2 border-[#C9DFF8] bg-[#F8FBFF] p-4">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D6E6F9] pb-3">
        <div>
          <h4 className="text-sm font-extrabold text-[#0A2463]">
            Pengaturan Tampilan Halaman Login Lengkap (20 Elemen)
          </h4>
          <p className="text-[11px] text-slate-600">
            Atur setiap bagian halaman login secara individual tanpa mengubah bagian lainnya. Logo Gereja dan Foto Pemilik tetap dua elemen terpisah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0C5BC4] bg-white px-3 py-1.5 text-xs font-bold text-[#0A3D8F] hover:bg-[#EFF6FF] cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPreview ? 'Sembunyikan Pratinjau' : 'Pratinjau Login'}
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

      {/* Category Tabs */}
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

      {/* Editor Body */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        {/* TAB 1: Latar & Warna */}
        {activeTab === 'bg' && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-dashed border-[#C9A227] bg-[#FFFBEB]/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#0A2463]">1. Gambar Latar Belakang Halaman Login</p>
                  <p className="text-[11px] text-slate-600">
                    Unggah gambar sendiri (JPG/PNG/WEBP). Jika kosong, tampil gradasi &amp; latar langit standar.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => bgFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A3D8F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#135FC2] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#FDE047]" />
                    {la.bgImageDataUrl ? 'Ganti Gambar Latar' : 'Unggah Gambar Latar'}
                  </button>
                  {la.bgImageDataUrl && (
                    <button
                      type="button"
                      onClick={() => patch({ bgImageDataUrl: '' })}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus Latar
                    </button>
                  )}
                </div>
                <input ref={bgFileRef} type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
              </div>

              {la.bgImageDataUrl && (
                <div className="space-y-3 pt-2 border-t border-[#DEC26B]/50">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className={labelCls}>Mode Tampilan Gambar</label>
                      <select
                        value={la.bgImageFit}
                        onChange={(e) => patch({ bgImageFit: e.target.value as LoginImageFit })}
                        className={inputCls}
                      >
                        <option value="cover">Penuh Proporsional (Cover)</option>
                        <option value="contain">Utuh Tanpa Terpotong (Contain)</option>
                        <option value="custom">Ukuran Khusus (Custom %)</option>
                      </select>
                    </div>
                    <ColorField
                      label="Warna Lapisan Latar"
                      value={la.bgOverlayColor}
                      onChange={(v) => patch({ bgOverlayColor: v })}
                    />
                    <RangeNumField
                      label="Kepekatan Lapisan"
                      value={la.bgOverlayOpacity}
                      min={0}
                      max={95}
                      unit="%"
                      onChange={(v) => patch({ bgOverlayOpacity: v })}
                    />
                  </div>

                  {la.bgImageFit === 'custom' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-[#DEC26B]/60 bg-white p-3">
                      <RangeNumField
                        label="Lebar Gambar Khusus"
                        value={la.bgImageWidthPercent}
                        min={20}
                        max={250}
                        unit="%"
                        onChange={(v) => patch({ bgImageWidthPercent: v })}
                      />
                      <RangeNumField
                        label="Tinggi Gambar (0 = Otomatis Proporsional)"
                        value={la.bgImageHeightPercent}
                        min={0}
                        max={250}
                        unit="%"
                        onChange={(v) => patch({ bgImageHeightPercent: v })}
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <RangeNumField
                      label="Zoom Gambar"
                      value={la.bgImageZoomPercent}
                      min={50}
                      max={250}
                      unit="%"
                      onChange={(v) => patch({ bgImageZoomPercent: v })}
                    />
                    <RangeNumField
                      label="Posisi Kiri–Kanan (X)"
                      value={la.bgImagePosX}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(v) => patch({ bgImagePosX: v })}
                    />
                    <RangeNumField
                      label="Posisi Atas–Bawah (Y)"
                      value={la.bgImagePosY}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(v) => patch({ bgImagePosY: v })}
                    />
                  </div>

                  <div>
                    <p className={labelCls}>Perataan Cepat Gambar Latar</p>
                    <div className="grid grid-cols-3 gap-1.5 max-w-sm">
                      {ALIGN_PRESETS_9.map((pt) => {
                        const active = la.bgImagePosX === pt.x && la.bgImagePosY === pt.y;
                        return (
                          <button
                            key={pt.label}
                            type="button"
                            onClick={() => patch({ bgImagePosX: pt.x, bgImagePosY: pt.y })}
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
              <p className="text-[10.5px] font-semibold text-emerald-800">
                Pengaturan ini KHUSUS untuk Halaman Login dan tidak mengubah tampilan Halaman Utama / Beranda.
              </p>
            </div>

            <div>
              <p className="text-xs font-bold text-[#0A2463] mb-2">2. Warna Latar Belakang (Gradasi 3 Warna)</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <ColorField label="Warna Latar Atas" value={la.bgColorTop} onChange={(v) => patch({ bgColorTop: v })} />
                <ColorField label="Warna Latar Tengah" value={la.bgColorMid} onChange={(v) => patch({ bgColorMid: v })} />
                <ColorField label="Warna Latar Bawah" value={la.bgColorBottom} onChange={(v) => patch({ bgColorBottom: v })} />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Foto Pemilik & Logo Gereja (Terpisah) */}
        {activeTab === 'media' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Owner Photo */}
            <section className="rounded-xl border border-[#C9DFF8] bg-[#F5FAFF] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#0A2463]">3. Foto Pemilik (Terpisah)</p>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0A2463] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={la.showOwnerPhoto}
                    onChange={(e) => patch({ showOwnerPhoto: e.target.checked })}
                    className="accent-[#0A3D8F]"
                  />
                  Tampilkan
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => ownerPhotoFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A3D8F] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-[#FDE047]" />
                  {settings.media.ownerPhotoDataUrl ? 'Ganti Foto Pemilik' : 'Unggah Foto Pemilik'}
                </button>
                {settings.media.ownerPhotoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...settings, media: { ...settings.media, ownerPhotoDataUrl: '' } })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-red-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                )}
                <input ref={ownerPhotoFileRef} type="file" accept="image/*" className="hidden" onChange={handleOwnerPhotoUpload} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <RangeNumField label="Ukuran Foto" value={la.ownerPhotoSizePx} min={40} max={150} onChange={(v) => patch({ ownerPhotoSizePx: v })} />
                <div>
                  <label className={labelCls}>Bentuk Foto</label>
                  <select
                    value={la.ownerPhotoShape}
                    onChange={(e) => patch({ ownerPhotoShape: e.target.value as LoginPhotoShape })}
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
                    value={la.ownerPhotoPosition}
                    onChange={(e) => patch({ ownerPhotoPosition: e.target.value as LoginAlignX })}
                    className={inputCls}
                  >
                    <option value="left">Kiri</option>
                    <option value="center">Tengah (Atas Logo)</option>
                    <option value="right">Kanan</option>
                  </select>
                </div>
                <label className="flex items-end pb-1.5 gap-2 text-[11px] font-semibold text-[#0A2463] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={la.showOwnerNameBadge}
                    onChange={(e) => patch({ showOwnerNameBadge: e.target.checked })}
                    className="accent-[#0A3D8F]"
                  />
                  Tampilkan Label Nama
                </label>
                <RangeNumField label="Geser X Foto" value={la.ownerPhotoOffsetX} min={-200} max={200} onChange={(v) => patch({ ownerPhotoOffsetX: v })} />
                <RangeNumField label="Geser Y Foto" value={la.ownerPhotoOffsetY} min={-120} max={120} onChange={(v) => patch({ ownerPhotoOffsetY: v })} />
                <ColorField label="Warna Bingkai Foto" value={la.ownerPhotoBorderColor} onChange={(v) => patch({ ownerPhotoBorderColor: v })} />
                <ColorField label="Warna Ring Foto" value={la.ownerPhotoRingColor} onChange={(v) => patch({ ownerPhotoRingColor: v })} />
                <ColorField label="Warna Teks Nama" value={la.ownerNameColor} onChange={(v) => patch({ ownerNameColor: v })} />
                <ColorField label="Latar Label Nama" value={la.ownerNameBgColor} onChange={(v) => patch({ ownerNameBgColor: v })} />
              </div>
            </section>

            {/* Church Logo (strictly preserved & separate) */}
            <section className="rounded-xl border border-[#DEC26B] bg-[#FFFBEB]/60 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#0A2463]">4. Logo Gereja (Tetap Terpisah)</p>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0A2463] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={la.showChurchLogo}
                    onChange={(e) => patch({ showChurchLogo: e.target.checked })}
                    className="accent-[#0A3D8F]"
                  />
                  Tampilkan
                </label>
              </div>
              <p className="text-[11px] text-slate-600">
                File logo gereja yang sudah ada <strong>tidak dihapus atau diganti</strong> dari sini. Untuk mengganti file gambar logo, gunakan menu <strong>04. Logo &amp; Stempel</strong>.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <RangeNumField label="Ukuran Logo" value={la.logoSizePx} min={36} max={140} onChange={(v) => patch({ logoSizePx: v })} />
                <div>
                  <label className={labelCls}>Posisi Logo</label>
                  <select
                    value={la.logoPosition}
                    onChange={(e) => patch({ logoPosition: e.target.value as LoginAlignX })}
                    className={inputCls}
                  >
                    <option value="left">Kiri</option>
                    <option value="center">Tengah (Default Asli)</option>
                    <option value="right">Kanan</option>
                  </select>
                </div>
                <RangeNumField label="Geser X Logo" value={la.logoOffsetX} min={-200} max={200} onChange={(v) => patch({ logoOffsetX: v })} />
                <RangeNumField label="Geser Y Logo" value={la.logoOffsetY} min={-120} max={120} onChange={(v) => patch({ logoOffsetY: v })} />
                <ColorField label="Warna Ring Logo" value={la.logoRingColor} onChange={(v) => patch({ logoRingColor: v })} />
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: Judul, Teks, Warna & Huruf */}
        {activeTab === 'text' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Nama Sinode (kosong = ikuti identitas gereja)</label>
                <input type="text" value={la.synodText} onChange={(e) => patch({ synodText: e.target.value })} placeholder={settings.identity.synodName} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Nama Jemaat &amp; Resort (kosong = ikuti identitas)</label>
                <input type="text" value={la.churchTitleText} onChange={(e) => patch({ churchTitleText: e.target.value })} placeholder={`${settings.identity.churchName} ${settings.identity.resortName}`} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>5. Nama / Judul Utama Halaman Login</label>
                <input type="text" value={la.loginTitleText} onChange={(e) => patch({ loginTitleText: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>6. Tulisan Tambahan / Subjudul</label>
                <input type="text" value={la.loginSubtitleText} onChange={(e) => patch({ loginSubtitleText: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Judul Kotak Form</label>
                <input type="text" value={la.cardHeadingText} onChange={(e) => patch({ cardHeadingText: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Keterangan di Bawah Judul Form</label>
                <input type="text" value={la.cardSubheadingText} onChange={(e) => patch({ cardSubheadingText: e.target.value })} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Ayat / Tulisan Samping</label>
                <input type="text" value={la.verseText} onChange={(e) => patch({ verseText: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Tulisan Pembuat (Footer)</label>
                <input type="text" value={la.footerCreatorText} onChange={(e) => patch({ footerCreatorText: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Tulisan Hak Cipta (Footer)</label>
                <input type="text" value={la.footerCopyrightText} onChange={(e) => patch({ footerCopyrightText: e.target.value })} className={inputCls} />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-3">
              <p className="text-xs font-extrabold text-[#0A2463]">7–8. Jenis Huruf, Ukuran &amp; Warna Per Tulisan</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className={labelCls}>Font Sinode</label>
                  <select value={la.synodFontFamily} onChange={(e) => patch({ synodFontFamily: e.target.value })} className={inputCls}>
                    <option value="">Ikuti Font Global</option>
                    {FONT_FAMILY_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </div>
                <RangeNumField label="Ukuran Sinode" value={la.synodFontSizePx} min={10} max={32} onChange={(v) => patch({ synodFontSizePx: v })} />
                <ColorField label="Warna Sinode" value={la.synodColor} onChange={(v) => patch({ synodColor: v })} />
                <label className="flex items-end pb-2 gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
                  <input type="checkbox" checked={la.synodBold} onChange={(e) => patch({ synodBold: e.target.checked })} className="accent-[#0A3D8F]" />
                  Tebalkan Sinode
                </label>

                <div>
                  <label className={labelCls}>Font Nama Jemaat</label>
                  <select value={la.churchTitleFontFamily} onChange={(e) => patch({ churchTitleFontFamily: e.target.value })} className={inputCls}>
                    <option value="">Ikuti Font Global</option>
                    {FONT_FAMILY_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </div>
                <RangeNumField label="Ukuran Jemaat" value={la.churchTitleFontSizePx} min={12} max={40} onChange={(v) => patch({ churchTitleFontSizePx: v })} />
                <ColorField label="Warna Jemaat" value={la.churchTitleColor} onChange={(v) => patch({ churchTitleColor: v })} />
                <label className="flex items-end pb-2 gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
                  <input type="checkbox" checked={la.churchTitleBold} onChange={(e) => patch({ churchTitleBold: e.target.checked })} className="accent-[#0A3D8F]" />
                  Tebalkan Jemaat
                </label>

                <div>
                  <label className={labelCls}>Font Judul Login</label>
                  <select value={la.loginTitleFontFamily} onChange={(e) => patch({ loginTitleFontFamily: e.target.value })} className={inputCls}>
                    <option value="">Ikuti Font Global</option>
                    {FONT_FAMILY_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </div>
                <RangeNumField label="Ukuran Judul Login" value={la.loginTitleFontSizePx} min={10} max={28} onChange={(v) => patch({ loginTitleFontSizePx: v })} />
                <ColorField label="Warna Judul Login" value={la.loginTitleColor} onChange={(v) => patch({ loginTitleColor: v })} />
                <label className="flex items-end pb-2 gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
                  <input type="checkbox" checked={la.loginTitleBold} onChange={(e) => patch({ loginTitleBold: e.target.checked })} className="accent-[#0A3D8F]" />
                  Tebalkan Judul
                </label>

                <RangeNumField label="Ukuran Subjudul" value={la.loginSubtitleFontSizePx} min={9} max={24} onChange={(v) => patch({ loginSubtitleFontSizePx: v })} />
                <ColorField label="Warna Subjudul" value={la.loginSubtitleColor} onChange={(v) => patch({ loginSubtitleColor: v })} />
                <ColorField label="Latar Kotak Judul" value={la.titleBadgeBgColor} onChange={(v) => patch({ titleBadgeBgColor: v })} />
                <ColorField label="Batas Kotak Judul" value={la.titleBadgeBorderColor} onChange={(v) => patch({ titleBadgeBorderColor: v })} />

                <ColorField label="Warna Ayat" value={la.verseColor} onChange={(v) => patch({ verseColor: v })} />
                <RangeNumField label="Ukuran Ayat" value={la.verseFontSizePx} min={9} max={20} onChange={(v) => patch({ verseFontSizePx: v })} />
                <ColorField label="Warna Judul Form" value={la.cardHeadingColor} onChange={(v) => patch({ cardHeadingColor: v })} />
                <ColorField label="Warna Label Input" value={la.labelColor} onChange={(v) => patch({ labelColor: v })} />
                <ColorField label="Warna Subteks Form" value={la.cardSubheadingColor} onChange={(v) => patch({ cardSubheadingColor: v })} />
                <ColorField label="Warna Footer Atas" value={la.footerTextColor} onChange={(v) => patch({ footerTextColor: v })} />
                <ColorField label="Warna Footer Bawah" value={la.footerSubtextColor} onChange={(v) => patch({ footerSubtextColor: v })} />
                <RangeNumField label="Ukuran Footer" value={la.footerFontSizePx} min={9} max={20} onChange={(v) => patch({ footerFontSizePx: v })} />
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Kotak / Panel Login */}
        {activeTab === 'card' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <RangeNumField label="9. Lebar Maks Panel" value={la.cardMaxWidthPx} min={420} max={1180} step={10} onChange={(v) => patch({ cardMaxWidthPx: v })} />
            <RangeNumField label="Padding Isi Panel" value={la.cardPaddingPx} min={8} max={48} onChange={(v) => patch({ cardPaddingPx: v })} />
            <RangeNumField label="11. Opasitas / Transparansi" value={la.cardOpacityPercent} min={25} max={100} unit="%" onChange={(v) => patch({ cardOpacityPercent: v })} />
            <RangeNumField label="13. Lengkungan Sudut" value={la.cardBorderRadiusPx} min={0} max={40} onChange={(v) => patch({ cardBorderRadiusPx: v })} />
            <RangeNumField label="Tebal Garis Bingkai" value={la.cardBorderWidthPx} min={0} max={8} onChange={(v) => patch({ cardBorderWidthPx: v })} />
            <label className="flex items-end pb-2 gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
              <input type="checkbox" checked={la.cardShowShadow} onChange={(e) => patch({ cardShowShadow: e.target.checked })} className="accent-[#0A3D8F]" />
              Tampilkan Bayangan Panel
            </label>

            <ColorField label="10. Warna Kotak Login" value={la.cardBgColor} onChange={(v) => patch({ cardBgColor: v })} />
            <ColorField label="Warna Bingkai Dalam" value={la.cardBorderColor} onChange={(v) => patch({ cardBorderColor: v })} />
            <ColorField label="Warna Ring Luar" value={la.cardRingColor} onChange={(v) => patch({ cardRingColor: v })} />
            <ColorField label="Header Atas Banner" value={la.headerBannerTopColor} onChange={(v) => patch({ headerBannerTopColor: v })} />
            <ColorField label="Header Tengah Banner" value={la.headerBannerMidColor} onChange={(v) => patch({ headerBannerMidColor: v })} />
            <ColorField label="Header Bawah Banner" value={la.headerBannerBottomColor} onChange={(v) => patch({ headerBannerBottomColor: v })} />
            <ColorField label="Latar Panel Kiri (Ilustrasi)" value={la.bodyLeftBgColor} onChange={(v) => patch({ bodyLeftBgColor: v })} />
            <ColorField label="Latar Panel Kanan (Form)" value={la.bodyRightBgColor} onChange={(v) => patch({ bodyRightBgColor: v })} />

            <div className="sm:col-span-2 lg:col-span-3 border-t border-slate-200 pt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className={labelCls}>12. Posisi Horizontal Panel</label>
                <select value={la.cardAlignX} onChange={(e) => patch({ cardAlignX: e.target.value as LoginAlignX })} className={inputCls}>
                  <option value="left">Kiri</option>
                  <option value="center">Tengah</option>
                  <option value="right">Kanan</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Posisi Vertikal Panel</label>
                <select value={la.cardAlignY} onChange={(e) => patch({ cardAlignY: e.target.value as LoginAlignY })} className={inputCls}>
                  <option value="top">Atas</option>
                  <option value="center">Tengah</option>
                  <option value="bottom">Bawah</option>
                </select>
              </div>
              <RangeNumField label="Geser Panel X" value={la.cardOffsetX} min={-200} max={200} onChange={(v) => patch({ cardOffsetX: v })} />
              <RangeNumField label="Geser Panel Y" value={la.cardOffsetY} min={-150} max={150} onChange={(v) => patch({ cardOffsetY: v })} />
            </div>
          </div>
        )}

        {/* TAB 5: Tombol Login & Kolom Input */}
        {activeTab === 'controls' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-extrabold text-[#0A2463] mb-2">14–16. Tombol Login</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className={labelCls}>15. Tulisan Tombol Login</label>
                  <input type="text" value={la.buttonText} onChange={(e) => patch({ buttonText: e.target.value })} className={inputCls} />
                </div>
                <ColorField label="Warna Atas Tombol" value={la.buttonBgColor} onChange={(v) => patch({ buttonBgColor: v })} />
                <ColorField label="Warna Bawah Tombol" value={la.buttonBgBottomColor} onChange={(v) => patch({ buttonBgBottomColor: v })} />
                <ColorField label="Warna Teks Tombol" value={la.buttonTextColor} onChange={(v) => patch({ buttonTextColor: v })} />
                <ColorField label="Warna Bingkai Tombol" value={la.buttonBorderColor} onChange={(v) => patch({ buttonBorderColor: v })} />
                <RangeNumField label="Tinggi Tombol" value={la.buttonHeightPx} min={34} max={72} onChange={(v) => patch({ buttonHeightPx: v })} />
                <RangeNumField label="Lebar Tombol" value={la.buttonWidthPercent} min={40} max={100} unit="%" onChange={(v) => patch({ buttonWidthPercent: v })} />
                <RangeNumField label="Sudut Tombol" value={la.buttonBorderRadiusPx} min={0} max={40} onChange={(v) => patch({ buttonBorderRadiusPx: v })} />
                <RangeNumField label="Ukuran Huruf Tombol" value={la.buttonFontSizePx} min={11} max={22} onChange={(v) => patch({ buttonFontSizePx: v })} />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <p className="text-xs font-extrabold text-[#0A2463] mb-2">17–18. Kolom Email &amp; Password</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <ColorField label="Warna Latar Kolom" value={la.inputBgColor} onChange={(v) => patch({ inputBgColor: v })} />
                <ColorField label="Warna Teks Kolom" value={la.inputTextColor} onChange={(v) => patch({ inputTextColor: v })} />
                <ColorField label="Warna Bingkai Kolom" value={la.inputBorderColor} onChange={(v) => patch({ inputBorderColor: v })} />
                <RangeNumField label="Tinggi Kolom" value={la.inputHeightPx} min={34} max={64} onChange={(v) => patch({ inputHeightPx: v })} />
                <RangeNumField label="Sudut Kolom" value={la.inputBorderRadiusPx} min={0} max={32} onChange={(v) => patch({ inputBorderRadiusPx: v })} />
                <RangeNumField label="Ukuran Teks Kolom" value={la.inputFontSizePx} min={11} max={20} onChange={(v) => patch({ inputFontSizePx: v })} />
                <RangeNumField label="Jarak Antar Kolom" value={la.inputGapPx} min={6} max={32} onChange={(v) => patch({ inputGapPx: v })} />
                <RangeNumField label="Geser Kolom X" value={la.inputOffsetX} min={-60} max={60} onChange={(v) => patch({ inputOffsetX: v })} />
                <RangeNumField label="Geser Kolom Y" value={la.inputOffsetY} min={-40} max={40} onChange={(v) => patch({ inputOffsetY: v })} />
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: Ikon & Tata Letak */}
        {activeTab === 'layout' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <ColorField label="19. Warna Ikon Utama" value={la.iconColor} onChange={(v) => patch({ iconColor: v })} />
            <ColorField label="Warna Aksen (Emas/Garis)" value={la.accentColor} onChange={(v) => patch({ accentColor: v })} />
            <ColorField label="Latar Wadah Tab Login" value={la.tabContainerBgColor} onChange={(v) => patch({ tabContainerBgColor: v })} />
            <ColorField label="Latar Tab Aktif" value={la.activeTabBgColor} onChange={(v) => patch({ activeTabBgColor: v })} />
            <ColorField label="Teks Tab Aktif" value={la.activeTabTextColor} onChange={(v) => patch({ activeTabTextColor: v })} />
            <ColorField label="Latar Bar Ringkasan" value={la.recapBannerBgColor} onChange={(v) => patch({ recapBannerBgColor: v })} />
            <ColorField label="Latar Footer Bawah" value={la.footerBgColor} onChange={(v) => patch({ footerBgColor: v })} />

            <div>
              <label className={labelCls}>20. Susunan Tata Letak</label>
              <select value={la.layoutMode} onChange={(e) => patch({ layoutMode: e.target.value as LoginLayoutMode })} className={inputCls}>
                <option value="split">Dua Kolom (Ilustrasi + Form)</option>
                <option value="stacked">Bertumpuk (Atas-Bawah)</option>
                <option value="form-only">Hanya Form Login (Ringkas)</option>
              </select>
            </div>
            <RangeNumField label="Padding Vertikal Header" value={la.headerPaddingY} min={8} max={48} onChange={(v) => patch({ headerPaddingY: v })} />
            <RangeNumField label="Jarak Antar Bagian" value={la.sectionGapPx} min={4} max={36} onChange={(v) => patch({ sectionGapPx: v })} />
            <RangeNumField label="Jarak Tepi Halaman" value={la.pagePaddingPx} min={0} max={48} onChange={(v) => patch({ pagePaddingPx: v })} />

            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-5 pt-2 border-t border-slate-200">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
                <input
                  type="checkbox"
                  checked={la.showBibleIllustration}
                  onChange={(e) => patch({ showBibleIllustration: e.target.checked })}
                  className="accent-[#0A3D8F]"
                />
                Tampilkan Ilustrasi Alkitab &amp; Bunga Bakung
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
                <input
                  type="checkbox"
                  checked={la.showRecapMenu}
                  onChange={(e) => patch({ showRecapMenu: e.target.checked })}
                  className="accent-[#0A3D8F]"
                />
                Tampilkan Menu Ringkasan Hasil Persembahan
              </label>
            </div>
          </div>
        )}

        {/* TAB 7: Pengaturan Global (Opsional) */}
        {activeTab === 'global' && (
          <div className="space-y-3">
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <strong>Mode Global (Opsional):</strong> hanya berubah massal jika Anda menekan tombol{' '}
              <strong>Terapkan ke Semua Elemen Login</strong> di bawah. Pengaturan individual pada tab 1–6 tetap terpisah dan aman.
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className={labelCls}>Font Global Halaman Login</label>
                <select value={la.globalFontFamily} onChange={(e) => patch({ globalFontFamily: e.target.value })} className={inputCls}>
                  <option value="">Standar Sistem</option>
                  {FONT_FAMILY_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
              <ColorField label="Warna Teks Global" value={la.globalTextColor} onChange={(v) => patch({ globalTextColor: v })} />
              <ColorField label="Warna Aksen Global" value={la.accentColor} onChange={(v) => patch({ accentColor: v })} />
              <div className="flex items-end gap-4 pb-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A2463] cursor-pointer">
                  <input type="checkbox" checked={la.globalBold} onChange={(e) => patch({ globalBold: e.target.checked })} className="accent-[#0A3D8F]" />
                  Tebal
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A2463] cursor-pointer">
                  <input type="checkbox" checked={la.globalItalic} onChange={(e) => patch({ globalItalic: e.target.checked })} className="accent-[#0A3D8F]" />
                  Miring
                </label>
              </div>
            </div>
            <button
              type="button"
              onClick={applyGlobalToAll}
              className="rounded-lg bg-[#0A3D8F] px-4 py-2 text-xs font-bold text-[#FDE047] hover:bg-[#135FC2] cursor-pointer"
            >
              Terapkan ke Semua Elemen Login
            </button>
          </div>
        )}
      </div>

      {/* Live Preview of the Real LoginScreen */}
      {showPreview && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-[#0A2463]">
              Pratinjau Langsung Halaman Login (Sesuai Pengaturan Saat Ini)
            </p>
            <span className="text-[10.5px] font-medium text-slate-500">
              Mode pratinjau tidak mengubah akun/data
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl border-2 border-[#0A3D8F]/30 bg-slate-100 p-2">
            <div className="min-w-[320px]">
              <LoginScreen
                settings={settings}
                weeklyRecords={weeklyRecords}
                onLoginSuccess={() => {}}
                previewMode
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
