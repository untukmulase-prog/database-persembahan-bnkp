import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { formatDateId } from '../utils/format';
import {
  MIN_PERIOD_YEAR,
  PERIOD_MONTHS,
  PERIOD_WEEKS,
  makePeriodKey,
  normalizePeriodYear,
  type PeriodInfo,
} from '../utils/periods';

interface PeriodSelector2027Props {
  year: number;
  availableYears: number[];
  selectedMonth: number;
  selectedWeek: number;
  activePeriodInfo: PeriodInfo;
  savedPeriodKeys: Set<string>;
  onSelectYear: (year: number) => void;
  onSelectMonth: (month: number) => void;
  onSelectWeek: (week: number) => void;
}

export function PeriodSelector2027({
  year,
  availableYears,
  selectedMonth,
  selectedWeek,
  activePeriodInfo,
  savedPeriodKeys,
  onSelectYear,
  onSelectMonth,
  onSelectWeek,
}: PeriodSelector2027Props) {
  const [showCustomYear, setShowCustomYear] = useState(false);
  const [customYearInput, setCustomYearInput] = useState('');

  const handleJumpCustomYear = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customYearInput.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < MIN_PERIOD_YEAR) return;
    onSelectYear(normalizePeriodYear(parsed));
    setCustomYearInput('');
    setShowCustomYear(false);
  };

  return (
    <section
      aria-label={`Pilihan Periode ${year}`}
      className="no-print rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-xs space-y-3"
    >
      {/* Baris Tahun: Mulai 2027 tanpa batas tahun akhir */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#0B2D5B] tracking-wide">
            Tahun:
          </span>
          <select
            aria-label="Pilih Tahun Periode"
            value={year}
            onChange={(e) => onSelectYear(normalizePeriodYear(Number(e.target.value)))}
            className="rounded-lg border border-[#0B2D5B] bg-[#0B2D5B] px-3 py-1.5 text-xs sm:text-[13px] font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#C9A227] cursor-pointer"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr} className="bg-white text-[#0B2D5B] font-bold">
                {yr}
              </option>
            ))}
          </select>

          {!showCustomYear ? (
            <button
              type="button"
              onClick={() => {
                setCustomYearInput(String(Math.max(year + 1, MIN_PERIOD_YEAR)));
                setShowCustomYear(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-[#0B2D5B] hover:bg-[#EFF4FA] cursor-pointer whitespace-nowrap"
              title="Buka tahun lain (mulai 2027 tanpa batas)"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Tahun Lain</span>
            </button>
          ) : (
            <form onSubmit={handleJumpCustomYear} className="inline-flex items-center gap-1">
              <input
                type="number"
                min={MIN_PERIOD_YEAR}
                step={1}
                value={customYearInput}
                onChange={(e) => setCustomYearInput(e.target.value)}
                placeholder="mis. 2035"
                className="w-20 rounded-lg border border-[#164B8A] bg-white px-2 py-1 text-xs font-bold text-[#0B2D5B] focus:outline-none focus:ring-2 focus:ring-[#C9A227]"
                autoFocus
              />
              <button
                type="submit"
                className="rounded-lg bg-[#0B2D5B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#164B8A] cursor-pointer"
              >
                Buka
              </button>
              <button
                type="button"
                onClick={() => setShowCustomYear(false)}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
            </form>
          )}
        </div>

        <span className="text-[11px] font-medium text-slate-500">
          Periode mulai 2027 · Tanpa batas tahun akhir
        </span>
      </div>

      {/* Baris 1 & 2: 12 Bulan (Januari–Desember) */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
        {PERIOD_MONTHS.map((m) => {
          const isActive = m.value === selectedMonth;
          const hasAnySavedInMonth = PERIOD_WEEKS.some((w) =>
            savedPeriodKeys.has(makePeriodKey(year, m.value, w))
          );

          return (
            <button
              key={m.value}
              type="button"
              onClick={() => onSelectMonth(m.value)}
              aria-pressed={isActive}
              className={`rounded-lg px-2 py-2 text-xs font-semibold tracking-wide transition-colors cursor-pointer select-none whitespace-nowrap truncate ${
                isActive
                  ? 'bg-[#0B2D5B] text-white border border-[#C9A227] shadow-xs'
                  : hasAnySavedInMonth
                  ? 'bg-[#F0F5FC] text-[#0B2D5B] border border-[#164B8A]/45 hover:bg-[#E3ECF8]'
                  : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 hover:text-[#0B2D5B]'
              }`}
              title={hasAnySavedInMonth ? `${m.name} ${year} (memiliki data tersimpan)` : `${m.name} ${year}`}
            >
              {m.name}
            </button>
          );
        })}
      </div>

      {/* Baris 3: Minggu 1 – Minggu 5 + Keterangan Tanggal Kalender */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {PERIOD_WEEKS.map((w) => {
            const isActive = w === selectedWeek;
            const hasSaved = savedPeriodKeys.has(makePeriodKey(year, selectedMonth, w));

            return (
              <button
                key={w}
                type="button"
                onClick={() => onSelectWeek(w)}
                aria-pressed={isActive}
                className={`rounded-lg px-3.5 sm:px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors cursor-pointer select-none whitespace-nowrap ${
                  isActive
                    ? 'bg-[#164B8A] text-white border border-[#C9A227] shadow-xs'
                    : hasSaved
                    ? 'bg-[#FBF5E1] text-[#0B2D5B] border border-[#C9A227]/70 hover:bg-[#F6ECCB]'
                    : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 hover:text-[#0B2D5B]'
                }`}
                title={hasSaved ? `Minggu ${w} (tersimpan)` : `Minggu ${w}`}
              >
                Minggu {w}
              </button>
            );
          })}
        </div>

        <p className="text-[11.5px] font-medium text-slate-600 px-1">
          <span className="font-semibold text-[#0B2D5B]">
            {activePeriodInfo.monthName} {activePeriodInfo.year} — Minggu {activePeriodInfo.week}
          </span>
          <span className="mx-1.5 text-slate-300">·</span>
          {activePeriodInfo.hasDate ? (
            <span className="font-semibold text-[#164B8A]">
              {formatDateId(activePeriodInfo.dateIso, 'long-id', true)}
            </span>
          ) : (
            <span className="italic text-[#7A5900]">
              Tidak ada tanggal Minggu ke-5 pada {activePeriodInfo.monthName} {activePeriodInfo.year}
            </span>
          )}
        </p>
      </div>
    </section>
  );
}
