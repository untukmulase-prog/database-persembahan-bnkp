import { useRef, useState } from 'react';
import {
  Upload,
  Trash2,
  Plus,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  RefreshCw,
} from 'lucide-react';
import { DEFAULT_TABLE_STRUCTURE } from '../../data/defaults';
import type {
  ChurchSettings,
  OfferingSectionDefinition,
  SectorInfo,
  ServiceTypeInfo,
} from '../../types/church';
import { readImageFileAsDataUrl } from '../../utils/format';
import { ChurchLogo } from '../ChurchLogo';
import { Letterhead } from '../Letterhead';

interface Part1Props {
  settings: ChurchSettings;
  onChange: (next: ChurchSettings) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none focus:ring-2 focus:ring-[#164B8A]/15';
const labelCls = 'block text-[11px] font-semibold text-[#0B2D5B] mb-1';

/* 01. IDENTITAS & KOP GEREJA */
export function IdentitySettingsPage({ settings, onChange }: Part1Props) {
  const { identity } = settings;
  const update = (patch: Partial<ChurchSettings['identity']>) =>
    onChange({ ...settings, identity: { ...identity, ...patch } });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelCls}>Nama Sinode / Induk Gereja</label>
          <input
            type="text"
            value={identity.synodName}
            onChange={(e) => update({ synodName: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Nama Jemaat</label>
          <input
            type="text"
            value={identity.churchName}
            onChange={(e) => update({ churchName: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Nama Resort</label>
          <input
            type="text"
            value={identity.resortName}
            onChange={(e) => update({ resortName: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Keterangan Wilayah / Distrik</label>
          <input
            type="text"
            value={identity.districtLine}
            onChange={(e) => update({ districtLine: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Alamat Lengkap Gereja</label>
          <textarea
            rows={2}
            value={identity.address}
            onChange={(e) => update({ address: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Nomor Telepon / WhatsApp</label>
          <input
            type="text"
            value={identity.phone}
            onChange={(e) => update({ phone: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Alamat Email Resmi</label>
          <input
            type="email"
            value={identity.email}
            onChange={(e) => update({ email: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Nomor Rekening Bank Jemaat</label>
          <input
            type="text"
            value={identity.bankAccount}
            onChange={(e) => update({ bankAccount: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Ayat Tema / Motto Kop Gereja</label>
          <input
            type="text"
            value={identity.motto}
            onChange={(e) => update({ motto: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={identity.showLetterheadInPrint}
          onChange={(e) => update({ showLetterheadInPrint: e.target.checked })}
          className="h-4 w-4 accent-[#0B2D5B]"
        />
        <span className="text-xs font-medium text-[#0B2D5B]">
          Tampilkan Kop Gereja resmi pada hasil cetak & pratinjau dokumen
        </span>
      </label>

      <div className="rounded-lg border border-[#DEC26B] bg-white p-4">
        <p className="text-[11px] font-semibold text-[#9E7B12] mb-2">
          Pratinjau Kop Gereja Langsung:
        </p>
        <Letterhead settings={settings} compact />
      </div>
    </div>
  );
}

/* 02. LOGO & FOTO PEMILIK */
export function LogoPhotoSettingsPage({ settings, onChange, onNotify }: Part1Props) {
  const { media } = settings;
  const logoRef = useRef<HTMLInputElement>(null);
  const ownerRef = useRef<HTMLInputElement>(null);
  const stampRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<ChurchSettings['media']>) =>
    onChange({ ...settings, media: { ...media, ...patch } });

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoDataUrl' | 'ownerPhotoDataUrl' | 'stampDataUrl',
    preserveTransparency: boolean,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 520, 0.88, preserveTransparency);
      update({ [field]: dataUrl });
      onNotify(`${label} berhasil diperbarui.`, 'success');
    } catch {
      onNotify(`Gagal memuat ${label.toLowerCase()}.`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  const shapeCls =
    media.ownerPhotoShape === 'circle'
      ? 'rounded-full'
      : media.ownerPhotoShape === 'rounded'
      ? 'rounded-xl'
      : 'rounded-sm';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Logo Gereja */}
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col items-center text-center">
          <p className="text-xs font-bold text-[#0B2D5B] mb-3">Logo Resmi Gereja (BNKP)</p>
          <ChurchLogo logoDataUrl={media.logoDataUrl} size={84} />
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => logoRef.current?.click()}
              className="flex items-center gap-1 rounded-lg bg-[#0B2D5B] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#164B8A] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Unggah Logo
            </button>
            {media.logoDataUrl && (
              <button
                type="button"
                onClick={() => update({ logoDataUrl: '' })}
                className="flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
          <input
            ref={logoRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleUpload(e, 'logoDataUrl', true, 'Logo Gereja')}
          />
        </div>

        {/* Foto Pemilik */}
        <div className="rounded-xl border border-[#DEC26B] bg-[#FBF5E1]/40 p-4 flex flex-col items-center text-center">
          <p className="text-xs font-bold text-[#0B2D5B] mb-3">Foto Pemilik / Bendahara</p>
          <div className={`h-21 w-21 ${shapeCls} overflow-hidden border-2 border-[#C9A227] bg-white flex items-center justify-center`}>
            {media.ownerPhotoDataUrl ? (
              <img src={media.ownerPhotoDataUrl} alt="Foto Pemilik" className="h-full w-full object-cover" />
            ) : (
              <span className="text-[10px] text-slate-400 px-2">Belum ada foto</span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => ownerRef.current?.click()}
              className="flex items-center gap-1 rounded-lg bg-[#0B2D5B] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#164B8A] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Unggah Foto
            </button>
            {media.ownerPhotoDataUrl && (
              <button
                type="button"
                onClick={() => update({ ownerPhotoDataUrl: '' })}
                className="flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            )}
          </div>
          <input
            ref={ownerRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleUpload(e, 'ownerPhotoDataUrl', false, 'Foto Pemilik')}
          />
        </div>

        {/* Stempel Gereja */}
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col items-center text-center">
          <p className="text-xs font-bold text-[#0B2D5B] mb-3">Stempel Gereja (PNG Transparan)</p>
          <div className="h-21 w-21 rounded-full border border-dashed border-slate-300 bg-white flex items-center justify-center overflow-hidden">
            {media.stampDataUrl ? (
              <img src={media.stampDataUrl} alt="Stempel" className="h-full w-full object-contain p-1" />
            ) : (
              <span className="text-[10px] text-slate-400 px-2">Opsional</span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => stampRef.current?.click()}
              className="flex items-center gap-1 rounded-lg bg-[#164B8A] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0B2D5B] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Unggah Stempel
            </button>
            {media.stampDataUrl && (
              <button
                type="button"
                onClick={() => update({ stampDataUrl: '' })}
                className="flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            )}
          </div>
          <input
            ref={stampRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleUpload(e, 'stampDataUrl', true, 'Stempel Gereja')}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Nama Pemilik / Pengelola</label>
          <input
            type="text"
            value={media.ownerName}
            onChange={(e) => update({ ownerName: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Jabatan Pemilik</label>
          <input
            type="text"
            value={media.ownerRole}
            onChange={(e) => update({ ownerRole: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Bentuk Bingkai Foto Pemilik</label>
          <select
            value={media.ownerPhotoShape}
            onChange={(e) =>
              update({ ownerPhotoShape: e.target.value as ChurchSettings['media']['ownerPhotoShape'] })
            }
            className={inputCls}
          >
            <option value="circle">Lingkaran (Bulat)</option>
            <option value="rounded">Sudut Membulat</option>
            <option value="square">Kotak Resmi</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Ukuran Logo pada Kop ({media.logoSizePx} px)</label>
          <input
            type="range"
            min={48}
            max={96}
            value={media.logoSizePx}
            onChange={(e) => update({ logoSizePx: Number(e.target.value) })}
            className="w-full accent-[#0B2D5B] mt-2"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={media.showOwnerPhotoInHeader}
            onChange={(e) => update({ showOwnerPhotoInHeader: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Tampilkan foto pemilik pada header aplikasi
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showStampInPrint}
            onChange={(e) => onChange({ ...settings, showStampInPrint: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Tampilkan stempel gereja saat cetak
        </label>
      </div>
    </div>
  );
}

/* 03. PEJABAT & TANDA TANGAN */
export function OfficialsSettingsPage({ settings, onChange, onNotify }: Part1Props) {
  const updateOfficial = (
    idx: number,
    patch: Partial<ChurchSettings['officials'][number]>
  ) => {
    const next = settings.officials.map((o, i) => (i === idx ? { ...o, ...patch } : o));
    onChange({ ...settings, officials: next });
  };

  const handleSigUpload = async (e: React.ChangeEvent<HTMLInputElement>, idx: number) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 420, 0.9, true);
      updateOfficial(idx, { signatureDataUrl: dataUrl });
      onNotify('Gambar tanda tangan berhasil diunggah.', 'success');
    } catch {
      onNotify('Gagal membaca gambar tanda tangan.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.showSignaturesInPrint}
          onChange={(e) => onChange({ ...settings, showSignaturesInPrint: e.target.checked })}
          className="h-4 w-4 accent-[#0B2D5B]"
        />
        <span className="text-xs font-medium text-[#0B2D5B]">
          Sertakan blok tanda tangan pejabat gereja pada dokumen cetak & pratinjau
        </span>
      </label>

      <div className="space-y-3">
        {settings.officials.map((off, idx) => (
          <div
            key={off.id}
            className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 gap-3 md:grid-cols-12 items-center"
          >
            <div className="md:col-span-3">
              <label className={labelCls}>Jabatan</label>
              <input
                type="text"
                value={off.roleLabel}
                onChange={(e) => updateOfficial(idx, { roleLabel: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="md:col-span-3">
              <label className={labelCls}>Nama Lengkap & Gelar</label>
              <input
                type="text"
                value={off.name}
                onChange={(e) => updateOfficial(idx, { name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="md:col-span-3">
              <label className={labelCls}>Keterangan / NIP / SK</label>
              <input
                type="text"
                value={off.titleOrNip}
                onChange={(e) => updateOfficial(idx, { titleOrNip: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="md:col-span-3 flex items-center gap-2 md:justify-end pt-3 md:pt-4">
              {off.signatureDataUrl ? (
                <img
                  src={off.signatureDataUrl}
                  alt="TTD"
                  className="h-10 w-20 rounded border border-slate-200 bg-slate-50 object-contain"
                />
              ) : null}
              <label className="flex items-center gap-1 rounded-lg border border-[#164B8A]/40 bg-[#F0F5FA] px-2.5 py-1.5 text-[11px] font-semibold text-[#164B8A] hover:bg-[#E3ECF5] cursor-pointer whitespace-nowrap">
                <Upload className="h-3.5 w-3.5" />
                {off.signatureDataUrl ? 'Ganti TTD' : 'Unggah TTD'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleSigUpload(e, idx)}
                />
              </label>
              {off.signatureDataUrl && (
                <button
                  type="button"
                  onClick={() => updateOfficial(idx, { signatureDataUrl: '' })}
                  className="rounded p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                  title="Hapus TTD"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 04. STRUKTUR TABEL A–H */
export function TableStructureSettingsPage({ settings, onChange, onNotify }: Part1Props) {
  const [selectedSectionId, setSelectedSectionId] = useState<string>('A');
  const [newItemLabel, setNewItemLabel] = useState('');

  const section =
    settings.tableStructure.find((s) => s.id === selectedSectionId) ??
    settings.tableStructure[0];

  const updateSection = (sectionId: string, updater: (s: OfferingSectionDefinition) => OfferingSectionDefinition) => {
    onChange({
      ...settings,
      tableStructure: settings.tableStructure.map((s) => (s.id === sectionId ? updater(s) : s)),
    });
  };

  const handleAddItem = () => {
    const label = newItemLabel.trim();
    if (!label) return;
    const nextIdx = section.items.length + 1;
    updateSection(section.id, (s) => ({
      ...s,
      items: [
        ...s.items,
        {
          id: `${s.id.toLowerCase()}-${Date.now()}`,
          code: `${nextIdx}`,
          label,
          active: true,
        },
      ],
    }));
    setNewItemLabel('');
    onNotify(`Uraian "${label}" ditambahkan ke ${section.code}. ${section.title}.`, 'success');
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= section.items.length) return;
    updateSection(section.id, (s) => {
      const items = [...s.items];
      const [moved] = items.splice(idx, 1);
      items.splice(target, 0, moved);
      return { ...s, items };
    });
  };

  const deleteItem = (itemId: string) => {
    updateSection(section.id, (s) => ({
      ...s,
      items: s.items.filter((i) => i.id !== itemId),
    }));
  };

  const resetStandard = () => {
    onChange({ ...settings, tableStructure: DEFAULT_TABLE_STRUCTURE });
    onNotify('Struktur tabel A–H dikembalikan ke format standar BNKP.', 'info');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          Sesuaikan nama bagian dan uraian baris tabel mingguan agar sama persis dengan dokumen gereja Anda.
        </p>
        <button
          type="button"
          onClick={resetStandard}
          className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Format Standar A–H
        </button>
      </div>

      {/* Section tabs A..H */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-[#F0F5FA] p-2">
        {settings.tableStructure.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelectedSectionId(s.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              s.id === section.id
                ? 'bg-[#0B2D5B] text-white'
                : 'bg-white text-[#0B2D5B] hover:bg-[#E3ECF5]'
            }`}
          >
            {s.code}. {s.title}
          </button>
        ))}
      </div>

      {/* Selected Section Editor */}
      <div className="rounded-xl border border-[#DEC26B] bg-white p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
          <div className="sm:col-span-4">
            <label className={labelCls}>Nama Bagian {section.code}</label>
            <input
              type="text"
              value={section.title}
              onChange={(e) =>
                updateSection(section.id, (s) => ({ ...s, title: e.target.value }))
              }
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-6">
            <label className={labelCls}>Keterangan Bagian</label>
            <input
              type="text"
              value={section.description ?? ''}
              onChange={(e) =>
                updateSection(section.id, (s) => ({ ...s, description: e.target.value }))
              }
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="flex items-center gap-2 pb-2 text-xs font-semibold text-[#0B2D5B] cursor-pointer">
              <input
                type="checkbox"
                checked={section.active}
                onChange={(e) =>
                  updateSection(section.id, (s) => ({ ...s, active: e.target.checked }))
                }
                className="h-4 w-4 accent-[#0B2D5B]"
              />
              Aktif
            </label>
          </div>
        </div>

        {/* Item List */}
        <div className="space-y-2 border-t border-slate-200 pt-3">
          {section.items.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2"
            >
              <span className="w-10 font-mono text-xs font-bold text-[#0B2D5B] shrink-0 text-center">
                {item.code || '—'}
              </span>
              <input
                type="text"
                value={item.label}
                placeholder={
                  item.rowType === 'subHeader'
                    ? 'Subjudul'
                    : item.rowType === 'subTotal'
                    ? 'Baris Jumlah'
                    : '(baris kosong)'
                }
                onChange={(e) =>
                  updateSection(section.id, (s) => ({
                    ...s,
                    items: s.items.map((it) =>
                      it.id === item.id ? { ...it, label: e.target.value } : it
                    ),
                  }))
                }
                className="flex-1 min-w-[180px] rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#164B8A] focus:outline-none"
              />
              {item.rowType === 'subHeader' && (
                <span className="rounded bg-[#DCE8F6] px-1.5 py-0.5 text-[10px] font-bold text-[#0B2D5B] shrink-0">
                  Subbagian
                </span>
              )}
              {item.rowType === 'subTotal' && (
                <span className="rounded bg-[#FBF5E1] px-1.5 py-0.5 text-[10px] font-bold text-[#0B2D5B] shrink-0">
                  Subtotal
                </span>
              )}
              <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={item.active}
                  onChange={(e) =>
                    updateSection(section.id, (s) => ({
                      ...s,
                      items: s.items.map((it) =>
                        it.id === item.id ? { ...it, active: e.target.checked } : it
                      ),
                    }))
                  }
                  className="accent-[#0B2D5B]"
                />
                Tampil
              </label>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0}
                  className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                  title="Naikkan"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === section.items.length - 1}
                  className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                  title="Turunkan"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteItem(item.id)}
                  className="rounded p-1 text-red-700 hover:bg-red-50 cursor-pointer"
                  title="Hapus baris"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add New Row */}
        <div className="flex gap-2 pt-2">
          <input
            type="text"
            value={newItemLabel}
            onChange={(e) => setNewItemLabel(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
            placeholder={`Tambah uraian baru pada ${section.code}. ${section.title}...`}
            className={inputCls}
          />
          <button
            type="button"
            onClick={handleAddItem}
            className="flex items-center gap-1.5 rounded-lg bg-[#0B2D5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#164B8A] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah
          </button>
        </div>
      </div>
    </div>
  );
}

/* 05. SEKTOR & RAYON */
export function SectorsSettingsPage({ settings, onChange, onNotify }: Part1Props) {
  const [newName, setNewName] = useState('');
  const [newCoord, setNewCoord] = useState('');

  const updateSector = (id: string, patch: Partial<SectorInfo>) => {
    onChange({
      ...settings,
      sectors: settings.sectors.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const addSector = () => {
    const name = newName.trim();
    if (!name) return;
    const nextNum = settings.sectors.length + 1;
    const newSec: SectorInfo = {
      id: `ling-${Date.now()}`,
      code: `${nextNum}`,
      name,
      coordinator: newCoord.trim() || '',
      memberCount: 0,
      active: true,
    };
    onChange({ ...settings, sectors: [...settings.sectors, newSec] });
    setNewName('');
    setNewCoord('');
    onNotify(`Lingkungan "${name}" ditambahkan.`, 'success');
  };

  const syncToSectionF = () => {
    const updatedStructure = settings.tableStructure.map((sec) => {
      if (sec.id !== 'H') return sec;
      const lingRows = sec.items.filter(
        (it) => it.rowType !== 'subHeader' && it.rowType !== 'subTotal'
      );
      return {
        ...sec,
        items: sec.items.map((it) => {
          if (it.rowType === 'subHeader' || it.rowType === 'subTotal') return it;
          const idx = lingRows.findIndex((r) => r.id === it.id);
          const match = settings.sectors[idx];
          return match ? { ...it, label: match.name, active: match.active } : it;
        }),
      };
    });
    onChange({ ...settings, tableStructure: updatedStructure });
    onNotify('Daftar Lingkungan 1–17 berhasil disinkronkan ke tabel H. SEKTOR.', 'success');
  };

  const deleteSector = (id: string) => {
    onChange({
      ...settings,
      sectors: settings.sectors
        .filter((s) => s.id !== id)
        .map((s, i) => ({ ...s, code: `${i + 1}` })),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          Kelola daftar <strong>Lingkungan 1–17</strong> untuk tabel Bagian F dan pilihan Bukti Tanda Terima.
        </p>
        <button
          type="button"
          onClick={syncToSectionF}
          className="flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-3.5 py-1.5 text-xs font-bold text-[#0B2D5B] hover:bg-[#DEC26B] cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Sinkronkan ke Bagian F
        </button>
      </div>

      <div className="space-y-2">
        {settings.sectors.map((sec) => (
          <div
            key={sec.id}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-3"
          >
            <div className="sm:col-span-1 font-mono text-xs font-bold text-[#0B2D5B]">
              {sec.code}
            </div>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={sec.name}
                onChange={(e) => updateSector(sec.id, { name: e.target.value })}
                className={inputCls}
                placeholder="Nama Sektor"
              />
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={sec.coordinator}
                onChange={(e) => updateSector(sec.id, { coordinator: e.target.value })}
                className={inputCls}
                placeholder="Koordinator"
              />
            </div>
            <div className="sm:col-span-2">
              <input
                type="number"
                min={0}
                value={sec.memberCount}
                onChange={(e) =>
                  updateSector(sec.id, { memberCount: Math.max(0, parseInt(e.target.value || '0', 10)) })
                }
                className={`${inputCls} text-right font-mono`}
                title="Jumlah KK"
              />
            </div>
            <div className="sm:col-span-2 flex items-center justify-end gap-2">
              <label className="flex items-center gap-1 text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sec.active}
                  onChange={(e) => updateSector(sec.id, { active: e.target.checked })}
                  className="accent-[#0B2D5B]"
                />
                Aktif
              </label>
              <button
                type="button"
                onClick={() => deleteSector(sec.id)}
                className="rounded p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nama Sektor Baru (mis. Sektor VII)"
          className={`${inputCls} sm:col-span-6`}
        />
        <input
          type="text"
          value={newCoord}
          onChange={(e) => setNewCoord(e.target.value)}
          placeholder="Nama Koordinator"
          className={`${inputCls} sm:col-span-4`}
        />
        <button
          type="button"
          onClick={addSector}
          className="sm:col-span-2 flex items-center justify-center gap-1 rounded-lg bg-[#0B2D5B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#164B8A] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah
        </button>
      </div>
    </div>
  );
}

/* 06. JADWAL & JENIS IBADAH */
export function ServicesSettingsPage({ settings, onChange, onNotify }: Part1Props) {
  const [name, setName] = useState('');
  const [dayTime, setDayTime] = useState('');

  const updateSrv = (id: string, patch: Partial<ServiceTypeInfo>) => {
    onChange({
      ...settings,
      serviceTypes: settings.serviceTypes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const addService = () => {
    if (!name.trim()) return;
    onChange({
      ...settings,
      serviceTypes: [
        ...settings.serviceTypes,
        {
          id: `srv-${Date.now()}`,
          name: name.trim(),
          dayTime: dayTime.trim() || 'Sesuai Jadwal',
          defaultLocation: settings.identity.churchName,
          active: true,
        },
      ],
    });
    setName('');
    setDayTime('');
    onNotify('Jenis ibadah baru ditambahkan.', 'success');
  };

  const deleteSrv = (id: string) => {
    onChange({
      ...settings,
      serviceTypes: settings.serviceTypes.filter((s) => s.id !== id),
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {settings.serviceTypes.map((srv) => (
          <div
            key={srv.id}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-3"
          >
            <div className="sm:col-span-4">
              <input
                type="text"
                value={srv.name}
                onChange={(e) => updateSrv(srv.id, { name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={srv.dayTime}
                onChange={(e) => updateSrv(srv.id, { dayTime: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={srv.defaultLocation}
                onChange={(e) => updateSrv(srv.id, { defaultLocation: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2 flex items-center justify-end gap-2">
              <label className="flex items-center gap-1 text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={srv.active}
                  onChange={(e) => updateSrv(srv.id, { active: e.target.checked })}
                  className="accent-[#0B2D5B]"
                />
                Aktif
              </label>
              <button
                type="button"
                onClick={() => deleteSrv(srv.id)}
                className="rounded p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama Jenis Ibadah Baru..."
          className={`${inputCls} sm:col-span-6`}
        />
        <input
          type="text"
          value={dayTime}
          onChange={(e) => setDayTime(e.target.value)}
          placeholder="Hari & Jam (mis. Minggu, 17.00 WIB)"
          className={`${inputCls} sm:col-span-4`}
        />
        <button
          type="button"
          onClick={addService}
          className="sm:col-span-2 flex items-center justify-center gap-1 rounded-lg bg-[#0B2D5B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#164B8A] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah
        </button>
      </div>
    </div>
  );
}

/* 07. MATA UANG & TERBILANG */
export function CurrencySettingsPage({ settings, onChange }: Part1Props) {
  const { currency } = settings;
  const update = (patch: Partial<ChurchSettings['currency']>) =>
    onChange({ ...settings, currency: { ...currency, ...patch } });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Simbol Mata Uang</label>
          <input
            type="text"
            value={currency.symbol}
            onChange={(e) => update({ symbol: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Pemisah Ribuan</label>
          <select
            value={currency.thousandSeparator}
            onChange={(e) => update({ thousandSeparator: e.target.value as '.' | ',' })}
            className={inputCls}
          >
            <option value=".">Titik — standar Indonesia (1.250.000)</option>
            <option value=",">Koma (1,250,000)</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Angka Desimal</label>
          <select
            value={currency.decimals}
            onChange={(e) => update({ decimals: Number(e.target.value) as 0 | 2 })}
            className={inputCls}
          >
            <option value={0}>Tanpa desimal (Rp 1.250.000)</option>
            <option value={2}>Dua desimal (Rp 1.250.000,00)</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Format Tanggal</label>
          <select
            value={currency.dateFormat}
            onChange={(e) => update({ dateFormat: e.target.value as ChurchSettings['currency']['dateFormat'] })}
            className={inputCls}
          >
            <option value="long-id">Panjang Indonesia (18 Desember 2026)</option>
            <option value="short-id">Singkat Indonesia (18 Des 2026)</option>
            <option value="iso">ISO (2026-12-18)</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Akhiran Kalimat Terbilang</label>
          <input
            type="text"
            value={currency.terbilangSuffix}
            onChange={(e) => update({ terbilangSuffix: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={currency.showTerbilang}
          onChange={(e) => update({ showTerbilang: e.target.checked })}
          className="h-4 w-4 accent-[#0B2D5B]"
        />
        <span className="text-xs font-medium text-[#0B2D5B]">
          Tampilkan baris teks Terbilang otomatis di bawah total tabel mingguan & cetak
        </span>
      </label>
    </div>
  );
}
