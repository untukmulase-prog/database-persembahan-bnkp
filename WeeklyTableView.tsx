import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Search,
  Eye,
  EyeOff,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';
import type { ChurchSettings, OfferingSectionDefinition, WeeklyRecord } from '../types/church';
import {
  entryKey,
  formatCurrency,
  formatDateId,
  formatNumberPlain,
  getRecordGrandTotal,
  getSectionSubtotal,
  getSubGroupSubtotal,
  getWeekNumber,
  parseCurrencyInput,
  toTerbilang,
} from '../utils/format';
import { resolveSignatories } from '../utils/signatures';
import {
  getEffectivePaperDimensionsMm,
  getEffectiveWeeklyFormat,
  weeklyElCss,
} from '../utils/documentFormat';
import type { WeeklyDocumentFormat } from '../types/documentFormat';
import type { PeriodInfo } from '../utils/periods';
import { BackButton } from './BackButton';
import { Letterhead } from './Letterhead';
import { PeriodSelector2027 } from './PeriodSelector2027';

interface WeeklyTableViewProps {
  record: WeeklyRecord;
  settings: ChurchSettings;
  isEditingExisting: boolean;
  readOnly?: boolean;
  selectedYear: number;
  availableYears: number[];
  selectedMonth: number;
  selectedWeek: number;
  activePeriodInfo: PeriodInfo;
  savedPeriodKeys: Set<string>;
  onSelectYear: (year: number) => void;
  onSelectMonth: (month: number) => void;
  onSelectWeek: (week: number) => void;
  onChange: (updated: WeeklyRecord) => void;
  onOpenSettingsTab?: (tab: 'struktur-tabel' | 'ttd-mingguan' | 'pengaturan-lainnya') => void;
  onOpenFormatEditor?: () => void;
  onBack?: () => void;
}

/**
 * Mengelompokkan bagian A–H sesuai dokumen Word asli:
 * - Halaman 1: Kop Gereja + Bagian A (KAS GEREJA), B (KAS PANITIA PEMBANGUNAN), C (KOMISI DIAKONIA)
 * - Halaman 2: Bagian D–H + JUMALAH TOTAL A-B-C-D-E-F-G-H
 * - Halaman 3: Blok Tanda Tangan (tidak berubah)
 */
function groupSectionsByPage(sections: OfferingSectionDefinition[]): Array<{
  pageNumber: number;
  sections: OfferingSectionDefinition[];
}> {
  const active = sections.filter((s) => s.active);
  const p1 = active.filter((s) =>
    s.pageNumber ? s.pageNumber === 1 : s.id === 'A' || s.id === 'B' || s.id === 'C'
  );
  const p2 = active.filter((s) =>
    s.pageNumber ? s.pageNumber === 2 : !['A', 'B', 'C'].includes(s.id)
  );

  const pages: Array<{ pageNumber: number; sections: OfferingSectionDefinition[] }> = [];
  if (p1.length > 0) pages.push({ pageNumber: 1, sections: p1 });
  if (p2.length > 0) pages.push({ pageNumber: 2, sections: p2 });
  return pages;
}

export function WeeklyTableView({
  record,
  settings,
  isEditingExisting,
  readOnly = false,
  selectedYear,
  availableYears,
  selectedMonth,
  selectedWeek,
  activePeriodInfo,
  savedPeriodKeys,
  onSelectYear,
  onSelectMonth,
  onSelectWeek,
  onChange,
  onOpenSettingsTab,
  onOpenFormatEditor,
  onBack,
}: WeeklyTableViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [hideEmpty, setHideEmpty] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const activeSections = useMemo(
    () => settings.tableStructure.filter((s) => s.active),
    [settings.tableStructure]
  );

  const pagedSections = useMemo(
    () => groupSectionsByPage(settings.tableStructure),
    [settings.tableStructure]
  );

  const grandTotal = useMemo(
    () => getRecordGrandTotal(record, settings.tableStructure),
    [record, settings.tableStructure]
  );

  const sectionTotals = useMemo(() => {
    const map: Record<string, number> = {};
    activeSections.forEach((sec) => {
      map[sec.id] = getSectionSubtotal(record, sec);
    });
    return map;
  }, [activeSections, record]);

  const updateField = <K extends keyof WeeklyRecord>(field: K, value: WeeklyRecord[K]) => {
    onChange({
      ...record,
      [field]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDateChange = (newDate: string) => {
    onChange({
      ...record,
      date: newDate,
      weekNumber: record.periodWeek ?? (newDate ? getWeekNumber(newDate) : record.weekNumber),
      updatedAt: new Date().toISOString(),
    });
  };

  const updateEntryDate = (sectionId: string, itemId: string, date: string) => {
    const key = entryKey(sectionId, itemId);
    const existing = record.entries[key] ?? { date: record.date, amount: 0, note: '' };
    onChange({
      ...record,
      entries: {
        ...record.entries,
        [key]: { ...existing, date },
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateEntryAmount = (sectionId: string, itemId: string, raw: string) => {
    const key = entryKey(sectionId, itemId);
    const amount = parseCurrencyInput(raw);
    const existing = record.entries[key] ?? { date: record.date, amount: 0, note: '' };
    onChange({
      ...record,
      entries: {
        ...record.entries,
        [key]: { ...existing, amount },
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateEntryNote = (sectionId: string, itemId: string, note: string) => {
    const key = entryKey(sectionId, itemId);
    const existing = record.entries[key] ?? { date: record.date, amount: 0, note: '' };
    onChange({
      ...record,
      entries: {
        ...record.entries,
        [key]: { ...existing, note },
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleSection = (sectionId: string) => {
    setCollapsedSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const allCollapsed = activeSections.every((s) => collapsedSections[s.id]);
  const toggleAllSections = () => {
    const nextState: Record<string, boolean> = {};
    activeSections.forEach((s) => {
      nextState[s.id] = !allCollapsed;
    });
    setCollapsedSections(nextState);
  };

  const q = searchQuery.trim().toLowerCase();

  const sigs = useMemo(() => resolveSignatories(settings), [settings]);
  const wFmt = useMemo(
    () => getEffectiveWeeklyFormat(settings, record),
    [settings, record]
  );
  const paperDims = useMemo(
    () => getEffectivePaperDimensionsMm(wFmt.paper),
    [wFmt.paper]
  );
  const tbl = wFmt.table;
  const colTotal =
    (tbl.columnWidths.date || 0) +
    (tbl.columnWidths.no || 0) +
    (tbl.columnWidths.name || 0) +
    (tbl.columnWidths.amount || 0) +
    (tbl.columnWidths.note || 0) || 100;
  const colPct = (v: number) => `${((v / colTotal) * 100).toFixed(2)}%`;
  const cellBorderStyle = {
    border: `${tbl.borderWidthPx}px solid ${tbl.borderColor}`,
    paddingLeft: `${tbl.cellPaddingX}px`,
    paddingRight: `${tbl.cellPaddingX}px`,
    paddingTop: `${tbl.cellPaddingY}px`,
    paddingBottom: `${tbl.cellPaddingY}px`,
    verticalAlign: tbl.verticalAlign,
  } as const;
  const paperSheetStyle = {
    maxWidth: wFmt.paper.orientation === 'landscape' ? '1280px' : '1080px',
    paddingTop: `${Math.max(8, wFmt.paper.marginTopMm * 2.2)}px`,
    paddingBottom: `${Math.max(8, wFmt.paper.marginBottomMm * 2.2)}px`,
    paddingLeft: `${Math.max(10, wFmt.paper.marginLeftMm * 2.2)}px`,
    paddingRight: `${Math.max(10, wFmt.paper.marginRightMm * 2.2)}px`,
    ...weeklyElCss(wFmt, 'all'),
  } as const;

  return (
    <div className="space-y-4">
      {onBack && <BackButton onClick={onBack} />}

      {/* Pilihan Periode Lengkap mulai 2027 (tanpa batas tahun akhir) */}
      <PeriodSelector2027
        year={selectedYear}
        availableYears={availableYears}
        selectedMonth={selectedMonth}
        selectedWeek={selectedWeek}
        activePeriodInfo={activePeriodInfo}
        savedPeriodKeys={savedPeriodKeys}
        onSelectYear={onSelectYear}
        onSelectMonth={onSelectMonth}
        onSelectWeek={onSelectWeek}
      />

      {readOnly && (
        <div className="no-print rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
          Mode Hanya Lihat — akun Anda tidak memiliki izin untuk mengubah catatan mingguan.
        </div>
      )}

      {/* Compact Toolbar Above the Word Document Canvas */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari jenis persembahan / lingkungan..."
            className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] pl-8 pr-2.5 py-1.5 text-xs text-slate-800 focus:border-[#164B8A] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-[#F8FAFC] px-2 py-1 text-[11px] font-semibold text-[#0A2463]">
            <span>Tanggal:</span>
            <input
              type="date"
              value={record.date}
              disabled={readOnly}
              onChange={(e) => handleDateChange(e.target.value)}
              className="bg-transparent text-[11px] font-semibold text-[#0A2463] focus:outline-none disabled:opacity-70"
            />
          </label>
          <span className="font-mono font-bold text-[#0A2463] px-2 py-1 rounded border border-[#DEC26B] bg-[#FBF5E1] tabular-nums">
            Total: {formatCurrency(grandTotal, settings)}
          </span>
          <button
            type="button"
            onClick={() => setHideEmpty((v) => !v)}
            className={`flex items-center gap-1 rounded border px-2.5 py-1.5 font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              hideEmpty
                ? 'border-[#C9A227] bg-[#FBF5E1] text-[#0A2463]'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {hideEmpty ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {hideEmpty ? 'Semua Baris' : 'Hanya Terisi'}
          </button>
          <button
            type="button"
            onClick={toggleAllSections}
            className="flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            {allCollapsed ? <ChevronsUpDown className="h-3.5 w-3.5" /> : <ChevronsDownUp className="h-3.5 w-3.5" />}
            {allCollapsed ? 'Buka' : 'Lipat'}
          </button>
          {onOpenSettingsTab && (
            <button
              type="button"
              onClick={() => onOpenSettingsTab('struktur-tabel')}
              className="rounded border border-[#1D70D5] bg-[#E8F3FF] px-2.5 py-1.5 font-bold text-[#0A2463] hover:bg-[#D4E9FF] cursor-pointer whitespace-nowrap"
            >
              Edit Format Tabel
            </button>
          )}
          {onOpenFormatEditor && (
            <button
              type="button"
              onClick={onOpenFormatEditor}
              className="rounded border border-[#C9A227] bg-[#FBF5E1] px-2.5 py-1.5 font-bold text-[#0B2D5B] hover:bg-[#F5E7BA] cursor-pointer whitespace-nowrap"
              title={`Kertas aktif: ${paperDims.widthMm}×${paperDims.heightMm} mm (${wFmt.paper.orientation})`}
            >
              Kertas &amp; Format ({wFmt.paper.preset === 'Custom' ? `${paperDims.widthMm}×${paperDims.heightMm}` : wFmt.paper.preset})
            </button>
          )}
        </div>
      </div>

      {/* Word Document Paper Sheets — Pages 1 to 3 */}
      <div className="space-y-5 rounded-lg bg-[#D3E3F5]/70 p-2 sm:p-4 border border-[#A6C4E4]">
        {pagedSections.map((page, pageIdx) => {
          const isFirstPage = pageIdx === 0;
          const isLastPage = pageIdx === pagedSections.length - 1;

          // Filter check for search/hideEmpty
          const pageHasVisibleRow = page.sections.some((section) => {
            const visibleItems = section.items.filter((item) => {
              if (!item.active) return false;
              const entry = record.entries[entryKey(section.id, item.id)];
              if (hideEmpty && !(entry?.amount > 0)) return false;
              if (q) {
                const hay = `${section.code} ${section.title} ${item.code} ${item.label} ${entry?.note ?? ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            });
            return visibleItems.length > 0;
          });

          if ((q || hideEmpty) && !pageHasVisibleRow && !isFirstPage && !isLastPage) {
            return null;
          }

          return (
            <article
              key={page.pageNumber}
              className="mx-auto w-full bg-white border border-slate-400 shadow-[0_3px_14px_rgba(10,36,99,0.18)] text-black"
              style={paperSheetStyle}
            >
              {/* Small Word Page Indicator */}
              <div className="no-print mb-2 flex items-center justify-between text-[10.5px] font-sans text-slate-500 border-b border-dashed border-slate-300 pb-1">
                <span>
                  Halaman {page.pageNumber} dari {pagedSections.length + 1} — {activePeriodInfo.shortLabel} (Bagian{' '}
                  {page.sections.map((s) => s.code).join(', ')})
                </span>
                <span>
                  {isEditingExisting ? 'Data Tersimpan' : 'Catatan Baru'}
                </span>
              </div>

              {/* PAGE 1: Official BNKP Letterhead + Document Title */}
              {isFirstPage && (
                <>
                  <div className="font-sans">
                    <Letterhead
                      settings={settings}
                      compact
                      styleOverride={wFmt.elements.kop}
                    />
                  </div>

                  <div className="text-center mb-2">
                    <h2
                      className="text-xs sm:text-sm font-bold uppercase tracking-wide text-black"
                      style={weeklyElCss(wFmt, 'tableTitle')}
                    >
                      CATATAN PERSEMBAHAN KEBAKTIAN MINGGU/HARI BESAR GEREJAWI
                    </h2>
                    <p
                      className="text-[11px] sm:text-xs font-bold uppercase tracking-wide text-black"
                      style={weeklyElCss(wFmt, 'tableTitle')}
                    >
                      BUKTI PENERIMAAN PERSEMBAHAN KEBAKTIAN MINGGU
                    </p>
                  </div>
                </>
              )}

              {/* STRICT 5-COLUMN WORD TABLE — Solid Full Borders, Customizable Format */}
              <div className="overflow-x-auto">
                <table
                  className="w-full min-w-[740px] border-collapse leading-tight"
                  style={{
                    border: `${tbl.borderWidthPx}px solid ${tbl.borderColor}`,
                  }}
                >
                  <colgroup>
                    <col style={{ width: colPct(tbl.columnWidths.date) }} />
                    <col style={{ width: colPct(tbl.columnWidths.no) }} />
                    <col style={{ width: colPct(tbl.columnWidths.name) }} />
                    <col style={{ width: colPct(tbl.columnWidths.amount) }} />
                    <col style={{ width: colPct(tbl.columnWidths.note) }} />
                  </colgroup>
                  {isFirstPage && (
                    <thead>
                      <tr style={{ backgroundColor: tbl.headerBgColor }}>
                        {['Hari/Tanggal', 'No', 'Jenis persembahan', 'Jumlah', 'Keterangan'].map((h) => (
                          <th
                            key={h}
                            className="text-center font-bold"
                            style={{
                              ...cellBorderStyle,
                              backgroundColor: tbl.headerBgColor,
                              height: `${tbl.rowHeightPx}px`,
                              ...weeklyElCss(wFmt, 'columnHeaders', {
                                baseFallback: { textAlign: 'center', bold: true },
                              }),
                            }}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {page.sections.map((section, secIdx) => {
                      const isCollapsed = !!collapsedSections[section.id];
                      const prevSec = secIdx > 0 ? page.sections[secIdx - 1] : null;
                      const needsSpacerBeforeH =
                        !q && !hideEmpty && section.id === 'H' && prevSec?.id === 'G';
                      const visibleItems = section.items.filter((item) => {
                        if (!item.active) return false;
                        const entry = record.entries[entryKey(section.id, item.id)];
                        if (item.rowType === 'subHeader' || item.rowType === 'subTotal') {
                          if (!q && !hideEmpty) return true;
                          return section.items.some((other) => {
                            if (
                              !other.active ||
                              other.subGroupId !== item.subGroupId ||
                              other.rowType === 'subHeader' ||
                              other.rowType === 'subTotal'
                            ) {
                              return false;
                            }
                            const oEntry = record.entries[entryKey(section.id, other.id)];
                            if (hideEmpty && !(oEntry?.amount > 0)) return false;
                            if (q) {
                              const hay = `${section.code} ${section.title} ${other.code} ${other.label} ${oEntry?.note ?? ''}`.toLowerCase();
                              return hay.includes(q);
                            }
                            return true;
                          });
                        }
                        if (hideEmpty && !(entry?.amount > 0)) return false;
                        if (q) {
                          const haystack = `${section.code} ${section.title} ${item.code} ${item.label} ${entry?.note ?? ''}`.toLowerCase();
                          if (!haystack.includes(q)) return false;
                        }
                        return true;
                      });

                      if ((q || hideEmpty) && visibleItems.length === 0) return null;

                      const subtotal = sectionTotals[section.id] ?? 0;

                      return (
                        <WordSectionRows
                          key={section.id}
                          section={section}
                          visibleItems={visibleItems}
                          needsSpacerBefore={needsSpacerBeforeH}
                          isCollapsed={isCollapsed}
                          subtotal={subtotal}
                          record={record}
                          settings={settings}
                          wFmt={wFmt}
                          readOnly={readOnly}
                          onToggle={() => toggleSection(section.id)}
                          onDateChange={updateEntryDate}
                          onAmountChange={updateEntryAmount}
                          onNoteChange={updateEntryNote}
                        />
                      );
                    })}

                    {/* END OF PAGE 2: JUMALAH TOTAL A-B-C-D-E-F-G-H + TERBILANG */}
                    {isLastPage && (
                      <>
                        <tr style={{ backgroundColor: tbl.totalBgColor }}>
                          <td
                            colSpan={3}
                            className="font-bold uppercase tracking-wide"
                            style={{
                              ...cellBorderStyle,
                              borderTop: `${Math.max(2, tbl.borderWidthPx)}px solid ${tbl.borderColor}`,
                              height: `${tbl.rowHeightPx + 4}px`,
                              backgroundColor: tbl.totalBgColor,
                              ...weeklyElCss(wFmt, 'grandTotalLabel', {
                                baseFallback: { bold: true },
                              }),
                            }}
                          >
                            JUMALAH TOTAL A-B-C-D-E-F-G-H
                          </td>
                          <td
                            className="text-right font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap"
                            style={{
                              ...cellBorderStyle,
                              borderTop: `${Math.max(2, tbl.borderWidthPx)}px solid ${tbl.borderColor}`,
                              backgroundColor: tbl.totalBgColor,
                              ...weeklyElCss(wFmt, 'grandTotalAmount', {
                                baseFallback: { bold: true, textAlign: 'right' },
                              }),
                            }}
                          >
                            {formatCurrency(grandTotal, settings)}
                          </td>
                          <td
                            className="text-[10.5px] font-normal text-slate-700"
                            style={{
                              ...cellBorderStyle,
                              borderTop: `${Math.max(2, tbl.borderWidthPx)}px solid ${tbl.borderColor}`,
                              backgroundColor: tbl.totalBgColor,
                              ...weeklyElCss(wFmt, 'noteCell'),
                            }}
                          >
                            {record.date ? formatDateId(record.date, 'short-id', true) : ''}
                          </td>
                        </tr>
                        {settings.currency.showTerbilang && (
                          <tr style={{ backgroundColor: tbl.subtotalBgColor }}>
                            <td
                              className="font-bold text-black"
                              style={{
                                ...cellBorderStyle,
                                backgroundColor: tbl.subtotalBgColor,
                                ...weeklyElCss(wFmt, 'terbilang', {
                                  baseFallback: { bold: true },
                                }),
                              }}
                            >
                              Terbilang :
                            </td>
                            <td
                              colSpan={4}
                              className="font-bold italic text-[#0B2D5B]"
                              style={{
                                ...cellBorderStyle,
                                backgroundColor: tbl.subtotalBgColor,
                                ...weeklyElCss(wFmt, 'terbilang', {
                                  baseFallback: { bold: true, italic: true },
                                }),
                              }}
                            >
                              # {toTerbilang(grandTotal, settings.currency.terbilangSuffix)} #
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}

        {/* PAGE 3: Notes & Exact Fixed Signatures Block (Word Page 3) */}
        <article
          className="mx-auto w-full bg-white border border-slate-400 shadow-[0_3px_14px_rgba(10,36,99,0.18)] text-black"
          style={paperSheetStyle}
        >
          <div className="no-print mb-3 flex items-center justify-between text-[10.5px] font-sans text-slate-500 border-b border-dashed border-slate-300 pb-1">
            <span>
              Halaman {pagedSections.length + 1} dari {pagedSections.length + 1} — {activePeriodInfo.shortLabel} (Tanda Tangan)
            </span>
            <span>{isEditingExisting ? 'Data Tersimpan' : 'Catatan Baru'}</span>
          </div>

          <div className="space-y-4 font-sans">
            <div>
              <label className="block text-[11px] font-bold text-black mb-1">
                      Catatan / Berita Acara Tambahan:
                    </label>
                    <textarea
                      rows={2}
                      value={record.notes}
                      disabled={readOnly}
                      onChange={(e) => updateField('notes', e.target.value)}
                      placeholder="Tuliskan catatan khusus jika ada..."
                      className="w-full border border-black/40 bg-[#FFFEF8] px-2.5 py-1.5 text-xs text-black focus:border-[#0B2D5B] focus:outline-none disabled:opacity-75"
                    />
                  </div>

                  {settings.showSignaturesInPrint && (() => {
                    const stampPos = settings.media.stampPosition ?? 'center';
                    const stampSize = settings.media.stampSizePx ?? 64;
                    const renderStamp = (slot: 'left' | 'center' | 'right') =>
                      settings.showStampInPrint && settings.media.stampDataUrl && stampPos === slot ? (
                        <img
                          src={settings.media.stampDataUrl}
                          alt="Stempel Gereja"
                          style={{ width: stampSize, height: stampSize }}
                          className="pointer-events-none absolute -left-3 top-0 object-contain opacity-65"
                        />
                      ) : null;

                    return (
                      <div className="pt-2 space-y-6">
                        {onOpenSettingsTab && (
                          <div className="mb-1 flex justify-end no-print">
                            <button
                              type="button"
                              onClick={() => onOpenSettingsTab('ttd-mingguan')}
                              className="text-[10.5px] font-semibold text-[#164B8A] hover:underline cursor-pointer"
                            >
                              Edit Pejabat &amp; TTD
                            </button>
                          </div>
                        )}

                        {/* Baris Atas: Kiri | Tengah | Kanan (tata letak 3 kolom tetap) */}
                        <div className="grid grid-cols-3 gap-4 text-center text-[11.5px]">
                          {/* Kiri: Yang Menerima - ALIRAN BERKAT LASE - Sekertaris BPMJ */}
                          <div className="flex flex-col items-center">
                            <p style={weeklyElCss(wFmt, 'signatoryHeader')}>Yang Menerima,</p>
                            <div className="my-1.5 flex h-14 w-32 items-center justify-center relative">
                              {sigs.sekretaris.signatureDataUrl && (
                                <img
                                  src={sigs.sekretaris.signatureDataUrl}
                                  alt="TTD Sekertaris BPMJ"
                                  className="max-h-14 max-w-full object-contain"
                                />
                              )}
                              {renderStamp('left')}
                            </div>
                            <p
                              className="font-bold underline underline-offset-4"
                              style={weeklyElCss(wFmt, 'signatoryName', {
                                baseFallback: { bold: true, underline: true },
                              })}
                            >
                              {sigs.sekretaris.name}
                            </p>
                            <p className="mt-0.5" style={weeklyElCss(wFmt, 'signatoryRole')}>
                              {sigs.sekretaris.roleLabel}
                            </p>
                          </div>

                          {/* Tengah: Petugas Kolekto 1 - SNK.Julitina Harefa */}
                          <div className="flex flex-col items-center">
                            <p style={weeklyElCss(wFmt, 'signatoryHeader')}>Petugas Kolekto 1,</p>
                            <div className="my-1.5 flex h-14 w-32 items-center justify-center relative">
                              {sigs.kolektor1.signatureDataUrl && (
                                <img
                                  src={sigs.kolektor1.signatureDataUrl}
                                  alt="TTD Petugas Kolekto 1"
                                  className="max-h-14 max-w-full object-contain"
                                />
                              )}
                              {renderStamp('center')}
                            </div>
                            <p
                              className="font-bold underline underline-offset-4"
                              style={weeklyElCss(wFmt, 'signatoryName', {
                                baseFallback: { bold: true, underline: true },
                              })}
                            >
                              {sigs.kolektor1.name}
                            </p>
                          </div>

                          {/* Kanan: Petugas Kolekto 2 - SNK.Sadarmwati Zalukhu */}
                          <div className="flex flex-col items-center">
                            <p style={weeklyElCss(wFmt, 'signatoryHeader')}>Petugas Kolekto 2,</p>
                            <div className="my-1.5 flex h-14 w-32 items-center justify-center relative">
                              {sigs.kolektor2.signatureDataUrl && (
                                <img
                                  src={sigs.kolektor2.signatureDataUrl}
                                  alt="TTD Petugas Kolekto 2"
                                  className="max-h-14 max-w-full object-contain"
                                />
                              )}
                              {renderStamp('right')}
                            </div>
                            <p
                              className="font-bold underline underline-offset-4"
                              style={weeklyElCss(wFmt, 'signatoryName', {
                                baseFallback: { bold: true, underline: true },
                              })}
                            >
                              {sigs.kolektor2.name}
                            </p>
                          </div>
                        </div>

                        {/* Bagian Bawah Tengah: Dibenarkan Oleh - KHRISTIAN LASE - Ketua BPMJ */}
                        <div className="flex justify-center text-center text-[11.5px]">
                          <div className="flex flex-col items-center min-w-[200px]">
                            <p style={weeklyElCss(wFmt, 'signatoryHeader')}>Dibenarkan Oleh,</p>
                            <div className="my-1.5 flex h-14 w-32 items-center justify-center relative">
                              {sigs.ketuaBpmj.signatureDataUrl && (
                                <img
                                  src={sigs.ketuaBpmj.signatureDataUrl}
                                  alt="TTD Ketua BPMJ"
                                  className="max-h-14 max-w-full object-contain"
                                />
                              )}
                            </div>
                            <p
                              className="font-bold underline underline-offset-4"
                              style={weeklyElCss(wFmt, 'signatoryName', {
                                baseFallback: { bold: true, underline: true },
                              })}
                            >
                              {sigs.ketuaBpmj.name}
                            </p>
                            <p className="mt-0.5" style={weeklyElCss(wFmt, 'signatoryRole')}>
                              {sigs.ketuaBpmj.roleLabel}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
            </div>
          </article>
      </div>
    </div>
  );
}

interface WordSectionRowsProps {
  section: OfferingSectionDefinition;
  visibleItems: OfferingSectionDefinition['items'];
  needsSpacerBefore?: boolean;
  isCollapsed: boolean;
  subtotal: number;
  record: WeeklyRecord;
  settings: ChurchSettings;
  wFmt: WeeklyDocumentFormat;
  readOnly?: boolean;
  onToggle: () => void;
  onDateChange: (sectionId: string, itemId: string, date: string) => void;
  onAmountChange: (sectionId: string, itemId: string, raw: string) => void;
  onNoteChange: (sectionId: string, itemId: string, note: string) => void;
}

function WordSectionRows({
  section,
  visibleItems,
  needsSpacerBefore = false,
  isCollapsed,
  subtotal,
  record,
  settings,
  wFmt,
  readOnly = false,
  onToggle,
  onDateChange,
  onAmountChange,
  onNoteChange,
}: WordSectionRowsProps) {
  const currencyLabel = section.id === 'H' ? 'RP' : settings.currency.symbol;
  const subtotalText = section.subtotalLabel || 'Jumlah';
  const tbl = wFmt.table;
  const cellBorder = {
    border: `${tbl.borderWidthPx}px solid ${tbl.borderColor}`,
    paddingLeft: `${tbl.cellPaddingX}px`,
    paddingRight: `${tbl.cellPaddingX}px`,
    paddingTop: `${tbl.cellPaddingY}px`,
    paddingBottom: `${tbl.cellPaddingY}px`,
    verticalAlign: tbl.verticalAlign,
  } as const;
  const secKey = (`section${section.id.toUpperCase()}`) as
    | 'sectionA'
    | 'sectionB'
    | 'sectionC'
    | 'sectionD'
    | 'sectionE'
    | 'sectionF'
    | 'sectionG'
    | 'sectionH';
  const secHeaderBg = wFmt.elements[secKey]?.backgroundColor || tbl.headerBgColor;
  const secHeaderCss = weeklyElCss(wFmt, secKey, {
    baseFallback: { bold: true },
  });

  return (
    <>
      {needsSpacerBefore && (
        <tr className="bg-white" style={{ height: `${Math.max(12, tbl.rowHeightPx * 0.7)}px` }} aria-hidden="true">
          <td style={cellBorder} />
          <td style={cellBorder} />
          <td style={cellBorder} />
          <td style={cellBorder} />
          <td style={cellBorder} />
        </tr>
      )}

      {/* Section Header Row */}
      <tr
        onClick={onToggle}
        className="cursor-pointer transition-colors"
        style={{ backgroundColor: secHeaderBg, height: `${tbl.rowHeightPx}px` }}
      >
        <td
          colSpan={3}
          className="font-bold text-[#0B2D5B]"
          style={{ ...cellBorder, backgroundColor: secHeaderBg, ...secHeaderCss }}
        >
          <span className="inline-flex items-center gap-1">
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 no-print" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 no-print" />
            )}
            <span>
              {section.code}. {section.title}
            </span>
          </span>
        </td>
        <td
          className="text-right font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap"
          style={{ ...cellBorder, backgroundColor: secHeaderBg, ...secHeaderCss }}
        >
          {isCollapsed ? `${currencyLabel} ${formatNumberPlain(subtotal, settings.currency.thousandSeparator)}` : ''}
        </td>
        <td style={{ ...cellBorder, backgroundColor: secHeaderBg }} />
      </tr>

      {/* Line Item Rows — Verbatim Word Table Order */}
      {!isCollapsed &&
        visibleItems.map((item) => {
          if (item.rowType === 'subHeader') {
            return (
              <tr key={item.id} style={{ backgroundColor: tbl.rowBgColor, height: `${tbl.rowHeightPx}px` }}>
                <td style={cellBorder} />
                <td
                  className="text-center font-mono"
                  style={{
                    ...cellBorder,
                    ...weeklyElCss(wFmt, 'itemNo', {
                      sectionId: section.id,
                      baseFallback: { textAlign: 'center' },
                    }),
                  }}
                >
                  {item.code}
                </td>
                <td
                  style={{
                    ...cellBorder,
                    ...weeklyElCss(wFmt, 'subHeader', {
                      sectionId: section.id,
                      baseFallback: { bold: section.id === 'H' },
                    }),
                  }}
                >
                  {item.label}
                </td>
                <td style={cellBorder} />
                <td style={cellBorder} />
              </tr>
            );
          }

          if (item.rowType === 'subTotal') {
            const subGroupVal = item.subGroupId
              ? getSubGroupSubtotal(record, section, item.subGroupId)
              : 0;
            return (
              <tr key={item.id} style={{ backgroundColor: tbl.subtotalBgColor, height: `${tbl.rowHeightPx}px` }}>
                <td style={cellBorder} />
                <td style={cellBorder} />
                <td
                  style={{
                    ...cellBorder,
                    backgroundColor: tbl.subtotalBgColor,
                    ...weeklyElCss(wFmt, 'subtotalRow', {
                      sectionId: section.id,
                      baseFallback: { bold: true, italic: true },
                    }),
                  }}
                >
                  {item.label}
                </td>
                <td
                  className="font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap"
                  style={{
                    ...cellBorder,
                    backgroundColor: tbl.subtotalBgColor,
                    ...weeklyElCss(wFmt, 'subtotalRow', {
                      sectionId: section.id,
                      baseFallback: { bold: true },
                    }),
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span>{currencyLabel}</span>
                    <span>
                      {subGroupVal > 0
                        ? formatNumberPlain(subGroupVal, settings.currency.thousandSeparator)
                        : ''}
                    </span>
                  </div>
                </td>
                <td style={{ ...cellBorder, backgroundColor: tbl.subtotalBgColor }} />
              </tr>
            );
          }

          const key = entryKey(section.id, item.id);
          const entry = record.entries[key] ?? { date: record.date, amount: 0, note: '' };
          const rowDate = entry.date ?? record.date ?? '';
          const displayVal =
            entry.amount > 0
              ? formatNumberPlain(entry.amount, settings.currency.thousandSeparator)
              : '';
          const rowRpLabel = section.id === 'H' ? 'RP' : settings.currency.symbol;
          const showRpPrefix = item.showRp !== false || entry.amount > 0;
          const itemAria = item.label || `${section.title} baris ${item.code}`;
          const dateCss = weeklyElCss(wFmt, 'dateCell', { sectionId: section.id });
          const amountCss = weeklyElCss(wFmt, 'amountCell', {
            sectionId: section.id,
            baseFallback: { textAlign: 'right' },
          });
          const noteCss = weeklyElCss(wFmt, 'noteCell', { sectionId: section.id });

          return (
            <tr
              key={item.id}
              className="hover:bg-[#FFFDF2] transition-colors"
              style={{ backgroundColor: tbl.rowBgColor, height: `${tbl.rowHeightPx}px` }}
            >
              <td style={cellBorder}>
                <input
                  type="date"
                  value={rowDate}
                  disabled={readOnly}
                  onChange={(e) => onDateChange(section.id, item.id, e.target.value)}
                  style={dateCss}
                  className="w-full bg-transparent px-1 py-0.5 focus:bg-[#FBF5E1] focus:outline-none disabled:opacity-75"
                  title={rowDate ? formatDateId(rowDate, 'long-id', true) : 'Tanggal belum diisi'}
                />
              </td>
              <td
                className="text-center font-mono"
                style={{
                  ...cellBorder,
                  ...weeklyElCss(wFmt, 'itemNo', {
                    sectionId: section.id,
                    baseFallback: { textAlign: 'center' },
                  }),
                }}
              >
                {item.code}
              </td>
              <td
                style={{
                  ...cellBorder,
                  ...weeklyElCss(wFmt, 'itemName', { sectionId: section.id }),
                }}
              >
                {item.label}
              </td>
              <td style={cellBorder}>
                <div className="flex items-center gap-1">
                  {showRpPrefix && (
                    <span className="shrink-0 select-none" style={amountCss}>
                      {rowRpLabel}
                    </span>
                  )}
                  <input
                    type="text"
                    inputMode="numeric"
                    value={displayVal}
                    disabled={readOnly}
                    onChange={(e) => onAmountChange(section.id, item.id, e.target.value)}
                    placeholder=""
                    aria-label={`Jumlah ${itemAria}`}
                    style={amountCss}
                    className="w-full h-full bg-transparent py-0.5 font-mono font-semibold tabular-nums focus:bg-[#FBF5E1] focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#1D70D5] disabled:opacity-75"
                  />
                </div>
              </td>
              <td style={cellBorder}>
                <input
                  type="text"
                  value={entry.note}
                  disabled={readOnly}
                  onChange={(e) => onNoteChange(section.id, item.id, e.target.value)}
                  placeholder=""
                  aria-label={`Keterangan ${itemAria}`}
                  style={noteCss}
                  className="w-full h-full bg-transparent px-1 py-0.5 focus:bg-[#FBF5E1] focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#1D70D5] disabled:opacity-75"
                />
              </td>
            </tr>
          );
        })}

      {/* Subtotal Row (Jumlah / Total Jumlah Sektor 1-2-3-4-5) */}
      {!isCollapsed && (
        <tr style={{ backgroundColor: tbl.subtotalBgColor, height: `${tbl.rowHeightPx}px` }}>
          <td style={{ ...cellBorder, backgroundColor: tbl.subtotalBgColor }} />
          <td style={{ ...cellBorder, backgroundColor: tbl.subtotalBgColor }} />
          <td
            style={{
              ...cellBorder,
              backgroundColor: tbl.subtotalBgColor,
              ...weeklyElCss(wFmt, 'subtotalRow', {
                sectionId: section.id,
                baseFallback: { bold: true },
              }),
            }}
          >
            {subtotalText}
          </td>
          <td
            className="font-mono font-bold text-[#0B2D5B] tabular-nums whitespace-nowrap"
            style={{
              ...cellBorder,
              backgroundColor: tbl.subtotalBgColor,
              ...weeklyElCss(wFmt, 'subtotalRow', {
                sectionId: section.id,
                baseFallback: { bold: true },
              }),
            }}
          >
            <div className="flex items-center justify-between gap-1">
              <span>{currencyLabel}</span>
              <span>
                {subtotal > 0
                  ? formatNumberPlain(subtotal, settings.currency.thousandSeparator)
                  : ''}
              </span>
            </div>
          </td>
          <td style={{ ...cellBorder, backgroundColor: tbl.subtotalBgColor }} />
        </tr>
      )}
    </>
  );
}
