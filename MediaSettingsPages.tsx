import { useRef } from 'react';
import { Trash2, Upload, RotateCcw } from 'lucide-react';
import type { ChurchSettings, WeeklyRecord } from '../../types/church';
import { readImageFileAsDataUrl } from '../../utils/format';
import { ChurchLogo } from '../ChurchLogo';
import { Letterhead } from '../Letterhead';
import { LoginAppearanceEditor } from './LoginAppearanceEditor';

interface MediaPageProps {
  settings: ChurchSettings;
  weeklyRecords?: WeeklyRecord[];
  onChange: (next: ChurchSettings) => void;
  onSave?: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none focus:ring-2 focus:ring-[#164B8A]/15';
const labelCls = 'block text-[11px] font-semibold text-[#0B2D5B] mb-1';

/**
 * 01. FOTO PEMILIK — khusus untuk mengunggah, mengganti, dan menghapus foto pemilik aplikasi.
 * Foto ini hanya tampil pada aplikasi (tidak ikut dicetak pada tabel/TTD/bukti tanda terima).
 */
export function OwnerPhotoSettingsPage({
  settings,
  weeklyRecords,
  onChange,
  onSave,
  onNotify,
}: MediaPageProps) {
  const { media } = settings;
  const ownerRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<ChurchSettings['media']>) =>
    onChange({ ...settings, media: { ...media, ...patch } });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, atau WEBP).', 'error');
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 520, 0.88, false);
      update({ ownerPhotoDataUrl: dataUrl });
      onNotify('Foto pemilik berhasil diunggah dan disimpan.', 'success');
    } catch {
      onNotify('Gagal memuat foto pemilik.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const shapeCls =
    media.ownerPhotoShape === 'circle'
      ? 'rounded-full'
      : media.ownerPhotoShape === 'rounded'
      ? 'rounded-2xl'
      : 'rounded-sm';

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-4 rounded-xl border-2 border-[#DEC26B] bg-[#FBF5E1]/45 p-6 text-center sm:flex-row sm:text-left">
        <div
          className={`flex h-32 w-28 shrink-0 items-center justify-center overflow-hidden border-[3px] border-[#0C5BC4] bg-white shadow-md ${shapeCls}`}
        >
          {media.ownerPhotoDataUrl ? (
            <img
              src={media.ownerPhotoDataUrl}
              alt={media.ownerName || 'Foto Pemilik'}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="px-2 text-center text-[11px] font-semibold text-slate-400">
              Belum ada foto pemilik
            </span>
          )}
        </div>

        <div className="flex-1 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-[#0A2463]">Foto Pemilik Aplikasi</h3>
            <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
              Foto pemilik ditampilkan terpisah dari Logo Gereja pada <strong>Halaman Login</strong> dan header aplikasi, serta <strong>tidak ikut dicetak</strong> pada tabel mingguan, halaman tanda tangan, maupun bukti tanda terima.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <button
              type="button"
              onClick={() => ownerRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A3D8F] px-4 py-2 text-xs font-bold text-white hover:bg-[#135FC2] transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#FDE047]" />
              {media.ownerPhotoDataUrl ? 'Ganti Foto Pemilik' : 'Unggah Foto Pemilik'}
            </button>

            {media.ownerPhotoDataUrl && (
              <button
                type="button"
                onClick={() => {
                  update({ ownerPhotoDataUrl: '' });
                  onNotify('Foto pemilik telah dihapus.', 'info');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Foto
              </button>
            )}
          </div>

          <input
            ref={ownerRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUpload}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Nama Pemilik Aplikasi</label>
          <input
            type="text"
            value={media.ownerName}
            onChange={(e) => update({ ownerName: e.target.value })}
            placeholder="Nama pemilik aplikasi"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Bentuk Bingkai Foto</label>
          <select
            value={media.ownerPhotoShape}
            onChange={(e) =>
              update({
                ownerPhotoShape: e.target.value as 'circle' | 'rounded' | 'square',
              })
            }
            className={inputCls}
          >
            <option value="rounded">Kotak Membulat (Sesuai Referensi)</option>
            <option value="square">Kotak Tegas</option>
            <option value="circle">Lingkaran</option>
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2.5 rounded-xl border border-[#C9DFF8] bg-[#F5FAFF] px-4 py-3 text-xs font-semibold text-[#0A2463] cursor-pointer">
        <input
          type="checkbox"
          checked={settings.appearance.showOwnerPhotoOnLogin !== false}
          onChange={(e) =>
            onChange({
              ...settings,
              appearance: {
                ...settings.appearance,
                showOwnerPhotoOnLogin: e.target.checked,
                loginAppearance: {
                  ...(settings.appearance.loginAppearance ?? {}),
                  showOwnerPhoto: e.target.checked,
                },
              },
            })
          }
          className="h-4 w-4 accent-[#0A3D8F]"
        />
        <span>
          Tampilkan Foto Pemilik pada <strong>Halaman Login</strong> (terpisah dari Logo Gereja)
        </span>
      </label>

      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
        <p className="text-[11px] font-bold text-[#0A2463] mb-2">
          Pratinjau Posisi Foto Pemilik &amp; Logo Gereja di Halaman Login:
        </p>
        <div className="relative flex flex-col sm:flex-row items-center justify-center gap-3 rounded-xl border border-[#C9A227] bg-gradient-to-b from-[#0A5BC4] via-[#2A86E8] to-[#8DCBFF] px-5 py-4 text-center">
          {settings.appearance.showOwnerPhotoOnLogin !== false && (
            <div className="flex flex-col items-center sm:absolute sm:left-4">
              <div
                className={`flex h-14 w-14 items-center justify-center overflow-hidden border-2 border-white bg-white ring-2 ring-[#FDE047] ${shapeCls}`}
              >
                {media.ownerPhotoDataUrl ? (
                  <img
                    src={media.ownerPhotoDataUrl}
                    alt={media.ownerName || 'Pemilik'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="px-1 text-[8px] font-bold text-slate-400">Foto Pemilik</span>
                )}
              </div>
              <span className="mt-1 max-w-[96px] truncate rounded bg-[#082E6B]/85 px-1.5 py-0.5 text-[9px] font-bold text-[#FFF9D2]">
                {media.ownerName || 'Pemilik'}
              </span>
            </div>
          )}
          <div className="flex flex-col items-center">
            <div className="rounded-full bg-white p-1 shadow ring-2 ring-[#FDE047]">
              <ChurchLogo logoDataUrl={media.logoDataUrl} size={46} />
            </div>
            <span className="mt-1 text-[10px] font-bold text-white drop-shadow">
              Logo Gereja tetap di tengah
            </span>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-600">
          Setelah memilih/mengganti foto, tekan tombol <strong>Simpan Pengaturan</strong> di kanan atas atau <strong>SIMPAN PERUBAHAN</strong> di bawah agar tersimpan permanen.
        </p>
      </div>

      <LoginAppearanceEditor
        settings={settings}
        weeklyRecords={weeklyRecords}
        onChange={onChange}
        onSave={onSave}
        onNotify={onNotify}
      />
    </div>
  );
}

/**
 * 04. LOGO DAN STEMPEL — unggah, ganti, hapus, ukuran, dan posisi logo serta stempel.
 */
export function LogoStampSettingsPage({ settings, onChange, onNotify }: MediaPageProps) {
  const { media } = settings;
  const logoRef = useRef<HTMLInputElement>(null);
  const stampRef = useRef<HTMLInputElement>(null);

  const logoPos = media.logoPosition ?? 'left';
  const showLogoInKop = media.showLogoInKop ?? true;
  const stampSize = media.stampSizePx ?? 64;
  const stampPos = media.stampPosition ?? 'center';

  const updateMedia = (patch: Partial<ChurchSettings['media']>) =>
    onChange({ ...settings, media: { ...media, ...patch } });

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoDataUrl' | 'stampDataUrl',
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (PNG, JPG, atau WEBP).', 'error');
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 520, 0.9, true);
      updateMedia({ [field]: dataUrl });
      onNotify(`${label} berhasil diperbarui.`, 'success');
    } catch {
      onNotify(`Gagal memuat ${label.toLowerCase()}.`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Panel Logo */}
        <section className="rounded-xl border border-[#C9DFF8] bg-[#F5FAFF] p-4 space-y-4">
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-[#DEC26B] bg-white p-2 shadow-sm">
              <ChurchLogo logoDataUrl={media.logoDataUrl} size={Math.min(76, media.logoSizePx)} />
            </div>
            <div className="flex-1 text-center sm:text-left space-y-2">
              <h4 className="text-sm font-bold text-[#0A2463]">Logo Kop Gereja</h4>
              <p className="text-[11px] text-slate-600">
                Digunakan pada kop surat tabel mingguan, bukti tanda terima, dan tampilan cetak sesuai kebutuhan.
              </p>
              <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                <button
                  type="button"
                  onClick={() => logoRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0A3D8F] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#135FC2] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {media.logoDataUrl ? 'Ganti Logo' : 'Unggah Logo'}
                </button>
                {media.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      updateMedia({ logoDataUrl: '' });
                      onNotify('Logo dikembalikan ke logo default.', 'info');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Hapus / Default
                  </button>
                )}
              </div>
              <input
                ref={logoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload(e, 'logoDataUrl', 'Logo Kop')}
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-[#D6E6F9] pt-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
              <input
                type="checkbox"
                checked={showLogoInKop}
                onChange={(e) => updateMedia({ showLogoInKop: e.target.checked })}
                className="h-4 w-4 accent-[#0A3D8F]"
              />
              Tampilkan Logo pada Kop Dokumen
            </label>

            <div>
              <label className={labelCls}>Ukuran Logo ({media.logoSizePx} px)</label>
              <input
                type="range"
                min={36}
                max={120}
                value={media.logoSizePx}
                onChange={(e) => updateMedia({ logoSizePx: Number(e.target.value) })}
                className="w-full accent-[#0A3D8F]"
              />
            </div>

            <div>
              <label className={labelCls}>Posisi Logo pada Kop</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'left', label: 'Kiri' },
                    { id: 'center', label: 'Tengah (Atas)' },
                    { id: 'right', label: 'Kanan' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateMedia({ logoPosition: opt.id })}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      logoPos === opt.id
                        ? 'border-[#C9A227] bg-[#0A3D8F] text-[#FDE047]'
                        : 'border-slate-300 bg-white text-[#0A2463] hover:bg-[#E8F3FF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Panel Stempel */}
        <section className="rounded-xl border border-[#C9DFF8] bg-[#F5FAFF] p-4 space-y-4">
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-dashed border-[#0C5BC4] bg-white p-2 overflow-hidden">
              {media.stampDataUrl ? (
                <img
                  src={media.stampDataUrl}
                  alt="Stempel Gereja"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-center text-[10px] text-slate-400">Belum ada stempel</span>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left space-y-2">
              <h4 className="text-sm font-bold text-[#0A2463]">Stempel Gereja</h4>
              <p className="text-[11px] text-slate-600">
                Disarankan format PNG transparan. Dapat ditampilkan pada halaman tanda tangan dokumen cetak.
              </p>
              <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                <button
                  type="button"
                  onClick={() => stampRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#164B8A] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#0A3D8F] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {media.stampDataUrl ? 'Ganti Stempel' : 'Unggah Stempel'}
                </button>
                {media.stampDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      updateMedia({ stampDataUrl: '' });
                      onNotify('Stempel gereja telah dihapus.', 'info');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Stempel
                  </button>
                )}
              </div>
              <input
                ref={stampRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload(e, 'stampDataUrl', 'Stempel Gereja')}
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-[#D6E6F9] pt-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0A2463] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showStampInPrint}
                onChange={(e) =>
                  onChange({ ...settings, showStampInPrint: e.target.checked })
                }
                className="h-4 w-4 accent-[#0A3D8F]"
              />
              Tampilkan Stempel pada Dokumen Cetak
            </label>

            <div>
              <label className={labelCls}>Ukuran Stempel ({stampSize} px)</label>
              <input
                type="range"
                min={40}
                max={120}
                value={stampSize}
                onChange={(e) => updateMedia({ stampSizePx: Number(e.target.value) })}
                className="w-full accent-[#0A3D8F]"
              />
            </div>

            <div>
              <label className={labelCls}>Posisi Stempel pada Tanda Tangan</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'left', label: 'Kiri' },
                    { id: 'center', label: 'Tengah' },
                    { id: 'right', label: 'Kanan' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateMedia({ stampPosition: opt.id })}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      stampPos === opt.id
                        ? 'border-[#C9A227] bg-[#0A3D8F] text-[#FDE047]'
                        : 'border-slate-300 bg-white text-[#0A2463] hover:bg-[#E8F3FF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Live Preview Kop */}
      <div className="rounded-xl border border-slate-300 bg-white p-4">
        <p className="mb-2 text-[11px] font-bold text-[#0A2463]">
          Pratinjau Kop Dokumen (Ukuran &amp; Posisi Logo):
        </p>
        <Letterhead settings={settings} compact />
      </div>

      {/* Live Preview Posisi Stempel */}
      <div className="rounded-xl border border-slate-300 bg-white p-4">
        <p className="mb-3 text-[11px] font-bold text-[#0A2463]">
          Pratinjau Posisi Stempel pada Area Tanda Tangan:
        </p>
        <div className="grid grid-cols-3 gap-4 text-center text-[11px] text-slate-700">
          {(['left', 'center', 'right'] as const).map((pos, idx) => {
            const labels = ['Mengetahui', 'Diperiksa Oleh', 'Dibuat Oleh'];
            const showHere =
              settings.showStampInPrint && Boolean(media.stampDataUrl) && stampPos === pos;
            return (
              <div key={pos} className="relative flex flex-col items-center py-2">
                <span className="font-semibold">{labels[idx]}</span>
                <div className="relative my-1 flex h-16 w-full items-center justify-center">
                  {showHere && (
                    <img
                      src={media.stampDataUrl}
                      alt="Pratinjau Stempel"
                      style={{ width: Math.min(80, stampSize * 0.8), height: Math.min(80, stampSize * 0.8) }}
                      className="object-contain opacity-70"
                    />
                  )}
                </div>
                <span className="border-t border-slate-400 px-4 pt-0.5 text-[10px]">
                  Nama Pejabat
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
