import {
  DEFAULT_SETTINGS,
  INITIAL_SAMPLE_RECEIPTS,
  INITIAL_SAMPLE_WEEKLY_RECORDS,
} from '../data/defaults';
import type {
  ChurchSettings,
  FullBackupPayload,
  ReceiptRecord,
  WeeklyRecord,
} from '../types/church';
import { mergeDocumentFormatSettings } from './documentFormat';

const STORAGE_KEYS = {
  SETTINGS: 'bnkp_dm_r34_settings_v3',
  WEEKLY_RECORDS: 'bnkp_dm_r34_weekly_records_v3',
  RECEIPTS: 'bnkp_dm_r34_receipts_v3',
  WEEKLY_DRAFT: 'bnkp_dm_r34_weekly_draft_v3',
  RECEIPT_DRAFT: 'bnkp_dm_r34_receipt_draft_v3',
  INITIALIZED: 'bnkp_dm_r34_initialized_v3',
} as const;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function mergeWithDefaultSettings(partial: Partial<ChurchSettings>): ChurchSettings {
  const mergedIdentity = { ...DEFAULT_SETTINGS.identity, ...(partial.identity ?? {}) };
  if (mergedIdentity.districtLine === 'Wilayah Pelayanan Nias Utara — Sumatera Utara') {
    mergedIdentity.districtLine = '';
  }
  if (mergedIdentity.address === 'Desa Dima, Kec. Lahewa, Kab. Nias Utara, Sumatera Utara') {
    mergedIdentity.address = '';
  }
  if (mergedIdentity.phone === '0812-0000-0034') {
    mergedIdentity.phone = '';
  }
  if (mergedIdentity.email === 'bnkp.dimamuzoi@gmail.com') {
    mergedIdentity.email = '';
  }

  const rawOfficials =
    Array.isArray(partial.officials) && partial.officials.length > 0
      ? partial.officials
      : DEFAULT_SETTINGS.officials;

  const mergedOfficials = DEFAULT_SETTINGS.officials.map((def) => {
    const match = rawOfficials.find(
      (o) => o.id === def.id || (def.id === 'kolektor1' && o.id === 'kolektan')
    );
    if (!match) return def;
    const isBlankName = !match.name?.trim() || /_{3,}/.test(match.name);
    const isLegacyTitle =
      def.id === 'sekretaris' && match.roleLabel === 'Sekretaris Jemaat'
        ? true
        : def.id === 'kmj' && match.roleLabel === 'Ketua Majelis Jemaat (KMJ)'
        ? true
        : def.id === 'kolektor1' && match.roleLabel === 'Kolektan / Pencatat'
        ? true
        : false;
    return {
      ...def,
      ...match,
      id: def.id,
      name: isBlankName ? def.name : match.name,
      roleLabel: isLegacyTitle || !match.roleLabel?.trim() ? def.roleLabel : match.roleLabel,
    };
  });

  const isLegacyTableStructure = (
    structure: ChurchSettings['tableStructure'] | undefined
  ): boolean => {
    if (!Array.isArray(structure) || structure.length === 0) return true;
    const secB = structure.find((s) => s.id === 'B');
    const secC = structure.find((s) => s.id === 'C');
    const secD = structure.find((s) => s.id === 'D');
    const secF = structure.find((s) => s.id === 'F');
    const secH = structure.find((s) => s.id === 'H');
    if (secB?.title === 'Diakonia') return true;
    if (secC?.title === 'Pembangunan') return true;
    if (secD?.title === 'Komisi & Kategorial') return true;
    if (secF?.title?.includes('Ibadah Rumah Tangga')) return true;
    if (secH && !secH.items.some((i) => i.rowType === 'subTotal')) return true;
    return false;
  };

  return {
    ...DEFAULT_SETTINGS,
    ...partial,
    identity: mergedIdentity,
    media: { ...DEFAULT_SETTINGS.media, ...(partial.media ?? {}) },
    officials: mergedOfficials,
    tableStructure: isLegacyTableStructure(partial.tableStructure)
      ? DEFAULT_SETTINGS.tableStructure
      : partial.tableStructure!,
    sectors:
      Array.isArray(partial.sectors) && partial.sectors.length > 0
        ? partial.sectors
        : DEFAULT_SETTINGS.sectors,
    serviceTypes:
      Array.isArray(partial.serviceTypes) && partial.serviceTypes.length > 0
        ? partial.serviceTypes
        : DEFAULT_SETTINGS.serviceTypes,
    currency: { ...DEFAULT_SETTINGS.currency, ...(partial.currency ?? {}) },
    numbering: { ...DEFAULT_SETTINGS.numbering, ...(partial.numbering ?? {}) },
    receiptTemplate: {
      ...DEFAULT_SETTINGS.receiptTemplate,
      ...(partial.receiptTemplate ?? {}),
    },
    print: { ...DEFAULT_SETTINGS.print, ...(partial.print ?? {}) },
    excel: { ...DEFAULT_SETTINGS.excel, ...(partial.excel ?? {}) },
    backup: { ...DEFAULT_SETTINGS.backup, ...(partial.backup ?? {}) },
    appearance: { ...DEFAULT_SETTINGS.appearance, ...(partial.appearance ?? {}) },
    documentFormat: mergeDocumentFormatSettings(
      partial.documentFormat,
      partial.print ?? DEFAULT_SETTINGS.print
    ),
  };
}

export function loadInitialData(): {
  settings: ChurchSettings;
  weeklyRecords: WeeklyRecord[];
  receipts: ReceiptRecord[];
} {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    if (!initialized) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      localStorage.setItem(
        STORAGE_KEYS.WEEKLY_RECORDS,
        JSON.stringify(INITIAL_SAMPLE_WEEKLY_RECORDS)
      );
      localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(INITIAL_SAMPLE_RECEIPTS));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
      return {
        settings: DEFAULT_SETTINGS,
        weeklyRecords: INITIAL_SAMPLE_WEEKLY_RECORDS,
        receipts: INITIAL_SAMPLE_RECEIPTS,
      };
    }

    const storedSettings = safeParse<Partial<ChurchSettings>>(
      localStorage.getItem(STORAGE_KEYS.SETTINGS),
      {}
    );
    const storedWeekly = safeParse<WeeklyRecord[]>(
      localStorage.getItem(STORAGE_KEYS.WEEKLY_RECORDS),
      []
    );
    const storedReceipts = safeParse<ReceiptRecord[]>(
      localStorage.getItem(STORAGE_KEYS.RECEIPTS),
      []
    );

    return {
      settings: mergeWithDefaultSettings(storedSettings),
      weeklyRecords: Array.isArray(storedWeekly) ? storedWeekly : [],
      receipts: Array.isArray(storedReceipts) ? storedReceipts : [],
    };
  } catch {
    return {
      settings: DEFAULT_SETTINGS,
      weeklyRecords: INITIAL_SAMPLE_WEEKLY_RECORDS,
      receipts: INITIAL_SAMPLE_RECEIPTS,
    };
  }
}

export function persistSettings(settings: ChurchSettings): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function persistWeeklyRecords(records: WeeklyRecord[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.WEEKLY_RECORDS, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

export function persistReceipts(receipts: ReceiptRecord[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(receipts));
    return true;
  } catch {
    return false;
  }
}

export function persistWeeklyDraft(record: WeeklyRecord | null): void {
  try {
    if (!record) {
      localStorage.removeItem(STORAGE_KEYS.WEEKLY_DRAFT);
      return;
    }
    localStorage.setItem(STORAGE_KEYS.WEEKLY_DRAFT, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors on transient drafts
  }
}

export function loadWeeklyDraft(): WeeklyRecord | null {
  try {
    return safeParse<WeeklyRecord | null>(localStorage.getItem(STORAGE_KEYS.WEEKLY_DRAFT), null);
  } catch {
    return null;
  }
}

export function getStorageUsageBytes(): number {
  let total = 0;
  try {
    Object.values(STORAGE_KEYS).forEach((key) => {
      const val = localStorage.getItem(key);
      if (val) total += val.length * 2; // Approximate UTF-16 byte size
    });
  } catch {
    return 0;
  }
  return total;
}

export function downloadFullBackupJson(
  settings: ChurchSettings,
  weeklyRecords: WeeklyRecord[],
  receipts: ReceiptRecord[]
): void {
  const payload: FullBackupPayload = {
    appName: 'CATATAN PERSEMBAHAN BNKP JEMAAT DIMA MUZOI RESORT 34',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    settings,
    weeklyRecords,
    receipts,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `Cadangan_BNKP_Dima_Muzoi_${dateStamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseBackupJson(rawText: string): FullBackupPayload {
  const parsed = JSON.parse(rawText) as Partial<FullBackupPayload>;
  if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
    throw new Error('File cadangan JSON tidak valid atau tidak berasal dari aplikasi ini.');
  }
  return {
    appName: parsed.appName ?? 'CATATAN PERSEMBAHAN BNKP JEMAAT DIMA MUZOI RESORT 34',
    version: parsed.version ?? '1.0.0',
    exportedAt: parsed.exportedAt ?? new Date().toISOString(),
    settings: mergeWithDefaultSettings(parsed.settings),
    weeklyRecords: Array.isArray(parsed.weeklyRecords) ? parsed.weeklyRecords : [],
    receipts: Array.isArray(parsed.receipts) ? parsed.receipts : [],
  };
}

export function resetAllLocalData(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore
  }
}
