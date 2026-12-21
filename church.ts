import type { DocumentFormatSettings } from './documentFormat';

export type NavView = 'welcome' | 'home' | 'receipt' | 'open-data' | 'reports' | 'settings';

export type SettingsTabId =
  | 'identitas-pemilik'
  | 'judul-huruf'
  | 'kop-tabel'
  | 'logo-kop'
  | 'gambar-header'
  | 'admin-tambah'
  | 'admin-hapus'
  | 'pengaturan-lainnya'
  | 'struktur-tabel'
  | 'ttd-mingguan'
  | 'ttd-bukti'
  | 'ttd-rekap'
  | 'tanggal-tahun';

export interface OfferingItemDefinition {
  id: string;
  code: string;
  label: string;
  active: boolean;
  defaultNote?: string;
  rowType?: 'item' | 'subHeader' | 'subTotal';
  subGroupId?: string;
  showRp?: boolean;
}

export interface OfferingSectionDefinition {
  id: string; // 'A' .. 'H'
  code: string; // 'A' .. 'H'
  title: string;
  description?: string;
  subtotalLabel?: string;
  pageNumber?: 1 | 2;
  active: boolean;
  items: OfferingItemDefinition[];
}

export interface OfferingEntryValue {
  date?: string; // YYYY-MM-DD per row (Hari/Tanggal)
  amount: number;
  note: string;
}

export interface WeeklyRecord {
  id: string;
  periodKey?: string;
  periodYear?: number;
  periodMonth?: number;
  periodWeek?: number;
  docNumber: string;
  date: string; // YYYY-MM-DD (empty when a month has no 5th Sunday)
  weekNumber: number;
  sundayName: string; // e.g., 'Minggu Biasa / Minggu ke-50'
  serviceType: string;
  preacher: string;
  liturgist: string;
  collector: string;
  attendanceMen: number;
  attendanceWomen: number;
  attendanceChildren: number;
  location: string;
  notes: string;
  /** Keyed by `${sectionId}:${itemId}` */
  entries: Record<string, OfferingEntryValue>;
  /** Snapshot of custom line names at save time optional, falls back to settings structure */
  customLabels?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = 'Tunai' | 'Transfer Bank' | 'Cek/Giro' | 'Amplop Khusus';

export interface ReceiptRecord {
  id: string;
  receiptNumber: string;
  date: string; // YYYY-MM-DD
  receivedFrom: string;
  addressOrSector: string;
  categoryCode: string; // 'A'..'H' or 'KHUSUS'
  categoryName: string;
  purpose: string;
  amount: number;
  paymentMethod: PaymentMethod;
  bankReference: string;
  receiverName: string;
  receiverRole: string;
  place: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SectorInfo {
  id: string;
  code: string;
  name: string;
  coordinator: string;
  memberCount: number;
  active: boolean;
}

export interface ServiceTypeInfo {
  id: string;
  name: string;
  dayTime: string;
  defaultLocation: string;
  active: boolean;
}

export interface OfficialInfo {
  id:
    | 'pendeta'
    | 'kmj'
    | 'ketua_majelis'
    | 'bendahara'
    | 'sekretaris'
    | 'kolektan'
    | 'kolektor1'
    | 'kolektor2';
  roleLabel: string;
  name: string;
  titleOrNip: string;
  signatureDataUrl: string;
}

export interface ChurchSettings {
  // 1. Identitas & Kop Gereja
  identity: {
    synodName: string;
    churchName: string;
    resortName: string;
    districtLine: string;
    address: string;
    phone: string;
    email: string;
    bankAccount: string;
    motto: string;
    showLetterheadInPrint: boolean;
  };
  // 2. Logo, Stempel & Foto Pemilik
  media: {
    logoDataUrl: string; // Empty string = use default generated emblem
    ownerPhotoDataUrl: string;
    ownerName: string;
    ownerRole: string;
    logoSizePx: number;
    logoPosition?: 'left' | 'center' | 'right';
    showLogoInKop?: boolean;
    ownerPhotoShape: 'circle' | 'rounded' | 'square';
    showOwnerPhotoInHeader: boolean;
    stampDataUrl: string;
    stampSizePx?: number;
    stampPosition?: 'left' | 'center' | 'right';
  };
  // 3. Pejabat & Tanda Tangan
  officials: OfficialInfo[];
  showSignaturesInPrint: boolean;
  showStampInPrint: boolean;
  // 4. Struktur Tabel A–H
  tableStructure: OfferingSectionDefinition[];
  // 5. Sektor & Rayon
  sectors: SectorInfo[];
  // 6. Jadwal & Jenis Ibadah
  serviceTypes: ServiceTypeInfo[];
  // 7. Format Mata Uang & Angka
  currency: {
    symbol: string;
    thousandSeparator: '.' | ',';
    decimals: 0 | 2;
    dateFormat: 'long-id' | 'short-id' | 'iso';
    showTerbilang: boolean;
    terbilangSuffix: string;
  };
  // 8. Penomoran Bukti & Arsip
  numbering: {
    weeklyPrefix: string; // e.g. 'CP/DM-R34'
    weeklyNextSeq: number;
    receiptPrefix: string; // e.g. 'BTT/DM-R34'
    receiptNextSeq: number;
    resetYearly: boolean;
    lastResetYear: number;
  };
  // 9. Template Bukti Tanda Terima
  receiptTemplate: {
    title: string;
    subtitle: string;
    openingText: string;
    closingText: string;
    showTerbilangBox: boolean;
    showReferenceCode: boolean;
    showWitnessSignature: boolean;
    copiesMode: 'single' | 'dual'; // Asli saja atau Asli + Arsip
    paperSize: 'A5' | 'A4' | 'Half-Folio';
  };
  // 10. Pengaturan Cetak & Kertas
  print: {
    paperSize: 'A4' | 'F4' | 'Letter';
    orientation: 'portrait' | 'landscape';
    marginMm: number;
    fontScalePercent: number;
    showFullBorders: boolean;
    showZeroRows: boolean;
    footerNote: string;
    placeOfSigning: string;
  };
  // 11. Pengaturan Ekspor Excel
  excel: {
    filePrefix: string;
    includeHeaderKop: boolean;
    useExcelFormulas: boolean;
    includeSummarySheet: boolean;
    includeSignatureRows: boolean;
    headerColorHex: string;
  };
  // 12. Cadangan & Pulihkan (metadata)
  backup: {
    lastBackupAt: string | null;
    remindDays: number;
  };
  // 13. Tampilan & Keamanan
  appearance: {
    themeVariant: 'royal' | 'classic' | 'bright';
    uiScale: 'compact' | 'normal' | 'comfortable';
    autoSaveDraft: boolean;
    pinEnabled: boolean;
    pinCode: string;
    confirmBeforeExit: boolean;
    // Reference mockup extras:
    headerBannerDataUrl?: string;
    loginBgDataUrl?: string;
    loginBgOverlayOpacity?: number;
    loginTitle?: string;
    loginSubtitle?: string;
    showOwnerPhotoOnLogin?: boolean;
    loginAppearance?: Partial<import('./loginAppearance').LoginAppearanceConfig>;
    homeAppearance?: Partial<import('./homeAppearance').HomeAppearanceConfig>;
    appTitleFontFamily?: string;
    appTitleColor?: string;
    appTitleSizePx?: number;
    appTitleBold?: boolean;
    kopFontFamily?: string;
    kopFontColor?: string;
    kopFontSizePx?: number;
    kopFontBold?: boolean;
    activeFromDate?: string;
    activeYear?: number;
    admins?: Array<{ id: string; name: string; role: string; phone: string }>;
  };
  // 14. Pengaturan Kertas & Format Dokumen (Terpisah untuk Tabel Mingguan & Bukti Tanda Terima)
  documentFormat?: DocumentFormatSettings;
}

export interface FullBackupPayload {
  appName: string;
  version: string;
  exportedAt: string;
  settings: ChurchSettings;
  weeklyRecords: WeeklyRecord[];
  receipts: ReceiptRecord[];
}
