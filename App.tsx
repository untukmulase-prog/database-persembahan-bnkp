import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  DatabaseBackup,
  FileCheck2,
  FileSpreadsheet,
  Folder,
  LayoutDashboard,
  Lock,
  Menu,
  Power,
  Printer,
  Save,
  Settings,
  Table2,
  TrendingUp,
  User,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { BackButton } from './components/BackButton';
import { ChurchLogo } from './components/ChurchLogo';
import { ConfirmDialog } from './components/ConfirmDialog';
import { LoginScreen } from './components/LoginScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OpenDataView } from './components/OpenDataView';
import { PrintPreviewModal, type PrintPayload } from './components/PrintPreviewModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReceiptView } from './components/ReceiptView';
import { ReferenceWelcomePanel } from './components/ReferenceWelcomePanel';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { Toast, type ToastMessage } from './components/Toast';
import { WeeklyTableView } from './components/WeeklyTableView';
import {
  DocumentFormatEditor,
  type FormatDocTarget,
} from './components/settings/DocumentFormatEditor';
import { apiRequest, setAuthToken } from './utils/api';
import { logoutAccount, purgeLegacyPlaintextAuth, type AuthSession } from './utils/auth';
import { SETTINGS_MENU_ITEMS } from './data/defaults';
import type {
  ChurchSettings,
  NavView,
  ReceiptRecord,
  SettingsTabId,
  WeeklyRecord,
} from './types/church';
import { buildBgImageStyle, mergeHomeAppearance } from './types/homeAppearance';
import { hexToRgba } from './types/loginAppearance';
import {
  exportReceiptsToXlsx,
  exportRecapToXlsx,
  exportWeeklyRecordToXlsx,
} from './utils/excelExport';
import {
  createEmptyReceiptRecord,
  getRecordGrandTotal,
  readImageFileAsDataUrl,
} from './utils/format';
import {
  MIN_PERIOD_YEAR,
  createEmptyPeriodRecord,
  getAvailableYears,
  getPeriodInfo,
  hasPeriodData,
  inferPeriodFromRecord,
  makePeriodKey,
  normalizePeriodYear,
  resolveRecordForPeriod,
} from './utils/periods';
import type { RecapMode } from './utils/recap';
import {
  downloadFullBackupJson,
  loadInitialData,
  loadWeeklyDraft,
  mergeWithDefaultSettings,
  parseBackupJson,
  persistReceipts,
  persistSettings,
  persistWeeklyDraft,
  persistWeeklyRecords,
  resetAllLocalData,
} from './utils/storage';
import { exportReceiptToWord, exportWeeklyRecordToWord } from './utils/wordExport';

type ConfirmState =
  | {
      open: true;
      title: string;
      message: string;
      confirmLabel: string;
      secondaryLabel?: string;
      tone: 'danger' | 'warning' | 'info';
      onConfirm: () => void;
      onSecondary?: () => void;
    }
  | { open: false };

interface NavHistoryEntry {
  view: NavView;
  settingsViewMode: 'list' | 'detail';
  activeSettingsTab: SettingsTabId;
}

export default function App() {
  const initialRef = useRef<ReturnType<typeof loadInitialData> | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadInitialData();
  }

  const [settings, setSettings] = useState<ChurchSettings>(initialRef.current.settings);
  const [weeklyRecords, setWeeklyRecords] = useState<WeeklyRecord[]>(
    initialRef.current.weeklyRecords
  );
  const [receipts, setReceipts] = useState<ReceiptRecord[]>(initialRef.current.receipts);

  const [selectedYear, setSelectedYear] = useState<number>(MIN_PERIOD_YEAR);
  const [selectedMonth, setSelectedMonth] = useState<number>(1);
  const [selectedWeek, setSelectedWeek] = useState<number>(1);

  const [currentWeekly, setCurrentWeekly] = useState<WeeklyRecord>(() => {
    const initialRecords = initialRef.current!.weeklyRecords;
    const initialSettings = initialRef.current!.settings;
    const initialPeriodKey = makePeriodKey(MIN_PERIOD_YEAR, 1, 1);
    const existing = resolveRecordForPeriod(
      initialRecords,
      initialSettings,
      MIN_PERIOD_YEAR,
      1,
      1
    );
    const draft = loadWeeklyDraft();
    if (draft && draft.periodKey === initialPeriodKey && hasPeriodData(draft)) {
      return draft;
    }
    return existing;
  });
  const [currentReceipt, setCurrentReceipt] = useState<ReceiptRecord>(() =>
    createEmptyReceiptRecord(initialRef.current!.settings)
  );

  const [activeView, setActiveView] = useState<NavView>('welcome');
  const [activeSettingsTab, setActiveSettingsTab] = useState<SettingsTabId>('identitas-pemilik');
  const [settingsViewMode, setSettingsViewMode] = useState<'list' | 'detail'>('list');
  const [settingsMenuExpanded, setSettingsMenuExpanded] = useState(false);
  const [navHistory, setNavHistory] = useState<NavHistoryEntry[]>([]);
  const [weeklyDirty, setWeeklyDirty] = useState(false);
  const [receiptDirty, setReceiptDirty] = useState(false);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [compactLeftMenu, setCompactLeftMenu] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [reportsMode, setReportsMode] = useState<RecapMode>('weekly');
  const [exportChoice, setExportChoice] = useState('');

  const [session, setSession] = useState<AuthSession | null>(() => {
    purgeLegacyPlaintextAuth();
    return null;
  });
  const isOwner = session?.role === 'owner';
  const canInputWeekly = Boolean(session && (isOwner || session.permissions.canInputWeekly));
  const canManageReceipts = Boolean(session && (isOwner || session.permissions.canManageReceipts));
  const canDeleteRecords = Boolean(session && (isOwner || session.permissions.canDeleteRecords));
  const canBackupRestore = Boolean(session && (isOwner || session.permissions.canBackupRestore));
  const canViewRecap = Boolean(session && (isOwner || session.permissions.canViewRecap));
  // Strictly Owner-only: Admins can NEVER access full Settings or alter design/format
  const canManageSettings = Boolean(session && isOwner);
  const [printPayload, setPrintPayload] = useState<PrintPayload | null>(null);
  const [formatEditorDoc, setFormatEditorDoc] = useState<FormatDocTarget | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const ownerPhotoInputRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = String(Date.now());
    setToast({ id, text, type });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const handleUnauthorized = useCallback(
    (msg?: string) => {
      setAuthToken(null);
      setSession(null);
      setSettingsMenuExpanded(false);
      setSettingsViewMode('list');
      setFormatEditorDoc(null);
      setActiveView('welcome');
      notify(msg || 'Sesi Anda telah berakhir atau akun dinonaktifkan oleh Pemilik.', 'error');
    },
    [notify]
  );

  // Load safe public summary on initial mount so Login Recap Summary reflects server-saved A–H data
  useEffect(() => {
    let mounted = true;
    apiRequest<{
      ok: boolean;
      serverSeeded: boolean;
      weeklyRecords: WeeklyRecord[];
      churchSummary: Partial<ChurchSettings> | null;
    }>('/api/public/summary', { skipAuth: true }).then((res) => {
      if (!mounted || !res.ok || !res.data?.serverSeeded) return;
      if (Array.isArray(res.data.weeklyRecords)) {
        setWeeklyRecords(res.data.weeklyRecords);
      }
      if (res.data.churchSummary) {
        const cs = res.data.churchSummary;
        setSettings((prev) =>
          mergeWithDefaultSettings({
            ...prev,
            ...cs,
            identity: { ...prev.identity, ...(cs.identity ?? {}) },
            media: { ...prev.media, ...(cs.media ?? {}) },
            appearance: { ...prev.appearance, ...(cs.appearance ?? {}) },
          })
        );
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Block direct URL/hash attempts to access Pengaturan by non-owner users
  useEffect(() => {
    const checkBlockedUrl = () => {
      const raw = `${window.location.search} ${window.location.hash}`.toLowerCase();
      const targetsSettings =
        raw.includes('settings') ||
        raw.includes('pengaturan') ||
        raw.includes('struktur-tabel') ||
        raw.includes('admin-tambah') ||
        raw.includes('admin-hapus');
      if (targetsSettings && !isOwner) {
        window.history.replaceState(null, '', window.location.pathname);
        if (session) {
          setActiveView('welcome');
          setSettingsMenuExpanded(false);
          setFormatEditorDoc(null);
          notify('Akses Pengaturan hanya diperbolehkan untuk Pemilik Aplikasi.', 'error');
        }
      }
    };
    checkBlockedUrl();
    window.addEventListener('hashchange', checkBlockedUrl);
    window.addEventListener('popstate', checkBlockedUrl);
    return () => {
      window.removeEventListener('hashchange', checkBlockedUrl);
      window.removeEventListener('popstate', checkBlockedUrl);
    };
  }, [isOwner, session, notify]);

  const saveSettingsToServer = useCallback(
    async (nextSettings: ChurchSettings, auditNote?: string): Promise<boolean> => {
      if (!isOwner) {
        notify('Hanya Pemilik Aplikasi yang dapat mengubah pengaturan.', 'error');
        return false;
      }
      const res = await apiRequest('/api/settings', {
        method: 'PUT',
        body: { settings: nextSettings, auditNote },
      });
      if (res.status === 401) {
        handleUnauthorized(res.error);
        return false;
      }
      if (!res.ok) {
        notify(res.error || 'Gagal menyimpan pengaturan ke server.', 'error');
        return false;
      }
      persistSettings(nextSettings);
      return true;
    },
    [isOwner, notify, handleUnauthorized]
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme-variant', settings.appearance.themeVariant);
    document.documentElement.setAttribute('data-ui-scale', settings.appearance.uiScale);
  }, [settings.appearance.themeVariant, settings.appearance.uiScale]);

  useEffect(() => {
    if (session && canInputWeekly && settings.appearance.autoSaveDraft) {
      persistWeeklyDraft(currentWeekly);
    }
  }, [currentWeekly, settings.appearance.autoSaveDraft, session, canInputWeekly]);

  const availableYears = useMemo(
    () => getAvailableYears(weeklyRecords, selectedYear),
    [weeklyRecords, selectedYear]
  );

  const activePeriodInfo = useMemo(
    () => getPeriodInfo(selectedYear, selectedMonth, selectedWeek),
    [selectedYear, selectedMonth, selectedWeek]
  );

  const savedPeriodKeys = useMemo(() => {
    const set = new Set<string>();
    weeklyRecords.forEach((r) => {
      if (!hasPeriodData(r)) return;
      if (r.periodKey) {
        set.add(r.periodKey);
      } else {
        const inferred = inferPeriodFromRecord(r);
        if (inferred && inferred.year >= MIN_PERIOD_YEAR) {
          set.add(makePeriodKey(inferred.year, inferred.month, inferred.week));
        }
      }
    });
    return set;
  }, [weeklyRecords]);

  const upsertWeeklyRecord = useCallback((list: WeeklyRecord[], target: WeeklyRecord): WeeklyRecord[] => {
    const idx = list.findIndex(
      (r) => r.id === target.id || (Boolean(target.periodKey) && r.periodKey === target.periodKey)
    );
    if (idx >= 0) {
      return list.map((r, i) => (i === idx ? target : r));
    }
    return [target, ...list];
  }, []);

  const handleWeeklyChange = useCallback(
    (updated: WeeklyRecord) => {
      if (!canInputWeekly) {
        notify('Akun Anda hanya memiliki izin lihat pada catatan mingguan.', 'error');
        return;
      }
      const normalized: WeeklyRecord = {
        ...updated,
        periodKey: updated.periodKey ?? activePeriodInfo.key,
        periodYear: updated.periodYear ?? activePeriodInfo.year,
        periodMonth: updated.periodMonth ?? activePeriodInfo.month,
        periodWeek: updated.periodWeek ?? activePeriodInfo.week,
      };
      setCurrentWeekly(normalized);
      setWeeklyDirty(true);

      setWeeklyRecords((prev) => {
        const exists = prev.some(
          (r) =>
            r.id === normalized.id ||
            (Boolean(normalized.periodKey) && r.periodKey === normalized.periodKey)
        );
        if (!exists && !hasPeriodData(normalized)) {
          return prev;
        }
        return upsertWeeklyRecord(prev, normalized);
      });
    },
    [activePeriodInfo, upsertWeeklyRecord, canInputWeekly, notify]
  );

  const handleSelectPeriod = useCallback(
    (nextYear: number, nextMonth: number, nextWeek: number) => {
      const safeYear = normalizePeriodYear(nextYear);
      const clampedMonth = Math.min(12, Math.max(1, nextMonth));
      const clampedWeek = Math.min(5, Math.max(1, nextWeek));

      let latestRecords = weeklyRecords;
      if (canInputWeekly) {
        const currentExists = latestRecords.some(
          (r) =>
            r.id === currentWeekly.id ||
            (Boolean(currentWeekly.periodKey) && r.periodKey === currentWeekly.periodKey)
        );
        if (currentExists || hasPeriodData(currentWeekly)) {
          latestRecords = upsertWeeklyRecord(latestRecords, currentWeekly);
          setWeeklyRecords(latestRecords);
          persistWeeklyRecords(latestRecords);
        }
      }

      const nextRecord = resolveRecordForPeriod(
        latestRecords,
        settings,
        safeYear,
        clampedMonth,
        clampedWeek
      );
      setSelectedYear(safeYear);
      setSelectedMonth(clampedMonth);
      setSelectedWeek(clampedWeek);
      setCurrentWeekly(nextRecord);
      setWeeklyDirty(false);
      setActiveView('home');
    },
    [weeklyRecords, currentWeekly, settings, upsertWeeklyRecord, canInputWeekly]
  );

  const isEditingExistingWeekly = weeklyRecords.some(
    (r) =>
      (r.id === currentWeekly.id ||
        (Boolean(currentWeekly.periodKey) && r.periodKey === currentWeekly.periodKey)) &&
      hasPeriodData(r)
  );
  const isEditingExistingReceipt = receipts.some((r) => r.id === currentReceipt.id);

  // Auto-collapse left panel slightly when working inside wide tables on desktop
  const isWideWorkView =
    activeView === 'home' || activeView === 'receipt' || activeView === 'open-data' || activeView === 'reports';

  const handleOwnerPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isOwner) {
      notify('Hanya Pemilik Aplikasi yang dapat mengubah foto pemilik.', 'error');
      e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Pilih file gambar (JPG, PNG, atau WEBP).', 'error');
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 480, 0.85, false);
      const nextSettings: ChurchSettings = {
        ...settings,
        media: { ...settings.media, ownerPhotoDataUrl: dataUrl },
      };
      const ok = await saveSettingsToServer(nextSettings, 'Mengubah Foto Pemilik Aplikasi.');
      if (ok) {
        setSettings(nextSettings);
        notify('Foto pemilik berhasil disimpan.', 'success');
      }
    } catch {
      notify('Gagal memproses foto pemilik.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Save Weekly Offering Record (server-verified RBAC & audit logged)
  const handleSaveWeekly = useCallback(
    async (target: WeeklyRecord = currentWeekly) => {
      if (!canInputWeekly) {
        notify('Akun Anda tidak memiliki izin untuk menyimpan catatan mingguan.', 'error');
        return;
      }
      const cleaned: WeeklyRecord = {
        ...target,
        periodKey: target.periodKey ?? activePeriodInfo.key,
        periodYear: target.periodYear ?? activePeriodInfo.year,
        periodMonth: target.periodMonth ?? activePeriodInfo.month,
        periodWeek: target.periodWeek ?? activePeriodInfo.week,
        updatedAt: new Date().toISOString(),
      };

      const res = await apiRequest<{
        ok: boolean;
        isUpdate: boolean;
        record: WeeklyRecord;
        weeklyNextSeq?: number;
      }>('/api/weekly', {
        method: 'POST',
        body: { record: cleaned },
      });

      if (res.status === 401) {
        handleUnauthorized(res.error);
        return;
      }
      if (!res.ok || !res.data?.record) {
        notify(res.error || 'Gagal menyimpan catatan mingguan ke server.', 'error');
        return;
      }

      const savedRec = res.data.record;
      const nextRecords = upsertWeeklyRecord(weeklyRecords, savedRec);
      setWeeklyRecords(nextRecords);
      persistWeeklyRecords(nextRecords);
      setCurrentWeekly(savedRec);
      setWeeklyDirty(false);
      persistWeeklyDraft(null);
      if (typeof res.data.weeklyNextSeq === 'number') {
        setSettings((prev) => ({
          ...prev,
          numbering: { ...prev.numbering, weeklyNextSeq: res.data!.weeklyNextSeq! },
        }));
      }
      notify(
        res.data.isUpdate
          ? `Perubahan ${savedRec.sundayName} berhasil disimpan.`
          : `Catatan ${savedRec.sundayName} berhasil disimpan permanen.`,
        'success'
      );
    },
    [currentWeekly, weeklyRecords, notify, activePeriodInfo, upsertWeeklyRecord, canInputWeekly, handleUnauthorized]
  );

  // Save Receipt Record (server-verified RBAC & audit logged)
  const handleSaveReceipt = useCallback(
    async (target: ReceiptRecord = currentReceipt) => {
      if (!canManageReceipts) {
        notify('Akun Anda tidak memiliki izin untuk mengelola Bukti Tanda Terima.', 'error');
        return;
      }
      if (!target.receivedFrom.trim()) {
        notify('Mohon isi kolom "Telah Terima Dari" sebelum menyimpan bukti.', 'error');
        return;
      }
      if (target.amount <= 0) {
        notify('Nominal uang pada Bukti Tanda Terima harus lebih dari 0.', 'error');
        return;
      }

      const res = await apiRequest<{
        ok: boolean;
        isUpdate: boolean;
        receipt: ReceiptRecord;
        receiptNextSeq?: number;
      }>('/api/receipts', {
        method: 'POST',
        body: { receipt: target },
      });

      if (res.status === 401) {
        handleUnauthorized(res.error);
        return;
      }
      if (!res.ok || !res.data?.receipt) {
        notify(res.error || 'Gagal menyimpan Bukti Tanda Terima ke server.', 'error');
        return;
      }

      const saved = res.data.receipt;
      const exists = receipts.some((r) => r.id === saved.id);
      const nextReceipts = exists
        ? receipts.map((r) => (r.id === saved.id ? saved : r))
        : [saved, ...receipts];

      setReceipts(nextReceipts);
      persistReceipts(nextReceipts);
      setCurrentReceipt(saved);
      setReceiptDirty(false);
      if (typeof res.data.receiptNextSeq === 'number') {
        setSettings((prev) => ({
          ...prev,
          numbering: { ...prev.numbering, receiptNextSeq: res.data!.receiptNextSeq! },
        }));
      }
      notify(
        res.data.isUpdate
          ? `Bukti ${saved.receiptNumber} berhasil diperbarui.`
          : `Bukti Tanda Terima ${saved.receiptNumber} berhasil disimpan.`,
        'success'
      );
    },
    [currentReceipt, receipts, notify, canManageReceipts, handleUnauthorized]
  );

  const handlePrimarySave = async () => {
    if (activeView === 'receipt') {
      await handleSaveReceipt(currentReceipt);
    } else if (activeView === 'settings') {
      if (!isOwner) {
        notify('Hanya Pemilik Aplikasi yang dapat mengubah pengaturan.', 'error');
        return;
      }
      const ok = await saveSettingsToServer(settings, 'Menyimpan pengaturan dari tombol Simpan.');
      if (ok) {
        setSettingsDirty(false);
        notify('Seluruh pengaturan berhasil disimpan permanen.', 'success');
      }
    } else {
      await handleSaveWeekly(currentWeekly);
    }
  };

  const handlePrimaryPrint = () => {
    if (activeView === 'receipt') {
      if (!canManageReceipts) {
        notify('Akun Anda tidak memiliki izin untuk mencetak Bukti Tanda Terima.', 'error');
        return;
      }
      setPrintPayload({ type: 'receipt', receipt: currentReceipt });
    } else if (activeView === 'reports') {
      if (!canViewRecap) {
        notify('Akun Anda tidak memiliki izin untuk mencetak Data Rekap.', 'error');
        return;
      }
      setPrintPayload({
        type: 'recap',
        records: [...weeklyRecords].sort((a, b) => (a.date || '').localeCompare(b.date || '')),
        periodLabel: 'Semua Arsip',
      });
    } else {
      setPrintPayload({ type: 'weekly', record: currentWeekly });
    }
  };

  const handlePrimaryExportXlsx = () => {
    try {
      if (activeView === 'receipt') {
        const file = exportReceiptsToXlsx(receipts.length > 0 ? receipts : [currentReceipt], settings);
        notify(`Excel berhasil diunduh: ${file}`, 'success');
      } else if (activeView === 'reports') {
        if (!canViewRecap) {
          notify('Akun Anda tidak memiliki izin untuk mengekspor Data Rekap.', 'error');
          return;
        }
        const file = exportRecapToXlsx(weeklyRecords, 'Semua_Arsip', settings);
        notify(`Excel Rekap berhasil diunduh: ${file}`, 'success');
      } else {
        const file = exportWeeklyRecordToXlsx(currentWeekly, settings);
        notify(`Excel berhasil diunduh: ${file}`, 'success');
      }
    } catch {
      notify('Terjadi kendala saat membuat file Excel XLSX.', 'error');
    }
  };

  const handleExportDropdown = (val: string) => {
    setExportChoice('');
    if (!val) return;
    if (val === 'cetak' || val === 'pdf') {
      handlePrimaryPrint();
      if (val === 'pdf') {
        notify('Pada jendela cetak, pilih tujuan "Simpan sebagai PDF".', 'info');
      }
    } else if (val === 'word') {
      try {
        if (activeView === 'receipt') {
          const file = exportReceiptToWord(currentReceipt, settings);
          notify(`Dokumen Word diunduh: ${file}`, 'success');
        } else {
          const file = exportWeeklyRecordToWord(currentWeekly, settings);
          notify(`Dokumen Word diunduh: ${file}`, 'success');
        }
      } catch {
        notify('Gagal mengekspor dokumen Word.', 'error');
      }
    } else if (val === 'excel') {
      handlePrimaryExportXlsx();
    } else if (val === 'bukti') {
      if (!canManageReceipts) {
        notify('Akun Anda tidak memiliki izin untuk membuka Bukti Tanda Terima.', 'error');
        return;
      }
      navigateToView('receipt');
    } else if (val === 'rekap') {
      if (!canViewRecap) {
        notify('Akun Anda tidak memiliki izin untuk membuka Data Rekap.', 'error');
        return;
      }
      navigateToView('reports');
    }
  };

  const handleNewWeekly = () => {
    if (!canInputWeekly) {
      notify('Akun Anda tidak memiliki izin untuk mengubah catatan mingguan.', 'error');
      return;
    }
    const total = getRecordGrandTotal(currentWeekly, settings.tableStructure);
    if (!isEditingExistingWeekly && total > 0) {
      setConfirmState({
        open: true,
        title: 'Kosongkan Tabel Minggu Ini?',
        message:
          'Formulir saat ini berisi angka yang belum disimpan. Simpan terlebih dahulu sebelum mengosongkan tabel periode ini?',
        confirmLabel: 'Kosongkan',
        secondaryLabel: 'Simpan Dulu',
        tone: 'warning',
        onConfirm: () => {
          setConfirmState({ open: false });
          setCurrentWeekly(
            createEmptyPeriodRecord(settings, selectedYear, selectedMonth, selectedWeek)
          );
          setActiveView('home');
        },
        onSecondary: () => {
          setConfirmState({ open: false });
          handleSaveWeekly(currentWeekly);
          setActiveView('home');
        },
      });
    } else {
      setCurrentWeekly(
        createEmptyPeriodRecord(settings, selectedYear, selectedMonth, selectedWeek)
      );
      setActiveView('home');
    }
  };

  const performLogout = async () => {
    await logoutAccount();
    setSession(null);
    setSettingsMenuExpanded(false);
    setSettingsViewMode('list');
    setFormatEditorDoc(null);
    setActiveView('welcome');
  };

  const handleExitClick = () => {
    if (!settings.appearance.confirmBeforeExit) {
      void performLogout();
      return;
    }
    setConfirmState({
      open: true,
      title: 'Konfirmasi Keluar Aplikasi',
      message:
        'Apakah Anda yakin ingin keluar dari CATATAN PERSEMBAHAN BNKP JEMAAT DIMA MUZOI RESORT 34? Seluruh data tersimpan tetap aman.',
      confirmLabel: 'Keluar Sekarang',
      secondaryLabel: 'Simpan & Keluar',
      tone: 'warning',
      onConfirm: () => {
        setConfirmState({ open: false });
        void performLogout();
      },
      onSecondary: () => {
        setConfirmState({ open: false });
        void (async () => {
          if (isOwner) await saveSettingsToServer(settings);
          if (canInputWeekly && weeklyDirty) await handleSaveWeekly(currentWeekly);
          if (canManageReceipts && receiptDirty) await handleSaveReceipt(currentReceipt);
          await performLogout();
        })();
      },
    });
  };

  const handleDeleteWeekly = (rec: WeeklyRecord) => {
    if (!canDeleteRecords) {
      notify('Hanya Pemilik atau Admin berizin yang dapat menghapus catatan secara permanen.', 'error');
      return;
    }
    setConfirmState({
      open: true,
      title: 'Hapus Catatan Mingguan?',
      message: `Hapus arsip "${rec.docNumber}" (${rec.sundayName}) secara permanen?`,
      confirmLabel: 'Ya, Hapus',
      tone: 'danger',
      onConfirm: () => {
        setConfirmState({ open: false });
        void (async () => {
          const res = await apiRequest(`/api/weekly/${encodeURIComponent(rec.id)}`, {
            method: 'DELETE',
          });
          if (res.status === 401) {
            handleUnauthorized(res.error);
            return;
          }
          if (!res.ok) {
            notify(res.error || 'Gagal menghapus catatan mingguan.', 'error');
            return;
          }
          const next = weeklyRecords.filter((r) => r.id !== rec.id);
          setWeeklyRecords(next);
          persistWeeklyRecords(next);
          if (
            currentWeekly.id === rec.id ||
            (Boolean(rec.periodKey) && currentWeekly.periodKey === rec.periodKey)
          ) {
            setCurrentWeekly(
              createEmptyPeriodRecord(settings, selectedYear, selectedMonth, selectedWeek)
            );
          }
          notify(`Catatan ${rec.docNumber} telah dihapus.`, 'info');
        })();
      },
    });
  };

  const handleDuplicateWeekly = (rec: WeeklyRecord) => {
    if (!canInputWeekly) {
      notify('Akun Anda tidak memiliki izin untuk menyalin catatan.', 'error');
      return;
    }
    const fresh = createEmptyPeriodRecord(settings, selectedYear, selectedMonth, selectedWeek);
    setCurrentWeekly({
      ...fresh,
      entries: rec.entries,
      notes: rec.notes,
    });
    setActiveView('home');
    notify(`Data disalin ke ${fresh.sundayName}.`, 'info');
  };

  const handleDeleteReceipt = (rec: ReceiptRecord) => {
    if (!canDeleteRecords) {
      notify('Hanya Pemilik atau Admin berizin yang dapat menghapus bukti secara permanen.', 'error');
      return;
    }
    setConfirmState({
      open: true,
      title: 'Hapus Bukti Tanda Terima?',
      message: `Hapus Bukti "${rec.receiptNumber}" atas nama "${rec.receivedFrom}"?`,
      confirmLabel: 'Ya, Hapus',
      tone: 'danger',
      onConfirm: () => {
        setConfirmState({ open: false });
        void (async () => {
          const res = await apiRequest(`/api/receipts/${encodeURIComponent(rec.id)}`, {
            method: 'DELETE',
          });
          if (res.status === 401) {
            handleUnauthorized(res.error);
            return;
          }
          if (!res.ok) {
            notify(res.error || 'Gagal menghapus Bukti Tanda Terima.', 'error');
            return;
          }
          const next = receipts.filter((r) => r.id !== rec.id);
          setReceipts(next);
          persistReceipts(next);
          if (currentReceipt.id === rec.id) {
            setCurrentReceipt(createEmptyReceiptRecord(settings));
          }
          notify(`Bukti ${rec.receiptNumber} telah dihapus.`, 'info');
        })();
      },
    });
  };

  const handleDownloadBackup = () => {
    if (!canBackupRestore) {
      notify('Hanya Pemilik atau Admin berizin yang dapat membuat cadangan data.', 'error');
      return;
    }
    void (async () => {
      const res = await apiRequest<{
        ok: boolean;
        payload: {
          settings: ChurchSettings;
          weeklyRecords: WeeklyRecord[];
          receipts: ReceiptRecord[];
          exportedAt: string;
        };
      }>('/api/backup');
      if (res.status === 401) {
        handleUnauthorized(res.error);
        return;
      }
      if (!res.ok || !res.data?.payload) {
        notify(res.error || 'Gagal mengunduh cadangan dari server.', 'error');
        return;
      }
      downloadFullBackupJson(
        res.data.payload.settings || settings,
        res.data.payload.weeklyRecords || weeklyRecords,
        res.data.payload.receipts || receipts
      );
      setSettings((prev) => ({
        ...prev,
        backup: { ...prev.backup, lastBackupAt: res.data!.payload.exportedAt },
      }));
      notify('File cadangan JSON berhasil diunduh.', 'success');
    })();
  };

  const handleImportBackup = (rawText: string) => {
    if (!canBackupRestore) {
      notify('Hanya Pemilik atau Admin berizin yang dapat memulihkan cadangan data.', 'error');
      return;
    }
    const payload = parseBackupJson(rawText);
    setConfirmState({
      open: true,
      title: 'Pulihkan Data dari Cadangan?',
      message: `Ditemukan ${payload.weeklyRecords.length} catatan mingguan dan ${payload.receipts.length} bukti tanda terima. Pulihkan sekarang?`,
      confirmLabel: 'Pulihkan',
      tone: 'warning',
      onConfirm: () => {
        setConfirmState({ open: false });
        void (async () => {
          const res = await apiRequest<{
            ok: boolean;
            settings: ChurchSettings;
            weeklyRecords: WeeklyRecord[];
            receipts: ReceiptRecord[];
          }>('/api/backup/restore', {
            method: 'POST',
            body: { payload },
          });
          if (res.status === 401) {
            handleUnauthorized(res.error);
            return;
          }
          if (!res.ok || !res.data) {
            notify(res.error || 'Gagal memulihkan cadangan ke server.', 'error');
            return;
          }
          const nextSettings = mergeWithDefaultSettings(res.data.settings || payload.settings);
          setSettings(nextSettings);
          setWeeklyRecords(res.data.weeklyRecords);
          setReceipts(res.data.receipts);
          persistSettings(nextSettings);
          persistWeeklyRecords(res.data.weeklyRecords);
          persistReceipts(res.data.receipts);
          setSelectedYear(MIN_PERIOD_YEAR);
          setSelectedMonth(1);
          setSelectedWeek(1);
          setCurrentWeekly(resolveRecordForPeriod(res.data.weeklyRecords, nextSettings, MIN_PERIOD_YEAR, 1, 1));
          setCurrentReceipt(createEmptyReceiptRecord(nextSettings));
          notify('Seluruh data & pengaturan berhasil dipulihkan!', 'success');
        })();
      },
    });
  };

  const handleRequestFactoryReset = () => {
    if (!isOwner) {
      notify('Hanya Pemilik Aplikasi yang dapat mereset seluruh data.', 'error');
      return;
    }
    setConfirmState({
      open: true,
      title: 'Reset Seluruh Data ke Awal?',
      message:
        'Semua perubahan dan catatan akan dikembalikan ke format awal BNKP Jemaat Dima Muzoi Resort 34. Akun Pemilik & 3 Admin tetap tersimpan.',
      confirmLabel: 'Reset Pabrik',
      tone: 'danger',
      onConfirm: () => {
        setConfirmState({ open: false });
        void (async () => {
          resetAllLocalData();
          const fresh = loadInitialData();
          const res = await apiRequest('/api/data/factory-reset', {
            method: 'POST',
            body: fresh,
          });
          if (res.status === 401) {
            handleUnauthorized(res.error);
            return;
          }
          if (!res.ok) {
            notify(res.error || 'Gagal mereset data di server.', 'error');
            return;
          }
          setSettings(fresh.settings);
          setWeeklyRecords(fresh.weeklyRecords);
          setReceipts(fresh.receipts);
          setSelectedYear(MIN_PERIOD_YEAR);
          setSelectedMonth(1);
          setSelectedWeek(1);
          setCurrentWeekly(resolveRecordForPeriod(fresh.weeklyRecords, fresh.settings, MIN_PERIOD_YEAR, 1, 1));
          setCurrentReceipt(createEmptyReceiptRecord(fresh.settings));
          setActiveView('home');
          notify('Aplikasi dikembalikan ke pengaturan awal.', 'info');
        })();
      },
    });
  };

  const pushCurrentToHistory = useCallback(
    (
      nextView: NavView,
      nextSettingsMode: 'list' | 'detail' = settingsViewMode
    ) => {
      if (activeView === nextView && (nextView !== 'settings' || settingsViewMode === nextSettingsMode)) {
        return;
      }
      const snapshot: NavHistoryEntry = {
        view: activeView,
        settingsViewMode,
        activeSettingsTab,
      };
      setNavHistory((prev) => {
        const last = prev[prev.length - 1];
        if (
          last &&
          last.view === snapshot.view &&
          last.settingsViewMode === snapshot.settingsViewMode &&
          last.activeSettingsTab === snapshot.activeSettingsTab
        ) {
          return prev;
        }
        return [...prev.slice(-24), snapshot];
      });
    },
    [activeView, settingsViewMode, activeSettingsTab]
  );

  const navigateToView = useCallback(
    (nextView: NavView, nextSettingsMode: 'list' | 'detail' = 'list') => {
      pushCurrentToHistory(nextView, nextSettingsMode);
      setActiveView(nextView);
      if (nextView === 'settings') {
        setSettingsViewMode(nextSettingsMode);
      }
    },
    [pushCurrentToHistory]
  );

  const performBack = useCallback(() => {
    setCompactLeftMenu(false);

    // Stage 2 -> Stage 1 rule for Settings:
    // From any submenu command page, go back to the 13-submenu list first.
    if (activeView === 'settings' && settingsViewMode === 'detail') {
      setSettingsMenuExpanded(true);
      setSettingsViewMode('list');
      setNavHistory((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.view === 'settings' && last.settingsViewMode === 'list') {
          return prev.slice(0, -1);
        }
        return prev;
      });
      return;
    }

    // Pop exact previous view from navigation history (preserving open period & data)
    if (navHistory.length === 0) {
      setActiveView('welcome');
      setSettingsViewMode('list');
      return;
    }
    const nextHistory = [...navHistory];
    const target = nextHistory.pop()!;
    setNavHistory(nextHistory);
    setActiveView(target.view);
    setSettingsViewMode(target.settingsViewMode);
    setActiveSettingsTab(target.activeSettingsTab);
    if (target.view === 'settings') {
      setSettingsMenuExpanded(true);
    }
  }, [activeView, settingsViewMode, navHistory]);

  const handleGlobalBack = useCallback(() => {
    const isDirty =
      (activeView === 'home' && weeklyDirty) ||
      (activeView === 'receipt' && receiptDirty) ||
      (activeView === 'settings' && settingsViewMode === 'detail' && settingsDirty);

    if (!isDirty) {
      performBack();
      return;
    }

    setConfirmState({
      open: true,
      title: 'Perubahan Belum Disimpan',
      message:
        'Terdapat perubahan pada halaman ini yang belum disimpan. Simpan terlebih dahulu sebelum kembali ke halaman sebelumnya?',
      confirmLabel: 'Kembali Tanpa Simpan',
      secondaryLabel: 'Simpan & Kembali',
      tone: 'warning',
      onConfirm: () => {
        setConfirmState({ open: false });
        if (activeView === 'home') setWeeklyDirty(false);
        if (activeView === 'receipt') setReceiptDirty(false);
        if (activeView === 'settings') setSettingsDirty(false);
        performBack();
      },
      onSecondary: () => {
        setConfirmState({ open: false });
        if (activeView === 'home') {
          handleSaveWeekly(currentWeekly);
        } else if (activeView === 'receipt') {
          if (!currentReceipt.receivedFrom.trim() || currentReceipt.amount <= 0) {
            notify('Lengkapi "Telah Terima Dari" dan nominal > 0 untuk menyimpan bukti.', 'error');
            return;
          }
          handleSaveReceipt(currentReceipt);
        } else if (activeView === 'settings' && isOwner) {
          void saveSettingsToServer(settings, 'Menyimpan pengaturan sebelum berpindah halaman.').then((ok) => {
            if (ok) {
              setSettingsDirty(false);
              notify('Seluruh pengaturan berhasil disimpan permanen.', 'success');
            }
          });
        }
        performBack();
      },
    });
  }, [
    activeView,
    weeklyDirty,
    receiptDirty,
    settingsDirty,
    settingsViewMode,
    performBack,
    handleSaveWeekly,
    handleSaveReceipt,
    currentWeekly,
    currentReceipt,
    settings,
    isOwner,
    saveSettingsToServer,
    notify,
  ]);

  const handleBerandaClick = () => {
    setCompactLeftMenu(false);
    navigateToView('home');
  };

  const handlePengaturanClick = () => {
    if (!isOwner) {
      notify('Menu Pengaturan hanya dapat diakses oleh Pemilik Aplikasi.', 'error');
      return;
    }
    setCompactLeftMenu(false);
    setSettingsMenuExpanded((prev) => !prev);
  };

  const handleSelectSettingsSubmenu = (tab: SettingsTabId) => {
    if (!isOwner) {
      notify('Menu Pengaturan hanya dapat diakses oleh Pemilik Aplikasi.', 'error');
      return;
    }
    setCompactLeftMenu(false);
    setSettingsMenuExpanded(true);
    if (activeView !== 'settings') {
      pushCurrentToHistory('settings', 'detail');
    }
    setActiveSettingsTab(tab);
    setSettingsViewMode('detail');
    setActiveView('settings');
  };

  const handleLoginSuccess = async (nextSession: AuthSession) => {
    setSession(nextSession);
    setCompactLeftMenu(false);
    setSettingsMenuExpanded(false);
    setSettingsViewMode('list');
    setFormatEditorDoc(null);
    setNavHistory([]);
    setWeeklyDirty(false);
    setReceiptDirty(false);
    setSettingsDirty(false);
    setActiveView('welcome');

    // Load authoritative data from server (verified by Bearer token & RBAC)
    const dataRes = await apiRequest<{
      ok: boolean;
      serverSeeded: boolean;
      settings: Partial<ChurchSettings> | null;
      weeklyRecords: WeeklyRecord[];
      receipts: ReceiptRecord[];
    }>('/api/data');

    if (dataRes.ok && dataRes.data) {
      if (!dataRes.data.serverSeeded && nextSession.role === 'owner') {
        // First-time upgrade migration: push existing browser data to server once
        await apiRequest('/api/data/seed-initial', {
          method: 'POST',
          body: { settings, weeklyRecords, receipts },
        });
      } else {
        const mergedSettings = dataRes.data.settings
          ? mergeWithDefaultSettings(dataRes.data.settings)
          : settings;
        const srvWeekly = Array.isArray(dataRes.data.weeklyRecords)
          ? dataRes.data.weeklyRecords
          : [];
        const srvReceipts = Array.isArray(dataRes.data.receipts)
          ? dataRes.data.receipts
          : [];
        setSettings(mergedSettings);
        setWeeklyRecords(srvWeekly);
        setReceipts(srvReceipts);
        setCurrentWeekly(
          resolveRecordForPeriod(srvWeekly, mergedSettings, selectedYear, selectedMonth, selectedWeek)
        );
        setCurrentReceipt(createEmptyReceiptRecord(mergedSettings));
      }
    }

    notify(
      `Berhasil masuk sebagai ${nextSession.role === 'owner' ? 'Pemilik Aplikasi' : 'Admin'} (${nextSession.name}).`,
      'success'
    );
  };

  if (!session) {
    return (
      <>
        <LoginScreen
          settings={settings}
          weeklyRecords={weeklyRecords}
          onLoginSuccess={(nextSession) => {
            void handleLoginSuccess(nextSession);
          }}
        />
        <OfflineIndicator />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const ha = mergeHomeAppearance(settings);
  const ownerPhotoRadiusClass =
    ha.ownerPhotoShape === 'circle'
      ? 'rounded-full'
      : ha.ownerPhotoShape === 'square'
      ? 'rounded-md'
      : 'rounded-xl';
  const ownerPhotoSizeTop = Math.min(48, Math.max(34, ha.ownerPhotoSizePx));

  const pageTitleMap: Record<NavView, string> = {
    welcome: 'Beranda',
    home: 'Catatan Persembahan Mingguan',
    reports:
      reportsMode === 'monthly'
        ? 'Rekap Bulanan'
        : reportsMode === 'annual'
        ? 'Rekap Tahunan'
        : 'Rekap Mingguan',
    receipt: 'Bukti Tanda Terima',
    'open-data': 'Buka Data Tersimpan',
    settings: 'Pengaturan Aplikasi',
  };

  const openRecapMode = (mode: RecapMode) => {
    if (!canViewRecap) {
      notify('Akun Anda tidak memiliki izin untuk membuka Data Rekap.', 'error');
      return;
    }
    setReportsMode(mode);
    setMobileNavOpen(false);
    navigateToView('reports');
  };

  const sidebarNavButtonClass = (active: boolean) =>
    `flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-semibold transition-colors cursor-pointer ${
      active
        ? 'bg-white/15 shadow-2xs ring-1'
        : 'hover:bg-white/10 opacity-90 hover:opacity-100'
    }`;

  const sidebarContent = (
    <div
      className="flex h-full flex-col justify-between overflow-y-auto"
      style={{
        backgroundColor: ha.sidebarBgColor,
        color: ha.sidebarTextColor,
      }}
    >
      <div className="p-3.5 space-y-4">
        {/* Sidebar Brand Lockup with Logo BNKP */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              navigateToView('welcome');
            }}
            className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
          >
            {ha.showChurchLogo && (
              <div className="shrink-0 rounded-full bg-white p-0.5 shadow-sm">
                <ChurchLogo logoDataUrl={settings.media.logoDataUrl} size={38} />
              </div>
            )}
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-bold tracking-wide text-white">
                BNKP Dima Muzoi
              </p>
              <p
                className="truncate text-[11px] font-medium"
                style={{ color: ha.sidebarAccentColor }}
              >
                {settings.identity.resortName || 'Resort 34'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Tutup Menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Primary Menu Links */}
        <nav className="space-y-1" aria-label="Navigasi Utama">
          <p className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-white/55">
            Menu Utama
          </p>

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              navigateToView('welcome');
            }}
            style={
              activeView === 'welcome'
                ? { boxShadow: `inset 0 0 0 1px ${ha.sidebarAccentColor}` }
                : undefined
            }
            className={sidebarNavButtonClass(activeView === 'welcome')}
          >
            <LayoutDashboard
              className="h-4 w-4 shrink-0"
              style={activeView === 'welcome' ? { color: ha.sidebarAccentColor } : undefined}
            />
            <span className="truncate">Beranda</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              handleBerandaClick();
            }}
            style={
              activeView === 'home'
                ? { boxShadow: `inset 0 0 0 1px ${ha.sidebarAccentColor}` }
                : undefined
            }
            className={sidebarNavButtonClass(activeView === 'home')}
          >
            <Table2
              className="h-4 w-4 shrink-0"
              style={activeView === 'home' ? { color: ha.sidebarAccentColor } : undefined}
            />
            <span className="truncate">Catatan Mingguan</span>
          </button>

          <button
            type="button"
            onClick={() => openRecapMode('weekly')}
            style={
              activeView === 'reports' && reportsMode === 'weekly'
                ? { boxShadow: `inset 0 0 0 1px ${ha.sidebarAccentColor}` }
                : undefined
            }
            className={sidebarNavButtonClass(activeView === 'reports' && reportsMode === 'weekly')}
          >
            <CalendarDays
              className="h-4 w-4 shrink-0"
              style={
                activeView === 'reports' && reportsMode === 'weekly'
                  ? { color: ha.sidebarAccentColor }
                  : undefined
              }
            />
            <span className="truncate">Rekap Mingguan</span>
          </button>

          <button
            type="button"
            onClick={() => openRecapMode('monthly')}
            style={
              activeView === 'reports' && reportsMode === 'monthly'
                ? { boxShadow: `inset 0 0 0 1px ${ha.sidebarAccentColor}` }
                : undefined
            }
            className={sidebarNavButtonClass(activeView === 'reports' && reportsMode === 'monthly')}
          >
            <BarChart3
              className="h-4 w-4 shrink-0"
              style={
                activeView === 'reports' && reportsMode === 'monthly'
                  ? { color: ha.sidebarAccentColor }
                  : undefined
              }
            />
            <span className="truncate">Rekap Bulanan</span>
          </button>

          <button
            type="button"
            onClick={() => openRecapMode('annual')}
            style={
              activeView === 'reports' && reportsMode === 'annual'
                ? { boxShadow: `inset 0 0 0 1px ${ha.sidebarAccentColor}` }
                : undefined
            }
            className={sidebarNavButtonClass(activeView === 'reports' && reportsMode === 'annual')}
          >
            <TrendingUp
              className="h-4 w-4 shrink-0"
              style={
                activeView === 'reports' && reportsMode === 'annual'
                  ? { color: ha.sidebarAccentColor }
                  : undefined
              }
            />
            <span className="truncate">Rekap Tahunan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!canManageReceipts) {
                notify('Akun Anda tidak memiliki izin untuk membuka Bukti Tanda Terima.', 'error');
                return;
              }
              setMobileNavOpen(false);
              navigateToView('receipt');
            }}
            style={
              activeView === 'receipt'
                ? { boxShadow: `inset 0 0 0 1px ${ha.sidebarAccentColor}` }
                : undefined
            }
            className={sidebarNavButtonClass(activeView === 'receipt')}
          >
            <FileCheck2
              className="h-4 w-4 shrink-0"
              style={activeView === 'receipt' ? { color: ha.sidebarAccentColor } : undefined}
            />
            <span className="truncate">Bukti Tanda Terima</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              navigateToView('open-data');
            }}
            style={
              activeView === 'open-data'
                ? { boxShadow: `inset 0 0 0 1px ${ha.sidebarAccentColor}` }
                : undefined
            }
            className={sidebarNavButtonClass(activeView === 'open-data')}
          >
            <Folder
              className="h-4 w-4 shrink-0"
              style={activeView === 'open-data' ? { color: ha.sidebarAccentColor } : undefined}
            />
            <span className="truncate">Buka Data</span>
          </button>

          <div className="my-2.5 border-t border-white/15" />

          <p className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-white/55">
            Sistem
          </p>

          {isOwner && (
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                handleSelectSettingsSubmenu('pengaturan-lainnya');
              }}
              style={
                activeView === 'settings' &&
                settingsViewMode === 'detail' &&
                activeSettingsTab === 'pengaturan-lainnya'
                  ? { boxShadow: `inset 0 0 0 1px ${ha.sidebarAccentColor}` }
                  : undefined
              }
              className={sidebarNavButtonClass(
                activeView === 'settings' &&
                  settingsViewMode === 'detail' &&
                  activeSettingsTab === 'pengaturan-lainnya'
              )}
            >
              <DatabaseBackup
                className="h-4 w-4 shrink-0"
                style={
                  activeView === 'settings' &&
                  settingsViewMode === 'detail' &&
                  activeSettingsTab === 'pengaturan-lainnya'
                    ? { color: ha.sidebarAccentColor }
                    : undefined
                }
              />
              <span className="truncate">Backup &amp; Pemulihan</span>
            </button>
          )}

          {/* PENGATURAN (Strictly Owner-only, exact 2-stage expandable menu) */}
          <button
            type="button"
            onClick={handlePengaturanClick}
            aria-expanded={isOwner ? settingsMenuExpanded : false}
            title={
              isOwner
                ? 'Buka atau tutup daftar 13 submenu Pengaturan'
                : 'Menu Pengaturan dikunci — hanya untuk Pemilik Aplikasi'
            }
            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
              !isOwner
                ? 'opacity-55 cursor-not-allowed'
                : activeView === 'settings' || settingsMenuExpanded
                ? 'bg-white/15 cursor-pointer'
                : 'hover:bg-white/10 opacity-90 hover:opacity-100 cursor-pointer'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Settings
                className="h-4 w-4 shrink-0"
                style={
                  isOwner && (activeView === 'settings' || settingsMenuExpanded)
                    ? { color: ha.sidebarAccentColor }
                    : undefined
                }
              />
              <span className="truncate">Pengaturan</span>
            </span>
            {!isOwner ? (
              <Lock className="h-3.5 w-3.5 shrink-0 text-white/75" />
            ) : settingsMenuExpanded ? (
              <ChevronDown
                className="h-4 w-4 shrink-0"
                style={{ color: ha.sidebarAccentColor }}
              />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-white/75" />
            )}
          </button>

          {/* Exact 13 Submenu List — toggled right below Pengaturan (Owner only) */}
          {isOwner && settingsMenuExpanded && (
            <div className="mt-1 overflow-hidden rounded-lg border border-white/15 bg-black/15">
              <ul className="divide-y divide-white/10 max-h-[340px] overflow-y-auto">
                {SETTINGS_MENU_ITEMS.map((sub) => {
                  const isSubActive =
                    activeView === 'settings' &&
                    settingsViewMode === 'detail' &&
                    activeSettingsTab === sub.id;
                  return (
                    <li key={sub.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileNavOpen(false);
                          handleSelectSettingsSubmenu(sub.id);
                        }}
                        aria-current={isSubActive ? 'page' : undefined}
                        className={`flex w-full items-start gap-2 px-3 py-2 text-left text-[11.5px] leading-snug transition-colors cursor-pointer ${
                          isSubActive
                            ? 'bg-white/15 font-bold text-white'
                            : 'text-white/80 font-medium hover:bg-white/10 hover:text-white'
                        }`}
                        style={isSubActive ? { color: ha.sidebarAccentColor } : undefined}
                      >
                        <span className="mt-0.5 text-[10px] opacity-60">•</span>
                        <span>{sub.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </nav>
      </div>

      {/* Sidebar Bottom Controls: Export Dropdown & Logout */}
      <div className="border-t border-white/15 p-3.5 space-y-2.5">
        <div>
          <label
            htmlFor="sidebar-export-select"
            className="block text-[10.5px] font-semibold uppercase tracking-wider text-white/60 mb-1"
          >
            Cetak / Ekspor Cepat
          </label>
          <select
            id="sidebar-export-select"
            value={exportChoice}
            onChange={(e) => {
              setMobileNavOpen(false);
              handleExportDropdown(e.target.value);
            }}
            className="w-full rounded-lg border border-white/25 bg-white/10 px-2.5 py-2 text-xs font-medium text-white focus:outline-none focus:ring-1 focus:ring-[#C9A227] cursor-pointer"
          >
            <option value="" className="text-[#0B2D5B]">- Pilih Aksi -</option>
            <option value="cetak" className="text-[#0B2D5B]">Cetak Pratinjau</option>
            <option value="pdf" className="text-[#0B2D5B]">Simpan sebagai PDF</option>
            <option value="word" className="text-[#0B2D5B]">Export ke Word (.doc)</option>
            <option value="excel" className="text-[#0B2D5B]">Export ke Excel (.xlsx)</option>
            <option value="rekap" className="text-[#0B2D5B]">Lihat Rekap Laporan</option>
            <option value="bukti" className="text-[#0B2D5B]">Buka Bukti Tanda Terima</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            handleExitClick();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-300/40 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-100 hover:bg-red-500/25 transition-colors cursor-pointer"
        >
          <Power className="h-3.5 w-3.5" />
          <span>Keluar Aplikasi</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      data-ui-scale={ha.uiFontScale}
      className="min-h-screen flex w-full text-[#0F1E36]"
      style={{
        backgroundImage: `linear-gradient(to bottom, ${ha.pageBgTop}, ${ha.pageBgMid}, ${ha.pageBgBottom})`,
        padding: ha.pagePaddingPx,
      }}
    >
      {/* Mobile Sidebar Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-[#071D3B]/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Slide-Over Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-[276px] max-w-[85vw] shadow-2xl transition-transform duration-200 lg:hidden ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Menu Navigasi Seluler"
      >
        {sidebarContent}
      </aside>

      {/* Desktop Collapsible Full-Height Left Sidebar */}
      {!compactLeftMenu && (
        <aside
          className="no-print hidden lg:flex lg:flex-col shrink-0 sticky top-0 h-screen shadow-md z-20"
          style={{ width: ha.sidebarWidthPx }}
        >
          {sidebarContent}
        </aside>
      )}

      {/* Right Main Column: Header + Scrollable Workspace + Clean Bottom Action Bar */}
      <div
        className="flex flex-1 flex-col min-w-0 min-h-screen"
        style={{ backgroundColor: ha.frameBgColor }}
      >
        {/* Top Workspace Header */}
        <header
          className="no-print relative border-b border-slate-200 sticky top-0 z-10 overflow-hidden shadow-2xs"
          style={{
            backgroundImage: `linear-gradient(to bottom, ${ha.headerBgTop}, ${ha.headerBgMid}, ${ha.headerBgBottom})`,
            color: ha.headerTextColor,
          }}
        >
          {/* Optional custom uploaded Header Background Image (strictly separate from Login) */}
          {ha.headerBgImageDataUrl && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={buildBgImageStyle({
                  src: ha.headerBgImageDataUrl,
                  fit: ha.headerBgFit,
                  widthPercent: ha.headerBgWidthPercent,
                  heightPercent: ha.headerBgHeightPercent,
                  zoomPercent: ha.headerBgZoomPercent,
                  posX: ha.headerBgPosX,
                  posY: ha.headerBgPosY,
                })}
              />
              {ha.headerBgOverlayOpacity > 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundColor: hexToRgba(
                      ha.headerBgOverlayColor,
                      ha.headerBgOverlayOpacity / 100
                    ),
                  }}
                />
              )}
            </>
          )}

          <div
            className="relative z-10 flex items-center justify-between gap-3 px-3 sm:px-5 lg:px-6"
            style={{ paddingTop: ha.headerPaddingY, paddingBottom: ha.headerPaddingY }}
          >
            {/* Left: Menu toggles + Contextual Title */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white/90 text-[#0B2D5B] hover:bg-slate-50 cursor-pointer"
                aria-label="Buka Menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setCompactLeftMenu((v) => !v)}
                className="hidden lg:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white/90 text-[#0B2D5B] hover:bg-slate-50 transition-colors cursor-pointer"
                title={compactLeftMenu ? 'Tampilkan Sidebar' : 'Sembunyikan Sidebar (Layar Penuh)'}
                aria-label={compactLeftMenu ? 'Tampilkan Sidebar' : 'Sembunyikan Sidebar'}
              >
                {compactLeftMenu ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>

              {compactLeftMenu && ha.showChurchLogo && (
                <div className="hidden lg:block shrink-0">
                  <ChurchLogo logoDataUrl={settings.media.logoDataUrl} size={34} />
                </div>
              )}

              <div className="min-w-0">
                <h1 className="truncate font-sans text-sm sm:text-base font-bold leading-tight">
                  {pageTitleMap[activeView]}
                </h1>
                <p className="hidden sm:block truncate text-[11px] opacity-75">
                  Catatan Persembahan {settings.identity.churchName} {settings.identity.resortName}
                </p>
              </div>
            </div>

            {/* Right: PWA Install + Single Clean Owner Photo & Name Profile (Top Right) */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden sm:block">
                <PWAInstallButton variant="header" />
              </div>

              {!isOwner && (
                <span className="hidden md:inline-block rounded-md border border-[#C9A227]/70 bg-[#FBF5E1] px-2.5 py-1 text-[11px] font-semibold text-[#0B2D5B] whitespace-nowrap">
                  Admin: {session.name}
                </span>
              )}

              <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200/80">
                <div className="hidden sm:block text-right leading-tight min-w-0 max-w-[180px]">
                  <p className="text-[10px] font-medium opacity-70">Pemilik Aplikasi</p>
                  {isOwner ? (
                    <button
                      type="button"
                      onClick={() => handleSelectSettingsSubmenu('identitas-pemilik')}
                      title="Klik untuk mengedit Nama & Foto Pemilik"
                      className="block max-w-full truncate text-xs font-bold hover:underline cursor-pointer"
                    >
                      {settings.media.ownerName || 'Hadirat Lase'}
                    </button>
                  ) : (
                    <p className="truncate text-xs font-bold">
                      {settings.media.ownerName || 'Hadirat Lase'}
                    </p>
                  )}
                </div>

                {ha.showOwnerPhoto && (
                  <div className="shrink-0">
                    <button
                      type="button"
                      disabled={!isOwner}
                      onClick={() => {
                        if (isOwner) ownerPhotoInputRef.current?.click();
                      }}
                      title={
                        isOwner
                          ? 'Klik untuk mengunggah / mengganti Foto Pemilik'
                          : `Foto Pemilik: ${settings.media.ownerName}`
                      }
                      style={{ width: ownerPhotoSizeTop, height: ownerPhotoSizeTop }}
                      className={`group relative flex items-center justify-center overflow-hidden ${ownerPhotoRadiusClass} border-2 border-[#C9A227] bg-white shadow-xs transition-all ${
                        isOwner ? 'hover:brightness-95 cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      {settings.media.ownerPhotoDataUrl ? (
                        <img
                          src={settings.media.ownerPhotoDataUrl}
                          alt={settings.media.ownerName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-4 w-4 text-[#0B2D5B]" />
                      )}
                      {isOwner && (
                        <span className="absolute inset-0 flex items-center justify-center bg-[#0B2D5B]/55 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </button>
                    {isOwner && (
                      <input
                        ref={ownerPhotoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleOwnerPhotoUpload}
                        className="hidden"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace Content Area */}
        <main
          className="no-print flex-1 min-w-0 overflow-x-hidden"
          style={{
            padding: `${Math.max(12, ha.contentPaddingPx)}px`,
            backgroundColor: ha.pageBgTop,
          }}
        >
          <div className="mx-auto w-full max-w-[1440px]">
            {activeView === 'welcome' && (
              <ReferenceWelcomePanel
                settings={settings}
                weeklyRecords={weeklyRecords}
                receipts={receipts}
                isOwner={isOwner}
                onOpenWeeklyTable={() => handleBerandaClick()}
                onOpenReceipt={() => {
                  if (!canManageReceipts) {
                    notify('Akun Anda tidak memiliki izin untuk membuka Bukti Tanda Terima.', 'error');
                    return;
                  }
                  navigateToView('receipt');
                }}
                onOpenReports={() => openRecapMode('weekly')}
                onOpenMonthlyRecap={() => openRecapMode('monthly')}
                onOpenAnnualRecap={() => openRecapMode('annual')}
                onOpenData={() => navigateToView('open-data')}
                onOpenBackup={
                  isOwner ? () => handleSelectSettingsSubmenu('pengaturan-lainnya') : undefined
                }
                onOpenSettings={
                  isOwner ? () => handleSelectSettingsSubmenu('identitas-pemilik') : undefined
                }
                onOpenWeeklyRecord={(rec) => {
                  const inferred = inferPeriodFromRecord(rec);
                  if (inferred && inferred.year >= MIN_PERIOD_YEAR) {
                    setSelectedYear(inferred.year);
                    setSelectedMonth(inferred.month);
                    setSelectedWeek(inferred.week);
                  }
                  setCurrentWeekly(rec);
                  setWeeklyDirty(false);
                  navigateToView('home');
                }}
                onExportExcel={handlePrimaryExportXlsx}
              />
            )}

            {activeView === 'home' && (
              <WeeklyTableView
                record={currentWeekly}
                settings={settings}
                isEditingExisting={isEditingExistingWeekly}
                readOnly={!canInputWeekly}
                selectedYear={selectedYear}
                availableYears={availableYears}
                selectedMonth={selectedMonth}
                selectedWeek={selectedWeek}
                activePeriodInfo={activePeriodInfo}
                savedPeriodKeys={savedPeriodKeys}
                onSelectYear={(year) => handleSelectPeriod(year, selectedMonth, selectedWeek)}
                onSelectMonth={(month) => handleSelectPeriod(selectedYear, month, selectedWeek)}
                onSelectWeek={(week) => handleSelectPeriod(selectedYear, selectedMonth, week)}
                onChange={handleWeeklyChange}
                onOpenSettingsTab={isOwner ? (tab) => handleSelectSettingsSubmenu(tab) : undefined}
                onOpenFormatEditor={isOwner ? () => setFormatEditorDoc('weekly') : undefined}
                onBack={handleGlobalBack}
              />
            )}

            {activeView === 'receipt' && (
              <ReceiptView
                receipt={currentReceipt}
                savedReceipts={receipts}
                settings={settings}
                isEditingExisting={isEditingExistingReceipt}
                readOnly={!canManageReceipts}
                canDelete={canDeleteRecords}
                onChange={(next) => {
                  setCurrentReceipt(next);
                  setReceiptDirty(true);
                }}
                onSave={handleSaveReceipt}
                onNew={() => {
                  setCurrentReceipt(createEmptyReceiptRecord(settings));
                  setReceiptDirty(false);
                  notify('Formulir Bukti Tanda Terima baru siap diisi.', 'info');
                }}
                onLoadReceipt={(rec) => {
                  setCurrentReceipt(rec);
                  setReceiptDirty(false);
                  notify(`Bukti ${rec.receiptNumber} dimuat.`, 'info');
                }}
                onDeleteReceipt={handleDeleteReceipt}
                onPrintPreview={(rec) => setPrintPayload({ type: 'receipt', receipt: rec })}
                onOpenFormatEditor={isOwner ? () => setFormatEditorDoc('receipt') : undefined}
                onExportReceiptsXlsx={() => {
                  const file = exportReceiptsToXlsx(receipts, settings);
                  notify(`Excel Bukti Tanda Terima diunduh: ${file}`, 'success');
                }}
                onBack={handleGlobalBack}
              />
            )}

            {activeView === 'open-data' && (
              <OpenDataView
                weeklyRecords={weeklyRecords}
                receipts={receipts}
                settings={settings}
                canInputWeekly={canInputWeekly}
                canManageReceipts={canManageReceipts}
                canDeleteRecords={canDeleteRecords}
                onOpenWeekly={(rec) => {
                  const inferred = inferPeriodFromRecord(rec);
                  if (inferred && inferred.year >= MIN_PERIOD_YEAR) {
                    setSelectedYear(inferred.year);
                    setSelectedMonth(inferred.month);
                    setSelectedWeek(inferred.week);
                  }
                  setCurrentWeekly(rec);
                  setWeeklyDirty(false);
                  navigateToView('home');
                  notify(`Catatan ${rec.sundayName || rec.docNumber} dibuka.`, 'info');
                }}
                onDuplicateWeekly={handleDuplicateWeekly}
                onDeleteWeekly={handleDeleteWeekly}
                onPrintWeekly={(rec) => setPrintPayload({ type: 'weekly', record: rec })}
                onExportWeeklyXlsx={(rec) => {
                  const file = exportWeeklyRecordToXlsx(rec, settings);
                  notify(`Excel berhasil diunduh: ${file}`, 'success');
                }}
                onNewWeekly={handleNewWeekly}
                onOpenReceipt={(rec) => {
                  setCurrentReceipt(rec);
                  setReceiptDirty(false);
                  navigateToView('receipt');
                  notify(`Bukti ${rec.receiptNumber} dibuka.`, 'info');
                }}
                onDeleteReceipt={handleDeleteReceipt}
                onPrintReceipt={(rec) => setPrintPayload({ type: 'receipt', receipt: rec })}
                onExportReceiptsXlsx={() => {
                  const file = exportReceiptsToXlsx(receipts, settings);
                  notify(`Excel Bukti Tanda Terima diunduh: ${file}`, 'success');
                }}
                onNewReceipt={() => {
                  setCurrentReceipt(createEmptyReceiptRecord(settings));
                  setReceiptDirty(false);
                  navigateToView('receipt');
                }}
                onBack={handleGlobalBack}
              />
            )}

            {activeView === 'reports' && (
              <ReportsView
                weeklyRecords={weeklyRecords}
                settings={settings}
                initialMode={reportsMode}
                canExport={canViewRecap}
                onExportRecapXlsx={(recs, label, signingDate) => {
                  if (!canViewRecap) {
                    notify('Akun Anda tidak memiliki izin untuk mengekspor rekap.', 'error');
                    return;
                  }
                  const file = exportRecapToXlsx(recs, label, settings, signingDate);
                  notify(`Excel Rekap berhasil diunduh: ${file}`, 'success');
                }}
                onPrintRecap={(recs, label, signingDate) =>
                  setPrintPayload({
                    type: 'recap',
                    records: recs,
                    periodLabel: label,
                    signingDate,
                  })
                }
                onBack={handleGlobalBack}
              />
            )}

            {activeView === 'settings' && canManageSettings && (
              <SettingsView
                activeTab={activeSettingsTab}
                showMenuList={settingsViewMode === 'list'}
                settings={settings}
                weeklyRecords={weeklyRecords}
                receipts={receipts}
                isOwner={isOwner}
                onSelectTab={(tab) => handleSelectSettingsSubmenu(tab)}
                onShowMenuList={() => setSettingsViewMode('list')}
                onBack={handleGlobalBack}
                onChange={(next) => {
                  setSettings(next);
                  setSettingsDirty(true);
                }}
                onSaveSettings={() => {
                  void saveSettingsToServer(settings, 'Memperbarui pengaturan utama aplikasi.').then(
                    (ok) => {
                      if (ok) {
                        setSettingsDirty(false);
                        notify('Seluruh pengaturan berhasil disimpan permanen.', 'success');
                      }
                    }
                  );
                }}
                onDownloadBackup={handleDownloadBackup}
                onImportBackup={handleImportBackup}
                onRequestFactoryReset={handleRequestFactoryReset}
                onNotify={notify}
                onOpenFormatEditor={(doc) => {
                  if (isOwner) setFormatEditorDoc(doc);
                }}
                onPreviewDocument={(doc) => {
                  if (doc === 'receipt') {
                    setPrintPayload({ type: 'receipt', receipt: currentReceipt });
                  } else {
                    setPrintPayload({ type: 'weekly', record: currentWeekly });
                  }
                }}
                activePeriodKey={activePeriodInfo.key}
                activePeriodLabel={activePeriodInfo.shortLabel}
              />
            )}

            {activeView === 'settings' && !canManageSettings && (
              <div className="space-y-4">
                <BackButton onClick={handleGlobalBack} />
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-center text-sm text-amber-900">
                  <p className="font-bold">Akses Pengaturan Dibatasi</p>
                  <p className="mt-1 text-xs">
                    Hanya Pemilik Aplikasi yang dapat mengelola pengaturan.
                  </p>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Clean Modern Bottom Workspace Action Bar (preserves all 5 essential actions) */}
        <footer className="no-print border-t border-slate-200 bg-white px-3 py-2.5 sm:px-5 lg:px-6 shadow-[0_-1px_4px_rgba(11,45,91,0.04)]">
          <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2">
            <p className="hidden xl:block text-[11px] font-medium text-slate-500">
              {settings.identity.churchName} {settings.identity.resortName} · Data tersimpan aman
            </p>
            <div className="flex w-full xl:w-auto flex-wrap items-center justify-end gap-2">
              <GlossyActionButton
                icon={<Folder className="h-4 w-4" />}
                label="Buka Data"
                onClick={() => navigateToView('open-data')}
                variant="secondary"
              />
              <GlossyActionButton
                icon={<Save className="h-4 w-4" />}
                label="Simpan"
                onClick={handlePrimarySave}
                variant="primary"
              />
              <GlossyActionButton
                icon={<Printer className="h-4 w-4" />}
                label="Cetak"
                onClick={handlePrimaryPrint}
                variant="secondary"
              />
              <GlossyActionButton
                icon={<FileSpreadsheet className="h-4 w-4" />}
                label="Export ke Excel"
                onClick={handlePrimaryExportXlsx}
                variant="gold"
              />
              <GlossyActionButton
                icon={<Power className="h-4 w-4" />}
                label="Keluar"
                onClick={handleExitClick}
                variant="danger"
              />
            </div>
          </div>
        </footer>
      </div>

      {/* Document Format & Paper Settings Modal (Owner only) */}
      {formatEditorDoc && isOwner && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0B2D5B]/75 backdrop-blur-[2px] p-3 sm:p-6">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border-2 border-[#C9A227] bg-white p-4 sm:p-5 shadow-2xl">
            <DocumentFormatEditor
              settings={settings}
              initialDoc={formatEditorDoc}
              activePeriodKey={activePeriodInfo.key}
              activePeriodLabel={activePeriodInfo.shortLabel}
              onChange={(next) => {
                setSettings(next);
                setSettingsDirty(true);
              }}
              onSave={() => {
                void saveSettingsToServer(
                  settings,
                  'Memperbarui pengaturan kertas, posisi, teks, dan format dokumen.'
                ).then((ok) => {
                  if (ok) {
                    setSettingsDirty(false);
                    notify(
                      'Pengaturan kertas & format dokumen berhasil disimpan permanen.',
                      'success'
                    );
                  }
                });
              }}
              onPreview={(doc) => {
                setFormatEditorDoc(null);
                if (doc === 'receipt') {
                  setPrintPayload({ type: 'receipt', receipt: currentReceipt });
                } else {
                  setPrintPayload({ type: 'weekly', record: currentWeekly });
                }
              }}
              onNotify={notify}
              onClose={() => setFormatEditorDoc(null)}
            />
          </div>
        </div>
      )}

      {/* Print Preview Modal */}
      <PrintPreviewModal
        payload={printPayload}
        settings={settings}
        onClose={() => setPrintPayload(null)}
        onOpenFormatEditor={
          isOwner
            ? (doc) => {
                setPrintPayload(null);
                setFormatEditorDoc(doc);
              }
            : undefined
        }
      />

      {/* In-App Confirmation Dialog */}
      {confirmState.open && (
        <ConfirmDialog
          open
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          secondaryLabel={confirmState.secondaryLabel}
          tone={confirmState.tone}
          onConfirm={confirmState.onConfirm}
          onSecondary={confirmState.onSecondary}
          onCancel={() => setConfirmState({ open: false })}
        />
      )}

      {/* Offline Indicator */}
      <OfflineIndicator />

      {/* Toast Notifications */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

function GlossyActionButton({
  icon,
  label,
  onClick,
  variant = 'secondary',
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'gold' | 'danger';
}) {
  const variantCls =
    variant === 'primary'
      ? 'border-[#0B2D5B] bg-[#0B2D5B] text-white hover:bg-[#164B8A]'
      : variant === 'gold'
      ? 'border-[#C9A227] bg-[#FBF5E1] text-[#0B2D5B] hover:bg-[#F5E7BA]'
      : variant === 'danger'
      ? 'border-red-200 bg-white text-red-700 hover:bg-red-50'
      : 'border-slate-300 bg-white text-[#0B2D5B] hover:bg-[#F0F5FC]';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${variantCls}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
