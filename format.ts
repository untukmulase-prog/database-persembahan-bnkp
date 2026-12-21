import type {
  ChurchSettings,
  OfferingSectionDefinition,
  ReceiptRecord,
  WeeklyRecord,
} from '../types/church';

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const DAYS_ID = [
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu',
];

export function formatCurrency(
  amount: number,
  settings?: Pick<ChurchSettings, 'currency'>,
  includeSymbol = true
): string {
  const safeVal = Number.isFinite(amount) ? amount : 0;
  const symbol = settings?.currency?.symbol ?? 'Rp';
  const thouSep = settings?.currency?.thousandSeparator ?? '.';
  const decSep = thouSep === '.' ? ',' : '.';
  const decimals = settings?.currency?.decimals ?? 0;

  const isNeg = safeVal < 0;
  const fixed = Math.abs(safeVal).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thouSep);
  const numStr = decimals > 0 ? `${formattedInt}${decSep}${decPart}` : formattedInt;

  if (!includeSymbol) {
    return isNeg ? `-${numStr}` : numStr;
  }
  return `${isNeg ? '-' : ''}${symbol} ${numStr}`;
}

export function formatNumberPlain(
  amount: number,
  thousandSeparator: '.' | ',' = '.'
): string {
  const safeVal = Math.round(Number.isFinite(amount) ? amount : 0);
  const str = String(Math.abs(safeVal)).replace(/\B(?=(\d{3})+(?!\d))/g, thousandSeparator);
  return safeVal < 0 ? `-${str}` : str;
}

export function parseCurrencyInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const val = parseInt(digits, 10);
  return Number.isFinite(val) ? val : 0;
}

export function formatDateId(
  isoDate: string,
  format: 'long-id' | 'short-id' | 'iso' = 'long-id',
  withDayName = false
): string {
  if (!isoDate) return '-';
  if (format === 'iso') return isoDate;
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
  const [year, month, day] = parts;
  const d = new Date(year, month - 1, day);
  const dayName = DAYS_ID[d.getDay()] ?? '';
  const monthLabel = format === 'long-id' ? MONTHS_ID[month - 1] : MONTHS_SHORT_ID[month - 1];
  const base = `${day} ${monthLabel} ${year}`;
  return withDayName ? `${dayName}, ${base}` : base;
}

export function getMonthNameId(monthIndexZeroBased: number): string {
  return MONTHS_ID[monthIndexZeroBased] ?? '';
}

export function getWeekNumber(isoDate: string): number {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return 1;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateWeeklyDocNumber(settings: ChurchSettings, isoDate: string): string {
  const [year, month] = (isoDate || getTodayIso()).split('-');
  const seq = String(settings.numbering.weeklyNextSeq || 1).padStart(3, '0');
  return `${settings.numbering.weeklyPrefix}/${month}/${year}/${seq}`;
}

export function generateReceiptDocNumber(settings: ChurchSettings, isoDate: string): string {
  const [year] = (isoDate || getTodayIso()).split('-');
  const seq = String(settings.numbering.receiptNextSeq || 1).padStart(3, '0');
  return `${settings.numbering.receiptPrefix}/${year}/${seq}`;
}

const SATUAN = [
  '', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima',
  'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas',
];

function terbilangRecursive(n: number): string {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${terbilangRecursive(n - 10)} Belas`;
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rem = n % 10;
    return `${SATUAN[tens]} Puluh${rem > 0 ? ` ${terbilangRecursive(rem)}` : ''}`;
  }
  if (n < 200) {
    const rem = n - 100;
    return `Seratus${rem > 0 ? ` ${terbilangRecursive(rem)}` : ''}`;
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rem = n % 100;
    return `${SATUAN[hundreds]} Ratus${rem > 0 ? ` ${terbilangRecursive(rem)}` : ''}`;
  }
  if (n < 2000) {
    const rem = n - 1000;
    return `Seribu${rem > 0 ? ` ${terbilangRecursive(rem)}` : ''}`;
  }
  if (n < 1_000_000) {
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    return `${terbilangRecursive(thousands)} Ribu${rem > 0 ? ` ${terbilangRecursive(rem)}` : ''}`;
  }
  if (n < 1_000_000_000) {
    const millions = Math.floor(n / 1_000_000);
    const rem = n % 1_000_000;
    return `${terbilangRecursive(millions)} Juta${rem > 0 ? ` ${terbilangRecursive(rem)}` : ''}`;
  }
  if (n < 1_000_000_000_000) {
    const billions = Math.floor(n / 1_000_000_000);
    const rem = n % 1_000_000_000;
    return `${terbilangRecursive(billions)} Miliar${rem > 0 ? ` ${terbilangRecursive(rem)}` : ''}`;
  }
  const trillions = Math.floor(n / 1_000_000_000_000);
  const rem = n % 1_000_000_000_000;
  return `${terbilangRecursive(trillions)} Triliun${rem > 0 ? ` ${terbilangRecursive(rem)}` : ''}`;
}

export function toTerbilang(amount: number, suffix = 'Rupiah'): string {
  const safeVal = Math.round(Number.isFinite(amount) ? Math.abs(amount) : 0);
  if (safeVal === 0) return `Nol ${suffix}`;
  const prefix = amount < 0 ? 'Minus ' : '';
  return `${prefix}${terbilangRecursive(safeVal).replace(/\s+/g, ' ').trim()} ${suffix}`;
}

export function entryKey(sectionId: string, itemId: string): string {
  return `${sectionId}:${itemId}`;
}

export function getSectionSubtotal(
  record: WeeklyRecord,
  section: OfferingSectionDefinition
): number {
  if (!section.active) return 0;
  return section.items.reduce((sum, item) => {
    if (!item.active || item.rowType === 'subHeader' || item.rowType === 'subTotal') return sum;
    const val = record.entries[entryKey(section.id, item.id)]?.amount ?? 0;
    return sum + (Number.isFinite(val) ? val : 0);
  }, 0);
}

export function getSubGroupSubtotal(
  record: WeeklyRecord,
  section: OfferingSectionDefinition,
  subGroupId: string
): number {
  if (!section.active || !subGroupId) return 0;
  return section.items.reduce((sum, item) => {
    if (
      !item.active ||
      item.subGroupId !== subGroupId ||
      item.rowType === 'subHeader' ||
      item.rowType === 'subTotal'
    ) {
      return sum;
    }
    const val = record.entries[entryKey(section.id, item.id)]?.amount ?? 0;
    return sum + (Number.isFinite(val) ? val : 0);
  }, 0);
}

export function getRecordGrandTotal(
  record: WeeklyRecord,
  structure: OfferingSectionDefinition[]
): number {
  return structure.reduce((sum, section) => sum + getSectionSubtotal(record, section), 0);
}

export function getRecordTotalAttendance(record: WeeklyRecord): number {
  return (
    (Number(record.attendanceMen) || 0) +
    (Number(record.attendanceWomen) || 0) +
    (Number(record.attendanceChildren) || 0)
  );
}

export function createEmptyWeeklyRecord(settings: ChurchSettings): WeeklyRecord {
  const today = getTodayIso();
  const weekNum = getWeekNumber(today);
  const defaultService = settings.serviceTypes.find((s) => s.active);
  const now = new Date().toISOString();
  return {
    id: `wk-${Date.now()}`,
    docNumber: generateWeeklyDocNumber(settings, today),
    date: today,
    weekNumber: weekNum,
    sundayName: `Minggu ke-${weekNum}`,
    serviceType: defaultService?.name ?? 'Ibadah Minggu Pagi',
    preacher: settings.officials.find((o) => o.id === 'pendeta')?.name.includes('___')
      ? ''
      : settings.officials.find((o) => o.id === 'pendeta')?.name ?? '',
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

export function createEmptyReceiptRecord(settings: ChurchSettings): ReceiptRecord {
  const today = getTodayIso();
  const bendahara = settings.officials.find((o) => o.id === 'bendahara');
  const now = new Date().toISOString();
  return {
    id: `btt-${Date.now()}`,
    receiptNumber: generateReceiptDocNumber(settings, today),
    date: today,
    receivedFrom: '',
    addressOrSector: settings.sectors.find((s) => s.active)?.name ?? '',
    categoryCode: 'A',
    categoryName: 'A. Kas Gereja',
    purpose: 'Persembahan Ucapan Syukur / Perpuluhan',
    amount: 0,
    paymentMethod: 'Tunai',
    bankReference: '',
    receiverName: bendahara && !bendahara.name.includes('___') ? bendahara.name : settings.media.ownerName,
    receiverRole: 'Bendahara Jemaat',
    place: settings.print.placeOfSigning || 'Dima Muzoi',
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Compresses & resizes uploaded images so they fit comfortably in localStorage.
 */
export function readImageFileAsDataUrl(
  file: File,
  maxDimension = 640,
  quality = 0.85,
  preserveTransparency = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = preserveTransparency || file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
