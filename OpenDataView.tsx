import { useMemo, useState } from 'react';
import {
  FolderOpen,
  Search,
  Printer,
  FileSpreadsheet,
  Copy,
  Trash2,
  Plus,
  ExternalLink,
} from 'lucide-react';
import type { ChurchSettings, ReceiptRecord, WeeklyRecord } from '../types/church';
import {
  formatCurrency,
  formatDateId,
  getRecordGrandTotal,
  getRecordTotalAttendance,
} from '../utils/format';
import { BackButton } from './BackButton';

interface OpenDataViewProps {
  weeklyRecords: WeeklyRecord[];
  receipts: ReceiptRecord[];
  settings: ChurchSettings;
  onOpenWeekly: (record: WeeklyRecord) => void;
  onDuplicateWeekly: (record: WeeklyRecord) => void;
  onDeleteWeekly: (record: WeeklyRecord) => void;
  onPrintWeekly: (record: WeeklyRecord) => void;
  onExportWeeklyXlsx: (record: WeeklyRecord) => void;
  onNewWeekly: () => void;
  onOpenReceipt: (receipt: ReceiptRecord) => void;
  onDeleteReceipt: (receipt: ReceiptRecord) => void;
  onPrintReceipt: (receipt: ReceiptRecord) => void;
  onExportReceiptsXlsx: () => void;
  onNewReceipt: () => void;
  onBack?: () => void;
  canInputWeekly?: boolean;
  canManageReceipts?: boolean;
  canDeleteRecords?: boolean;
}

export function OpenDataView({
  weeklyRecords,
  receipts,
  settings,
  onOpenWeekly,
  onDuplicateWeekly,
  onDeleteWeekly,
  onPrintWeekly,
  onExportWeeklyXlsx,
  onNewWeekly,
  onOpenReceipt,
  onDeleteReceipt,
  onPrintReceipt,
  onExportReceiptsXlsx,
  onNewReceipt,
  onBack,
  canInputWeekly = true,
  canManageReceipts = true,
  canDeleteRecords = true,
}: OpenDataViewProps) {
  const [tab, setTab] = useState<'weekly' | 'receipts'>('weekly');
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('ALL');

  const years = useMemo(() => {
    const set = new Set<string>();
    weeklyRecords.forEach((r) => {
      if (r.date?.length >= 4) set.add(r.date.slice(0, 4));
      else if (r.periodYear) set.add(String(r.periodYear));
    });
    receipts.forEach((r) => {
      if (r.date?.length >= 4) set.add(r.date.slice(0, 4));
    });
    return Array.from(set).sort().reverse();
  }, [weeklyRecords, receipts]);

  const filteredWeekly = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...weeklyRecords]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .filter((r) => {
        if (yearFilter !== 'ALL') {
          const recYear = r.date?.slice(0, 4) || (r.periodYear ? String(r.periodYear) : '');
          if (recYear !== yearFilter) return false;
        }
        if (!q) return true;
        return `${r.docNumber} ${r.periodKey ?? ''} ${r.sundayName} ${r.serviceType} ${r.preacher} ${r.collector} ${r.notes}`
          .toLowerCase()
          .includes(q);
      });
  }, [weeklyRecords, searchQuery, yearFilter]);

  const filteredReceipts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...receipts]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .filter((r) => {
        if (yearFilter !== 'ALL' && !r.date.startsWith(yearFilter)) return false;
        if (!q) return true;
        return `${r.receiptNumber} ${r.receivedFrom} ${r.addressOrSector} ${r.categoryName} ${r.purpose}`
          .toLowerCase()
          .includes(q);
      });
  }, [receipts, searchQuery, yearFilter]);

  const totalWeeklySum = useMemo(
    () =>
      filteredWeekly.reduce(
        (sum, r) => sum + getRecordGrandTotal(r, settings.tableStructure),
        0
      ),
    [filteredWeekly, settings.tableStructure]
  );

  const totalReceiptsSum = useMemo(
    () => filteredReceipts.reduce((sum, r) => sum + r.amount, 0),
    [filteredReceipts]
  );

  return (
    <div className="space-y-4">
      {onBack && <BackButton onClick={onBack} />}

      {/* Header */}
      <div className="rounded-xl border border-[#DEC26B] bg-[#0B2D5B] px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DEC26B] bg-[#164B8A]">
            <FolderOpen className="h-5 w-5 text-[#DEC26B]" />
          </div>
          <div>
            <h2 className="font-sans text-sm sm:text-base font-bold tracking-wide">
              BUKA DATA & ARSIP TERSIMPAN
            </h2>
            <p className="text-[11px] text-blue-100">
              Pilih catatan mingguan A–H atau bukti tanda terima yang pernah disimpan untuk dibuka kembali
            </p>
          </div>
        </div>

        {(tab === 'weekly' ? canInputWeekly : canManageReceipts) && (
          <button
            type="button"
            onClick={tab === 'weekly' ? onNewWeekly : onNewReceipt}
            className="flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-3.5 py-2 text-xs font-bold text-[#0B2D5B] hover:bg-[#DEC26B] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {tab === 'weekly' ? 'Buat Catatan Baru' : 'Buat Bukti Baru'}
          </button>
        )}
      </div>

      {/* Tabs + Filter Toolbar */}
      <div className="rounded-xl border border-[#D4DFEC] bg-white shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F8FAFC] px-4 py-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#E3ECF5] p-1">
            <button
              type="button"
              onClick={() => setTab('weekly')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'weekly'
                  ? 'bg-[#0B2D5B] text-white shadow-sm'
                  : 'text-[#0B2D5B] hover:bg-white/60'
              }`}
            >
              Catatan Mingguan A–H ({weeklyRecords.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('receipts')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'receipts'
                  ? 'bg-[#0B2D5B] text-white shadow-sm'
                  : 'text-[#0B2D5B] hover:bg-white/60'
              }`}
            >
              Bukti Tanda Terima ({receipts.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari arsip..."
                className="w-48 sm:w-56 rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-[#164B8A] focus:outline-none"
              />
            </div>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#164B8A] focus:outline-none"
            >
              <option value="ALL">Semua Tahun</option>
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>

            {tab === 'receipts' && receipts.length > 0 && (
              <button
                type="button"
                onClick={onExportReceiptsXlsx}
                className="flex items-center gap-1.5 rounded-lg border border-[#164B8A]/30 bg-[#F0F5FA] px-3 py-1.5 text-xs font-semibold text-[#164B8A] hover:bg-[#E3ECF5] whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Ekspor XLSX
              </button>
            )}
          </div>
        </div>

        {/* Summary Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DEC26B]/60 bg-[#FBF5E1]/70 px-5 py-2.5 text-xs">
          <span className="text-[#0B2D5B] font-medium">
            Menampilkan{' '}
            <strong>{tab === 'weekly' ? filteredWeekly.length : filteredReceipts.length}</strong>{' '}
            dokumen tersimpan
          </span>
          <span className="font-mono font-bold text-[#0B2D5B] tabular-nums">
            Total Akumulasi:{' '}
            {formatCurrency(tab === 'weekly' ? totalWeeklySum : totalReceiptsSum, settings)}
          </span>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          {tab === 'weekly' ? (
            filteredWeekly.length === 0 ? (
              <div className="px-5 py-12 text-center space-y-2">
                <p className="text-sm font-semibold text-[#0B2D5B]">Tidak ada data mingguan ditemukan</p>
                <p className="text-xs text-slate-500">
                  Buat catatan baru di menu Beranda atau ubah filter pencarian Anda.
                </p>
              </div>
            ) : (
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F0F5FA] text-[#0B2D5B]">
                    <th className="px-4 py-2.5 font-semibold">Tanggal</th>
                    <th className="px-3 py-2.5 font-semibold">No. Dokumen</th>
                    <th className="px-3 py-2.5 font-semibold">Nama Minggu & Ibadah</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Hadir</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Total Persembahan</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWeekly.map((rec) => {
                    const total = getRecordGrandTotal(rec, settings.tableStructure);
                    const att = getRecordTotalAttendance(rec);
                    return (
                      <tr key={rec.id} className="border-b border-slate-100 hover:bg-[#F5F9FD] transition-colors">
                        <td className="px-4 py-3 text-slate-700 whitespace-nowrap font-medium">
                          {rec.date ? formatDateId(rec.date, settings.currency.dateFormat) : 'Tanpa tanggal'}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] font-semibold text-[#0B2D5B] whitespace-nowrap">
                          {rec.docNumber}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-900">{rec.sundayName}</p>
                          <p className="text-[11px] text-slate-500">
                            {rec.periodKey ? `Periode ${rec.periodKey}` : rec.serviceType}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-center font-mono text-slate-700 tabular-nums whitespace-nowrap">
                          {att} org
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap">
                          {formatCurrency(total, settings)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenWeekly(rec)}
                              className="flex items-center gap-1 rounded-md bg-[#0B2D5B] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#164B8A] cursor-pointer"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Buka
                            </button>
                            {canInputWeekly && (
                              <button
                                type="button"
                                onClick={() => onDuplicateWeekly(rec)}
                                title="Duplikat ke catatan baru"
                                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-200 cursor-pointer"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onPrintWeekly(rec)}
                              title="Pratinjau Cetak"
                              className="rounded-md p-1.5 text-[#9E7B12] hover:bg-[#FBF5E1] cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onExportWeeklyXlsx(rec)}
                              title="Ekspor Excel XLSX"
                              className="rounded-md p-1.5 text-[#164B8A] hover:bg-[#E3ECF5] cursor-pointer"
                            >
                              <FileSpreadsheet className="h-3.5 w-3.5" />
                            </button>
                            {canDeleteRecords && (
                              <button
                                type="button"
                                onClick={() => onDeleteWeekly(rec)}
                                title="Hapus Data"
                                className="rounded-md p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
          ) : filteredReceipts.length === 0 ? (
            <div className="px-5 py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0B2D5B]">Tidak ada bukti tanda terima ditemukan</p>
              <p className="text-xs text-slate-500">
                Buat bukti tanda terima di menu Bukti Tanda Terima atau ubah filter pencarian Anda.
              </p>
            </div>
          ) : (
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F0F5FA] text-[#0B2D5B]">
                  <th className="px-4 py-2.5 font-semibold">Tanggal</th>
                  <th className="px-3 py-2.5 font-semibold">No. Bukti</th>
                  <th className="px-3 py-2.5 font-semibold">Telah Terima Dari</th>
                  <th className="px-3 py-2.5 font-semibold">Peruntukan</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Nominal</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredReceipts.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 hover:bg-[#F5F9FD] transition-colors">
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap font-medium">
                      {formatDateId(r.date, settings.currency.dateFormat)}
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] font-semibold text-[#0B2D5B] whitespace-nowrap">
                      {r.receiptNumber}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{r.receivedFrom || '-'}</p>
                      <p className="text-[11px] text-slate-500">{r.addressOrSector}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-700 max-w-[260px] truncate">
                      {r.categoryName} · {r.purpose}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap">
                      {formatCurrency(r.amount, settings)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(r)}
                          className="flex items-center gap-1 rounded-md bg-[#0B2D5B] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#164B8A] cursor-pointer"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Buka
                        </button>
                        {canManageReceipts && (
                          <button
                            type="button"
                            onClick={() => onPrintReceipt(r)}
                            title="Pratinjau Cetak"
                            className="rounded-md p-1.5 text-[#9E7B12] hover:bg-[#FBF5E1] cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canDeleteRecords && (
                          <button
                            type="button"
                            onClick={() => onDeleteReceipt(r)}
                            title="Hapus"
                            className="rounded-md p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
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
