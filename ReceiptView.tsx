import { useMemo, useState } from 'react';
import {
  FileCheck2,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  Copy,
  FileSpreadsheet,
  Pencil,
} from 'lucide-react';
import type { ChurchSettings, PaymentMethod, ReceiptRecord } from '../types/church';
import {
  createEmptyReceiptRecord,
  formatCurrency,
  formatDateId,
  formatNumberPlain,
  parseCurrencyInput,
} from '../utils/format';
import { BackButton } from './BackButton';
import { OfficialReceiptSheet } from './OfficialReceiptSheet';

interface ReceiptViewProps {
  receipt: ReceiptRecord;
  savedReceipts: ReceiptRecord[];
  settings: ChurchSettings;
  isEditingExisting: boolean;
  onChange: (updated: ReceiptRecord) => void;
  onSave: (rec: ReceiptRecord) => void;
  onNew: () => void;
  onLoadReceipt: (rec: ReceiptRecord) => void;
  onDeleteReceipt: (rec: ReceiptRecord) => void;
  onPrintPreview: (rec: ReceiptRecord) => void;
  onExportReceiptsXlsx: () => void;
  onOpenFormatEditor?: () => void;
  onBack?: () => void;
  readOnly?: boolean;
  canDelete?: boolean;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'Tunai',
  'Transfer Bank',
  'Cek/Giro',
  'Amplop Khusus',
];

export function ReceiptView({
  receipt,
  savedReceipts,
  settings,
  isEditingExisting,
  onChange,
  onSave,
  onNew,
  onLoadReceipt,
  onDeleteReceipt,
  onPrintPreview,
  onExportReceiptsXlsx,
  onOpenFormatEditor,
  onBack,
  readOnly = false,
  canDelete = true,
}: ReceiptViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const categoryOptions = useMemo(() => {
    const fromStructure = settings.tableStructure
      .filter((s) => s.active)
      .map((s) => ({ code: s.code, label: `${s.code}. ${s.title}` }));
    return [...fromStructure, { code: 'KHUSUS', label: 'Persembahan Khusus Lainnya' }];
  }, [settings.tableStructure]);

  const filteredSaved = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedReceipts;
    return savedReceipts.filter((r) =>
      `${r.receiptNumber} ${r.receivedFrom} ${r.addressOrSector} ${r.categoryName} ${r.purpose}`
        .toLowerCase()
        .includes(q)
    );
  }, [savedReceipts, searchQuery]);

  const updateField = <K extends keyof ReceiptRecord>(field: K, value: ReceiptRecord[K]) => {
    onChange({
      ...receipt,
      [field]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCategoryChange = (code: string) => {
    const found = categoryOptions.find((c) => c.code === code);
    onChange({
      ...receipt,
      categoryCode: code,
      categoryName: found?.label ?? code,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDuplicate = (rec: ReceiptRecord) => {
    const fresh = createEmptyReceiptRecord(settings);
    onLoadReceipt({
      ...rec,
      id: fresh.id,
      receiptNumber: fresh.receiptNumber,
      createdAt: fresh.createdAt,
      updatedAt: fresh.updatedAt,
    });
  };

  return (
    <div className="space-y-4">
      {onBack && <BackButton onClick={onBack} />}

      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DEC26B] bg-[#0B2D5B] px-5 py-3.5 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DEC26B] bg-[#164B8A]">
            <FileCheck2 className="h-5 w-5 text-[#DEC26B]" />
          </div>
          <div>
            <h2 className="font-sans text-sm sm:text-base font-bold tracking-wide">
              {settings.receiptTemplate.title}
            </h2>
            <p className="text-[11px] text-blue-100">
              Halaman 4 (Terpisah dari Tabel Mingguan Halaman 1–3 bagian A–H)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <button
              type="button"
              onClick={onNew}
              className="flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Bukti Baru
            </button>
          )}
          {onOpenFormatEditor && (
            <button
              type="button"
              onClick={onOpenFormatEditor}
              className="flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap cursor-pointer"
            >
              Kertas &amp; Format
            </button>
          )}
          <button
            type="button"
            onClick={() => onPrintPreview(receipt)}
            className="flex items-center gap-1.5 rounded-lg border border-[#DEC26B] bg-[#FBF5E1] px-3 py-1.5 text-xs font-semibold text-[#0B2D5B] hover:bg-[#F5E7BA] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / Unduh PDF
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={() => onSave(receipt)}
              className="flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-3.5 py-1.5 text-xs font-bold text-[#0B2D5B] hover:bg-[#DEC26B] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {isEditingExisting ? 'Simpan Perubahan' : 'Simpan Bukti'}
            </button>
          )}
        </div>
      </div>

      {/* Split Editor + Live Official Document Preview */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        {/* Form Panel */}
        <div className="xl:col-span-5 rounded-xl border border-[#D4DFEC] bg-white p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-[#0B2D5B] border-b border-slate-200 pb-2.5">
            Isian Data Bukti Tanda Terima
          </h3>

          <fieldset disabled={readOnly} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Nomor Bukti
              </label>
              <input
                type="text"
                value={receipt.receiptNumber}
                onChange={(e) => updateField('receiptNumber', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#0B2D5B] focus:border-[#164B8A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Tanggal Terima
              </label>
              <input
                type="date"
                value={receipt.date}
                onChange={(e) => updateField('date', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
              Telah Terima Dari (Nama Pemberi / Keluarga / Lembaga)
            </label>
            <input
              type="text"
              value={receipt.receivedFrom}
              onChange={(e) => updateField('receivedFrom', e.target.value)}
              placeholder="mis. Kel. Ama & Ina ..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Sektor / Alamat
              </label>
              <input
                type="text"
                list="sector-datalist"
                value={receipt.addressOrSector}
                onChange={(e) => updateField('addressOrSector', e.target.value)}
                placeholder="Pilih atau ketik sektor"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
              />
              <datalist id="sector-datalist">
                {settings.sectors
                  .filter((s) => s.active)
                  .map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
              </datalist>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Kategori Persembahan
              </label>
              <select
                value={receipt.categoryCode}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
              >
                {categoryOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
              Untuk Keperluan / Uraian Persembahan
            </label>
            <textarea
              rows={2}
              value={receipt.purpose}
              onChange={(e) => updateField('purpose', e.target.value)}
              placeholder="mis. Persembahan Perpuluhan Bulan Desember 2026"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Nominal Uang ({settings.currency.symbol})
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                  {settings.currency.symbol}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={
                    receipt.amount > 0
                      ? formatNumberPlain(receipt.amount, settings.currency.thousandSeparator)
                      : ''
                  }
                  onChange={(e) => updateField('amount', parseCurrencyInput(e.target.value))}
                  placeholder="0"
                  className="w-full rounded-lg border-2 border-[#C9A227] bg-[#FBF5E1]/40 pl-9 pr-3 py-2 text-right font-mono text-sm font-bold tabular-nums text-[#0B2D5B] focus:border-[#164B8A] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Metode Pembayaran
              </label>
              <select
                value={receipt.paymentMethod}
                onChange={(e) => updateField('paymentMethod', e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {receipt.paymentMethod !== 'Tunai' && (
            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Nomor Referensi / Rekening / Amplop
              </label>
              <input
                type="text"
                value={receipt.bankReference}
                onChange={(e) => updateField('bankReference', e.target.value)}
                placeholder="mis. BRI-TR-20261214-8821"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Tempat Penandatanganan
              </label>
              <input
                type="text"
                value={receipt.place}
                onChange={(e) => updateField('place', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
                Nama Penerima / Bendahara
              </label>
              <input
                type="text"
                value={receipt.receiverName}
                onChange={(e) => updateField('receiverName', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#0B2D5B] mb-1">
              Catatan Internal (Opsional)
            </label>
            <input
              type="text"
              value={receipt.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Catatan tambahan penerimaan..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none"
            />
          </div>
          </fieldset>
        </div>

        {/* Live Official Receipt Document Preview — exact 1:1 parity with Print / PDF */}
        <div className="xl:col-span-7 overflow-x-auto">
          <div className="rounded-xl border border-slate-300 bg-white p-5 sm:p-6 shadow-md min-w-[320px]">
            <OfficialReceiptSheet receipt={receipt} settings={settings} />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Tampilan di atas mengikuti format sumber asli Bukti Tanda Terima dan tersinkronisasi 1:1 dengan hasil Pratinjau Cetak &amp; PDF.
          </p>
        </div>
      </div>

      {/* Saved Receipts Register */}
      <div className="rounded-xl border border-[#D4DFEC] bg-white shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F8FAFC] px-5 py-3">
          <div>
            <h3 className="text-sm font-bold text-[#0B2D5B]">
              Arsip Bukti Tanda Terima Tersimpan ({savedReceipts.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              Terpisah dari tabel persembahan mingguan A–H
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama / no. bukti..."
                className="rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-[#164B8A] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onExportReceiptsXlsx}
              disabled={savedReceipts.length === 0}
              className="flex items-center gap-1.5 rounded-lg border border-[#164B8A]/30 bg-[#F0F5FA] px-3 py-1.5 text-xs font-semibold text-[#164B8A] hover:bg-[#E3ECF5] disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Ekspor Excel Bukti
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredSaved.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              Belum ada bukti tanda terima tersimpan yang sesuai pencarian.
            </div>
          ) : (
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F0F5FA] text-[#0B2D5B]">
                  <th className="px-4 py-2.5 font-semibold">No. Bukti</th>
                  <th className="px-3 py-2.5 font-semibold">Tanggal</th>
                  <th className="px-3 py-2.5 font-semibold">Diterima Dari</th>
                  <th className="px-3 py-2.5 font-semibold">Peruntukan</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Nominal</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredSaved.map((r) => (
                  <tr
                    key={r.id}
                    className={`border-b border-slate-100 hover:bg-[#F5F9FD] ${
                      r.id === receipt.id ? 'bg-[#FBF5E1]/50' : ''
                    }`}
                  >
                    <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#0B2D5B] whitespace-nowrap">
                      {r.receiptNumber}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                      {formatDateId(r.date, 'short-id')}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800">
                      {r.receivedFrom || '-'}
                      <span className="block text-[10.5px] font-normal text-slate-500">
                        {r.addressOrSector}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 max-w-[240px] truncate">
                      {r.categoryName} · {r.purpose}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap">
                      {formatCurrency(r.amount, settings)}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onLoadReceipt(r)}
                          title="Edit Bukti"
                          className="rounded p-1.5 text-[#164B8A] hover:bg-[#E3ECF5] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => handleDuplicate(r)}
                            title="Duplikat"
                            className="rounded p-1.5 text-slate-600 hover:bg-slate-200 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onPrintPreview(r)}
                          title="Cetak Pratinjau"
                          className="rounded p-1.5 text-[#9E7B12] hover:bg-[#FBF5E1] cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteReceipt(r)}
                            title="Hapus"
                            className="rounded p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
