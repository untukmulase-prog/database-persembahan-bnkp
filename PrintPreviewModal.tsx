import { useEffect } from 'react';
import { ArrowLeft, Printer, SlidersHorizontal, X } from 'lucide-react';
import type { ChurchSettings, ReceiptRecord, WeeklyRecord } from '../types/church';
import {
  entryKey,
  formatCurrency,
  formatDateId,
  formatNumberPlain,
  getRecordGrandTotal,
  getSectionSubtotal,
  getSubGroupSubtotal,
  toTerbilang,
} from '../utils/format';
import { resolveSignatories } from '../utils/signatures';
import {
  applyDynamicPrintPageStyle,
  clearDynamicPrintPageStyle,
  getEffectivePaperDimensionsMm,
  getEffectiveReceiptFormat,
  getEffectiveWeeklyFormat,
  weeklyElCss,
} from '../utils/documentFormat';
import type { PaperLayoutConfig } from '../types/documentFormat';
import { Letterhead } from './Letterhead';
import { OfficialReceiptSheet } from './OfficialReceiptSheet';
import { RecapSignatureBlock } from './RecapSignatureBlock';

export type PrintPayload =
  | { type: 'weekly'; record: WeeklyRecord }
  | { type: 'receipt'; receipt: ReceiptRecord }
  | { type: 'recap'; records: WeeklyRecord[]; periodLabel: string; signingDate?: string };

interface PrintPreviewModalProps {
  payload: PrintPayload | null;
  settings: ChurchSettings;
  onClose: () => void;
  onOpenFormatEditor?: (doc: 'weekly' | 'receipt') => void;
}

export function PrintPreviewModal({
  payload,
  settings,
  onClose,
  onOpenFormatEditor,
}: PrintPreviewModalProps) {
  const activePaper: PaperLayoutConfig | null = payload
    ? payload.type === 'receipt'
      ? getEffectiveReceiptFormat(settings).paper
      : payload.type === 'weekly'
      ? getEffectiveWeeklyFormat(settings, payload.record).paper
      : getEffectiveWeeklyFormat(settings).paper
    : null;

  useEffect(() => {
    if (!activePaper) {
      clearDynamicPrintPageStyle();
      return;
    }
    applyDynamicPrintPageStyle(activePaper);
    return () => {
      clearDynamicPrintPageStyle();
    };
  }, [activePaper]);

  if (!payload || !activePaper) return null;

  const fontScale = (settings.print.fontScalePercent || 100) / 100;
  const dims = getEffectivePaperDimensionsMm(activePaper);
  const paperLabel =
    activePaper.preset === 'Custom'
      ? `Kustom (${dims.widthMm}×${dims.heightMm} mm)`
      : `${activePaper.preset} (${dims.widthMm}×${dims.heightMm} mm)`;

  const handlePrint = () => {
    applyDynamicPrintPageStyle(activePaper);
    window.print();
  };

  return (
    <div className="print-portal-root fixed inset-0 z-50 flex flex-col bg-[#0B2D5B]/80 backdrop-blur-[2px]">
      {/* Toolbar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#C9A227] bg-[#0B2D5B] px-5 py-3 text-white shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#1D70D5] bg-white px-3 py-1.5 text-xs font-bold text-[#0A2463] hover:bg-[#E6F2FF] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali</span>
          </button>
          <div className="min-w-0">
            <h3 className="text-sm font-bold tracking-wide truncate">
              PRATINJAU CETAK —{' '}
              {payload.type === 'weekly'
                ? 'CATATAN PERSEMBAHAN MINGGUAN (A–H)'
                : payload.type === 'receipt'
                ? 'BUKTI TANDA TERIMA PERSEMBAHAN'
                : `REKAP ${payload.periodLabel.toUpperCase()}`}
            </h3>
            <p className="text-[11px] text-blue-100">
              Kertas: {paperLabel}
              {' · '}Orientasi: {activePaper.orientation === 'landscape' ? 'Landscape' : 'Portrait'}
              {' · '}Margin (A/Ka/B/Ki): {activePaper.marginTopMm}/{activePaper.marginRightMm}/
              {activePaper.marginBottomMm}/{activePaper.marginLeftMm} mm
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenFormatEditor && payload.type !== 'recap' && (
            <button
              type="button"
              onClick={() => onOpenFormatEditor(payload.type === 'receipt' ? 'receipt' : 'weekly')}
              className="flex items-center gap-1.5 rounded-lg border border-[#DEC26B] bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Atur Kertas &amp; Format
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-[#0B2D5B] hover:bg-[#DEC26B] transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Cetak Sekarang / Simpan PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
            Tutup
          </button>
        </div>
      </div>

      {/* Scrollable Sheet Canvas */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 print:p-0 print:overflow-visible">
        <div
          className="print-sheet mx-auto bg-white shadow-2xl border border-slate-300 rounded-sm print:border-0 print:rounded-none"
          style={{
            width: `${dims.widthMm}mm`,
            minHeight: `${dims.heightMm}mm`,
            paddingTop: `${activePaper.marginTopMm}mm`,
            paddingRight: `${activePaper.marginRightMm}mm`,
            paddingBottom: `${activePaper.marginBottomMm}mm`,
            paddingLeft: `${activePaper.marginLeftMm}mm`,
            fontSize: `${fontScale * 12}px`,
            boxSizing: 'border-box',
          }}
        >
          {payload.type === 'weekly' && (
            <WeeklyPrintDocument record={payload.record} settings={settings} />
          )}

          {payload.type === 'receipt' && (
            <>
              <ReceiptPrintDocument
                receipt={payload.receipt}
                settings={settings}
                copyLabel={
                  settings.receiptTemplate.copiesMode === 'dual'
                    ? 'LEMBAR 1 — ASLI (Untuk Pemberi)'
                    : undefined
                }
              />
              {settings.receiptTemplate.copiesMode === 'dual' && (
                <div className="mt-8 pt-8 border-t-2 border-dashed border-slate-400">
                  <ReceiptPrintDocument
                    receipt={payload.receipt}
                    settings={settings}
                    copyLabel="LEMBAR 2 — ARSIP BENDAHARA JEMAAT"
                  />
                </div>
              )}
            </>
          )}

          {payload.type === 'recap' && (
            <RecapPrintDocument
              records={payload.records}
              periodLabel={payload.periodLabel}
              signingDate={payload.signingDate}
              settings={settings}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function WeeklyPrintDocument({
  record,
  settings,
}: {
  record: WeeklyRecord;
  settings: ChurchSettings;
}) {
  const activeSections = settings.tableStructure.filter((s) => s.active);
  const page1Sections = activeSections.filter((s) =>
    s.pageNumber ? s.pageNumber === 1 : s.id === 'A' || s.id === 'B' || s.id === 'C'
  );
  const page2Sections = activeSections.filter((s) =>
    s.pageNumber ? s.pageNumber === 2 : !['A', 'B', 'C'].includes(s.id)
  );
  const grandTotal = getRecordGrandTotal(record, settings.tableStructure);
  const wFmt = getEffectiveWeeklyFormat(settings, record);
  const tbl = wFmt.table;
  const colSum =
    (tbl.columnWidths.date || 0) +
    (tbl.columnWidths.no || 0) +
    (tbl.columnWidths.name || 0) +
    (tbl.columnWidths.amount || 0) +
    (tbl.columnWidths.note || 0) || 100;
  const colPct = (v: number) => `${((v / colSum) * 100).toFixed(2)}%`;

  const cellStyle = {
    border: settings.print.showFullBorders
      ? `${tbl.borderWidthPx}px solid ${tbl.borderColor}`
      : undefined,
    borderBottom: !settings.print.showFullBorders
      ? `${tbl.borderWidthPx}px solid ${tbl.borderColor}`
      : undefined,
    paddingLeft: `${tbl.cellPaddingX}px`,
    paddingRight: `${tbl.cellPaddingX}px`,
    paddingTop: `${tbl.cellPaddingY}px`,
    paddingBottom: `${tbl.cellPaddingY}px`,
    verticalAlign: tbl.verticalAlign,
  } as const;

  const sigs = resolveSignatories(settings);
  const scale = (settings.print.fontScalePercent || 100) / 100;

  const renderSectionRows = (sections: typeof activeSections) =>
    sections.map((sec, secIdx) => {
      const sub = getSectionSubtotal(record, sec);
      const currencyLabel = sec.id === 'H' ? 'RP' : settings.currency.symbol;
      const prevSec = secIdx > 0 ? sections[secIdx - 1] : null;
      const needsSpacer = sec.id === 'H' && prevSec?.id === 'G';
      const secKey = (`section${sec.id.toUpperCase()}`) as
        | 'sectionA'
        | 'sectionB'
        | 'sectionC'
        | 'sectionD'
        | 'sectionE'
        | 'sectionF'
        | 'sectionG'
        | 'sectionH';
      const secBg = wFmt.elements[secKey]?.backgroundColor || tbl.headerBgColor;
      const secCss = weeklyElCss(wFmt, secKey, { scale, baseFallback: { bold: true } });

      const items = sec.items.filter((i) => {
        if (!i.active) return false;
        if (i.rowType === 'subHeader' || i.rowType === 'subTotal') return true;
        if (settings.print.showZeroRows) return true;
        if (sec.id === 'C' && !i.label.trim()) return true;
        return (record.entries[entryKey(sec.id, i.id)]?.amount ?? 0) > 0;
      });

      return (
        <FragmentPrint key={sec.id}>
          {needsSpacer && (
            <tr style={{ height: `${Math.max(10, tbl.rowHeightPx * 0.6)}px` }} aria-hidden="true">
              <td style={cellStyle} />
              <td style={cellStyle} />
              <td style={cellStyle} />
              <td style={cellStyle} />
              <td style={cellStyle} />
            </tr>
          )}
          <tr style={{ backgroundColor: secBg, height: `${tbl.rowHeightPx}px` }}>
            <td colSpan={5} style={{ ...cellStyle, backgroundColor: secBg, ...secCss }}>
              {sec.code}. {sec.title}
            </td>
          </tr>
          {items.map((item) => {
            if (item.rowType === 'subHeader') {
              return (
                <tr key={item.id} style={{ backgroundColor: tbl.rowBgColor, height: `${tbl.rowHeightPx}px` }}>
                  <td style={cellStyle} />
                  <td
                    style={{
                      ...cellStyle,
                      ...weeklyElCss(wFmt, 'itemNo', {
                        sectionId: sec.id,
                        scale,
                        baseFallback: { textAlign: 'center' },
                      }),
                    }}
                  >
                    {item.code}
                  </td>
                  <td
                    style={{
                      ...cellStyle,
                      ...weeklyElCss(wFmt, 'subHeader', {
                        sectionId: sec.id,
                        scale,
                        baseFallback: { bold: sec.id === 'H' },
                      }),
                    }}
                  >
                    {item.label}
                  </td>
                  <td style={cellStyle} />
                  <td style={cellStyle} />
                </tr>
              );
            }

            if (item.rowType === 'subTotal') {
              const sgVal = item.subGroupId ? getSubGroupSubtotal(record, sec, item.subGroupId) : 0;
              const subCss = weeklyElCss(wFmt, 'subtotalRow', {
                sectionId: sec.id,
                scale,
                baseFallback: { bold: true, italic: true },
              });
              return (
                <tr key={item.id} style={{ backgroundColor: tbl.subtotalBgColor, height: `${tbl.rowHeightPx}px` }}>
                  <td style={{ ...cellStyle, backgroundColor: tbl.subtotalBgColor }} />
                  <td style={{ ...cellStyle, backgroundColor: tbl.subtotalBgColor }} />
                  <td style={{ ...cellStyle, backgroundColor: tbl.subtotalBgColor, ...subCss }}>
                    {item.label}
                  </td>
                  <td
                    style={{
                      ...cellStyle,
                      backgroundColor: tbl.subtotalBgColor,
                      ...weeklyElCss(wFmt, 'subtotalRow', {
                        sectionId: sec.id,
                        scale,
                        baseFallback: { bold: true },
                      }),
                    }}
                    className="font-mono tabular-nums whitespace-nowrap"
                  >
                    <div className="flex justify-between gap-1">
                      <span>{currencyLabel}</span>
                      <span>
                        {sgVal > 0 ? formatNumberPlain(sgVal, settings.currency.thousandSeparator) : ''}
                      </span>
                    </div>
                  </td>
                  <td style={{ ...cellStyle, backgroundColor: tbl.subtotalBgColor }} />
                </tr>
              );
            }

            const entry = record.entries[entryKey(sec.id, item.id)];
            const rowDate = entry?.date || record.date;
            const amount = entry?.amount ?? 0;
            const showRpPrefix = item.showRp !== false || amount > 0;
            return (
              <tr key={item.id} style={{ backgroundColor: tbl.rowBgColor, height: `${tbl.rowHeightPx}px` }}>
                <td
                  style={{
                    ...cellStyle,
                    ...weeklyElCss(wFmt, 'dateCell', { sectionId: sec.id, scale }),
                  }}
                  className="whitespace-nowrap"
                >
                  {rowDate ? formatDateId(rowDate, 'short-id', true) : ''}
                </td>
                <td
                  style={{
                    ...cellStyle,
                    ...weeklyElCss(wFmt, 'itemNo', {
                      sectionId: sec.id,
                      scale,
                      baseFallback: { textAlign: 'center' },
                    }),
                  }}
                  className="font-mono"
                >
                  {item.code}
                </td>
                <td
                  style={{
                    ...cellStyle,
                    ...weeklyElCss(wFmt, 'itemName', { sectionId: sec.id, scale }),
                  }}
                >
                  {item.label}
                </td>
                <td
                  style={{
                    ...cellStyle,
                    ...weeklyElCss(wFmt, 'amountCell', {
                      sectionId: sec.id,
                      scale,
                      baseFallback: { textAlign: 'right' },
                    }),
                  }}
                  className="font-mono tabular-nums whitespace-nowrap"
                >
                  <div className="flex justify-between gap-1">
                    <span>{showRpPrefix ? currencyLabel : ''}</span>
                    <span>
                      {amount > 0 ? formatNumberPlain(amount, settings.currency.thousandSeparator) : ''}
                    </span>
                  </div>
                </td>
                <td
                  style={{
                    ...cellStyle,
                    ...weeklyElCss(wFmt, 'noteCell', { sectionId: sec.id, scale }),
                  }}
                >
                  {entry?.note || ''}
                </td>
              </tr>
            );
          })}
          <tr style={{ backgroundColor: tbl.subtotalBgColor, height: `${tbl.rowHeightPx}px` }}>
            <td style={{ ...cellStyle, backgroundColor: tbl.subtotalBgColor }} />
            <td style={{ ...cellStyle, backgroundColor: tbl.subtotalBgColor }} />
            <td
              style={{
                ...cellStyle,
                backgroundColor: tbl.subtotalBgColor,
                ...weeklyElCss(wFmt, 'subtotalRow', {
                  sectionId: sec.id,
                  scale,
                  baseFallback: { bold: true },
                }),
              }}
            >
              {sec.subtotalLabel || 'Jumlah'}
            </td>
            <td
              style={{
                ...cellStyle,
                backgroundColor: tbl.subtotalBgColor,
                ...weeklyElCss(wFmt, 'subtotalRow', {
                  sectionId: sec.id,
                  scale,
                  baseFallback: { bold: true },
                }),
              }}
              className="font-mono tabular-nums whitespace-nowrap"
            >
              <div className="flex justify-between gap-1">
                <span>{currencyLabel}</span>
                <span>
                  {sub > 0 ? formatNumberPlain(sub, settings.currency.thousandSeparator) : ''}
                </span>
              </div>
            </td>
            <td style={{ ...cellStyle, backgroundColor: tbl.subtotalBgColor }} />
          </tr>
        </FragmentPrint>
      );
    });

  return (
    <div style={weeklyElCss(wFmt, 'all', { scale })}>
      {/* HALAMAN 1: Kop Resmi + A, B, C */}
      <div>
        {settings.identity.showLetterheadInPrint && (
          <Letterhead settings={settings} compact styleOverride={wFmt.elements.kop} />
        )}

        <div className="text-center mb-2">
          <h2
            className="font-bold tracking-wide uppercase"
            style={weeklyElCss(wFmt, 'tableTitle', {
              scale,
              baseFallback: { bold: true, textAlign: 'center' },
            })}
          >
            CATATAN PERSEMBAHAN KEBAKTIAN MINGGU/HARI BESAR GEREJAWI
          </h2>
          <p
            className="font-bold tracking-wide uppercase"
            style={weeklyElCss(wFmt, 'tableTitle', {
              scale,
              baseFallback: { bold: true, textAlign: 'center' },
            })}
          >
            BUKTI PENERIMAAN PERSEMBAHAN KEBAKTIAN MINGGU
          </p>
        </div>

        <table
          className="w-full border-collapse"
          style={{
            border: settings.print.showFullBorders
              ? `${tbl.borderWidthPx}px solid ${tbl.borderColor}`
              : undefined,
          }}
        >
          <colgroup>
            <col style={{ width: colPct(tbl.columnWidths.date) }} />
            <col style={{ width: colPct(tbl.columnWidths.no) }} />
            <col style={{ width: colPct(tbl.columnWidths.name) }} />
            <col style={{ width: colPct(tbl.columnWidths.amount) }} />
            <col style={{ width: colPct(tbl.columnWidths.note) }} />
          </colgroup>
          <thead>
            <tr style={{ backgroundColor: tbl.headerBgColor, height: `${tbl.rowHeightPx}px` }}>
              {['Hari/Tanggal', 'No', 'Jenis persembahan', 'Jumlah', 'Keterangan'].map((h) => (
                <th
                  key={h}
                  style={{
                    ...cellStyle,
                    backgroundColor: tbl.headerBgColor,
                    ...weeklyElCss(wFmt, 'columnHeaders', {
                      scale,
                      baseFallback: { bold: true, textAlign: 'center' },
                    }),
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{renderSectionRows(page1Sections)}</tbody>
        </table>
      </div>

      {/* HALAMAN 2: D, E, F, G, H + JUMALAH TOTAL A-B-C-D-E-F-G-H */}
      {page2Sections.length > 0 && (
        <div
          className="mt-6 pt-4 border-t border-dashed border-slate-300 print:mt-0 print:pt-0 print:border-t-0"
          style={{ pageBreakBefore: 'always' }}
        >
          <table
            className="w-full border-collapse"
            style={{
              border: settings.print.showFullBorders
                ? `${tbl.borderWidthPx}px solid ${tbl.borderColor}`
                : undefined,
            }}
          >
            <colgroup>
              <col style={{ width: colPct(tbl.columnWidths.date) }} />
              <col style={{ width: colPct(tbl.columnWidths.no) }} />
              <col style={{ width: colPct(tbl.columnWidths.name) }} />
              <col style={{ width: colPct(tbl.columnWidths.amount) }} />
              <col style={{ width: colPct(tbl.columnWidths.note) }} />
            </colgroup>
            <tbody>
              {renderSectionRows(page2Sections)}
              <tr style={{ backgroundColor: tbl.totalBgColor, height: `${tbl.rowHeightPx + 4}px` }}>
                <td
                  colSpan={3}
                  className="uppercase font-bold"
                  style={{
                    ...cellStyle,
                    borderTop: `${Math.max(2, tbl.borderWidthPx)}px solid ${tbl.borderColor}`,
                    backgroundColor: tbl.totalBgColor,
                    ...weeklyElCss(wFmt, 'grandTotalLabel', {
                      scale,
                      baseFallback: { bold: true },
                    }),
                  }}
                >
                  JUMALAH TOTAL A-B-C-D-E-F-G-H
                </td>
                <td
                  className="font-mono tabular-nums whitespace-nowrap font-bold"
                  style={{
                    ...cellStyle,
                    borderTop: `${Math.max(2, tbl.borderWidthPx)}px solid ${tbl.borderColor}`,
                    backgroundColor: tbl.totalBgColor,
                    ...weeklyElCss(wFmt, 'grandTotalAmount', {
                      scale,
                      baseFallback: { bold: true, textAlign: 'right' },
                    }),
                  }}
                >
                  <div className="flex justify-between gap-1">
                    <span>RP</span>
                    <span>{formatNumberPlain(grandTotal, settings.currency.thousandSeparator)}</span>
                  </div>
                </td>
                <td
                  style={{
                    ...cellStyle,
                    borderTop: `${Math.max(2, tbl.borderWidthPx)}px solid ${tbl.borderColor}`,
                    backgroundColor: tbl.totalBgColor,
                  }}
                />
              </tr>
            </tbody>
          </table>

          {settings.currency.showTerbilang && (
            <div
              className="mt-2 px-3 py-1.5"
              style={{
                border: `${tbl.borderWidthPx}px solid ${tbl.borderColor}`,
                backgroundColor: tbl.subtotalBgColor,
                ...weeklyElCss(wFmt, 'terbilang', { scale }),
              }}
            >
              <span className="font-bold">Terbilang: </span>
              <span className="font-semibold italic">
                # {toTerbilang(grandTotal, settings.currency.terbilangSuffix)} #
              </span>
            </div>
          )}

          {record.notes && (
            <p className="mt-2 text-[10px] text-slate-700">
              <strong className="text-black">Catatan:</strong> {record.notes}
            </p>
          )}
        </div>
      )}

      {/* HALAMAN 3: Tanda Tangan (posisi, nama, dan jabatan tetap sesuai dokumen asli) */}
      {settings.showSignaturesInPrint && (() => {
        const stampPos = settings.media.stampPosition ?? 'center';
        const stampSize = settings.media.stampSizePx ?? 64;
        const renderStamp = (slot: 'left' | 'center' | 'right') =>
          settings.showStampInPrint && settings.media.stampDataUrl && stampPos === slot ? (
            <img
              src={settings.media.stampDataUrl}
              alt=""
              style={{ width: stampSize, height: stampSize }}
              className="pointer-events-none absolute -left-2 object-contain opacity-65"
            />
          ) : null;
        const sigHdrCss = weeklyElCss(wFmt, 'signatoryHeader', { scale });
        const sigNameCss = weeklyElCss(wFmt, 'signatoryName', {
          scale,
          baseFallback: { bold: true, underline: true },
        });
        const sigRoleCss = weeklyElCss(wFmt, 'signatoryRole', { scale });

        return (
          <div
            className="mt-8 pt-6 border-t border-dashed border-slate-300 print:mt-0 print:pt-8 print:border-t-0 space-y-6"
            style={{ pageBreakBefore: 'always', pageBreakInside: 'avoid' }}
          >
            {/* Baris Atas: 3 Kolom Tetap */}
            <table className="w-full table-fixed border-collapse text-center">
              <tbody>
                <tr>
                  <td className="w-1/3 align-top px-2">
                    <p style={sigHdrCss}>Yang Menerima,</p>
                    <div className="h-14 flex items-center justify-center relative">
                      {sigs.sekretaris.signatureDataUrl && (
                        <img src={sigs.sekretaris.signatureDataUrl} alt="" className="max-h-14 object-contain" />
                      )}
                      {renderStamp('left')}
                    </div>
                    <p className="font-bold underline underline-offset-4" style={sigNameCss}>
                      {sigs.sekretaris.name}
                    </p>
                    <p className="mt-0.5" style={sigRoleCss}>
                      {sigs.sekretaris.roleLabel}
                    </p>
                  </td>
                  <td className="w-1/3 align-top px-2">
                    <p style={sigHdrCss}>Petugas Kolekto 1,</p>
                    <div className="h-14 flex items-center justify-center relative">
                      {sigs.kolektor1.signatureDataUrl && (
                        <img src={sigs.kolektor1.signatureDataUrl} alt="" className="max-h-14 object-contain" />
                      )}
                      {renderStamp('center')}
                    </div>
                    <p className="font-bold underline underline-offset-4" style={sigNameCss}>
                      {sigs.kolektor1.name}
                    </p>
                  </td>
                  <td className="w-1/3 align-top px-2">
                    <p style={sigHdrCss}>Petugas Kolekto 2,</p>
                    <div className="h-14 flex items-center justify-center relative">
                      {sigs.kolektor2.signatureDataUrl && (
                        <img src={sigs.kolektor2.signatureDataUrl} alt="" className="max-h-14 object-contain" />
                      )}
                      {renderStamp('right')}
                    </div>
                    <p className="font-bold underline underline-offset-4" style={sigNameCss}>
                      {sigs.kolektor2.name}
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Baris Bawah Tengah */}
            <table className="w-full table-fixed border-collapse text-center">
              <tbody>
                <tr>
                  <td className="w-1/3" />
                  <td className="w-1/3 align-top px-2">
                    <p style={sigHdrCss}>Dibenarkan Oleh,</p>
                    <div className="h-14 flex items-center justify-center relative">
                      {sigs.ketuaBpmj.signatureDataUrl && (
                        <img src={sigs.ketuaBpmj.signatureDataUrl} alt="" className="max-h-14 object-contain" />
                      )}
                    </div>
                    <p className="font-bold underline underline-offset-4" style={sigNameCss}>
                      {sigs.ketuaBpmj.name}
                    </p>
                    <p className="mt-0.5" style={sigRoleCss}>
                      {sigs.ketuaBpmj.roleLabel}
                    </p>
                  </td>
                  <td className="w-1/3" />
                </tr>
              </tbody>
            </table>
          </div>
        );
      })()}

      {settings.print.footerNote && (
        <p className="mt-6 border-t border-slate-300 pt-2 text-center text-[9.5px] italic text-slate-500">
          {settings.print.footerNote}
        </p>
      )}
    </div>
  );
}

function FragmentPrint({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function ReceiptPrintDocument({
  receipt,
  settings,
  copyLabel,
}: {
  receipt: ReceiptRecord;
  settings: ChurchSettings;
  copyLabel?: string;
}) {
  return (
    <OfficialReceiptSheet
      receipt={receipt}
      settings={settings}
      copyLabel={copyLabel}
    />
  );
}

function RecapPrintDocument({
  records,
  periodLabel,
  signingDate,
  settings,
}: {
  records: WeeklyRecord[];
  periodLabel: string;
  signingDate?: string;
  settings: ChurchSettings;
}) {
  const activeSections = settings.tableStructure.filter((s) => s.active);
  const borderCls = settings.print.showFullBorders ? 'border border-[#0B2D5B]/50' : 'border-b border-slate-300';

  const sectionTotals = activeSections.map((sec) =>
    records.reduce((sum, rec) => sum + getSectionSubtotal(rec, sec), 0)
  );
  const grandTotal = sectionTotals.reduce((a, b) => a + b, 0);

  return (
    <div>
      {settings.identity.showLetterheadInPrint && <Letterhead settings={settings} compact />}

      <div className="text-center mb-4">
        <h2 className="font-serif-display text-lg font-bold tracking-wide text-[#0B2D5B] underline decoration-[#C9A227] underline-offset-4">
          REKAPITULASI PERSEMBAHAN ({periodLabel.toUpperCase()})
        </h2>
        <p className="mt-1 text-[11px] text-slate-600">
          Mencakup {records.length} catatan ibadah · Dicetak pada {formatDateId(new Date().toISOString().slice(0, 10), 'long-id')}
        </p>
      </div>

      <table className="w-full border-collapse text-[10px]">
        <thead>
          <tr className="bg-[#0B2D5B] text-white">
            <th className={`${borderCls} w-10 px-1.5 py-1.5 text-center`}>No.</th>
            <th className={`${borderCls} px-2 py-1.5 text-left`}>Hari/Tanggal</th>
            {activeSections.map((s) => (
              <th key={s.id} className={`${borderCls} px-1.5 py-1.5 text-right`}>
                {s.code}
              </th>
            ))}
            <th className={`${borderCls} px-2 py-1.5 text-right`}>Total</th>
          </tr>
        </thead>
        <tbody>
          {records.map((rec, idx) => {
            const total = getRecordGrandTotal(rec, settings.tableStructure);
            return (
              <tr key={rec.id}>
                <td className={`${borderCls} px-1.5 py-1 text-center font-mono`}>{idx + 1}</td>
                <td className={`${borderCls} px-2 py-1 whitespace-nowrap`}>
                  {formatDateId(rec.date, 'short-id', true)}
                </td>
                {activeSections.map((s) => (
                  <td key={s.id} className={`${borderCls} px-1.5 py-1 text-right font-mono tabular-nums`}>
                    {formatCurrency(getSectionSubtotal(rec, s), settings, false)}
                  </td>
                ))}
                <td className={`${borderCls} px-2 py-1 text-right font-mono font-bold tabular-nums`}>
                  {formatCurrency(total, settings, false)}
                </td>
              </tr>
            );
          })}
          <tr className="bg-[#FBF5E1] font-bold text-[#0B2D5B]">
            <td colSpan={2} className={`${borderCls} px-2 py-1.5`}>
              TOTAL ({periodLabel})
            </td>
            {sectionTotals.map((val, idx) => (
              <td key={idx} className={`${borderCls} px-1.5 py-1.5 text-right font-mono tabular-nums`}>
                {formatCurrency(val, settings, false)}
              </td>
            ))}
            <td className={`${borderCls} px-2 py-1.5 text-right font-mono tabular-nums`}>
              {formatCurrency(grandTotal, settings)}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="mt-2 border border-[#DEC26B] bg-[#FBF5E1] px-3 py-1.5 text-[11px]">
        <strong className="text-[#9E7B12]">Terbilang: </strong>
        <span className="italic font-semibold text-[#0B2D5B]">
          # {toTerbilang(grandTotal, settings.currency.terbilangSuffix)} #
        </span>
      </div>

      {settings.showSignaturesInPrint && (
        <RecapSignatureBlock
          settings={settings}
          signingDateIso={
            signingDate || records.filter((r) => r.date).slice(-1)[0]?.date
          }
          forPrint
        />
      )}

      {settings.print.footerNote && (
        <p className="mt-6 border-t border-slate-300 pt-2 text-center text-[9.5px] italic text-slate-500">
          {settings.print.footerNote}
        </p>
      )}
    </div>
  );
}
