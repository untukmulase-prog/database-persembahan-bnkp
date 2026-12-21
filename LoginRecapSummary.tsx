import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  ChevronRight,
  Eye,
  Info,
  X,
} from 'lucide-react';
import type { ChurchSettings, WeeklyRecord } from '../types/church';
import {
  entryKey,
  formatCurrency,
  formatDateId,
  formatNumberPlain,
  getSectionSubtotal,
  getSubGroupSubtotal,
  toTerbilang,
} from '../utils/format';
import {
  MIN_PERIOD_YEAR,
  PERIOD_MONTHS,
  PERIOD_WEEKS,
  getAvailableYears,
  normalizePeriodYear,
} from '../utils/periods';
import { computeRecapForSelection, type RecapMode } from '../utils/recap';
import { RecapSignatureBlock } from './RecapSignatureBlock';

interface LoginRecapSummaryProps {
  weeklyRecords: WeeklyRecord[];
  settings: ChurchSettings;
  onClose: () => void;
}

const RECAP_CHOICES: ReadonlyArray<{
  id: RecapMode;
  title: string;
  subtitle: string;
  badge: string;
  icon: typeof Calendar;
}> = [
  {
    id: 'weekly',
    title: 'Rekap Mingguan',
    subtitle: 'Tampilkan seluruh uraian Format Tabel Mingguan bagian A sampai H per minggu (Minggu 1–5).',
    badge: 'Per Minggu',
    icon: CalendarDays,
  },
  {
    id: 'monthly',
    title: 'Rekap Bulanan',
    subtitle: 'Gabungan seluruh pencatatan Minggu 1 sampai Minggu 5 dalam satu bulan lengkap bagian A sampai H.',
    badge: 'Per Bulan',
    icon: CalendarRange,
  },
  {
    id: 'annual',
    title: 'Rekap Tahunan',
    subtitle: 'Gabungan seluruh bulan Januari sampai Desember pada tahun terpilih lengkap bagian A sampai H dan ringkasan bulanan.',
    badge: 'Per Tahun',
    icon: Calendar,
  },
];

/**
 * Panel Ringkasan Hasil Persembahan khusus tampilan baca saja (read-only) di atas halaman Login.
 * Menggunakan sistem navigasi dua tahap: pilihan 3 jenis rekap -> tampilan rincian lengkap A–H.
 * Tidak menyediakan fungsi tambah, edit, hapus, cetak, maupun ekspor data.
 */
export function LoginRecapSummary({
  weeklyRecords,
  settings,
  onClose,
}: LoginRecapSummaryProps) {
  const [selectedMode, setSelectedMode] = useState<RecapMode | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(MIN_PERIOD_YEAR);
  const [selectedMonth, setSelectedMonth] = useState<number>(1);
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [showCustomYear, setShowCustomYear] = useState(false);
  const [customYearInput, setCustomYearInput] = useState('');

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedMode !== null) {
          setSelectedMode(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, selectedMode]);

  const availableYears = useMemo(
    () => getAvailableYears(weeklyRecords, selectedYear),
    [weeklyRecords, selectedYear]
  );

  const activeSections = useMemo(
    () => settings.tableStructure.filter((s) => s.active),
    [settings.tableStructure]
  );

  const activeModeForCalc: RecapMode = selectedMode ?? 'weekly';

  const recap = useMemo(
    () =>
      computeRecapForSelection(weeklyRecords, settings, {
        mode: activeModeForCalc,
        year: selectedYear,
        month: selectedMonth,
        week: selectedWeek,
      }),
    [weeklyRecords, settings, activeModeForCalc, selectedYear, selectedMonth, selectedWeek]
  );

  // Jumlahkan setiap jenis persembahan, subkelompok (Sektor I–V), dan subtotal bagian A–H
  // murni dari data catatan yang benar-benar tersimpan pada periode terpilih.
  const detailedTotals = useMemo(() => {
    const itemTotals: Record<string, number> = {};
    const subGroupTotals: Record<string, number> = {};
    const sectionTotals: Record<string, number> = {};
    let computedGrandTotal = 0;

    activeSections.forEach((sec) => {
      let secSum = 0;
      recap.records.forEach((rec) => {
        secSum += getSectionSubtotal(rec, sec);
      });
      sectionTotals[sec.id] = secSum;
      computedGrandTotal += secSum;

      sec.items.forEach((item) => {
        if (!item.active) return;
        if (item.rowType === 'subTotal' && item.subGroupId) {
          const sgKey = `${sec.id}:${item.subGroupId}`;
          let sgSum = 0;
          recap.records.forEach((rec) => {
            sgSum += getSubGroupSubtotal(rec, sec, item.subGroupId!);
          });
          subGroupTotals[sgKey] = sgSum;
        } else if (item.rowType !== 'subHeader' && item.rowType !== 'subTotal') {
          const key = entryKey(sec.id, item.id);
          let sum = 0;
          recap.records.forEach((rec) => {
            const val = rec.entries[key]?.amount ?? 0;
            sum += Number.isFinite(val) ? val : 0;
          });
          itemTotals[key] = sum;
        }
      });
    });

    return {
      itemTotals,
      subGroupTotals,
      sectionTotals,
      computedGrandTotal,
    };
  }, [activeSections, recap.records]);

  const handleJumpCustomYear = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customYearInput.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < MIN_PERIOD_YEAR) return;
    setSelectedYear(normalizePeriodYear(parsed));
    setCustomYearInput('');
    setShowCustomYear(false);
  };

  const thousandSep = settings.currency.thousandSeparator;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ringkasan Hasil Persembahan"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#082552]/70 p-2.5 sm:p-5 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-[920px] flex-col overflow-hidden rounded-2xl border-[3px] border-white bg-white shadow-[0_20px_55px_rgba(8,37,82,0.45)] ring-2 ring-[#C9A227]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#C9A227] bg-gradient-to-b from-[#0A5BC4] to-[#083B8A] px-4 py-3 text-white sm:px-6 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FDE047]/70 bg-white/15">
              <BarChart3 className="h-5 w-5 text-[#FDE047]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold tracking-wide uppercase truncate">
                {selectedMode === null
                  ? 'Ringkasan Hasil Persembahan'
                  : selectedMode === 'weekly'
                  ? 'Ringkasan Mingguan'
                  : selectedMode === 'monthly'
                  ? 'Ringkasan Bulanan'
                  : 'Ringkasan Tahunan'}
              </h2>
              <p className="text-[11px] text-blue-100 truncate">
                Informasi ringkas berdasarkan data tersimpan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#FDE047]/70 bg-white/15 px-2.5 py-1 text-[10.5px] font-bold text-[#FFF9D2]">
              <Eye className="h-3 w-3" />
              Hanya Lihat
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel ringkasan"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white hover:bg-white/25 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {/* STAGE 1: 3-Option Chooser Screen */}
          {selectedMode === null ? (
            <div className="space-y-4 py-2 sm:py-4">
              <div className="rounded-xl border border-[#B3D4F6] bg-[#EFF6FF] px-4 py-3 text-center">
                <p className="text-xs sm:text-sm font-extrabold text-[#0A2463]">
                  Pilih Jenis Ringkasan Hasil Persembahan
                </p>
                <p className="mt-1 text-[11.5px] text-slate-600">
                  Silakan pilih Rekap Mingguan, Rekap Bulanan, atau Rekap Tahunan untuk melihat rincian lengkap Format Tabel Mingguan bagian A sampai H berdasarkan data yang tersimpan.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {RECAP_CHOICES.map((choice) => {
                  const Icon = choice.icon;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => {
                        setShowCustomYear(false);
                        setSelectedMode(choice.id);
                      }}
                      className="group flex flex-col justify-between rounded-xl border-2 border-[#B3D4F6] bg-gradient-to-b from-white to-[#F4F9FF] p-4 text-left shadow-sm transition-all hover:border-[#0052B4] hover:from-[#F0F7FF] hover:to-[#E2F0FF] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#E5B928] cursor-pointer"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#C9A227]/70 bg-gradient-to-b from-[#0A5BC4] to-[#083B8A] text-[#FDE047] shadow-sm transition-transform group-hover:scale-105">
                            <Icon className="h-5 w-5" />
                          </div>
                          <span className="rounded-md border border-[#9EC5EE] bg-[#E8F3FF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0B3B8C]">
                            {choice.badge}
                          </span>
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold text-[#0A2463] group-hover:text-[#0052B4]">
                            {choice.title}
                          </h3>
                          <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600">
                            {choice.subtitle}
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-[#D4E6FA] pt-2.5 text-xs font-extrabold text-[#0052B4]">
                        <span>Lihat Rincian A–H</span>
                        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                <p>
                  Tampilan ini bersifat <strong>hanya lihat</strong>. Seluruh angka ditampilkan berdasarkan catatan persembahan yang benar-benar tersimpan di aplikasi.
                </p>
              </div>
            </div>
          ) : (
            /* STAGE 2: Full Verbatim Format Tabel Mingguan A–H (Read-Only) */
            <>
              {/* Top Back Button to 3-option chooser */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomYear(false);
                    setSelectedMode(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0052B4] bg-[#E8F3FF] px-3 py-1.5 text-xs font-extrabold text-[#0A2463] hover:bg-[#D4E9FF] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Kembali</span>
                </button>
                <span className="text-[11px] font-semibold text-slate-600">
                  {recap.recordCount > 0
                    ? `${recap.recordCount} catatan tersimpan`
                    : 'Belum ada catatan tersimpan pada periode ini'}
                </span>
              </div>

              {/* Dynamic Period Selectors strictly matching selected mode */}
              <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#B3D4F6] bg-[#EFF6FF] p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <label htmlFor="login-recap-year" className="text-xs font-extrabold text-[#0A2463]">
                    Tahun:
                  </label>
                  <select
                    id="login-recap-year"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(normalizePeriodYear(Number(e.target.value)))}
                    className="rounded-lg border border-[#0052B4] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0A2463] focus:outline-none focus:ring-2 focus:ring-[#E5B928] cursor-pointer"
                  >
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  {!showCustomYear ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomYearInput(String(Math.max(selectedYear + 1, MIN_PERIOD_YEAR)));
                        setShowCustomYear(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#6EA5E3] bg-white px-2 py-1.5 text-[11px] font-bold text-[#0B3B8C] hover:bg-blue-50 cursor-pointer"
                    >
                      <CalendarPlus className="h-3 w-3" />
                      Tahun Lain
                    </button>
                  ) : (
                    <form onSubmit={handleJumpCustomYear} className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        min={MIN_PERIOD_YEAR}
                        step={1}
                        value={customYearInput}
                        onChange={(e) => setCustomYearInput(e.target.value)}
                        aria-label="Masukkan tahun"
                        className="w-20 rounded-lg border border-[#0052B4] bg-white px-2 py-1 text-xs font-bold text-[#0A2463]"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#0052B4] px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                      >
                        OK
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCustomYear(false)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-600 cursor-pointer"
                      >
                        Batal
                      </button>
                    </form>
                  )}
                </div>

                {selectedMode !== 'annual' && (
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="login-recap-month" className="text-xs font-extrabold text-[#0A2463]">
                      Bulan:
                    </label>
                    <select
                      id="login-recap-month"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(Number(e.target.value))}
                      className="rounded-lg border border-[#6EA5E3] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0A2463] focus:outline-none cursor-pointer"
                    >
                      {PERIOD_MONTHS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedMode === 'weekly' && (
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="login-recap-week" className="text-xs font-extrabold text-[#0A2463]">
                      Minggu:
                    </label>
                    <select
                      id="login-recap-week"
                      value={selectedWeek}
                      onChange={(e) => setSelectedWeek(Number(e.target.value))}
                      className="rounded-lg border border-[#6EA5E3] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0A2463] focus:outline-none cursor-pointer"
                    >
                      {PERIOD_WEEKS.map((w) => (
                        <option key={w} value={w}>
                          Minggu {w}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Highlight Total Card */}
              <div className="rounded-xl border-2 border-[#C9A227] bg-gradient-to-b from-[#0A4BA2] to-[#082E6B] p-4 text-white flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#FDE047]">
                    Jumlah Total ({recap.label})
                  </p>
                  <p className="mt-0.5 text-[11px] text-blue-100">
                    {selectedMode === 'weekly'
                      ? recap.hasDate
                        ? formatDateId(recap.dateIso, 'long-id', true)
                        : 'Tidak ada tanggal Minggu ke-5 pada bulan ini'
                      : selectedMode === 'monthly'
                      ? `Gabungan seluruh minggu pada ${PERIOD_MONTHS[selectedMonth - 1]?.name ?? ''} ${selectedYear}`
                      : `Gabungan Januari – Desember ${selectedYear}`}
                  </p>
                </div>
                <p className="font-mono text-2xl font-extrabold tabular-nums text-white">
                  {formatCurrency(detailedTotals.computedGrandTotal, settings)}
                </p>
              </div>

              {/* Empty Data Notice */}
              {recap.recordCount === 0 && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>
                    Belum ada data pencatatan tersimpan pada periode ini. Seluruh rincian tabel A sampai H tetap ditampilkan sesuai format asli tanpa angka buatan.
                  </span>
                </div>
              )}

              {/* FULL Verbatim Format Tabel Mingguan A–H (Read-Only) */}
              <div className="overflow-hidden rounded-xl border-2 border-[#0B2D5B] bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F0F6FD] px-3.5 py-2.5 border-b border-[#0B2D5B]/30">
                  <div>
                    <p className="text-xs font-extrabold uppercase text-[#0A2463]">
                      Rincian Lengkap Format Tabel Mingguan (Bagian A sampai H)
                    </p>
                    <p className="text-[10.5px] text-slate-600">
                      {settings.identity.churchName} — {recap.label}
                    </p>
                  </div>
                  <span className="rounded-md border border-[#9EC5EE] bg-white px-2 py-0.5 text-[10.5px] font-bold text-[#0B3B8C]">
                    Baca Saja
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[460px] border-collapse text-left text-[11.5px] sm:text-xs text-black">
                    <thead>
                      <tr className="bg-[#E6EEF8] text-[#0A2463]">
                        <th className="w-12 border border-black/60 px-2 py-2 text-center font-bold">
                          No
                        </th>
                        <th className="border border-black/60 px-3 py-2 font-bold">
                          Jenis persembahan
                        </th>
                        <th className="w-40 sm:w-48 border border-black/60 px-3 py-2 text-right font-bold">
                          Jumlah ({settings.currency.symbol})
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeSections.map((section, secIdx) => {
                        const prevSec = secIdx > 0 ? activeSections[secIdx - 1] : null;
                        const needsSpacerBeforeH = section.id === 'H' && prevSec?.id === 'G';
                        const currencyLabel = section.id === 'H' ? 'RP' : settings.currency.symbol;
                        const secSubtotal = detailedTotals.sectionTotals[section.id] ?? 0;
                        const subtotalText = section.subtotalLabel || 'Jumlah';
                        const secItems = section.items.filter((item) => item.active);

                        return (
                          <SectionReadOnlyRows
                            key={section.id}
                            sectionId={section.id}
                            sectionCode={section.code}
                            sectionTitle={section.title}
                            subtotalText={subtotalText}
                            currencyLabel={currencyLabel}
                            secSubtotal={secSubtotal}
                            needsSpacerBefore={needsSpacerBeforeH}
                            items={secItems}
                            itemTotals={detailedTotals.itemTotals}
                            subGroupTotals={detailedTotals.subGroupTotals}
                            thousandSep={thousandSep}
                            hasSavedData={recap.recordCount > 0}
                            defaultSymbol={settings.currency.symbol}
                          />
                        );
                      })}

                      {/* Final Grand Total Row matching verbatim Word spelling */}
                      <tr className="bg-[#FBF5E1] text-[#0A2463] font-extrabold">
                        <td
                          colSpan={2}
                          className="border border-black/70 border-t-2 border-t-black px-3 py-2.5 uppercase tracking-wide"
                        >
                          JUMALAH TOTAL A-B-C-D-E-F-G-H
                        </td>
                        <td className="border border-black/70 border-t-2 border-t-black px-3 py-2.5 text-right font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap">
                          {formatCurrency(detailedTotals.computedGrandTotal, settings)}
                        </td>
                      </tr>

                      {settings.currency.showTerbilang && (
                        <tr className="bg-[#F5F9FF]">
                          <td className="border border-black/60 px-2 py-2 font-bold text-[#0A2463]">
                            Terbilang
                          </td>
                          <td
                            colSpan={2}
                            className="border border-black/60 px-3 py-2 font-bold italic text-[#0B2D5B]"
                          >
                            # {toTerbilang(detailedTotals.computedGrandTotal, settings.currency.terbilangSuffix)} #
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Read-only Monthly Breakdown when Rekap Tahunan is active */}
              {selectedMode === 'annual' && (
                <div className="overflow-hidden rounded-xl border border-[#D4E6FA]">
                  <div className="bg-[#F0F6FD] px-3.5 py-2 border-b border-[#D4E6FA]">
                    <p className="text-xs font-extrabold text-[#0A2463]">
                      Ringkasan Bulanan Januari – Desember {selectedYear}
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[340px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#D4E6FA] bg-[#F8FBFF] text-[#0A2463]">
                          <th className="px-3.5 py-2 font-bold">Bulan</th>
                          <th className="w-28 px-3.5 py-2 text-center font-bold">Catatan</th>
                          <th className="w-44 px-3.5 py-2 text-right font-bold">
                            Total ({settings.currency.symbol})
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {recap.monthlyRows.map((mRow, idx) => (
                          <tr
                            key={mRow.month}
                            className={`border-b border-slate-100 ${idx % 2 === 1 ? 'bg-slate-50/50' : ''}`}
                          >
                            <td className="px-3.5 py-1.5 font-medium text-[#0B2D5B]">
                              {mRow.monthName} {selectedYear}
                            </td>
                            <td className="px-3.5 py-1.5 text-center text-[11px] text-slate-600 tabular-nums">
                              {mRow.recordCount > 0 ? `${mRow.recordCount} minggu` : '—'}
                            </td>
                            <td className="px-3.5 py-1.5 text-right font-mono font-bold text-[#0B2D5B] tabular-nums">
                              {formatCurrency(mRow.total, settings)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Official Signature Block (Nama & Jabatan Format Rekap) */}
              <RecapSignatureBlock
                settings={settings}
                signingDateIso={
                  selectedMode === 'weekly' && recap.dateIso
                    ? recap.dateIso
                    : recap.records.filter((r) => r.date).slice(-1)[0]?.date
                }
                compact
              />
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D4E6FA] bg-[#F5F9FF] px-4 py-3 sm:px-6 shrink-0">
          {selectedMode !== null ? (
            <button
              type="button"
              onClick={() => {
                setShowCustomYear(false);
                setSelectedMode(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0052B4] bg-white px-4 py-2 text-xs sm:text-sm font-extrabold text-[#0A2463] hover:bg-[#E8F3FF] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 text-[#0052B4]" />
              <span>Kembali ke Pilihan Rekap</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-500">
              Data ringkasan tidak dapat diubah dari halaman ini.
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-white bg-gradient-to-b from-[#338CF0] via-[#135FC2] to-[#083B8A] px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow ring-1 ring-[#0C5BC4] hover:brightness-110 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#FDE047]" />
            <span>Tutup / Kembali ke Login</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface SectionReadOnlyRowsProps {
  sectionId: string;
  sectionCode: string;
  sectionTitle: string;
  subtotalText: string;
  currencyLabel: string;
  secSubtotal: number;
  needsSpacerBefore: boolean;
  items: ChurchSettings['tableStructure'][number]['items'];
  itemTotals: Record<string, number>;
  subGroupTotals: Record<string, number>;
  thousandSep: '.' | ',';
  hasSavedData: boolean;
  defaultSymbol: string;
}

function SectionReadOnlyRows({
  sectionId,
  sectionCode,
  sectionTitle,
  subtotalText,
  currencyLabel,
  secSubtotal,
  needsSpacerBefore,
  items,
  itemTotals,
  subGroupTotals,
  thousandSep,
  hasSavedData,
  defaultSymbol,
}: SectionReadOnlyRowsProps) {
  return (
    <>
      {needsSpacerBefore && (
        <tr className="bg-white h-3" aria-hidden="true">
          <td className="border border-black/50" />
          <td className="border border-black/50" />
          <td className="border border-black/50" />
        </tr>
      )}

      {/* Section Header */}
      <tr className="bg-[#DCE8F8] text-[#0A2463]">
        <td
          colSpan={2}
          className="border border-black/60 px-3 py-1.5 font-extrabold uppercase tracking-wide"
        >
          {sectionCode}. {sectionTitle}
        </td>
        <td className="border border-black/60 px-3 py-1.5" />
      </tr>

      {/* Verbatim Item Rows */}
      {items.map((item) => {
        if (item.rowType === 'subHeader') {
          return (
            <tr key={item.id} className="bg-[#F8FBFF]">
              <td className="border border-black/50 px-2 py-1 text-center font-mono text-[#0A2463]">
                {item.code}
              </td>
              <td
                className={`border border-black/50 px-3 py-1 ${
                  sectionId === 'H' ? 'font-bold text-[#0A2463]' : 'text-slate-900'
                }`}
              >
                {item.label}
              </td>
              <td className="border border-black/50 px-3 py-1" />
            </tr>
          );
        }

        if (item.rowType === 'subTotal') {
          const sgKey = item.subGroupId ? `${sectionId}:${item.subGroupId}` : '';
          const subVal = sgKey ? (subGroupTotals[sgKey] ?? 0) : 0;
          return (
            <tr key={item.id} className="bg-[#F1F5F9]">
              <td className="border border-black/50 px-2 py-1" />
              <td className="border border-black/50 px-3 py-1 font-bold italic text-[#0A2463]">
                {item.label}
              </td>
              <td className="border border-black/50 px-3 py-1 font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap">
                <div className="flex items-center justify-between gap-2">
                  <span>{currencyLabel}</span>
                  <span>
                    {subVal > 0
                      ? formatNumberPlain(subVal, thousandSep)
                      : hasSavedData
                      ? '0'
                      : ''}
                  </span>
                </div>
              </td>
            </tr>
          );
        }

        const key = entryKey(sectionId, item.id);
        const amount = itemTotals[key] ?? 0;
        const rowRpLabel = sectionId === 'H' ? 'RP' : defaultSymbol;
        const showRpPrefix = item.showRp !== false || amount > 0;

        return (
          <tr key={item.id} className="bg-white hover:bg-[#FFFEF4]">
            <td className="border border-black/50 px-2 py-1 text-center font-mono text-slate-800">
              {item.code}
            </td>
            <td className="border border-black/50 px-3 py-1 text-slate-900 min-h-[24px]">
              {item.label || <span className="inline-block h-3.5" aria-hidden="true" />}
            </td>
            <td className="border border-black/50 px-3 py-1 font-mono text-[#0B2D5B] tabular-nums whitespace-nowrap">
              {showRpPrefix ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-700">{rowRpLabel}</span>
                  <span className={amount > 0 ? 'font-semibold text-[#0B2D5B]' : ''}>
                    {amount > 0 ? formatNumberPlain(amount, thousandSep) : ''}
                  </span>
                </div>
              ) : null}
            </td>
          </tr>
        );
      })}

      {/* Section Subtotal Row */}
      <tr className="bg-[#EEF4FC] text-[#0A2463]">
        <td className="border border-black/60 px-2 py-1.5" />
        <td className="border border-black/60 px-3 py-1.5 font-bold">
          {subtotalText}
        </td>
        <td className="border border-black/60 px-3 py-1.5 font-mono font-extrabold text-[#0B2D5B] tabular-nums whitespace-nowrap">
          <div className="flex items-center justify-between gap-2">
            <span>{currencyLabel}</span>
            <span>
              {formatNumberPlain(secSubtotal, thousandSep)}
            </span>
          </div>
        </td>
      </tr>
    </>
  );
}
