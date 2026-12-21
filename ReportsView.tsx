import { useEffect, useMemo, useState } from 'react';
import { BarChart3, CalendarPlus, FileSpreadsheet, Printer } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChurchSettings, WeeklyRecord } from '../types/church';
import { formatCurrency, formatDateId, getRecordGrandTotal, getSectionSubtotal, getTodayIso } from '../utils/format';
import {
  MIN_PERIOD_YEAR,
  PERIOD_MONTHS,
  PERIOD_WEEKS,
  getAvailableYears,
  normalizePeriodYear,
} from '../utils/periods';
import { computeRecapForSelection, type RecapMode } from '../utils/recap';
import { BackButton } from './BackButton';
import { RecapSignatureBlock } from './RecapSignatureBlock';

interface ReportsViewProps {
  weeklyRecords: WeeklyRecord[];
  settings: ChurchSettings;
  initialMode?: RecapMode;
  canExport?: boolean;
  onExportRecapXlsx: (records: WeeklyRecord[], periodLabel: string, signingDate?: string) => void;
  onPrintRecap: (records: WeeklyRecord[], periodLabel: string, signingDate?: string) => void;
  onBack?: () => void;
}

const CHART_COLORS = [
  '#0B2D5B',
  '#164B8A',
  '#C9A227',
  '#2563A8',
  '#9E7B12',
  '#4279B8',
  '#DEC26B',
  '#64748B',
];

export function ReportsView({
  weeklyRecords,
  settings,
  initialMode = 'weekly',
  canExport = true,
  onExportRecapXlsx,
  onPrintRecap,
  onBack,
}: ReportsViewProps) {
  const [periodMode, setPeriodMode] = useState<RecapMode>(initialMode);
  const [chartType, setChartType] = useState<'bar' | 'area'>('bar');
  const [selectedYear, setSelectedYear] = useState<number>(MIN_PERIOD_YEAR);
  const [selectedMonth, setSelectedMonth] = useState<number>(1);
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [showCustomYear, setShowCustomYear] = useState(false);
  const [customYearInput, setCustomYearInput] = useState('');

  useEffect(() => {
    setPeriodMode(initialMode);
  }, [initialMode]);

  const availableYears = useMemo(
    () => getAvailableYears(weeklyRecords, selectedYear),
    [weeklyRecords, selectedYear]
  );

  const activeSections = useMemo(
    () => settings.tableStructure.filter((s) => s.active),
    [settings.tableStructure]
  );

  const recap = useMemo(
    () =>
      computeRecapForSelection(weeklyRecords, settings, {
        mode: periodMode,
        year: selectedYear,
        month: selectedMonth,
        week: selectedWeek,
      }),
    [weeklyRecords, settings, periodMode, selectedYear, selectedMonth, selectedWeek]
  );

  const signingDateIso = useMemo(() => {
    if (periodMode === 'weekly' && recap.dateIso) return recap.dateIso;
    const datedRecords = recap.records.filter((r) => r.date);
    if (datedRecords.length > 0) return datedRecords[datedRecords.length - 1].date;
    return getTodayIso();
  }, [periodMode, recap.dateIso, recap.records]);

  const barChartData = useMemo(() => {
    if (periodMode === 'annual') {
      return recap.monthlyRows.map((row) => ({
        name: row.monthName.slice(0, 3),
        total: row.total,
      }));
    }
    if (periodMode === 'monthly') {
      return recap.records.map((r) => ({
        name: r.periodWeek ? `M${r.periodWeek}` : formatDateId(r.date, 'short-id'),
        total: getRecordGrandTotal(r, settings.tableStructure),
      }));
    }
    return recap.sectionRows.map((row) => ({
      name: row.code,
      total: row.amount,
    }));
  }, [periodMode, recap, settings.tableStructure]);

  const pieChartData = useMemo(
    () =>
      recap.sectionRows
        .filter((row) => row.amount > 0)
        .map((row) => ({
          name: `${row.code}. ${row.title}`,
          value: row.amount,
        })),
    [recap.sectionRows]
  );

  const handleJumpCustomYear = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customYearInput.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < MIN_PERIOD_YEAR) return;
    setSelectedYear(normalizePeriodYear(parsed));
    setCustomYearInput('');
    setShowCustomYear(false);
  };

  return (
    <div className="space-y-4">
      {onBack && <BackButton onClick={onBack} />}

      {/* Header Banner */}
      <div className="rounded-xl border border-[#DEC26B] bg-[#0B2D5B] px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DEC26B] bg-[#164B8A]">
            <BarChart3 className="h-5 w-5 text-[#DEC26B]" />
          </div>
          <div>
            <h2 className="font-sans text-sm sm:text-base font-bold tracking-wide">
              DATA REKAP — {recap.label.toUpperCase()}
            </h2>
            <p className="text-[11px] text-blue-100">
              Dihitung otomatis dari data pencatatan tersimpan (Bagian A sampai H)
            </p>
          </div>
        </div>

        {canExport && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onPrintRecap(recap.records, recap.label, signingDateIso)}
              disabled={recap.records.length === 0}
              className="flex items-center gap-1.5 rounded-lg border border-[#DEC26B] bg-[#FBF5E1] px-3 py-1.5 text-xs font-semibold text-[#0B2D5B] hover:bg-[#F5E7BA] disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Rekap
            </button>
            <button
              type="button"
              onClick={() => onExportRecapXlsx(recap.records, recap.label, signingDateIso)}
              disabled={recap.records.length === 0}
              className="flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-3.5 py-1.5 text-xs font-bold text-[#0B2D5B] hover:bg-[#DEC26B] disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Ekspor XLSX Rekap
            </button>
          </div>
        )}
      </div>

      {/* Period Mode Tabs: A. Mingguan | B. Bulanan | C. Tahunan */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'weekly', label: 'A. Rekap Mingguan' },
              { id: 'monthly', label: 'B. Rekap Bulanan' },
              { id: 'annual', label: 'C. Rekap Tahunan' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPeriodMode(item.id)}
              className={`rounded-lg px-3.5 py-2 text-xs sm:text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                periodMode === item.id
                  ? 'bg-[#0B2D5B] text-white border border-[#C9A227] shadow-xs'
                  : 'bg-slate-50 text-[#0B2D5B] border border-slate-200 hover:bg-[#EFF4FA]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Dynamic Selectors: Tahun (2027+), Bulan (Jan–Des), Minggu (1–5) */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-[#B3D4F6]">
          <div className="flex items-center gap-1.5">
            <label htmlFor="recap-year" className="text-xs font-extrabold text-[#0A2463]">
              Tahun:
            </label>
            <select
              id="recap-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(normalizePeriodYear(Number(e.target.value)))}
              className="rounded-lg border border-[#0052B4] bg-white px-3 py-1.5 text-xs font-bold text-[#0A2463] focus:outline-none focus:ring-2 focus:ring-[#E5B928] cursor-pointer"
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
                className="inline-flex items-center gap-1 rounded-lg border border-[#6EA5E3] bg-white px-2 py-1.5 text-[11px] font-bold text-[#0B3B8C] hover:bg-[#EFF6FF] cursor-pointer"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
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
                  className="w-20 rounded-lg border border-[#0052B4] bg-white px-2 py-1 text-xs font-bold text-[#0A2463]"
                  autoFocus
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#0052B4] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomYear(false)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
              </form>
            )}
          </div>

          {periodMode !== 'annual' && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="recap-month" className="text-xs font-extrabold text-[#0A2463]">
                Bulan:
              </label>
              <select
                id="recap-month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="rounded-lg border border-[#6EA5E3] bg-white px-3 py-1.5 text-xs font-bold text-[#0A2463] focus:outline-none focus:ring-2 focus:ring-[#0052B4]/30 cursor-pointer"
              >
                {PERIOD_MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {periodMode === 'weekly' && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="recap-week" className="text-xs font-extrabold text-[#0A2463]">
                Minggu:
              </label>
              <select
                id="recap-week"
                value={selectedWeek}
                onChange={(e) => setSelectedWeek(Number(e.target.value))}
                className="rounded-lg border border-[#6EA5E3] bg-white px-3 py-1.5 text-xs font-bold text-[#0A2463] focus:outline-none focus:ring-2 focus:ring-[#0052B4]/30 cursor-pointer"
              >
                {PERIOD_WEEKS.map((w) => (
                  <option key={w} value={w}>
                    Minggu {w}
                  </option>
                ))}
              </select>
            </div>
          )}

          {periodMode === 'weekly' && (
            <span className="text-[11.5px] font-semibold text-[#0B3B8C] ml-auto">
              {recap.hasDate
                ? formatDateId(recap.dateIso, 'long-id', true)
                : 'Tidak ada tanggal Minggu ke-5 pada bulan ini'}
            </span>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border-2 border-[#C9A227] bg-[#0B2D5B] p-4 text-white">
          <p className="text-[11px] font-medium text-[#DEC26B]">
            Jumlah Total ({periodMode === 'weekly' ? 'Mingguan' : periodMode === 'monthly' ? 'Bulanan' : 'Tahunan'})
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums">
            {formatCurrency(recap.grandTotal, settings)}
          </p>
          <p className="mt-1 text-[11px] text-blue-100">{recap.label}</p>
        </div>

        <div className="rounded-xl border border-[#D4DFEC] bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Catatan Tersimpan</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#0B2D5B] tabular-nums">
            {recap.recordCount} minggu
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {recap.recordCount > 0
              ? 'Dihitung otomatis dari data tersimpan'
              : 'Belum ada data tersimpan pada periode ini'}
          </p>
        </div>

        <div className="rounded-xl border border-[#D4DFEC] bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Rata-rata per Catatan</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#0B2D5B] tabular-nums">
            {formatCurrency(
              recap.recordCount > 0 ? Math.round(recap.grandTotal / recap.recordCount) : 0,
              settings
            )}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Berdasarkan pencatatan aktual</p>
        </div>
      </div>

      {/* Category A-H Breakdown Table */}
      <div className="rounded-xl border border-[#D4DFEC] bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-[#F8FAFC] px-5 py-3">
          <h3 className="text-sm font-bold text-[#0B2D5B]">
            Hasil Rekap Bagian A sampai H — {recap.label}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#0B2D5B] text-white border-b-2 border-[#C9A227]">
                <th className="w-20 px-4 py-2.5 font-semibold">Bagian</th>
                <th className="px-4 py-2.5 font-semibold">Nama Bagian</th>
                <th className="w-48 px-4 py-2.5 text-right font-semibold">
                  Jumlah ({settings.currency.symbol})
                </th>
                <th className="w-28 px-4 py-2.5 text-right font-semibold">Porsi (%)</th>
              </tr>
            </thead>
            <tbody>
              {recap.sectionRows.map((row, idx) => (
                <tr
                  key={row.id}
                  className={`border-b border-slate-100 ${idx % 2 === 1 ? 'bg-slate-50/50' : ''}`}
                >
                  <td className="px-4 py-2.5 font-bold text-[#0B2D5B]">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm mr-2 align-middle"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    {row.code}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-800">{row.title}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold text-[#0B2D5B] tabular-nums">
                    {formatCurrency(row.amount, settings)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-600 tabular-nums">
                    {row.percentage.toFixed(1)}%
                  </td>
                </tr>
              ))}
              <tr className="bg-[#FBF5E1] border-t-2 border-[#C9A227] font-bold text-[#0B2D5B]">
                <td colSpan={2} className="px-4 py-3 uppercase">
                  JUMLAH TOTAL ({recap.label})
                </td>
                <td className="px-4 py-3 text-right font-mono text-sm tabular-nums">
                  {formatCurrency(recap.grandTotal, settings)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {recap.grandTotal > 0 ? '100.0%' : '0.0%'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Annual Monthly Breakdown (Jan–Des) */}
      {periodMode === 'annual' && (
        <div className="rounded-xl border border-[#D4DFEC] bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 bg-[#F8FAFC] px-5 py-3">
            <h3 className="text-sm font-bold text-[#0B2D5B]">
              Rincian Bulanan Januari – Desember {selectedYear}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F0F5FA] text-[#0B2D5B]">
                  <th className="px-4 py-2.5 font-semibold">Bulan</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Minggu Tercatat</th>
                  <th className="px-4 py-2.5 text-right font-semibold">
                    Total ({settings.currency.symbol})
                  </th>
                </tr>
              </thead>
              <tbody>
                {recap.monthlyRows.map((mRow) => (
                  <tr key={mRow.month} className="border-b border-slate-100 hover:bg-[#F5F9FD]">
                    <td className="px-4 py-2 font-semibold text-[#0B2D5B]">
                      {mRow.monthName} {selectedYear}
                    </td>
                    <td className="px-3 py-2 text-center font-mono text-slate-600">
                      {mRow.recordCount}
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-bold text-[#0B2D5B] tabular-nums">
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
      <RecapSignatureBlock settings={settings} signingDateIso={signingDateIso} />

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-bold text-[#0B2D5B]">
              Grafik Perkembangan — {recap.label}
            </h3>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  chartType === 'bar'
                    ? 'bg-white text-[#0B2D5B] shadow-2xs'
                    : 'text-slate-600 hover:text-[#0B2D5B]'
                }`}
              >
                Batang
              </button>
              <button
                type="button"
                onClick={() => setChartType('area')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  chartType === 'area'
                    ? 'bg-white text-[#0B2D5B] shadow-2xs'
                    : 'text-slate-600 hover:text-[#0B2D5B]'
                }`}
              >
                Tren
              </button>
            </div>
          </div>
          {barChartData.every((d) => d.total === 0) ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-400">
              Belum ada data tersimpan pada periode ini.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'bar' ? (
                  <BarChart data={barChartData} margin={{ top: 8, right: 12, left: 10, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickFormatter={(v) =>
                        v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}jt` : `${Math.round(v / 1000)}rb`
                      }
                    />
                    <Tooltip
                      formatter={(value: unknown) => [
                        formatCurrency(Number(value) || 0, settings),
                        'Jumlah',
                      ]}
                      contentStyle={{
                        fontSize: '12px',
                        borderRadius: '8px',
                        borderColor: '#C9A227',
                      }}
                    />
                    <Bar dataKey="total" fill="#164B8A" radius={[4, 4, 0, 0]} maxBarSize={42} />
                  </BarChart>
                ) : (
                  <AreaChart data={barChartData} margin={{ top: 8, right: 12, left: 10, bottom: 4 }}>
                    <defs>
                      <linearGradient id="bnkpAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#164B8A" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#164B8A" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickFormatter={(v) =>
                        v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}jt` : `${Math.round(v / 1000)}rb`
                      }
                    />
                    <Tooltip
                      formatter={(value: unknown) => [
                        formatCurrency(Number(value) || 0, settings),
                        'Jumlah',
                      ]}
                      contentStyle={{
                        fontSize: '12px',
                        borderRadius: '8px',
                        borderColor: '#C9A227',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      stroke="#0B2D5B"
                      strokeWidth={2.5}
                      fill="url(#bnkpAreaGrad)"
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#D4DFEC] bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#0B2D5B] mb-4">Komposisi Bagian A–H</h3>
          {pieChartData.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-400">
              Belum ada distribusi data pada periode ini.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {pieChartData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown) => [
                      formatCurrency(Number(value) || 0, settings),
                      'Jumlah',
                    ]}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      borderColor: '#DEC26B',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Records List */}
      <div className="rounded-xl border border-[#D4DFEC] bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-[#F8FAFC] px-5 py-3">
          <h3 className="text-sm font-bold text-[#0B2D5B]">
            Daftar Catatan Tercakup ({recap.recordCount} catatan)
          </h3>
        </div>
        <div className="overflow-x-auto">
          {recap.records.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              Tidak ada catatan persembahan tersimpan pada {recap.label}.
            </div>
          ) : (
            <table className="w-full min-w-[740px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F0F5FA] text-[#0B2D5B]">
                  <th className="px-4 py-2.5 font-semibold">Tanggal</th>
                  <th className="px-3 py-2.5 font-semibold">Periode</th>
                  {activeSections.map((s) => (
                    <th key={s.id} className="px-2 py-2.5 text-right font-semibold">
                      {s.code}
                    </th>
                  ))}
                  <th className="px-4 py-2.5 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {recap.records.map((rec) => {
                  const rowTotal = getRecordGrandTotal(rec, settings.tableStructure);
                  return (
                    <tr key={rec.id} className="border-b border-slate-100 hover:bg-[#F5F9FD]">
                      <td className="px-4 py-2 whitespace-nowrap text-slate-700">
                        {rec.date ? formatDateId(rec.date, 'short-id') : 'Tanpa tanggal'}
                      </td>
                      <td className="px-3 py-2 font-medium text-[#0B2D5B] whitespace-nowrap">
                        {rec.sundayName}
                      </td>
                      {activeSections.map((s) => (
                        <td
                          key={s.id}
                          className="px-2 py-2 text-right font-mono text-[11px] text-slate-700 tabular-nums whitespace-nowrap"
                        >
                          {formatCurrency(getSectionSubtotal(rec, s), settings, false)}
                        </td>
                      ))}
                      <td className="px-4 py-2 text-right font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap">
                        {formatCurrency(rowTotal, settings)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
