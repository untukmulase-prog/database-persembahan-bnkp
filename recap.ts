import type { ChurchSettings, WeeklyRecord } from '../types/church';
import { getMonthNameId, getSectionSubtotal } from './format';
import {
  getPeriodInfo,
  hasPeriodData,
  inferPeriodFromRecord,
  normalizePeriodYear,
} from './periods';

export type RecapMode = 'weekly' | 'monthly' | 'annual';

export interface RecapSectionTotal {
  id: string;
  code: string;
  title: string;
  amount: number;
  percentage: number;
}

export interface RecapMonthlyRow {
  month: number; // 1..12
  monthName: string;
  recordCount: number;
  total: number;
}

export interface ComputedRecap {
  mode: RecapMode;
  year: number;
  month: number; // 1..12
  week: number; // 1..5
  label: string;
  dateIso: string;
  hasDate: boolean;
  recordCount: number;
  records: WeeklyRecord[];
  sectionRows: RecapSectionTotal[];
  grandTotal: number;
  monthlyRows: RecapMonthlyRow[];
}

export function filterRecordsForPeriod(
  weeklyRecords: WeeklyRecord[],
  mode: RecapMode,
  year: number,
  month: number,
  week: number
): WeeklyRecord[] {
  const safeYear = normalizePeriodYear(year);
  const safeMonth = Math.min(12, Math.max(1, month));
  const safeWeek = Math.min(5, Math.max(1, week));

  return weeklyRecords
    .filter((rec) => {
      if (!hasPeriodData(rec)) return false;
      const period = inferPeriodFromRecord(rec);
      if (!period) return false;
      if (period.year !== safeYear) return false;
      if (mode === 'annual') return true;
      if (period.month !== safeMonth) return false;
      if (mode === 'monthly') return true;
      return period.week === safeWeek;
    })
    .sort((a, b) => {
      const pa = inferPeriodFromRecord(a);
      const pb = inferPeriodFromRecord(b);
      if (!pa || !pb) return (a.date || '').localeCompare(b.date || '');
      if (pa.year !== pb.year) return pa.year - pb.year;
      if (pa.month !== pb.month) return pa.month - pb.month;
      return pa.week - pb.week;
    });
}

export function computeRecapForSelection(
  weeklyRecords: WeeklyRecord[],
  settings: ChurchSettings,
  selection: { mode: RecapMode; year: number; month: number; week: number }
): ComputedRecap {
  const safeYear = normalizePeriodYear(selection.year);
  const safeMonth = Math.min(12, Math.max(1, selection.month));
  const safeWeek = Math.min(5, Math.max(1, selection.week));
  const info = getPeriodInfo(safeYear, safeMonth, safeWeek);

  const activeSections = settings.tableStructure.filter((s) => s.active);
  const records = filterRecordsForPeriod(
    weeklyRecords,
    selection.mode,
    safeYear,
    safeMonth,
    safeWeek
  );

  const sectionTotalsMap: Record<string, number> = {};
  activeSections.forEach((sec) => {
    sectionTotalsMap[sec.id] = 0;
  });

  let grandTotal = 0;
  records.forEach((rec) => {
    activeSections.forEach((sec) => {
      const sub = getSectionSubtotal(rec, sec);
      sectionTotalsMap[sec.id] = (sectionTotalsMap[sec.id] ?? 0) + sub;
      grandTotal += sub;
    });
  });

  const sectionRows: RecapSectionTotal[] = activeSections.map((sec) => {
    const amount = sectionTotalsMap[sec.id] ?? 0;
    return {
      id: sec.id,
      code: sec.code,
      title: sec.title,
      amount,
      percentage: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
    };
  });

  const monthlyRows: RecapMonthlyRow[] = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    const mRecs =
      selection.mode === 'annual'
        ? records.filter((rec) => inferPeriodFromRecord(rec)?.month === m)
        : [];
    const total = mRecs.reduce(
      (sum, rec) =>
        sum + activeSections.reduce((sSum, sec) => sSum + getSectionSubtotal(rec, sec), 0),
      0
    );
    return {
      month: m,
      monthName: getMonthNameId(idx),
      recordCount: mRecs.length,
      total,
    };
  });

  let label = '';
  if (selection.mode === 'weekly') {
    label = `Mingguan — ${info.monthName} ${safeYear} Minggu ${safeWeek}`;
  } else if (selection.mode === 'monthly') {
    label = `Bulanan — ${info.monthName} ${safeYear}`;
  } else {
    label = `Tahunan — ${safeYear}`;
  }

  return {
    mode: selection.mode,
    year: safeYear,
    month: safeMonth,
    week: safeWeek,
    label,
    dateIso: selection.mode === 'weekly' ? info.dateIso : '',
    hasDate: selection.mode === 'weekly' ? info.hasDate : true,
    recordCount: records.length,
    records,
    sectionRows,
    grandTotal,
    monthlyRows,
  };
}

export function computeThreePeriodSummary(
  weeklyRecords: WeeklyRecord[],
  settings: ChurchSettings,
  year: number,
  month: number,
  week: number
): {
  weekly: ComputedRecap;
  monthly: ComputedRecap;
  annual: ComputedRecap;
} {
  return {
    weekly: computeRecapForSelection(weeklyRecords, settings, {
      mode: 'weekly',
      year,
      month,
      week,
    }),
    monthly: computeRecapForSelection(weeklyRecords, settings, {
      mode: 'monthly',
      year,
      month,
      week,
    }),
    annual: computeRecapForSelection(weeklyRecords, settings, {
      mode: 'annual',
      year,
      month,
      week,
    }),
  };
}
