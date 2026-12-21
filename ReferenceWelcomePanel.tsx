import { useMemo } from 'react';
import {
  BarChart3,
  Calendar,
  DatabaseBackup,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  Settings,
  Table2,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChurchSettings, ReceiptRecord, WeeklyRecord } from '../types/church';
import { buildBgImageStyle, mergeHomeAppearance } from '../types/homeAppearance';
import { hexToRgba } from '../types/loginAppearance';
import { formatCurrency, formatDateId, getRecordGrandTotal } from '../utils/format';
import { MIN_PERIOD_YEAR, PERIOD_MONTHS, inferPeriodFromRecord } from '../utils/periods';
import { ChurchLogo } from './ChurchLogo';

interface ReferenceWelcomePanelProps {
  settings: ChurchSettings;
  weeklyRecords?: WeeklyRecord[];
  receipts?: ReceiptRecord[];
  isOwner?: boolean;
  onOpenWeeklyTable: () => void;
  onOpenReceipt: () => void;
  onOpenReports: () => void;
  onOpenMonthlyRecap?: () => void;
  onOpenAnnualRecap?: () => void;
  onOpenData?: () => void;
  onOpenBackup?: () => void;
  onOpenSettings?: () => void;
  onOpenWeeklyRecord?: (record: WeeklyRecord) => void;
  onExportExcel: () => void;
}

export function ReferenceWelcomePanel({
  settings,
  weeklyRecords = [],
  receipts = [],
  isOwner = false,
  onOpenWeeklyTable,
  onOpenReceipt,
  onOpenReports,
  onOpenMonthlyRecap,
  onOpenAnnualRecap,
  onOpenData,
  onOpenBackup,
  onOpenSettings,
  onOpenWeeklyRecord,
  onExportExcel,
}: ReferenceWelcomePanelProps) {
  const ha = mergeHomeAppearance(settings);

  const summary = useMemo(() => {
    const sorted = [...weeklyRecords].sort((a, b) =>
      (b.date || b.updatedAt || '').localeCompare(a.date || a.updatedAt || '')
    );

    let allTimeTotal = 0;
    const withTotals = sorted.map((rec) => {
      const total = getRecordGrandTotal(rec, settings.tableStructure);
      allTimeTotal += total;
      const inferred = inferPeriodFromRecord(rec);
      return { rec, total, inferred };
    });

    const latest = withTotals[0] ?? null;
    const activeYear = latest?.inferred?.year ?? MIN_PERIOD_YEAR;
    const activeMonth = latest?.inferred?.month ?? 1;
    const activeMonthName =
      PERIOD_MONTHS.find((m) => m.value === activeMonth)?.name ?? 'Januari';

    const monthlyMap = new Map<number, number>();
    let monthlyTotal = 0;
    let annualTotal = 0;
    let monthRecordCount = 0;
    let yearRecordCount = 0;

    withTotals.forEach(({ total, inferred }) => {
      if (inferred && inferred.year === activeYear) {
        annualTotal += total;
        yearRecordCount += 1;
        monthlyMap.set(inferred.month, (monthlyMap.get(inferred.month) ?? 0) + total);
        if (inferred.month === activeMonth) {
          monthlyTotal += total;
          monthRecordCount += 1;
        }
      }
    });

    const chartData = PERIOD_MONTHS.map((m) => ({
      name: m.name.slice(0, 3),
      fullName: m.name,
      total: monthlyMap.get(m.value) ?? 0,
    }));

    const receiptTotal = receipts.reduce((sum, r) => sum + (r.amount || 0), 0);

    return {
      allTimeTotal,
      latest,
      activeYear,
      activeMonthName,
      monthlyTotal,
      annualTotal,
      monthRecordCount,
      yearRecordCount,
      chartData,
      recentRecords: withTotals.slice(0, 5),
      receiptTotal,
    };
  }, [weeklyRecords, receipts, settings.tableStructure]);

  const logoJustifyClass =
    ha.logoPosition === 'left'
      ? 'justify-start'
      : ha.logoPosition === 'right'
      ? 'justify-end'
      : 'justify-center';

  return (
    <div className="space-y-5">
      {/* Hero Banner honoring custom homeAppearance background, gradient & logo */}
      <section
        className="relative overflow-hidden rounded-xl border border-[#164B8A]/20 text-white shadow-sm"
        style={{
          background: `linear-gradient(120deg, ${ha.welcomeBgTop} 0%, ${ha.welcomeBgMid} 55%, ${ha.welcomeBgBottom} 100%)`,
          padding: `${Math.max(20, ha.contentPaddingPx)}px`,
        }}
      >
        {ha.welcomeBgImageDataUrl ? (
          <>
            <div
              className="pointer-events-none absolute inset-0"
              style={buildBgImageStyle({
                src: ha.welcomeBgImageDataUrl,
                fit: ha.welcomeBgFit,
                widthPercent: ha.welcomeBgWidthPercent,
                heightPercent: ha.welcomeBgHeightPercent,
                zoomPercent: ha.welcomeBgZoomPercent,
                posX: ha.welcomeBgPosX,
                posY: ha.welcomeBgPosY,
              })}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundColor: hexToRgba(ha.welcomeBgOverlayColor, ha.welcomeBgOverlayOpacity),
              }}
              aria-hidden="true"
            />
          </>
        ) : (
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full blur-3xl opacity-20"
            style={{ backgroundColor: ha.sidebarAccentColor }}
            aria-hidden="true"
          />
        )}

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            {ha.showChurchLogo && (
              <div
                className={`hidden sm:flex shrink-0 ${logoJustifyClass}`}
                style={{
                  transform:
                    ha.logoOffsetX !== 0 || ha.logoOffsetY !== 0
                      ? `translate(${ha.logoOffsetX}px, ${ha.logoOffsetY}px)`
                      : undefined,
                }}
              >
                <div className="rounded-full bg-white p-1 shadow-md">
                  <ChurchLogo
                    logoDataUrl={settings.media.logoDataUrl}
                    size={Math.min(76, Math.max(40, ha.logoSizePx))}
                  />
                </div>
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wider uppercase text-blue-100/90">
                {settings.identity.synodName}
              </p>
              <h2
                className="mt-1 font-sans text-xl sm:text-2xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Catatan Persembahan {settings.identity.churchName} {settings.identity.resortName}
              </h2>
              <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                Ringkasan pencatatan persembahan mingguan, rekap bulanan, rekap tahunan, dan bukti tanda terima resmi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWeeklyTable}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold text-[#0B2D5B] shadow-sm transition-all hover:brightness-105 whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: ha.sidebarAccentColor }}
            >
              <Table2 className="h-4 w-4 shrink-0" />
              <span>Input Persembahan</span>
            </button>
            <button
              type="button"
              onClick={onOpenReceipt}
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileCheck2 className="h-4 w-4 shrink-0" />
              <span>Bukti Tanda Terima</span>
            </button>
          </div>
        </div>
      </section>

      {/* KPI Summary Strip — 4 Equal Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Persembahan Minggu Terbaru</p>
            <Calendar className="h-4 w-4 shrink-0 text-[#164B8A]" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0B2D5B] tabular-nums">
            {formatCurrency(summary.latest?.total ?? 0, settings)}
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500 truncate">
            {summary.latest?.rec.date
              ? formatDateId(summary.latest.rec.date, 'long-id', false)
              : 'Belum ada catatan tersimpan'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              Rekap {summary.activeMonthName} {summary.activeYear}
            </p>
            <BarChart3 className="h-4 w-4 shrink-0 text-[#164B8A]" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0B2D5B] tabular-nums">
            {formatCurrency(summary.monthlyTotal, settings)}
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {summary.monthRecordCount} catatan minggu tercatat
          </p>
        </div>

        <div className="rounded-xl border border-[#C9A227]/60 bg-[#FFFCF2] p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#7A5B0A]">
              Rekap Tahunan {summary.activeYear}
            </p>
            <TrendingUp className="h-4 w-4 shrink-0 text-[#9E7B12]" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0B2D5B] tabular-nums">
            {formatCurrency(summary.annualTotal, settings)}
          </p>
          <p className="mt-1 text-[11.5px] text-slate-600">
            {summary.yearRecordCount} minggu · Total semua: {formatCurrency(summary.allTimeTotal, settings)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Bukti Tanda Terima</p>
            <FileCheck2 className="h-4 w-4 shrink-0 text-[#164B8A]" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0B2D5B] tabular-nums">
            {receipts.length} dokumen
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500 font-mono tabular-nums">
            {formatCurrency(summary.receiptTotal, settings)}
          </p>
        </div>
      </section>

      {/* Main Split: Monthly Offering Chart + Quick Access */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-stretch">
        {/* Monthly Progression Chart */}
        <div className="xl:col-span-8 flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#0B2D5B]">
                Perkembangan Persembahan {summary.activeYear}
              </h3>
              <p className="text-xs text-slate-500">
                Total persembahan per bulan (Januari – Desember {summary.activeYear})
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAnnualRecap ?? onOpenReports}
              className="text-xs font-semibold text-[#164B8A] hover:underline whitespace-nowrap cursor-pointer"
            >
              Lihat Rekap Tahunan
            </button>
          </div>

          {summary.chartData.every((d) => d.total === 0) ? (
            <div className="flex flex-1 min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center">
              <BarChart3 className="h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-600">
                Belum ada data persembahan tercatat pada tahun {summary.activeYear}.
              </p>
              <button
                type="button"
                onClick={onOpenWeeklyTable}
                className="mt-3 rounded-lg bg-[#0B2D5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#164B8A] transition-colors cursor-pointer"
              >
                Catat Persembahan Pertama
              </button>
            </div>
          ) : (
            <div className="h-[240px] w-full flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.chartData} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}jt` : `${Math.round(v / 1000)}rb`)}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [
                      formatCurrency(Number(value) || 0, settings),
                      'Total Persembahan',
                    ]}
                    labelFormatter={(label) => {
                      const found = summary.chartData.find((d) => d.name === label);
                      return found ? `${found.fullName} ${summary.activeYear}` : String(label);
                    }}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      borderColor: '#C9A227',
                    }}
                  />
                  <Bar dataKey="total" fill="#164B8A" radius={[4, 4, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Quick Navigation Menu */}
        <div className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#0B2D5B]">Akses Cepat</h3>
          <p className="text-xs text-slate-500 mb-3.5">Buka menu utama aplikasi dengan cepat.</p>

          <div className="grid grid-cols-2 gap-2.5">
            <QuickTile
              icon={<Table2 className="h-4 w-4 text-[#164B8A]" />}
              label="Catatan Mingguan"
              onClick={onOpenWeeklyTable}
            />
            <QuickTile
              icon={<BarChart3 className="h-4 w-4 text-[#164B8A]" />}
              label="Rekap Bulanan"
              onClick={onOpenMonthlyRecap ?? onOpenReports}
            />
            <QuickTile
              icon={<TrendingUp className="h-4 w-4 text-[#164B8A]" />}
              label="Rekap Tahunan"
              onClick={onOpenAnnualRecap ?? onOpenReports}
            />
            <QuickTile
              icon={<FileCheck2 className="h-4 w-4 text-[#164B8A]" />}
              label="Bukti Terima"
              onClick={onOpenReceipt}
            />
            <QuickTile
              icon={<FolderOpen className="h-4 w-4 text-[#164B8A]" />}
              label="Buka Data"
              onClick={onOpenData ?? onOpenWeeklyTable}
            />
            <QuickTile
              icon={<FileSpreadsheet className="h-4 w-4 text-emerald-700" />}
              label="Export Excel"
              onClick={onExportExcel}
            />
            {isOwner && onOpenBackup && (
              <QuickTile
                icon={<DatabaseBackup className="h-4 w-4 text-[#9E7B12]" />}
                label="Backup & Pulih"
                onClick={onOpenBackup}
              />
            )}
            {isOwner && onOpenSettings && (
              <QuickTile
                icon={<Settings className="h-4 w-4 text-[#0B2D5B]" />}
                label="Pengaturan"
                onClick={onOpenSettings}
              />
            )}
          </div>
        </div>
      </section>

      {/* Recent Weekly Records Table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-bold text-[#0B2D5B]">Catatan Persembahan Terbaru</h3>
            <p className="text-xs text-slate-500">
              {weeklyRecords.length} catatan tersimpan di sistem
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenData ?? onOpenReports}
            className="text-xs font-semibold text-[#164B8A] hover:underline whitespace-nowrap cursor-pointer"
          >
            Lihat Semua Data
          </button>
        </div>

        <div className="overflow-x-auto">
          {summary.recentRecords.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              Belum ada catatan persembahan mingguan yang tersimpan.
            </div>
          ) : (
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-5 py-2.5 font-semibold">Tanggal</th>
                  <th className="px-4 py-2.5 font-semibold">Periode / Minggu</th>
                  <th className="px-4 py-2.5 font-semibold">Nomor Dokumen</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Total Persembahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.recentRecords.map(({ rec, total }) => (
                  <tr
                    key={rec.id}
                    onClick={() => onOpenWeeklyRecord?.(rec)}
                    className={`transition-colors ${
                      onOpenWeeklyRecord ? 'hover:bg-[#F2F6FC] cursor-pointer' : ''
                    }`}
                  >
                    <td className="px-5 py-3 text-slate-700 whitespace-nowrap">
                      {rec.date ? formatDateId(rec.date, 'short-id') : 'Tanpa tanggal'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0B2D5B] whitespace-nowrap">
                      {rec.sundayName || `Minggu ${rec.periodWeek || rec.weekNumber}`}
                    </td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                      {rec.docNumber || '-'}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap">
                      {formatCurrency(total, settings)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

function QuickTile({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-left transition-all hover:border-[#164B8A] hover:bg-[#F0F5FC] cursor-pointer"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white border border-slate-200/80 shadow-2xs">
        {icon}
      </span>
      <span className="text-xs font-semibold text-[#0B2D5B] leading-tight">{label}</span>
    </button>
  );
}
