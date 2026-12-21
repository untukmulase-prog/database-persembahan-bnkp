import { useMemo, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Eye,
  FileText,
  Italic,
  RotateCcw,
  Save,
  Table2,
  Type,
  Underline,
  X,
} from 'lucide-react';
import type { ChurchSettings } from '../../types/church';
import {
  RECEIPT_ELEMENT_META,
  WEEKLY_ELEMENT_META,
  type ElementMeta,
  type PaperLayoutConfig,
  type PaperOrientation,
  type PaperPreset,
  type ReceiptCustomTextKey,
  type ReceiptDocumentFormat,
  type ReceiptElementKey,
  type TextAlignOption,
  type TextElementStyle,
  type VerticalAlignOption,
  type WeeklyDocumentFormat,
  type WeeklyElementKey,
} from '../../types/documentFormat';
import { resolveSignatories } from '../../utils/signatures';
import {
  DEFAULT_RECEIPT_FORMAT,
  DEFAULT_WEEKLY_FORMAT,
  FONT_FAMILY_OPTIONS,
  PAPER_PRESETS,
  cloneReceiptFormat,
  cloneWeeklyFormat,
  getEffectivePaperDimensionsMm,
  mergeDocumentFormatSettings,
  mergeReceiptFormat,
  mergeWeeklyFormat,
  resolveElementStyle,
  styleToCss,
} from '../../utils/documentFormat';
import {
  MIN_PERIOD_YEAR,
  PERIOD_MONTHS,
  PERIOD_WEEKS,
  makePeriodKey,
  normalizePeriodYear,
} from '../../utils/periods';

export type FormatDocTarget = 'weekly' | 'receipt';

interface DocumentFormatEditorProps {
  settings: ChurchSettings;
  initialDoc?: FormatDocTarget;
  activePeriodKey?: string;
  activePeriodLabel?: string;
  onChange: (next: ChurchSettings) => void;
  onSave?: () => void;
  onPreview?: (doc: FormatDocTarget) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onClose?: () => void;
  compactHeader?: boolean;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#164B8A] focus:outline-none focus:ring-2 focus:ring-[#164B8A]/15';
const labelCls = 'block text-[11px] font-semibold text-[#0B2D5B] mb-1';

export function DocumentFormatEditor({
  settings,
  initialDoc = 'weekly',
  activePeriodKey,
  activePeriodLabel,
  onChange,
  onSave,
  onPreview,
  onNotify,
  onClose,
  compactHeader = false,
}: DocumentFormatEditorProps) {
  const [docTarget, setDocTarget] = useState<FormatDocTarget>(initialDoc);
  const [subTab, setSubTab] = useState<'paper' | 'font' | 'table' | 'texts'>('paper');
  const [weeklyElKey, setWeeklyElKey] = useState<WeeklyElementKey>('all');
  const [receiptElKey, setReceiptElKey] = useState<ReceiptElementKey>('title');

  // Optional per-period override scope for Weekly Table
  const parsedInitial = useMemo(() => {
    if (activePeriodKey) {
      const [y, m, w] = activePeriodKey.split('-').map(Number);
      if (y >= MIN_PERIOD_YEAR && m >= 1 && m <= 12 && w >= 1 && w <= 5) {
        return { year: y, month: m, week: w };
      }
    }
    return { year: MIN_PERIOD_YEAR, month: 1, week: 1 };
  }, [activePeriodKey]);

  const [scopeMode, setScopeMode] = useState<'global' | 'period'>('global');
  const [scopeYear, setScopeYear] = useState<number>(parsedInitial.year);
  const [scopeMonth, setScopeMonth] = useState<number>(parsedInitial.month);
  const [scopeWeek, setScopeWeek] = useState<number>(parsedInitial.week);
  const [customFontInput, setCustomFontInput] = useState<string>('');

  const df = useMemo(
    () => mergeDocumentFormatSettings(settings.documentFormat, settings.print),
    [settings.documentFormat, settings.print]
  );

  const selectedOverrideKey = makePeriodKey(scopeYear, scopeMonth, scopeWeek);
  const hasOverrideForSelected = Boolean(df.weeklyPeriodOverrides?.[selectedOverrideKey]);

  const activeWeeklyFormat: WeeklyDocumentFormat =
    scopeMode === 'period' && df.weeklyPeriodOverrides?.[selectedOverrideKey]
      ? mergeWeeklyFormat(df.weeklyPeriodOverrides[selectedOverrideKey])
      : df.weekly;

  const activeReceiptFormat: ReceiptDocumentFormat = df.receipt;

  const activePaper: PaperLayoutConfig =
    docTarget === 'weekly' ? activeWeeklyFormat.paper : activeReceiptFormat.paper;

  const effectiveDims = getEffectivePaperDimensionsMm(activePaper);

  const commitWeeklyFormat = (nextWeekly: WeeklyDocumentFormat) => {
    const nextDf = {
      ...df,
      weekly: scopeMode === 'global' ? nextWeekly : df.weekly,
      weeklyPeriodOverrides:
        scopeMode === 'period'
          ? { ...(df.weeklyPeriodOverrides ?? {}), [selectedOverrideKey]: nextWeekly }
          : df.weeklyPeriodOverrides,
    };
    const nextPrint =
      scopeMode === 'global'
        ? {
            ...settings.print,
            paperSize:
              nextWeekly.paper.preset === 'F4'
                ? ('F4' as const)
                : nextWeekly.paper.preset === 'Letter'
                ? ('Letter' as const)
                : ('A4' as const),
            orientation: nextWeekly.paper.orientation,
            marginMm: nextWeekly.paper.marginLeftMm,
          }
        : settings.print;

    onChange({
      ...settings,
      print: nextPrint,
      documentFormat: nextDf,
    });
  };

  const commitReceiptFormat = (nextReceipt: ReceiptDocumentFormat) => {
    const nextDf = { ...df, receipt: nextReceipt };
    const nextReceiptTemplate = {
      ...settings.receiptTemplate,
      paperSize:
        nextReceipt.paper.preset === 'Half-Folio'
          ? ('Half-Folio' as const)
          : nextReceipt.paper.preset === 'A5'
          ? ('A5' as const)
          : ('A4' as const),
    };
    onChange({
      ...settings,
      receiptTemplate: nextReceiptTemplate,
      documentFormat: nextDf,
    });
  };

  const handlePaperPatch = (patch: Partial<PaperLayoutConfig>) => {
    const nextPaper: PaperLayoutConfig = { ...activePaper, ...patch };
    if (patch.preset && patch.preset !== 'Custom') {
      const presetInfo = PAPER_PRESETS[patch.preset];
      nextPaper.widthMm = presetInfo.widthMm;
      nextPaper.heightMm = presetInfo.heightMm;
    } else if (patch.widthMm !== undefined || patch.heightMm !== undefined) {
      nextPaper.preset = 'Custom';
    }
    if (docTarget === 'weekly') {
      commitWeeklyFormat({ ...activeWeeklyFormat, paper: nextPaper });
    } else {
      commitReceiptFormat({ ...activeReceiptFormat, paper: nextPaper });
    }
  };

  const currentElMetaList: ElementMeta<string>[] =
    docTarget === 'weekly'
      ? (WEEKLY_ELEMENT_META as ElementMeta<string>[])
      : (RECEIPT_ELEMENT_META as ElementMeta<string>[]);

  const currentElKey: string = docTarget === 'weekly' ? weeklyElKey : receiptElKey;
  const currentElMeta =
    currentElMetaList.find((m) => m.key === currentElKey) ?? currentElMetaList[0];

  const rawCurrentElStyle: TextElementStyle =
    docTarget === 'weekly'
      ? activeWeeklyFormat.elements[weeklyElKey] ?? {}
      : activeReceiptFormat.elements[receiptElKey] ?? {};

  const resolvedPreviewStyle: TextElementStyle =
    docTarget === 'weekly'
      ? resolveElementStyle(activeWeeklyFormat.elements.all, rawCurrentElStyle)
      : resolveElementStyle(activeReceiptFormat.elements.all, rawCurrentElStyle);

  const patchCurrentElement = (patch: Partial<TextElementStyle>) => {
    if (docTarget === 'weekly') {
      const prev = activeWeeklyFormat.elements[weeklyElKey] ?? {};
      const nextEl: TextElementStyle = { ...prev, ...patch };
      commitWeeklyFormat({
        ...activeWeeklyFormat,
        elements: { ...activeWeeklyFormat.elements, [weeklyElKey]: nextEl },
      });
    } else {
      const prev = activeReceiptFormat.elements[receiptElKey] ?? {};
      const nextEl: TextElementStyle = { ...prev, ...patch };
      commitReceiptFormat({
        ...activeReceiptFormat,
        elements: { ...activeReceiptFormat.elements, [receiptElKey]: nextEl },
      });
    }
  };

  const sigs = useMemo(() => resolveSignatories(settings), [settings]);
  const receiptCustomTexts = activeReceiptFormat.customTexts ?? {};

  const patchReceiptText = (key: ReceiptCustomTextKey, value: string) => {
    const nextTexts = { ...receiptCustomTexts };
    if (value === '') {
      delete nextTexts[key];
    } else {
      nextTexts[key] = value;
    }
    commitReceiptFormat({
      ...activeReceiptFormat,
      customTexts: nextTexts,
    });
  };

  const applyGlobalToAllReceiptElements = () => {
    const globalStyle = activeReceiptFormat.elements.all;
    if (!globalStyle) return;
    commitReceiptFormat({
      ...activeReceiptFormat,
      elements: {
        all: { ...globalStyle },
      },
    });
    onNotify(
      'Gaya Global telah diterapkan ke seluruh elemen Bukti Tanda Terima (pengaturan individual direset agar seragam).',
      'info'
    );
  };

  const resetCurrentElement = () => {
    if (docTarget === 'weekly') {
      const nextEls = { ...activeWeeklyFormat.elements };
      if (weeklyElKey === 'all') {
        nextEls.all = cloneWeeklyFormat(DEFAULT_WEEKLY_FORMAT).elements.all;
      } else {
        delete nextEls[weeklyElKey];
      }
      commitWeeklyFormat({ ...activeWeeklyFormat, elements: nextEls });
    } else {
      const nextEls = { ...activeReceiptFormat.elements };
      if (receiptElKey === 'all') {
        nextEls.all = cloneReceiptFormat(DEFAULT_RECEIPT_FORMAT).elements.all;
      } else {
        delete nextEls[receiptElKey];
      }
      commitReceiptFormat({ ...activeReceiptFormat, elements: nextEls });
    }
    onNotify(`Pengaturan "${currentElMeta.label}" dikembalikan ke standar.`, 'info');
  };

  const handleResetActiveDocument = () => {
    if (docTarget === 'weekly') {
      if (scopeMode === 'period') {
        const nextOverrides = { ...(df.weeklyPeriodOverrides ?? {}) };
        delete nextOverrides[selectedOverrideKey];
        onChange({
          ...settings,
          documentFormat: { ...df, weeklyPeriodOverrides: nextOverrides },
        });
        setScopeMode('global');
        onNotify('Pengaturan khusus periode ini dihapus (kembali ke default global).', 'info');
        return;
      }
      commitWeeklyFormat(cloneWeeklyFormat(DEFAULT_WEEKLY_FORMAT));
      onNotify('Format Kertas & Tabel Mingguan dikembalikan ke pengaturan awal.', 'info');
    } else {
      commitReceiptFormat(cloneReceiptFormat(DEFAULT_RECEIPT_FORMAT));
      onNotify('Format Kertas & Bukti Tanda Terima dikembalikan ke pengaturan awal.', 'info');
    }
  };

  const groupedElements = useMemo(() => {
    const map = new Map<string, ElementMeta<string>[]>();
    for (const item of currentElMetaList) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [currentElMetaList]);

  const weeklyColSum =
    (activeWeeklyFormat.table.columnWidths.date || 0) +
    (activeWeeklyFormat.table.columnWidths.no || 0) +
    (activeWeeklyFormat.table.columnWidths.name || 0) +
    (activeWeeklyFormat.table.columnWidths.amount || 0) +
    (activeWeeklyFormat.table.columnWidths.note || 0);

  const paperPreviewScale = 120 / Math.max(effectiveDims.widthMm, effectiveDims.heightMm);
  const previewW = Math.round(effectiveDims.widthMm * paperPreviewScale);
  const previewH = Math.round(effectiveDims.heightMm * paperPreviewScale);

  const overrideKeys = Object.keys(df.weeklyPeriodOverrides ?? {});

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      {!compactHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DEC26B] bg-[#0B2D5B] px-4 py-3 text-white">
          <div>
            <h4 className="text-xs sm:text-sm font-bold tracking-wide">
              PENGATURAN KERTAS &amp; FORMAT DOKUMEN
            </h4>
            <p className="text-[11px] text-blue-100">
              Diterapkan langsung pada tampilan dokumen, pratinjau cetak, dan hasil PDF.
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/25 bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer"
              aria-label="Tutup pengaturan format"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Document Type Switcher (Separate Persisted Settings) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B3D4F6] bg-[#EFF6FF] p-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setDocTarget('weekly')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              docTarget === 'weekly'
                ? 'bg-[#0B2D5B] text-white border border-[#C9A227]'
                : 'bg-white text-[#0B2D5B] border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>Format Tabel Mingguan (A–H)</span>
          </button>
          <button
            type="button"
            onClick={() => setDocTarget('receipt')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              docTarget === 'receipt'
                ? 'bg-[#0B2D5B] text-white border border-[#C9A227]'
                : 'bg-white text-[#0B2D5B] border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Format Bukti Tanda Terima</span>
          </button>
        </div>
        <span className="text-[10.5px] font-semibold text-[#164B8A] px-2">
          Disimpan terpisah untuk masing-masing dokumen
        </span>
      </div>

      {/* Optional Per-Period Scope Selector (Weekly only) */}
      {docTarget === 'weekly' && (
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#0B2D5B]">Berlaku Untuk:</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setScopeMode('global')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  scopeMode === 'global'
                    ? 'bg-[#164B8A] text-white'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Seluruh Periode (Default)
              </button>
              <button
                type="button"
                onClick={() => setScopeMode('period')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  scopeMode === 'period'
                    ? 'bg-[#C9A227] text-[#0B2D5B]'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Khusus Periode Tertentu
              </button>
            </div>
          </div>

          {scopeMode === 'period' && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-200">
              <input
                type="number"
                min={MIN_PERIOD_YEAR}
                value={scopeYear}
                onChange={(e) => setScopeYear(normalizePeriodYear(Number(e.target.value)))}
                className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-[#0B2D5B]"
              />
              <select
                value={scopeMonth}
                onChange={(e) => setScopeMonth(Number(e.target.value))}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-[#0B2D5B]"
              >
                {PERIOD_MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                value={scopeWeek}
                onChange={(e) => setScopeWeek(Number(e.target.value))}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-[#0B2D5B]"
              >
                {PERIOD_WEEKS.map((w) => (
                  <option key={w} value={w}>
                    Minggu {w}
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-slate-600">
                {hasOverrideForSelected
                  ? 'Menggunakan format khusus periode ini.'
                  : 'Belum ada khusus — mulai ubah untuk membuat khusus periode ini.'}
              </span>
            </div>
          )}

          {overrideKeys.length > 0 && scopeMode === 'global' && (
            <p className="text-[10.5px] text-slate-500">
              Catatan: terdapat {overrideKeys.length} periode dengan pengaturan khusus
              {activePeriodLabel ? ` (periode dibuka: ${activePeriodLabel})` : ''}.
            </p>
          )}
        </div>
      )}

      {/* Sub-Tabs: Kertas & Margin | Huruf & Elemen | Garis/Batas/Posisi | Teks & TTD (Bukti) */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {(
          [
            { id: 'paper', label: 'A. Kertas & Margin', icon: FileText },
            { id: 'font', label: 'B. Huruf, Gaya & Posisi Elemen', icon: Type },
            {
              id: 'table',
              label: docTarget === 'receipt' ? 'C. Batas, Bingkai & Posisi Dokumen' : 'C. Garis, Sel & Kolom',
              icon: Table2,
            },
            ...(docTarget === 'receipt'
              ? ([{ id: 'texts', label: 'D. Isi Teks & 3 Kolom TTD', icon: FileText }] as const)
              : []),
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                subTab === tab.id
                  ? 'bg-[#164B8A] text-white'
                  : 'bg-slate-100 text-[#0B2D5B] hover:bg-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB A: KERTAS & MARGIN */}
      {subTab === 'paper' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Ukuran Kertas</label>
                <select
                  value={activePaper.preset}
                  onChange={(e) => handlePaperPatch({ preset: e.target.value as PaperPreset })}
                  className={inputCls}
                >
                  <option value="A4">A4 (210 × 297 mm)</option>
                  <option value="F4">F4 / Folio (215 × 330 mm)</option>
                  <option value="Letter">Letter (216 × 279 mm)</option>
                  <option value="A5">A5 (148 × 210 mm)</option>
                  <option value="Half-Folio">Half-Folio (215 × 165 mm)</option>
                  <option value="Custom">Kustom (Manual mm)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Orientasi Kertas</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'portrait', label: 'Portrait (Tegak)' },
                      { id: 'landscape', label: 'Landscape (Mendatar)' },
                    ] as Array<{ id: PaperOrientation; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePaperPatch({ orientation: opt.id })}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                        activePaper.orientation === opt.id
                          ? 'border-[#0B2D5B] bg-[#0B2D5B] text-white'
                          : 'border-slate-300 bg-white text-[#0B2D5B] hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div>
                <label className={labelCls}>Lebar Kertas Manual (mm)</label>
                <input
                  type="number"
                  min={50}
                  max={600}
                  step={0.5}
                  value={activePaper.widthMm}
                  onChange={(e) => handlePaperPatch({ widthMm: Number(e.target.value) || 210 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tinggi Kertas Manual (mm)</label>
                <input
                  type="number"
                  min={50}
                  max={600}
                  step={0.5}
                  value={activePaper.heightMm}
                  onChange={(e) => handlePaperPatch({ heightMm: Number(e.target.value) || 297 })}
                  className={inputCls}
                />
              </div>
              <p className="col-span-2 text-[10.5px] text-slate-600">
                Dimensi cetak aktif ({activePaper.orientation === 'landscape' ? 'Landscape' : 'Portrait'}):{' '}
                <strong className="text-[#0B2D5B]">
                  {effectiveDims.widthMm} mm × {effectiveDims.heightMm} mm
                </strong>
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
              <p className="text-[11px] font-bold text-[#0B2D5B]">Pengaturan Margin (mm)</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className={labelCls}>Margin Atas</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    step={0.5}
                    value={activePaper.marginTopMm}
                    onChange={(e) =>
                      handlePaperPatch({ marginTopMm: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Margin Bawah</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    step={0.5}
                    value={activePaper.marginBottomMm}
                    onChange={(e) =>
                      handlePaperPatch({ marginBottomMm: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Margin Kiri</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    step={0.5}
                    value={activePaper.marginLeftMm}
                    onChange={(e) =>
                      handlePaperPatch({ marginLeftMm: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Margin Kanan</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    step={0.5}
                    value={activePaper.marginRightMm}
                    onChange={(e) =>
                      handlePaperPatch({ marginRightMm: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Visual Mini Paper Mockup */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-[#DCE8F6]/50 p-4">
            <p className="text-[11px] font-bold text-[#0B2D5B] mb-2">
              Ilustrasi Kertas &amp; Margin
            </p>
            <div
              className="relative bg-white border-2 border-[#0B2D5B] shadow-md transition-all"
              style={{ width: previewW, height: previewH }}
            >
              <div
                className="absolute border border-dashed border-[#C9A227] bg-[#FBF5E1]/40 flex items-center justify-center text-[9px] font-bold text-[#0B2D5B]/80 text-center p-1"
                style={{
                  top: `${Math.min(40, (activePaper.marginTopMm / effectiveDims.heightMm) * 100)}%`,
                  bottom: `${Math.min(40, (activePaper.marginBottomMm / effectiveDims.heightMm) * 100)}%`,
                  left: `${Math.min(40, (activePaper.marginLeftMm / effectiveDims.widthMm) * 100)}%`,
                  right: `${Math.min(40, (activePaper.marginRightMm / effectiveDims.widthMm) * 100)}%`,
                }}
              >
                Area Cetak
              </div>
            </div>
            <p className="mt-2 font-mono text-[10px] font-semibold text-slate-700">
              {effectiveDims.widthMm} × {effectiveDims.heightMm} mm ({activePaper.orientation})
            </p>
            <p className="font-mono text-[10px] text-slate-500">
              M: {activePaper.marginTopMm}/{activePaper.marginRightMm}/{activePaper.marginBottomMm}/{activePaper.marginLeftMm} mm
            </p>
          </div>
        </div>
      )}

      {/* TAB B: HURUF & ELEMEN KHUSUS */}
      {subTab === 'font' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end rounded-lg border border-[#DEC26B] bg-[#FBF5E1]/60 p-3">
            <div className="sm:col-span-8">
              <label className={labelCls}>Pilih Elemen yang Ingin Diatur Secara Khusus</label>
              <select
                value={currentElKey}
                onChange={(e) => {
                  if (docTarget === 'weekly') {
                    setWeeklyElKey(e.target.value as WeeklyElementKey);
                  } else {
                    setReceiptElKey(e.target.value as ReceiptElementKey);
                  }
                }}
                className={`${inputCls} font-semibold`}
              >
                {groupedElements.map(([groupName, items]) => (
                  <optgroup key={groupName} label={groupName}>
                    {items.map((item) => (
                      <option key={item.key} value={item.key}>
                        {item.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <p className="mt-1 text-[10.5px] text-slate-600">{currentElMeta.hint}</p>
            </div>
            <div className="sm:col-span-4 flex flex-wrap gap-1.5 sm:justify-end">
              {docTarget === 'receipt' && receiptElKey === 'all' && (
                <button
                  type="button"
                  onClick={applyGlobalToAllReceiptElements}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0B2D5B] px-3 py-1.5 text-[11px] font-bold text-[#FDE047] hover:bg-[#164B8A] cursor-pointer"
                >
                  Terapkan ke Semua Elemen
                </button>
              )}
              <button
                type="button"
                onClick={resetCurrentElement}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Elemen Ini
              </button>
            </div>
            <div className="sm:col-span-12 pt-1 border-t border-[#DEC26B]/60">
              {currentElKey === 'all' ? (
                <p className="text-[11px] font-bold text-amber-800">
                  Mode Global (Opsional): perubahan di sini hanya menjadi gaya dasar bagi elemen yang belum diatur khusus. Untuk mengubah satu elemen saja tanpa memengaruhi elemen lain, pilih nama elemen spesifik di atas.
                </p>
              ) : (
                <p className="text-[11px] font-bold text-emerald-800">
                  Mode Individual Aktif: perubahan di bawah ini HANYA mengubah &ldquo;{currentElMeta.label}&rdquo; dan tidak akan mengubah elemen lainnya.
                </p>
              )}
            </div>
          </div>

          {/* Inline quick text editor for the selected Receipt element */}
          {docTarget === 'receipt' && (
            (() => {
              const singleTextMap: Partial<
                Record<ReceiptElementKey, { key: ReceiptCustomTextKey; label: string; placeholder: string; multiline?: boolean }>
              > = {
                title: { key: 'title', label: 'Baris 1: Judul Utama', placeholder: 'BUKTI TANDA TERIMA' },
                subtitle1: { key: 'subtitle1', label: 'Baris 2: Subjudul 1', placeholder: 'PERSEMBAHAN KEBAKTIAN MINGGU' },
                subtitle2: { key: 'subtitle2', label: 'Baris 3: Subjudul 2', placeholder: 'JEMAAT BNKP DIMA MUZOI' },
                labelReceivedFrom: { key: 'labelReceivedFrom', label: 'Label "Sudah diterima dari"', placeholder: 'Sudah diterima dari' },
                amountLabel: { key: 'amountLabel', label: 'Label "Sejumlah uang"', placeholder: 'Sejumlah uang' },
                labelPurpose: { key: 'labelPurpose', label: 'Label "Untuk pembayaran"', placeholder: 'Untuk pembayaran' },
                terbilang: { key: 'terbilangLabel', label: 'Label "Terbilang :"', placeholder: 'Terbilang :' },
                terbilangParen: { key: 'terbilangParenText', label: 'Isi Keterangan dalam Tanda Kurung', placeholder: 'Kosongkan untuk garis titik-titik (........)' },
                placeDate: { key: 'placeText', label: 'Tempat (sebelum koma & tanggal)', placeholder: 'Dima Muzoi' },
                sig1Header: { key: 'sig1Header', label: 'Judul TTD Kolom 1 (Kiri)', placeholder: 'Mengetahui' },
                sig1Name: { key: 'sig1Name', label: 'Nama TTD Kolom 1 (Kiri)', placeholder: sigs.ketuaBpmj.name || 'KHRISTIAN LASE' },
                sig1Role: { key: 'sig1Role', label: 'Jabatan TTD Kolom 1 (Kiri)', placeholder: sigs.ketuaBpmj.roleLabel || 'Ketua BPMJ' },
                sig2Header: { key: 'sig2Header', label: 'Judul TTD Kolom 2 (Tengah)', placeholder: 'Yang Menerima' },
                sig2Name: { key: 'sig2Name', label: 'Nama TTD Kolom 2 (Tengah)', placeholder: sigs.bendahara.name || 'ADIELI ZALUKHU' },
                sig2Role: { key: 'sig2Role', label: 'Jabatan TTD Kolom 2 (Tengah)', placeholder: sigs.bendahara.roleLabel || 'Bendahara Jemaat' },
                sig3Header: { key: 'sig3Header', label: 'Judul TTD Kolom 3 (Kanan)', placeholder: 'Yang Menyetor' },
                sig3Name: { key: 'sig3Name', label: 'Nama TTD Kolom 3 (Kanan)', placeholder: sigs.sekretaris.name || 'ALIRAN BERKAT LASE' },
                sig3Role: { key: 'sig3Role', label: 'Jabatan TTD Kolom 3 (Kanan)', placeholder: 'Sekretaris BPMJ' },
                receiptNumber: { key: 'receiptNumberPrefix', label: 'Awalan Nomor Bukti (Opsional)', placeholder: 'No.' },
                footerNote: { key: 'footerNote', label: 'Catatan Kaki Tambahan (Opsional)', placeholder: 'Opsional — catatan tambahan di bawah tanda tangan' },
              };
              const mapped = singleTextMap[receiptElKey];
              if (!mapped) return null;
              return (
                <div className="rounded-lg border border-[#C9DFF8] bg-[#F5FAFF] p-3">
                  <label className={labelCls}>Isi Tulisan Khusus — {mapped.label}</label>
                  {mapped.multiline ? (
                    <textarea
                      rows={2}
                      value={receiptCustomTexts[mapped.key] ?? ''}
                      onChange={(e) => patchReceiptText(mapped.key, e.target.value)}
                      placeholder={mapped.placeholder}
                      className={inputCls}
                    />
                  ) : (
                    <input
                      type="text"
                      value={receiptCustomTexts[mapped.key] ?? ''}
                      onChange={(e) => patchReceiptText(mapped.key, e.target.value)}
                      placeholder={mapped.placeholder}
                      className={inputCls}
                    />
                  )}
                  <p className="mt-1 text-[10.5px] text-slate-500">
                    Kosongkan jika ingin tetap memakai standar dokumen sumber: &ldquo;{mapped.placeholder}&rdquo;
                  </p>
                </div>
              );
            })()
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {/* Font Family */}
            <div className="sm:col-span-2 lg:col-span-1">
              <label className={labelCls}>Jenis Huruf (Font)</label>
              <select
                value={
                  FONT_FAMILY_OPTIONS.some((o) => o.value === rawCurrentElStyle.fontFamily)
                    ? rawCurrentElStyle.fontFamily
                    : ''
                }
                onChange={(e) => {
                  if (e.target.value) patchCurrentElement({ fontFamily: e.target.value });
                }}
                className={inputCls}
              >
                <option value="">
                  {currentElKey === 'all' ? 'Pilih Font...' : '— Ikuti Dasar Dokumen —'}
                </option>
                {FONT_FAMILY_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
              <div className="mt-1 flex gap-1">
                <input
                  type="text"
                  value={customFontInput}
                  onChange={(e) => setCustomFontInput(e.target.value)}
                  placeholder="Atau ketik nama font bebas..."
                  className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = customFontInput.trim();
                    if (!trimmed) return;
                    patchCurrentElement({ fontFamily: trimmed });
                    setCustomFontInput('');
                  }}
                  className="rounded bg-[#0B2D5B] px-2 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                >
                  Pakai
                </button>
              </div>
            </div>

            {/* Font Size */}
            <div>
              <label className={labelCls}>Ukuran Huruf (px bebas)</label>
              <input
                type="number"
                min={6}
                max={72}
                step={0.5}
                value={rawCurrentElStyle.fontSizePx ?? ''}
                placeholder={String(resolvedPreviewStyle.fontSizePx ?? 12)}
                onChange={(e) => {
                  const val = e.target.value;
                  patchCurrentElement({
                    fontSizePx: val === '' ? undefined : Math.max(6, Math.min(72, Number(val))),
                  });
                }}
                className={inputCls}
              />
            </div>

            {/* Color */}
            <div>
              <label className={labelCls}>Warna Huruf (Bebas)</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(rawCurrentElStyle.color || '')
                      ? rawCurrentElStyle.color
                      : /^#[0-9a-fA-F]{6}$/.test(resolvedPreviewStyle.color || '')
                      ? resolvedPreviewStyle.color
                      : '#000000'
                  }
                  onChange={(e) => patchCurrentElement({ color: e.target.value })}
                  className="h-8 w-10 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={rawCurrentElStyle.color ?? ''}
                  placeholder={resolvedPreviewStyle.color ?? '#000000'}
                  onChange={(e) => patchCurrentElement({ color: e.target.value || undefined })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>

            {/* Style Toggles: Bold, Italic, Underline */}
            <div>
              <label className={labelCls}>Gaya Huruf</label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => patchCurrentElement({ bold: !resolvedPreviewStyle.bold })}
                  className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-bold cursor-pointer ${
                    rawCurrentElStyle.bold === true
                      ? 'border-[#0B2D5B] bg-[#0B2D5B] text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                  title="Tebal (Bold)"
                >
                  <Bold className="h-3.5 w-3.5" />
                  B
                </button>
                <button
                  type="button"
                  onClick={() => patchCurrentElement({ italic: !resolvedPreviewStyle.italic })}
                  className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-xs italic font-semibold cursor-pointer ${
                    rawCurrentElStyle.italic === true
                      ? 'border-[#0B2D5B] bg-[#0B2D5B] text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                  title="Miring (Italic)"
                >
                  <Italic className="h-3.5 w-3.5" />
                  I
                </button>
                <button
                  type="button"
                  onClick={() => patchCurrentElement({ underline: !resolvedPreviewStyle.underline })}
                  className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-xs underline font-semibold cursor-pointer ${
                    rawCurrentElStyle.underline === true
                      ? 'border-[#0B2D5B] bg-[#0B2D5B] text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                  title="Garis Bawah (Underline)"
                >
                  <Underline className="h-3.5 w-3.5" />
                  U
                </button>
              </div>
            </div>

            {/* Alignment */}
            <div>
              <label className={labelCls}>Perataan Tulisan</label>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'left', icon: AlignLeft, title: 'Rata Kiri' },
                    { id: 'center', icon: AlignCenter, title: 'Rata Tengah' },
                    { id: 'right', icon: AlignRight, title: 'Rata Kanan' },
                    { id: 'justify', icon: AlignJustify, title: 'Rata Kiri-Kanan' },
                  ] as Array<{ id: TextAlignOption; icon: typeof AlignLeft; title: string }>
                ).map((a) => {
                  const Icon = a.icon;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      title={a.title}
                      onClick={() => patchCurrentElement({ textAlign: a.id })}
                      className={`inline-flex items-center justify-center rounded-lg border py-1.5 cursor-pointer ${
                        rawCurrentElStyle.textAlign === a.id
                          ? 'border-[#0B2D5B] bg-[#0B2D5B] text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background color of cell/element */}
            <div>
              <label className={labelCls}>Warna Latar Elemen / Sel</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(rawCurrentElStyle.backgroundColor || '')
                      ? rawCurrentElStyle.backgroundColor
                      : '#FFFFFF'
                  }
                  onChange={(e) => patchCurrentElement({ backgroundColor: e.target.value })}
                  className="h-8 w-10 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={rawCurrentElStyle.backgroundColor ?? ''}
                  placeholder="Default"
                  onChange={(e) =>
                    patchCurrentElement({ backgroundColor: e.target.value || undefined })
                  }
                  className={`${inputCls} font-mono`}
                />
                {rawCurrentElStyle.backgroundColor && (
                  <button
                    type="button"
                    onClick={() => patchCurrentElement({ backgroundColor: undefined })}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>

            {/* Line height */}
            <div>
              <label className={labelCls}>Jarak Antarbaris (line-height)</label>
              <input
                type="number"
                min={0.8}
                max={3.5}
                step={0.05}
                value={rawCurrentElStyle.lineHeight ?? ''}
                placeholder={String(resolvedPreviewStyle.lineHeight ?? 1.25)}
                onChange={(e) => {
                  const val = e.target.value;
                  patchCurrentElement({
                    lineHeight: val === '' ? undefined : Math.max(0.8, Math.min(3.5, Number(val))),
                  });
                }}
                className={inputCls}
              />
            </div>

            {/* Letter spacing */}
            <div>
              <label className={labelCls}>Jarak Antarhuruf (px)</label>
              <input
                type="number"
                min={-2}
                max={12}
                step={0.1}
                value={rawCurrentElStyle.letterSpacingPx ?? ''}
                placeholder={String(resolvedPreviewStyle.letterSpacingPx ?? 0)}
                onChange={(e) => {
                  const val = e.target.value;
                  patchCurrentElement({
                    letterSpacingPx:
                      val === '' ? undefined : Math.max(-2, Math.min(12, Number(val))),
                  });
                }}
                className={inputCls}
              />
            </div>
          </div>

          {/* Individual Position & Spacing Controls */}
          <div className="rounded-lg border border-[#C9DFF8] bg-[#F8FBFF] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-[#0B2D5B]">
                Posisi &amp; Jarak Khusus Elemen Ini (Horizontal / Vertikal / Atas / Bawah)
              </p>
              <button
                type="button"
                onClick={() =>
                  patchCurrentElement({
                    offsetX: undefined,
                    offsetY: undefined,
                    marginTopPx: undefined,
                    marginBottomPx: undefined,
                  })
                }
                className="text-[10.5px] font-semibold text-[#164B8A] hover:underline cursor-pointer"
              >
                Reset Posisi Elemen
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className={labelCls}>Geser Kiri / Kanan (X px)</label>
                <input
                  type="number"
                  min={-300}
                  max={300}
                  step={1}
                  value={rawCurrentElStyle.offsetX ?? 0}
                  onChange={(e) =>
                    patchCurrentElement({
                      offsetX: Math.max(-300, Math.min(300, Number(e.target.value) || 0)),
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Geser Atas / Bawah (Y px)</label>
                <input
                  type="number"
                  min={-200}
                  max={200}
                  step={1}
                  value={rawCurrentElStyle.offsetY ?? 0}
                  onChange={(e) =>
                    patchCurrentElement({
                      offsetY: Math.max(-200, Math.min(200, Number(e.target.value) || 0)),
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Jarak Atas (px)</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  step={1}
                  value={rawCurrentElStyle.marginTopPx ?? ''}
                  placeholder="Default"
                  onChange={(e) =>
                    patchCurrentElement({
                      marginTopPx:
                        e.target.value === ''
                          ? undefined
                          : Math.max(0, Math.min(120, Number(e.target.value) || 0)),
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Jarak Bawah (px)</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  step={1}
                  value={rawCurrentElStyle.marginBottomPx ?? ''}
                  placeholder="Default"
                  onChange={(e) =>
                    patchCurrentElement({
                      marginBottomPx:
                        e.target.value === ''
                          ? undefined
                          : Math.max(0, Math.min(120, Number(e.target.value) || 0)),
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Live Element Sample Preview */}
          <div className="rounded-lg border border-slate-300 bg-white p-3 overflow-hidden">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Contoh Langsung — {currentElMeta.label}
            </p>
            <div
              className="rounded border border-dashed border-slate-300 px-3 py-2"
              style={styleToCss(resolvedPreviewStyle)}
            >
              {currentElMeta.label} — BNKP Jemaat Dima Muzoi Resort 34 · Rp 1.250.000
            </div>
          </div>
        </div>
      )}

      {/* TAB C: GARIS, SEL & KOLOM */}
      {subTab === 'table' && docTarget === 'weekly' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <div>
              <label className={labelCls}>Warna Garis Tabel</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={activeWeeklyFormat.table.borderColor}
                  onChange={(e) =>
                    commitWeeklyFormat({
                      ...activeWeeklyFormat,
                      table: { ...activeWeeklyFormat.table, borderColor: e.target.value },
                    })
                  }
                  className="h-8 w-10 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={activeWeeklyFormat.table.borderColor}
                  onChange={(e) =>
                    commitWeeklyFormat({
                      ...activeWeeklyFormat,
                      table: { ...activeWeeklyFormat.table, borderColor: e.target.value },
                    })
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Ketebalan Garis (px)</label>
              <input
                type="number"
                min={0}
                max={6}
                step={0.5}
                value={activeWeeklyFormat.table.borderWidthPx}
                onChange={(e) =>
                  commitWeeklyFormat({
                    ...activeWeeklyFormat,
                    table: {
                      ...activeWeeklyFormat.table,
                      borderWidthPx: Math.max(0, Math.min(6, Number(e.target.value) || 0)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tinggi Minimum Baris (px)</label>
              <input
                type="number"
                min={14}
                max={80}
                step={1}
                value={activeWeeklyFormat.table.rowHeightPx}
                onChange={(e) =>
                  commitWeeklyFormat({
                    ...activeWeeklyFormat,
                    table: {
                      ...activeWeeklyFormat.table,
                      rowHeightPx: Math.max(14, Math.min(80, Number(e.target.value) || 22)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Posisi Vertikal Teks</label>
              <select
                value={activeWeeklyFormat.table.verticalAlign}
                onChange={(e) =>
                  commitWeeklyFormat({
                    ...activeWeeklyFormat,
                    table: {
                      ...activeWeeklyFormat.table,
                      verticalAlign: e.target.value as VerticalAlignOption,
                    },
                  })
                }
                className={inputCls}
              >
                <option value="top">Atas</option>
                <option value="middle">Tengah</option>
                <option value="bottom">Bawah</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Padding Kiri-Kanan Sel (px)</label>
              <input
                type="number"
                min={0}
                max={24}
                value={activeWeeklyFormat.table.cellPaddingX}
                onChange={(e) =>
                  commitWeeklyFormat({
                    ...activeWeeklyFormat,
                    table: {
                      ...activeWeeklyFormat.table,
                      cellPaddingX: Math.max(0, Math.min(24, Number(e.target.value) || 0)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Padding Atas-Bawah Sel (px)</label>
              <input
                type="number"
                min={0}
                max={24}
                value={activeWeeklyFormat.table.cellPaddingY}
                onChange={(e) =>
                  commitWeeklyFormat({
                    ...activeWeeklyFormat,
                    table: {
                      ...activeWeeklyFormat.table,
                      cellPaddingY: Math.max(0, Math.min(24, Number(e.target.value) || 0)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          {/* Background colors */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-bold text-[#0B2D5B] mb-2">Warna Latar Sel / Baris</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  { key: 'headerBgColor', label: 'Header & Judul Bagian' },
                  { key: 'subtotalBgColor', label: 'Baris Jumlah Bagian' },
                  { key: 'totalBgColor', label: 'Baris Jumlah Total' },
                  { key: 'rowBgColor', label: 'Baris Isi Normal' },
                ] as const
              ).map((c) => (
                <div key={c.key}>
                  <label className={labelCls}>{c.label}</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={activeWeeklyFormat.table[c.key]}
                      onChange={(e) =>
                        commitWeeklyFormat({
                          ...activeWeeklyFormat,
                          table: { ...activeWeeklyFormat.table, [c.key]: e.target.value },
                        })
                      }
                      className="h-8 w-10 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={activeWeeklyFormat.table[c.key]}
                      onChange={(e) =>
                        commitWeeklyFormat({
                          ...activeWeeklyFormat,
                          table: { ...activeWeeklyFormat.table, [c.key]: e.target.value },
                        })
                      }
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Column Widths */}
          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-[#0B2D5B]">
                Lebar Kolom Tabel (%) — Total:{' '}
                <span className={Math.round(weeklyColSum) === 100 ? 'text-emerald-700' : 'text-amber-700'}>
                  {weeklyColSum.toFixed(0)}%
                </span>
              </p>
              <button
                type="button"
                onClick={() =>
                  commitWeeklyFormat({
                    ...activeWeeklyFormat,
                    table: {
                      ...activeWeeklyFormat.table,
                      columnWidths: { ...DEFAULT_WEEKLY_FORMAT.table.columnWidths },
                    },
                  })
                }
                className="text-[11px] font-semibold text-[#164B8A] hover:underline cursor-pointer"
              >
                Reset Proporsi Asli (19/6/37/18/20)
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {(
                [
                  { key: 'date', label: 'Hari/Tanggal' },
                  { key: 'no', label: 'No' },
                  { key: 'name', label: 'Jenis Persembahan' },
                  { key: 'amount', label: 'Jumlah' },
                  { key: 'note', label: 'Keterangan' },
                ] as const
              ).map((col) => (
                <div key={col.key}>
                  <label className={labelCls}>{col.label} (%)</label>
                  <input
                    type="number"
                    min={3}
                    max={70}
                    step={1}
                    value={activeWeeklyFormat.table.columnWidths[col.key]}
                    onChange={(e) =>
                      commitWeeklyFormat({
                        ...activeWeeklyFormat,
                        table: {
                          ...activeWeeklyFormat.table,
                          columnWidths: {
                            ...activeWeeklyFormat.table.columnWidths,
                            [col.key]: Math.max(3, Math.min(70, Number(e.target.value) || 5)),
                          },
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'table' && docTarget === 'receipt' && (
        <div className="space-y-4">
          {/* Logo Gereja pada Kop Bukti Tanda Terima */}
          <div className="rounded-lg border border-[#DEC26B] bg-[#FFFBEB]/60 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold text-[#0B2D5B]">
                  Logo Gereja pada Kop Bukti Tanda Terima
                </p>
                <p className="text-[10.5px] text-slate-600">
                  Menggunakan file logo gereja yang sudah tersedia. Tampil proporsional tanpa terpotong pada pratinjau, cetak, dan PDF.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0B2D5B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeReceiptFormat.table.showReceiptLogo !== false}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: { ...activeReceiptFormat.table, showReceiptLogo: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[#0B2D5B]"
                />
                Tampilkan Logo
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className={labelCls}>Ukuran Logo (px)</label>
                <input
                  type="number"
                  min={24}
                  max={140}
                  step={2}
                  value={activeReceiptFormat.table.receiptLogoSizePx ?? 54}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        receiptLogoSizePx: Math.max(24, Math.min(140, Number(e.target.value) || 54)),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Posisi Logo</label>
                <select
                  value={activeReceiptFormat.table.receiptLogoPosition ?? 'left'}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        receiptLogoPosition: e.target.value as 'left' | 'center' | 'right',
                      },
                    })
                  }
                  className={inputCls}
                >
                  <option value="left">Kiri (Samping Judul)</option>
                  <option value="center">Tengah (Atas Judul)</option>
                  <option value="right">Kanan (Samping Judul)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Geser Logo X (px)</label>
                <input
                  type="number"
                  min={-200}
                  max={200}
                  step={2}
                  value={activeReceiptFormat.table.receiptLogoOffsetX ?? 0}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        receiptLogoOffsetX: Math.max(-200, Math.min(200, Number(e.target.value) || 0)),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Geser Logo Y (px)</label>
                <input
                  type="number"
                  min={-100}
                  max={100}
                  step={2}
                  value={activeReceiptFormat.table.receiptLogoOffsetY ?? 0}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        receiptLogoOffsetY: Math.max(-100, Math.min(100, Number(e.target.value) || 0)),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Garis Horizontal & Vertikal & Titik-Titik */}
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
            <p className="text-[11px] font-bold text-[#0B2D5B]">
              Garis Mendatar, Pembatas Vertikal &amp; Garis Titik-Titik
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <div>
                <label className={labelCls}>Warna Garis Mendatar</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={activeReceiptFormat.table.borderColor}
                    onChange={(e) =>
                      commitReceiptFormat({
                        ...activeReceiptFormat,
                        table: { ...activeReceiptFormat.table, borderColor: e.target.value },
                      })
                    }
                    className="h-8 w-10 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={activeReceiptFormat.table.borderColor}
                    onChange={(e) =>
                      commitReceiptFormat({
                        ...activeReceiptFormat,
                        table: { ...activeReceiptFormat.table, borderColor: e.target.value },
                      })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Tebal Garis Mendatar (px)</label>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.5}
                  value={activeReceiptFormat.table.borderWidthPx}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        borderWidthPx: Math.max(0, Math.min(5, Number(e.target.value) || 0)),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Gaya Garis Mendatar</label>
                <select
                  value={activeReceiptFormat.table.horizontalBorderStyle ?? 'solid'}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        horizontalBorderStyle: e.target.value as 'solid' | 'dashed' | 'dotted',
                      },
                    })
                  }
                  className={inputCls}
                >
                  <option value="solid">Lurus (Solid)</option>
                  <option value="dashed">Putus-putus (Dashed)</option>
                  <option value="dotted">Titik-titik (Dotted)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Gaya Garis Vertikal Tengah</label>
                <select
                  value={activeReceiptFormat.table.verticalDividerStyle ?? 'dotted'}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        verticalDividerStyle: e.target.value as 'dotted' | 'solid' | 'dashed' | 'none',
                      },
                    })
                  }
                  className={inputCls}
                >
                  <option value="dotted">Titik-titik (Asli)</option>
                  <option value="solid">Lurus (Solid)</option>
                  <option value="dashed">Putus-putus (Dashed)</option>
                  <option value="none">Tanpa Garis</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Warna Pembatas Vertikal</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={activeReceiptFormat.table.verticalDividerColor ?? '#666666'}
                    onChange={(e) =>
                      commitReceiptFormat({
                        ...activeReceiptFormat,
                        table: { ...activeReceiptFormat.table, verticalDividerColor: e.target.value },
                      })
                    }
                    className="h-8 w-10 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={activeReceiptFormat.table.verticalDividerColor ?? '#666666'}
                    onChange={(e) =>
                      commitReceiptFormat({
                        ...activeReceiptFormat,
                        table: { ...activeReceiptFormat.table, verticalDividerColor: e.target.value },
                      })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Tebal Pembatas Vertikal (px)</label>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.5}
                  value={activeReceiptFormat.table.verticalDividerWidthPx ?? 1}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        verticalDividerWidthPx: Math.max(0, Math.min(5, Number(e.target.value) || 0)),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Gaya Garis Isian Titik-titik</label>
                <select
                  value={activeReceiptFormat.table.dottedLineStyle ?? 'dotted'}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        dottedLineStyle: e.target.value as 'dotted' | 'dashed' | 'solid',
                      },
                    })
                  }
                  className={inputCls}
                >
                  <option value="dotted">Titik-titik (Dotted)</option>
                  <option value="dashed">Putus-putus (Dashed)</option>
                  <option value="solid">Lurus (Solid)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Warna &amp; Tebal Titik-titik</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={activeReceiptFormat.table.dottedLineColor ?? '#000000'}
                    onChange={(e) =>
                      commitReceiptFormat({
                        ...activeReceiptFormat,
                        table: { ...activeReceiptFormat.table, dottedLineColor: e.target.value },
                      })
                    }
                    className="h-8 w-9 shrink-0 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                  />
                  <input
                    type="number"
                    min={0.5}
                    max={4}
                    step={0.5}
                    value={activeReceiptFormat.table.dottedLineWidthPx ?? 1.5}
                    onChange={(e) =>
                      commitReceiptFormat({
                        ...activeReceiptFormat,
                        table: {
                          ...activeReceiptFormat.table,
                          dottedLineWidthPx: Math.max(0.5, Math.min(4, Number(e.target.value) || 1)),
                        },
                      })
                    }
                    className={inputCls}
                    title="Tebal garis isian titik-titik (px)"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Tinggi Baris, Padding, Lebar Kolom Label & Bingkai */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <div>
              <label className={labelCls}>Tinggi Baris Judul (px)</label>
              <input
                type="number"
                min={16}
                max={72}
                step={1}
                value={activeReceiptFormat.table.headerRowHeightPx ?? 26}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: {
                      ...activeReceiptFormat.table,
                      headerRowHeightPx: Math.max(16, Math.min(72, Number(e.target.value) || 26)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tinggi Baris Isi (px)</label>
              <input
                type="number"
                min={20}
                max={96}
                step={1}
                value={activeReceiptFormat.table.rowHeightPx ?? 40}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: {
                      ...activeReceiptFormat.table,
                      rowHeightPx: Math.max(20, Math.min(96, Number(e.target.value) || 40)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Lebar Kolom Label (%)</label>
              <input
                type="number"
                min={15}
                max={55}
                value={activeReceiptFormat.table.labelColWidthPercent}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: {
                      ...activeReceiptFormat.table,
                      labelColWidthPercent: Math.max(15, Math.min(55, Number(e.target.value) || 28)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Posisi Vertikal Teks</label>
              <select
                value={activeReceiptFormat.table.verticalAlign}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: {
                      ...activeReceiptFormat.table,
                      verticalAlign: e.target.value as VerticalAlignOption,
                    },
                  })
                }
                className={inputCls}
              >
                <option value="top">Atas</option>
                <option value="middle">Tengah</option>
                <option value="bottom">Bawah</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Padding Kiri-Kanan Sel (px)</label>
              <input
                type="number"
                min={0}
                max={28}
                value={activeReceiptFormat.table.cellPaddingX}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: {
                      ...activeReceiptFormat.table,
                      cellPaddingX: Math.max(0, Math.min(28, Number(e.target.value) || 0)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Padding Atas-Bawah Sel (px)</label>
              <input
                type="number"
                min={0}
                max={28}
                value={activeReceiptFormat.table.cellPaddingY}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: {
                      ...activeReceiptFormat.table,
                      cellPaddingY: Math.max(0, Math.min(28, Number(e.target.value) || 0)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Latar Baris "Sejumlah uang"</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={activeReceiptFormat.table.amountBoxBgColor}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: { ...activeReceiptFormat.table, amountBoxBgColor: e.target.value },
                    })
                  }
                  className="h-8 w-10 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={activeReceiptFormat.table.amountBoxBgColor}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: { ...activeReceiptFormat.table, amountBoxBgColor: e.target.value },
                    })
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Gaya Bingkai Luar</label>
              <select
                value={activeReceiptFormat.table.pageBorderStyle ?? 'solid'}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: {
                      ...activeReceiptFormat.table,
                      pageBorderStyle: e.target.value as 'solid' | 'double' | 'dashed',
                    },
                  })
                }
                className={inputCls}
              >
                <option value="solid">Garis Lurus (Solid)</option>
                <option value="double">Garis Ganda (Double)</option>
                <option value="dashed">Putus-putus (Dashed)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Warna Bingkai Luar</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={activeReceiptFormat.table.outerBorderColor}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: { ...activeReceiptFormat.table, outerBorderColor: e.target.value },
                    })
                  }
                  className="h-8 w-10 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={activeReceiptFormat.table.outerBorderColor}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: { ...activeReceiptFormat.table, outerBorderColor: e.target.value },
                    })
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Tebal Bingkai Luar (px)</label>
              <input
                type="number"
                min={0}
                max={8}
                step={0.5}
                value={activeReceiptFormat.table.outerBorderWidthPx}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: {
                      ...activeReceiptFormat.table,
                      outerBorderWidthPx: Math.max(0, Math.min(8, Number(e.target.value) || 0)),
                    },
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          {/* Toggle Visibility Controls */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2D5B] cursor-pointer">
              <input
                type="checkbox"
                checked={activeReceiptFormat.table.showHorizontalBorders !== false}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: { ...activeReceiptFormat.table, showHorizontalBorders: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#0B2D5B]"
              />
              Tampilkan Garis Mendatar
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2D5B] cursor-pointer">
              <input
                type="checkbox"
                checked={activeReceiptFormat.table.showSigDividers !== false}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: { ...activeReceiptFormat.table, showSigDividers: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#0B2D5B]"
              />
              Garis Pembatas 3 Kolom TTD
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2D5B] cursor-pointer">
              <input
                type="checkbox"
                checked={activeReceiptFormat.table.showTerbilangParenLine !== false}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: { ...activeReceiptFormat.table, showTerbilangParenLine: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#0B2D5B]"
              />
              Tampilkan Baris Keterangan (.....)
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2D5B] cursor-pointer">
              <input
                type="checkbox"
                checked={activeReceiptFormat.table.showPageBorder === true}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: {
                      ...activeReceiptFormat.table,
                      showPageBorder: e.target.checked,
                      outerBorderWidthPx:
                        e.target.checked && (activeReceiptFormat.table.outerBorderWidthPx ?? 0) === 0
                          ? 1.5
                          : activeReceiptFormat.table.outerBorderWidthPx,
                    },
                  })
                }
                className="h-4 w-4 accent-[#0B2D5B]"
              />
              Tampilkan Bingkai Luar Halaman
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2D5B] cursor-pointer">
              <input
                type="checkbox"
                checked={activeReceiptFormat.table.innerBorderVisible === true}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: { ...activeReceiptFormat.table, innerBorderVisible: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#0B2D5B]"
              />
              Tampilkan Bingkai Dalam Emas
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2D5B] cursor-pointer">
              <input
                type="checkbox"
                checked={activeReceiptFormat.table.showOptionalMetaFooter === true}
                onChange={(e) =>
                  commitReceiptFormat({
                    ...activeReceiptFormat,
                    table: { ...activeReceiptFormat.table, showOptionalMetaFooter: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#0B2D5B]"
              />
              Tampilkan No. Bukti &amp; Verifikasi
            </label>
          </div>

          {/* 3 Signatory Column Widths */}
          {(() => {
            const s1 = activeReceiptFormat.table.sig1ColWidthPercent ?? 33.3;
            const s2 = activeReceiptFormat.table.sig2ColWidthPercent ?? 33.3;
            const s3 = activeReceiptFormat.table.sig3ColWidthPercent ?? 33.4;
            const sigColSum = s1 + s2 + s3;
            return (
              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#0B2D5B]">
                    Lebar 3 Kolom Tanda Tangan (%) — Total:{' '}
                    <span className={Math.round(sigColSum) === 100 ? 'text-emerald-700' : 'text-amber-700'}>
                      {sigColSum.toFixed(1)}%
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      commitReceiptFormat({
                        ...activeReceiptFormat,
                        table: {
                          ...activeReceiptFormat.table,
                          sig1ColWidthPercent: 33.3,
                          sig2ColWidthPercent: 33.3,
                          sig3ColWidthPercent: 33.4,
                        },
                      })
                    }
                    className="text-[11px] font-semibold text-[#164B8A] hover:underline cursor-pointer"
                  >
                    Samakan Rata (33.3 / 33.3 / 33.4)
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className={labelCls}>Kolom 1 — Mengetahui (%)</label>
                    <input
                      type="number"
                      min={15}
                      max={60}
                      step={0.5}
                      value={s1}
                      onChange={(e) =>
                        commitReceiptFormat({
                          ...activeReceiptFormat,
                          table: {
                            ...activeReceiptFormat.table,
                            sig1ColWidthPercent: Math.max(15, Math.min(60, Number(e.target.value) || 33.3)),
                          },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Kolom 2 — Yang Menerima (%)</label>
                    <input
                      type="number"
                      min={15}
                      max={60}
                      step={0.5}
                      value={s2}
                      onChange={(e) =>
                        commitReceiptFormat({
                          ...activeReceiptFormat,
                          table: {
                            ...activeReceiptFormat.table,
                            sig2ColWidthPercent: Math.max(15, Math.min(60, Number(e.target.value) || 33.3)),
                          },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Kolom 3 — Yang Menyetor (%)</label>
                    <input
                      type="number"
                      min={15}
                      max={60}
                      step={0.5}
                      value={s3}
                      onChange={(e) =>
                        commitReceiptFormat({
                          ...activeReceiptFormat,
                          table: {
                            ...activeReceiptFormat.table,
                            sig3ColWidthPercent: Math.max(15, Math.min(60, Number(e.target.value) || 33.4)),
                          },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="rounded-lg border border-[#C9DFF8] bg-[#F5FAFF] p-3 space-y-2.5">
            <p className="text-[11px] font-bold text-[#0B2D5B]">
              Posisi Keseluruhan Dokumen &amp; Jarak Blok Tanda Tangan
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <label className={labelCls}>Geser Dokumen X (mm)</label>
                <input
                  type="number"
                  min={-50}
                  max={50}
                  step={0.5}
                  value={activeReceiptFormat.table.docOffsetXMm ?? 0}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: { ...activeReceiptFormat.table, docOffsetXMm: Number(e.target.value) || 0 },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Geser Dokumen Y (mm)</label>
                <input
                  type="number"
                  min={-50}
                  max={50}
                  step={0.5}
                  value={activeReceiptFormat.table.docOffsetYMm ?? 0}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: { ...activeReceiptFormat.table, docOffsetYMm: Number(e.target.value) || 0 },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Jarak Antar Bagian (px)</label>
                <input
                  type="number"
                  min={2}
                  max={48}
                  step={1}
                  value={activeReceiptFormat.table.sectionGapPx ?? 14}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        sectionGapPx: Math.max(2, Math.min(48, Number(e.target.value) || 14)),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Jarak Antar TTD (px)</label>
                <input
                  type="number"
                  min={0}
                  max={48}
                  step={1}
                  value={activeReceiptFormat.table.signatoryGapPx ?? 0}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        signatoryGapPx: Math.max(0, Math.min(48, Number(e.target.value) || 0)),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tinggi Ruang TTD (px)</label>
                <input
                  type="number"
                  min={24}
                  max={140}
                  step={2}
                  value={activeReceiptFormat.table.signatorySpaceHeightPx ?? 64}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        signatorySpaceHeightPx: Math.max(24, Math.min(140, Number(e.target.value) || 64)),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Geser Blok TTD Y (mm)</label>
                <input
                  type="number"
                  min={-30}
                  max={50}
                  step={0.5}
                  value={activeReceiptFormat.table.signatoryOffsetYMm ?? 0}
                  onChange={(e) =>
                    commitReceiptFormat({
                      ...activeReceiptFormat,
                      table: {
                        ...activeReceiptFormat.table,
                        signatoryOffsetYMm: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB D: ISI TEKS & 3 KOLOM TANDA TANGAN (RECEIPT ONLY) */}
      {subTab === 'texts' && docTarget === 'receipt' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[#DEC26B] bg-[#FBF5E1]/60 px-3.5 py-2.5 text-[11px] text-[#0B2D5B]">
            <strong>Pengaturan Teks Individual (Sesuai Format Sumber Asli):</strong> setiap kolom hanya mengubah bagian tersebut pada Bukti Tanda Terima tanpa mengubah elemen lain atau Tabel Mingguan A–H. Kosongkan jika ingin memakai teks bawaan.
          </div>

          <section className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
            <h5 className="text-xs font-bold text-[#0B2D5B]">Judul 3 Baris (Tengah)</h5>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelCls}>Baris 1: Judul Utama</label>
                <input
                  type="text"
                  value={receiptCustomTexts.title ?? ''}
                  onChange={(e) => patchReceiptText('title', e.target.value)}
                  placeholder="BUKTI TANDA TERIMA"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Baris 2: Subjudul 1</label>
                <input
                  type="text"
                  value={receiptCustomTexts.subtitle1 ?? ''}
                  onChange={(e) => patchReceiptText('subtitle1', e.target.value)}
                  placeholder="PERSEMBAHAN KEBAKTIAN MINGGU"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Baris 3: Subjudul 2</label>
                <input
                  type="text"
                  value={receiptCustomTexts.subtitle2 ?? ''}
                  onChange={(e) => patchReceiptText('subtitle2', e.target.value)}
                  placeholder="JEMAAT BNKP DIMA MUZOI"
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
            <h5 className="text-xs font-bold text-[#0B2D5B]">Label Isi 3 Baris, Terbilang &amp; Tempat/Tanggal/Tahun</h5>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={labelCls}>Label Baris 1</label>
                <input
                  type="text"
                  value={receiptCustomTexts.labelReceivedFrom ?? ''}
                  onChange={(e) => patchReceiptText('labelReceivedFrom', e.target.value)}
                  placeholder="Sudah diterima dari"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Label Baris 2</label>
                <input
                  type="text"
                  value={receiptCustomTexts.amountLabel ?? ''}
                  onChange={(e) => patchReceiptText('amountLabel', e.target.value)}
                  placeholder="Sejumlah uang"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Label Baris 3</label>
                <input
                  type="text"
                  value={receiptCustomTexts.labelPurpose ?? ''}
                  onChange={(e) => patchReceiptText('labelPurpose', e.target.value)}
                  placeholder="Untuk pembayaran"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Label Terbilang</label>
                <input
                  type="text"
                  value={receiptCustomTexts.terbilangLabel ?? ''}
                  onChange={(e) => patchReceiptText('terbilangLabel', e.target.value)}
                  placeholder="Terbilang :"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Teks Keterangan dalam Tanda Kurung (......)</label>
                <input
                  type="text"
                  value={receiptCustomTexts.terbilangParenText ?? ''}
                  onChange={(e) => patchReceiptText('terbilangParenText', e.target.value)}
                  placeholder="Kosongkan untuk menampilkan garis titik-titik (................)"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tempat (sebelum koma)</label>
                <input
                  type="text"
                  value={receiptCustomTexts.placeText ?? ''}
                  onChange={(e) => patchReceiptText('placeText', e.target.value)}
                  placeholder="Dima Muzoi"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tanggal &amp; Bulan Khusus (Opsional)</label>
                <input
                  type="text"
                  value={receiptCustomTexts.dateText ?? ''}
                  onChange={(e) => patchReceiptText('dateText', e.target.value)}
                  placeholder="Kosongkan = ikut tanggal bukti (spasi kosong = titik)"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tahun</label>
                <input
                  type="text"
                  value={receiptCustomTexts.yearText ?? ''}
                  onChange={(e) => patchReceiptText('yearText', e.target.value)}
                  placeholder="2027"
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-[#C9DFF8] bg-[#F5FAFF] p-3.5 space-y-3">
            <div>
              <h5 className="text-xs font-bold text-[#0B2D5B]">
                Penandatangan 3 Kolom Sejajar (Urutan Tetap Sesuai Sumber Asli)
              </h5>
              <p className="text-[11px] text-slate-600">
                Ubah judul, nama, dan jabatan setiap kolom secara terpisah. Untuk mengatur font, ukuran, warna, tebal/miring/garis bawah, atau posisi tiap kolom, pilih elemen kolom tersebut pada tab <strong>B. Huruf, Gaya &amp; Posisi Elemen</strong>.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {(
                [
                  {
                    title: 'Kolom 1 (Kiri)',
                    hKey: 'sig1Header',
                    nKey: 'sig1Name',
                    rKey: 'sig1Role',
                    hP: 'Mengetahui',
                    nP: sigs.ketuaBpmj.name || 'KHRISTIAN LASE',
                    rP: sigs.ketuaBpmj.roleLabel || 'Ketua BPMJ',
                  },
                  {
                    title: 'Kolom 2 (Tengah)',
                    hKey: 'sig2Header',
                    nKey: 'sig2Name',
                    rKey: 'sig2Role',
                    hP: 'Yang Menerima',
                    nP: sigs.bendahara.name || 'ADIELI ZALUKHU',
                    rP: sigs.bendahara.roleLabel || 'Bendahara Jemaat',
                  },
                  {
                    title: 'Kolom 3 (Kanan)',
                    hKey: 'sig3Header',
                    nKey: 'sig3Name',
                    rKey: 'sig3Role',
                    hP: 'Yang Menyetor',
                    nP: sigs.sekretaris.name || 'ALIRAN BERKAT LASE',
                    rP: 'Sekretaris BPMJ',
                  },
                ] as const
              ).map((col) => (
                <div key={col.title} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                  <p className="text-[11px] font-bold text-[#0A3D8F] border-b border-slate-200 pb-1">
                    {col.title}
                  </p>
                  <div>
                    <label className={labelCls}>Judul</label>
                    <input
                      type="text"
                      value={receiptCustomTexts[col.hKey] ?? ''}
                      onChange={(e) => patchReceiptText(col.hKey, e.target.value)}
                      placeholder={col.hP}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Nama Penandatangan</label>
                    <input
                      type="text"
                      value={receiptCustomTexts[col.nKey] ?? ''}
                      onChange={(e) => patchReceiptText(col.nKey, e.target.value)}
                      placeholder={col.nP}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Jabatan</label>
                    <input
                      type="text"
                      value={receiptCustomTexts[col.rKey] ?? ''}
                      onChange={(e) => patchReceiptText(col.rKey, e.target.value)}
                      placeholder={col.rP}
                      className={inputCls}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <details className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <summary className="text-xs font-bold text-[#0B2D5B] cursor-pointer">
              Tambahan Opsional (Nomor Bukti &amp; Catatan Kaki)
            </summary>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Awalan Nomor Bukti</label>
                <input
                  type="text"
                  value={receiptCustomTexts.receiptNumberPrefix ?? ''}
                  onChange={(e) => patchReceiptText('receiptNumberPrefix', e.target.value)}
                  placeholder="No."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Catatan Kaki Tambahan</label>
                <input
                  type="text"
                  value={receiptCustomTexts.footerNote ?? ''}
                  onChange={(e) => patchReceiptText('footerNote', e.target.value)}
                  placeholder="Opsional — catatan di bawah tanda tangan"
                  className={inputCls}
                />
              </div>
            </div>
          </details>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={handleResetActiveDocument}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>
            {docTarget === 'weekly' && scopeMode === 'period' && hasOverrideForSelected
              ? 'Hapus Khusus Periode Ini'
              : 'Kembalikan Pengaturan Awal'}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(docTarget)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#164B8A] bg-[#EFF6FF] px-3.5 py-2 text-xs font-bold text-[#0B2D5B] hover:bg-[#DCEEFF] cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Pratinjau &amp; Cetak / PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (onSave) {
                onSave();
              } else {
                onNotify('Pengaturan kertas & format dokumen berhasil disimpan.', 'success');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-[#0B2D5B] hover:bg-[#DEC26B] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
