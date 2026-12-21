import { useRef } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  HardDrive,
  Lock,
} from 'lucide-react';
import type { ChurchSettings, ReceiptRecord, WeeklyRecord } from '../../types/church';
import {
  formatBytes,
  formatDateId,
  generateReceiptDocNumber,
  generateWeeklyDocNumber,
} from '../../utils/format';
import { getStorageUsageBytes } from '../../utils/storage';
import { DocumentFormatEditor, type FormatDocTarget } from './DocumentFormatEditor';

interface Part2Props {
  settings: ChurchSettings;
  weeklyRecords: WeeklyRecord[];
  receipts: ReceiptRecord[];
  onChange: (next: ChurchSettings) => void;
  onSaveSettings?: () => void;
  onPreviewDocument?: (doc: FormatDocTarget) => void;
  activePeriodKey?: string;
  activePeriodLabel?: string;
  onDownloadBackup: () => void;
  onImportBackup: (rawText: string) => void;
  onRequestFactoryReset: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none focus:ring-2 focus:ring-[#164B8A]/15';
const labelCls = 'block text-[11px] font-semibold text-[#0B2D5B] mb-1';

/* 08. PENOMORAN BUKTI & ARSIP */
export function NumberingSettingsPage({ settings, onChange }: Part2Props) {
  const { numbering } = settings;
  const update = (patch: Partial<ChurchSettings['numbering']>) =>
    onChange({ ...settings, numbering: { ...numbering, ...patch } });
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Awalan Nomor Catatan Mingguan</label>
          <input
            type="text"
            value={numbering.weeklyPrefix}
            onChange={(e) => update({ weeklyPrefix: e.target.value })}
            className={`${inputCls} font-mono`}
          />
        </div>
        <div>
          <label className={labelCls}>Nomor Urut Mingguan Berikutnya</label>
          <input
            type="number"
            min={1}
            value={numbering.weeklyNextSeq}
            onChange={(e) => update({ weeklyNextSeq: Math.max(1, parseInt(e.target.value || '1', 10)) })}
            className={`${inputCls} font-mono`}
          />
        </div>

        <div>
          <label className={labelCls}>Awalan Nomor Bukti Tanda Terima</label>
          <input
            type="text"
            value={numbering.receiptPrefix}
            onChange={(e) => update({ receiptPrefix: e.target.value })}
            className={`${inputCls} font-mono`}
          />
        </div>
        <div>
          <label className={labelCls}>Nomor Urut Bukti Berikutnya</label>
          <input
            type="number"
            min={1}
            value={numbering.receiptNextSeq}
            onChange={(e) => update({ receiptNextSeq: Math.max(1, parseInt(e.target.value || '1', 10)) })}
            className={`${inputCls} font-mono`}
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={numbering.resetYearly}
          onChange={(e) => update({ resetYearly: e.target.checked })}
          className="h-4 w-4 accent-[#0B2D5B]"
        />
        <span className="text-xs font-medium text-[#0B2D5B]">
          Mulai ulang nomor urut otomatis ke 001 saat berganti tahun baru
        </span>
      </label>

      <div className="rounded-lg border border-[#DEC26B] bg-[#FBF5E1] p-4 text-xs space-y-1.5">
        <p className="font-bold text-[#9E7B12]">Pratinjau Nomor Otomatis Berikutnya:</p>
        <p className="font-mono text-[#0B2D5B]">
          Catatan Mingguan: <strong>{generateWeeklyDocNumber(settings, today)}</strong>
        </p>
        <p className="font-mono text-[#0B2D5B]">
          Bukti Tanda Terima: <strong>{generateReceiptDocNumber(settings, today)}</strong>
        </p>
      </div>
    </div>
  );
}

/* 09. TEMPLATE BUKTI TANDA TERIMA */
export function ReceiptTemplateSettingsPage({ settings, onChange }: Part2Props) {
  const { receiptTemplate } = settings;
  const update = (patch: Partial<ChurchSettings['receiptTemplate']>) =>
    onChange({ ...settings, receiptTemplate: { ...receiptTemplate, ...patch } });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelCls}>Judul Dokumen Bukti Tanda Terima</label>
          <input
            type="text"
            value={receiptTemplate.title}
            onChange={(e) => update({ title: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Subjudul Dokumen</label>
          <input
            type="text"
            value={receiptTemplate.subtitle}
            onChange={(e) => update({ subtitle: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Kalimat Pembuka Resmi</label>
          <textarea
            rows={2}
            value={receiptTemplate.openingText}
            onChange={(e) => update({ openingText: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Kalimat Penutup / Ucapan Syukur</label>
          <textarea
            rows={2}
            value={receiptTemplate.closingText}
            onChange={(e) => update({ closingText: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Ukuran Kertas Bukti</label>
          <select
            value={receiptTemplate.paperSize}
            onChange={(e) =>
              update({ paperSize: e.target.value as ChurchSettings['receiptTemplate']['paperSize'] })
            }
            className={inputCls}
          >
            <option value="A5">A5 (Setengah A4)</option>
            <option value="Half-Folio">Half-Folio (Setengah F4)</option>
            <option value="A4">A4 Penuh</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Jumlah Rangkap Cetak</label>
          <select
            value={receiptTemplate.copiesMode}
            onChange={(e) =>
              update({ copiesMode: e.target.value as ChurchSettings['receiptTemplate']['copiesMode'] })
            }
            className={inputCls}
          >
            <option value="single">1 Lembar (Asli saja)</option>
            <option value="dual">2 Lembar (Asli + Arsip Bendahara)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={receiptTemplate.showTerbilangBox}
            onChange={(e) => update({ showTerbilangBox: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Kotak Terbilang
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={receiptTemplate.showWitnessSignature}
            onChange={(e) => update({ showWitnessSignature: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          TTD Mengetahui (KMJ)
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={receiptTemplate.showReferenceCode}
            onChange={(e) => update({ showReferenceCode: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Kode Verifikasi & Rek
        </label>
      </div>
    </div>
  );
}

/* 10. PENGATURAN CETAK & KERTAS */
export function PrintSettingsPage({
  settings,
  onChange,
  onSaveSettings,
  onPreviewDocument,
  activePeriodKey,
  activePeriodLabel,
  onNotify,
}: Part2Props) {
  const { print } = settings;
  const update = (patch: Partial<ChurchSettings['print']>) =>
    onChange({ ...settings, print: { ...print, ...patch } });

  return (
    <div className="space-y-5">
      <DocumentFormatEditor
        settings={settings}
        initialDoc="weekly"
        activePeriodKey={activePeriodKey}
        activePeriodLabel={activePeriodLabel}
        onChange={onChange}
        onSave={onSaveSettings}
        onPreview={onPreviewDocument}
        onNotify={onNotify}
      />

      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-4">
        <h5 className="text-xs font-bold text-[#0B2D5B]">
          Pengaturan Tambahan Cetak &amp; Penandatanganan
        </h5>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Skala Huruf Tambahan ({print.fontScalePercent}%)</label>
            <input
              type="range"
              min={80}
              max={120}
              step={5}
              value={print.fontScalePercent}
              onChange={(e) => update({ fontScalePercent: Number(e.target.value) })}
              className="w-full accent-[#0B2D5B] mt-2"
            />
          </div>
        <div>
          <label className={labelCls}>Nama Tempat Penandatanganan</label>
          <input
            type="text"
            value={print.placeOfSigning}
            onChange={(e) => update({ placeOfSigning: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Catatan Kaki Halaman Cetak</label>
          <input
            type="text"
            value={print.footerNote}
            onChange={(e) => update({ footerNote: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={print.showFullBorders}
            onChange={(e) => update({ showFullBorders: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Tampilkan garis border tabel penuh saat cetak
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={print.showZeroRows}
            onChange={(e) => update({ showZeroRows: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Tampilkan baris yang bernilai Rp 0 saat cetak
        </label>
      </div>
      </div>
    </div>
  );
}

/* 11. PENGATURAN EKSPOR EXCEL */
export function ExcelSettingsPage({ settings, onChange }: Part2Props) {
  const { excel } = settings;
  const update = (patch: Partial<ChurchSettings['excel']>) =>
    onChange({ ...settings, excel: { ...excel, ...patch } });

  return (
    <div className="space-y-4">
      <div>
        <label className={labelCls}>Awalan Nama File Excel (.xlsx)</label>
        <input
          type="text"
          value={excel.filePrefix}
          onChange={(e) => update({ filePrefix: e.target.value })}
          className={`${inputCls} font-mono`}
        />
        <p className="mt-1 text-[11px] text-slate-500">
          Contoh nama file hasil unduh: <code>{excel.filePrefix}_2026-12-18.xlsx</code>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={excel.includeHeaderKop}
            onChange={(e) => update({ includeHeaderKop: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Sertakan Kop Gereja pada baris atas sheet
        </label>
        <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={excel.useExcelFormulas}
            onChange={(e) => update({ useExcelFormulas: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Gunakan rumus Excel =SUM(...) otomatis untuk subtotal & total
        </label>
        <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={excel.includeSummarySheet}
            onChange={(e) => update({ includeSummarySheet: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Tambahkan sheet kedua &ldquo;Ringkasan A–H&rdquo;
        </label>
        <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs font-medium text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={excel.includeSignatureRows}
            onChange={(e) => update({ includeSignatureRows: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          Sertakan baris pengesahan & tanda tangan di bawah tabel
        </label>
      </div>
    </div>
  );
}

/* 12. CADANGAN & PULIHKAN DATA */
export function BackupSettingsPage({
  settings,
  weeklyRecords,
  receipts,
  onDownloadBackup,
  onImportBackup,
  onRequestFactoryReset,
  onNotify,
}: Part2Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const usedBytes = getStorageUsageBytes();

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportBackup(String(reader.result ?? ''));
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Gagal memulihkan file cadangan.', 'error');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
          <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
            <HardDrive className="h-3.5 w-3.5 text-[#164B8A]" />
            Penyimpanan Lokal
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[#0B2D5B]">
            {formatBytes(usedBytes)}
          </p>
          <p className="text-[10.5px] text-slate-500">Tersimpan permanen di browser ini</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
          <p className="text-[11px] font-medium text-slate-500">Total Arsip Data</p>
          <p className="mt-1 font-mono text-base font-bold text-[#0B2D5B]">
            {weeklyRecords.length} Mingguan
          </p>
          <p className="text-[10.5px] text-slate-500">{receipts.length} Bukti Tanda Terima</p>
        </div>
        <div className="rounded-xl border border-[#DEC26B] bg-[#FBF5E1] p-4">
          <p className="text-[11px] font-medium text-[#9E7B12]">Cadangan Terakhir</p>
          <p className="mt-1 text-xs font-bold text-[#0B2D5B]">
            {settings.backup.lastBackupAt
              ? formatDateId(settings.backup.lastBackupAt.slice(0, 10), 'long-id')
              : 'Belum pernah dicadangkan'}
          </p>
          <p className="text-[10.5px] text-slate-600">Simpan file .JSON secara berkala</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#D4DFEC] bg-white p-4 space-y-3">
          <h4 className="text-xs font-bold text-[#0B2D5B]">Unduh Cadangan Permanen (.JSON)</h4>
          <p className="text-[11.5px] text-slate-600 leading-relaxed">
            Menyimpan seluruh catatan mingguan A–H, bukti tanda terima, logo, foto pemilik, tanda tangan, dan 13 pengaturan ke satu file aman yang dapat dipindahkan ke laptop/PC/Android lain.
          </p>
          <button
            type="button"
            onClick={onDownloadBackup}
            className="flex items-center gap-2 rounded-lg bg-[#0B2D5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#164B8A] cursor-pointer"
          >
            <Download className="h-4 w-4 text-[#DEC26B]" />
            Unduh File Cadangan (.JSON)
          </button>
        </div>

        <div className="rounded-xl border border-[#D4DFEC] bg-white p-4 space-y-3">
          <h4 className="text-xs font-bold text-[#0B2D5B]">Pulihkan Data dari Cadangan</h4>
          <p className="text-[11.5px] text-slate-600 leading-relaxed">
            Buka file <code>.json</code> cadangan sebelumnya untuk memulihkan seluruh arsip persembahan dan pengaturan gereja secara utuh.
          </p>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 rounded-lg border border-[#C9A227] bg-[#FBF5E1] px-4 py-2 text-xs font-bold text-[#0B2D5B] hover:bg-[#F5E7BA] cursor-pointer"
          >
            <Upload className="h-4 w-4 text-[#9E7B12]" />
            Pilih File Cadangan (.JSON)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileImport}
            className="hidden"
          />
        </div>
      </div>

      <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-xs font-bold text-red-900">Reset Pabrik (Kembalikan Pengaturan Awal)</h4>
          <p className="text-[11px] text-red-700">
            Menghapus seluruh perubahan lokal dan mengembalikan data awal. Pastikan sudah mengunduh file cadangan terlebih dahulu.
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestFactoryReset}
          className="flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Semua Data
        </button>
      </div>
    </div>
  );
}

/* 13. TAMPILAN & KEAMANAN */
export function AppearanceSecuritySettingsPage({ settings, onChange }: Part2Props) {
  const { appearance } = settings;
  const update = (patch: Partial<ChurchSettings['appearance']>) =>
    onChange({ ...settings, appearance: { ...appearance, ...patch } });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Nuansa Warna Biru & Emas</label>
          <select
            value={appearance.themeVariant}
            onChange={(e) =>
              update({ themeVariant: e.target.value as ChurchSettings['appearance']['themeVariant'] })
            }
            className={inputCls}
          >
            <option value="royal">Biru Kerajaan & Emas (Standar)</option>
            <option value="classic">Biru Tua Klasik</option>
            <option value="bright">Biru Terang Modern</option>
          </select>
        </div>

        <div>
          <label className={labelCls}>Ukuran Teks Antarmuka</label>
          <select
            value={appearance.uiScale}
            onChange={(e) =>
              update({ uiScale: e.target.value as ChurchSettings['appearance']['uiScale'] })
            }
            className={inputCls}
          >
            <option value="compact">Kompak (Muat lebih banyak baris)</option>
            <option value="normal">Normal (Seimbang)</option>
            <option value="comfortable">Nyaman / Besar (Ramah baca)</option>
          </select>
        </div>
      </div>

      <div className="space-y-2.5">
        <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 cursor-pointer">
          <input
            type="checkbox"
            checked={appearance.autoSaveDraft}
            onChange={(e) => update({ autoSaveDraft: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          <span className="text-xs font-medium text-[#0B2D5B]">
            Simpan draf otomatis saat mengetik agar data tidak hilang bila halaman tertutup
          </span>
        </label>

        <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 cursor-pointer">
          <input
            type="checkbox"
            checked={appearance.confirmBeforeExit}
            onChange={(e) => update({ confirmBeforeExit: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          <span className="text-xs font-medium text-[#0B2D5B]">
            Tampilkan dialog konfirmasi saat menekan tombol Keluar
          </span>
        </label>
      </div>

      <div className="rounded-xl border border-[#DEC26B] bg-[#FBF5E1]/60 p-4 space-y-3">
        <label className="flex items-center gap-2 text-xs font-bold text-[#0B2D5B] cursor-pointer">
          <input
            type="checkbox"
            checked={appearance.pinEnabled}
            onChange={(e) => update({ pinEnabled: e.target.checked })}
            className="h-4 w-4 accent-[#0B2D5B]"
          />
          <Lock className="h-4 w-4 text-[#9E7B12]" />
          Aktifkan Kunci PIN saat membuka kembali aplikasi setelah Keluar
        </label>

        {appearance.pinEnabled && (
          <div className="max-w-xs">
            <label className={labelCls}>PIN Pengaman (Angka)</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              value={appearance.pinCode}
              onChange={(e) => update({ pinCode: e.target.value.replace(/[^\d]/g, '') })}
              placeholder="Contoh: 1234"
              className={`${inputCls} font-mono tracking-widest`}
            />
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-[#0B2D5B]">CATATAN PERSEMBAHAN BNKP JEMAAT DIMA MUZOI RESORT 34</strong>
        </span>
        <span className="text-slate-500">Penyimpanan Permanen Lokal · Siap Laptop, PC & Android</span>
      </div>
    </div>
  );
}
