import type { ChurchSettings, WeeklyRecord } from '../types/church';
import { getMonthNameId } from './format';

export const MIN_PERIOD_YEAR = 2027;
export const PERIOD_YEAR = MIN_PERIOD_YEAR;

export const PERIOD_MONTHS: Array<{ value: number; name: string }> = Array.from(
  { length: 12 },
  (_, i) => ({
    value: i + 1,
    name: getMonthNameId(i),
  })
);

export const PERIOD_WEEKS = [1, 2, 3, 4, 5] as const;

export interface PeriodInfo {
  key: string;
  year: number;
  month: number; // 1..12
  monthName: string;
  week: number; // 1..5
  /** Actual calendar Sunday date in ISO format (YYYY-MM-DD), or '' if this month has no 5th Sunday. */
  dateIso: string;
  hasDate: boolean;
  /** Number of actual Sundays in this month (4 or 5). */
  sundaysInMonth: number;
  shortLabel: string;
}

export function normalizePeriodYear(year: number): number {
  const n = Math.floor(Number(year));
  if (!Number.isFinite(n) || n < MIN_PERIOD_YEAR) return MIN_PERIOD_YEAR;
  return n;
}

/**
 * Returns an open-ended list of selectable years starting at 2027 (no upper limit).
 * Automatically includes 2027–2030, every year present in saved records (>= 2027),
 * and extends past the selected year so users can keep moving forward indefinitely.
 */
export function getAvailableYears(
  records: WeeklyRecord[],
  selectedYear?: number
): number[] {
  const set = new Set<number>([2027, 2028, 2029, 2030]);
  const currentCalYear = new Date().getFullYear();
  if (currentCalYear >= MIN_PERIOD_YEAR) {
    set.add(currentCalYear);
    set.add(currentCalYear + 1);
  }
  let maxYear = Math.max(2030, currentCalYear);

  records.forEach((r) => {
    const inferred = inferPeriodFromRecord(r);
    if (inferred && inferred.year >= MIN_PERIOD_YEAR) {
      set.add(inferred.year);
      if (inferred.year > maxYear) maxYear = inferred.year;
    }
  });

  if (selectedYear && selectedYear >= MIN_PERIOD_YEAR) {
    set.add(selectedYear);
    if (selectedYear > maxYear) maxYear = selectedYear;
    set.add(selectedYear + 1);
  }

  // Always offer at least one year beyond the highest known year
  set.add(maxYear + 1);

  return Array.from(set).sort((a, b) => a - b);
}

export function makePeriodKey(year: number, month: number, week: number): string {
  const safeYear = normalizePeriodYear(year);
  const mm = String(Math.min(12, Math.max(1, month))).padStart(2, '0');
  const ww = Math.min(5, Math.max(1, week));
  return `${safeYear}-${mm}-W${ww}`;
}

export function parsePeriodKey(
  key?: string
): { year: number; month: number; week: number } | null {
  if (!key) return null;
  const m = /^(\d{4,})-(\d{2})-W([1-5])$/.exec(key);
  if (!m) return null;
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    week: Number(m[3]),
  };
}

/**
 * Computes all real calendar Sundays (YYYY-MM-DD) for a given year and 1-based month.
 * Works accurately for 2027, 2028 (leap year), 2029, 2030, and any future year.
 */
export function getSundaysInMonth(year: number, month: number): string[] {
  const sundays: string[] = [];
  const daysInMonth = new Date(year, month, 0).getDate();
  const mm = String(month).padStart(2, '0');
  for (let day = 1; day <= daysInMonth; day++) {
    const dt = new Date(year, month - 1, day);
    if (dt.getDay() === 0) {
      const dd = String(day).padStart(2, '0');
      sundays.push(`${year}-${mm}-${dd}`);
    }
  }
  return sundays;
}

export function getPeriodInfo(
  year: number,
  month: number,
  week: number
): PeriodInfo {
  const safeYear = normalizePeriodYear(year);
  const safeMonth = Math.min(12, Math.max(1, month));
  const safeWeek = Math.min(5, Math.max(1, week));
  const sundays = getSundaysInMonth(safeYear, safeMonth);
  const dateIso = sundays[safeWeek - 1] ?? '';
  const monthName = getMonthNameId(safeMonth - 1);
  return {
    key: makePeriodKey(safeYear, safeMonth, safeWeek),
    year: safeYear,
    month: safeMonth,
    monthName,
    week: safeWeek,
    dateIso,
    hasDate: Boolean(dateIso),
    sundaysInMonth: sundays.length,
    shortLabel: `${monthName} ${safeYear} • Minggu ${safeWeek}`,
  };
}

export function getAllPeriodsForYear(year = MIN_PERIOD_YEAR): PeriodInfo[] {
  const list: PeriodInfo[] = [];
  for (let month = 1; month <= 12; month++) {
    for (let week = 1; week <= 5; week++) {
      list.push(getPeriodInfo(year, month, week));
    }
  }
  return list;
}

export function createEmptyPeriodRecord(
  settings: ChurchSettings,
  year: number,
  month: number,
  week: number
): WeeklyRecord {
  const info = getPeriodInfo(year, month, week);
  const defaultService = settings.serviceTypes.find((s) => s.active);
  const now = new Date().toISOString();
  const mm = String(info.month).padStart(2, '0');
  const seq = String(info.week).padStart(2, '0');
  return {
    id: `wk-period-${info.key}`,
    periodKey: info.key,
    periodYear: info.year,
    periodMonth: info.month,
    periodWeek: info.week,
    docNumber: `${settings.numbering.weeklyPrefix}/${mm}/${info.year}/M${seq}`,
    date: info.dateIso, // '' if month has no 5th Sunday — never fabricated
    weekNumber: info.week,
    sundayName: `${info.monthName} ${info.year} - Minggu ${info.week}`,
    serviceType: defaultService?.name ?? 'Ibadah Minggu Pagi',
    preacher: '',
    liturgist: '',
    collector: '',
    attendanceMen: 0,
    attendanceWomen: 0,
    attendanceChildren: 0,
    location: defaultService?.defaultLocation ?? settings.identity.churchName,
    notes: '',
    entries: {},
    createdAt: now,
    updatedAt: now,
  };
}

export function findRecordForPeriod(
  records: WeeklyRecord[],
  year: number,
  month: number,
  week: number
): WeeklyRecord | undefined {
  const info = getPeriodInfo(year, month, week);
  const byKey = records.find((r) => r.periodKey === info.key || r.id === `wk-period-${info.key}`);
  if (byKey) return byKey;
  if (info.dateIso) {
    return records.find((r) => !r.periodKey && r.date === info.dateIso);
  }
  return undefined;
}

export function resolveRecordForPeriod(
  records: WeeklyRecord[],
  settings: ChurchSettings,
  year: number,
  month: number,
  week: number
): WeeklyRecord {
  const existing = findRecordForPeriod(records, year, month, week);
  if (existing) {
    const info = getPeriodInfo(year, month, week);
    return {
      ...existing,
      periodKey: info.key,
      periodYear: info.year,
      periodMonth: info.month,
      periodWeek: info.week,
      weekNumber: info.week,
    };
  }
  return createEmptyPeriodRecord(settings, year, month, week);
}

export function hasPeriodData(record: WeeklyRecord): boolean {
  if (record.notes && record.notes.trim().length > 0) return true;
  return Object.values(record.entries ?? {}).some(
    (e) => (e?.amount ?? 0) > 0 || Boolean(e?.note?.trim())
  );
}

export function inferPeriodFromRecord(
  record: WeeklyRecord
): { year: number; month: number; week: number } | null {
  if (record.periodYear && record.periodMonth && record.periodWeek) {
    return {
      year: record.periodYear,
      month: record.periodMonth,
      week: record.periodWeek,
    };
  }
  const parsed = parsePeriodKey(record.periodKey);
  if (parsed) return parsed;
  if (record.date && /^\d{4,}-\d{2}-\d{2}$/.test(record.date)) {
    const [y, m] = record.date.split('-').map(Number);
    const sundays = getSundaysInMonth(y, m);
    const idx = sundays.indexOf(record.date);
    if (idx >= 0) {
      return { year: y, month: m, week: idx + 1 };
    }
    const day = Number(record.date.split('-')[2]);
    return { year: y, month: m, week: Math.min(5, Math.max(1, Math.ceil(day / 7))) };
  }
  return null;
}
