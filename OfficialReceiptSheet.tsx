import type { ChurchSettings, ReceiptRecord } from '../types/church';
import { getEffectiveReceiptFormat, receiptElCss } from '../utils/documentFormat';
import { formatCurrency, formatDateId, toTerbilang } from '../utils/format';
import { resolveSignatories } from '../utils/signatures';
import { ChurchLogo } from './ChurchLogo';

interface OfficialReceiptSheetProps {
  receipt: ReceiptRecord;
  settings: ChurchSettings;
  copyLabel?: string;
}

/**
 * Shared 1:1 renderer for Bukti Tanda Terima matching the attached Word source image.
 * Used identically by ReceiptView (Live Preview) and PrintPreviewModal (Print / PDF).
 */
export function OfficialReceiptSheet({
  receipt,
  settings,
  copyLabel,
}: OfficialReceiptSheetProps) {
  const sigs = resolveSignatories(settings);
  const rFmt = getEffectiveReceiptFormat(settings);
  const rTbl = rFmt.table;
  const ct = rFmt.customTexts ?? {};

  // Borders & layout controls
  const showOuter = rTbl.showPageBorder === true && (rTbl.outerBorderWidthPx ?? 0) > 0;
  const outerBorderStyle = rTbl.pageBorderStyle ?? 'solid';
  const showInner = rTbl.innerBorderVisible === true;
  const showH = rTbl.showHorizontalBorders !== false;
  const hStyle = rTbl.horizontalBorderStyle ?? 'solid';
  const hColor = rTbl.borderColor || '#000000';
  const hWidth = rTbl.borderWidthPx ?? 1;
  const hBorder = showH && hWidth > 0 ? `${hWidth}px ${hStyle} ${hColor}` : 'none';

  const vStyle = rTbl.verticalDividerStyle ?? 'dotted';
  const vColor = rTbl.verticalDividerColor || '#666666';
  const vWidth = rTbl.verticalDividerWidthPx ?? 1;
  const vBorder = vStyle !== 'none' && vWidth > 0 ? `${vWidth}px ${vStyle} ${vColor}` : 'none';

  const dotStyle = rTbl.dottedLineStyle ?? 'dotted';
  const dotColor = rTbl.dottedLineColor || '#000000';
  const dotWidth = rTbl.dottedLineWidthPx ?? 1.5;
  const dotLineBorder = `${dotWidth}px ${dotStyle} ${dotColor}`;

  const docOx = rTbl.docOffsetXMm ?? 0;
  const docOy = rTbl.docOffsetYMm ?? 0;
  const secGap = rTbl.sectionGapPx ?? 14;
  const headerRowH = rTbl.headerRowHeightPx ?? 26;
  const bodyRowH = rTbl.rowHeightPx ?? 40;
  const cellPadX = rTbl.cellPaddingX ?? 8;
  const cellPadY = rTbl.cellPaddingY ?? 8;
  const sigGap = rTbl.signatoryGapPx ?? 0;
  const sigSpaceH = rTbl.signatorySpaceHeightPx ?? 64;
  const sigOffsetY = rTbl.signatoryOffsetYMm ?? 0;
  const showSigDividers = rTbl.showSigDividers !== false;
  const showTerbilangParen = rTbl.showTerbilangParenLine !== false;
  const showOptionalMeta = rTbl.showOptionalMetaFooter === true;
  const showReceiptLogo = rTbl.showReceiptLogo !== false;
  const receiptLogoSize = Math.max(24, Math.min(140, rTbl.receiptLogoSizePx ?? 54));
  const receiptLogoPos = rTbl.receiptLogoPosition ?? 'left';
  const receiptLogoOx = rTbl.receiptLogoOffsetX ?? 0;
  const receiptLogoOy = rTbl.receiptLogoOffsetY ?? 0;

  // Signatory column widths normalized to 100%
  const rawS1 = rTbl.sig1ColWidthPercent ?? 33.3;
  const rawS2 = rTbl.sig2ColWidthPercent ?? 33.3;
  const rawS3 = rTbl.sig3ColWidthPercent ?? 33.4;
  const sSum = rawS1 + rawS2 + rawS3 || 100;
  const sPct = (v: number) => `${((v / sSum) * 100).toFixed(2)}%`;

  // Exact source wording defaults (every field individually overridable via customTexts)
  const titleLine1 = ct.title?.trim() || 'BUKTI TANDA TERIMA';
  const titleLine2 = ct.subtitle1?.trim() || 'PERSEMBAHAN KEBAKTIAN MINGGU';
  const titleLine3 = ct.subtitle2?.trim() || 'JEMAAT BNKP DIMA MUZOI';

  const label1 = ct.labelReceivedFrom?.trim() || 'Sudah diterima dari';
  const label2 = ct.amountLabel?.trim() || 'Sejumlah uang';
  const label3 = ct.labelPurpose?.trim() || 'Untuk pembayaran';
  const terbilangLabelStr = ct.terbilangLabel?.trim() || 'Terbilang :';

  const receivedFromVal = receipt.receivedFrom.trim();
  const amountVal =
    receipt.amount > 0 ? formatCurrency(receipt.amount, settings) : '';
  const purposeVal = receipt.purpose.trim();
  const terbilangWords =
    receipt.amount > 0
      ? toTerbilang(receipt.amount, settings.currency.terbilangSuffix)
      : '';
  const parenCustom = ct.terbilangParenText?.trim() || '';

  // Place, date, and year (defaulting faithfully to "Dima Muzoi,        2027")
  const placeStr = ct.placeText?.trim() || receipt.place?.trim() || 'Dima Muzoi';
  const parsedDateYear =
    receipt.date && /^\d{4}-/.test(receipt.date) ? receipt.date.slice(0, 4) : '';
  const dayMonthFromReceipt =
    receipt.date && /^\d{4}-\d{2}-\d{2}$/.test(receipt.date)
      ? formatDateId(receipt.date, 'long-id').replace(/\s+\d{4}$/, '')
      : '';
  const datePart =
    ct.dateText !== undefined ? ct.dateText.trim() : dayMonthFromReceipt;
  const yearPart =
    ct.yearText?.trim() || parsedDateYear || String(settings.appearance.activeYear ?? 2027);

  // Exact 3-column signature order matching attached Word image + prompt
  const col1Hdr = ct.sig1Header?.trim() || 'Mengetahui';
  const col1Name = ct.sig1Name?.trim() || sigs.ketuaBpmj.name || 'KHRISTIAN LASE';
  const col1Role = ct.sig1Role?.trim() || sigs.ketuaBpmj.roleLabel || 'Ketua BPMJ';

  const col2Hdr = ct.sig2Header?.trim() || 'Yang Menerima';
  const col2Name = ct.sig2Name?.trim() || sigs.bendahara.name || 'ADIELI ZALUKHU';
  const col2Role = ct.sig2Role?.trim() || sigs.bendahara.roleLabel || 'Bendahara Jemaat';

  const col3Hdr = ct.sig3Header?.trim() || 'Yang Menyetor';
  const col3Name = ct.sig3Name?.trim() || sigs.sekretaris.name || 'ALIRAN BERKAT LASE';
  const col3Role =
    ct.sig3Role?.trim() ||
    (sigs.sekretaris.roleLabel === 'Sekertaris BPMJ'
      ? 'Sekretaris BPMJ'
      : sigs.sekretaris.roleLabel || 'Sekretaris BPMJ');

  const customFooter = ct.footerNote?.trim() || '';
  const noPrefix = ct.receiptNumberPrefix?.trim() || 'No.';

  const stampPos = settings.media.stampPosition ?? 'center';
  const stampSize = Math.min(92, settings.media.stampSizePx ?? 64);
  const renderStamp = (slot: 'left' | 'center' | 'right') =>
    settings.showStampInPrint && settings.media.stampDataUrl && stampPos === slot ? (
      <img
        src={settings.media.stampDataUrl}
        alt="Stempel Gereja"
        style={{ width: stampSize, height: stampSize }}
        className="pointer-events-none absolute -left-2 object-contain opacity-65"
      />
    ) : null;

  return (
    <div
      className="bg-white text-black"
      style={{
        border: showOuter
          ? `${rTbl.outerBorderWidthPx}px ${outerBorderStyle} ${rTbl.outerBorderColor}`
          : 'none',
        padding: showOuter ? '14px' : '4px',
        transform: docOx !== 0 || docOy !== 0 ? `translate(${docOx}mm, ${docOy}mm)` : undefined,
        boxSizing: 'border-box',
        pageBreakInside: 'avoid',
        ...receiptElCss(rFmt, 'all'),
      }}
    >
      <div
        className={showInner ? 'border border-dashed border-[#C9A227] p-3' : ''}
        style={{ boxSizing: 'border-box' }}
      >
        {copyLabel && (
          <p className="mb-1.5 text-right font-mono text-[9.5px] font-bold tracking-wider text-slate-600">
            {copyLabel}
          </p>
        )}

        {/* OPTIONAL NUMBER/META HEADER (hidden by default so output matches exact source image) */}
        {showOptionalMeta && (
          <p
            className="mb-1.5 text-right font-mono text-[10.5px] text-slate-700"
            style={receiptElCss(rFmt, 'receiptNumber')}
          >
            {noPrefix} {receipt.receiptNumber}
          </p>
        )}

        {/* PART 1: EXACT 3-LINE HEADER with proportional Church Logo (shared across Preview, Print & PDF) */}
        <div
          style={{
            marginBottom: `${secGap}px`,
            borderTop: hBorder,
            borderBottom: hBorder,
          }}
        >
          {showReceiptLogo && receiptLogoPos === 'center' && (
            <div
              className="flex justify-center pt-2 pb-1"
              style={{
                transform:
                  receiptLogoOx !== 0 || receiptLogoOy !== 0
                    ? `translate(${receiptLogoOx}px, ${receiptLogoOy}px)`
                    : undefined,
              }}
            >
              <ChurchLogo
                logoDataUrl={settings.media.logoDataUrl}
                size={receiptLogoSize}
                className="shrink-0 object-contain border border-[#DEC26B]"
              />
            </div>
          )}

          <div className="flex items-center w-full">
            {showReceiptLogo && receiptLogoPos === 'left' && (
              <div
                className="shrink-0 flex items-center justify-center px-2 py-1"
                style={{
                  transform:
                    receiptLogoOx !== 0 || receiptLogoOy !== 0
                      ? `translate(${receiptLogoOx}px, ${receiptLogoOy}px)`
                      : undefined,
                }}
              >
                <ChurchLogo
                  logoDataUrl={settings.media.logoDataUrl}
                  size={receiptLogoSize}
                  className="shrink-0 object-contain border border-[#DEC26B]"
                />
              </div>
            )}

            {showReceiptLogo && receiptLogoPos === 'right' && (
              <div
                className="shrink-0 px-2 py-1"
                style={{ width: `${receiptLogoSize + 16}px` }}
                aria-hidden="true"
              />
            )}

            <table className="flex-1 min-w-0 w-full border-collapse">
              <tbody>
                <tr>
                  <td
                    style={{
                      borderBottom: hBorder,
                      height: `${headerRowH}px`,
                      padding: `2px ${cellPadX}px`,
                      textAlign: 'center',
                      ...receiptElCss(rFmt, 'title', {
                        baseFallback: { bold: true, textAlign: 'center' },
                      }),
                    }}
                  >
                    {titleLine1}
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      borderBottom: hBorder,
                      height: `${headerRowH}px`,
                      padding: `2px ${cellPadX}px`,
                      textAlign: 'center',
                      ...receiptElCss(rFmt, 'subtitle1', {
                        baseFallback: { bold: true, textAlign: 'center' },
                      }),
                    }}
                  >
                    {titleLine2}
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      height: `${headerRowH}px`,
                      padding: `2px ${cellPadX}px`,
                      textAlign: 'center',
                      ...receiptElCss(rFmt, 'subtitle2', {
                        baseFallback: { bold: true, textAlign: 'center' },
                      }),
                    }}
                  >
                    {titleLine3}
                  </td>
                </tr>
              </tbody>
            </table>

            {showReceiptLogo && receiptLogoPos === 'left' && (
              <div
                className="shrink-0 px-2 py-1"
                style={{ width: `${receiptLogoSize + 16}px` }}
                aria-hidden="true"
              />
            )}

            {showReceiptLogo && receiptLogoPos === 'right' && (
              <div
                className="shrink-0 flex items-center justify-center px-2 py-1"
                style={{
                  transform:
                    receiptLogoOx !== 0 || receiptLogoOy !== 0
                      ? `translate(${receiptLogoOx}px, ${receiptLogoOy}px)`
                      : undefined,
                }}
              >
                <ChurchLogo
                  logoDataUrl={settings.media.logoDataUrl}
                  size={receiptLogoSize}
                  className="shrink-0 object-contain border border-[#DEC26B]"
                />
              </div>
            )}
          </div>
        </div>

        {/* PART 2: BODY ROWS (2-column table with dotted vertical divider) */}
        <table
          className="w-full border-collapse"
          style={{
            borderTop: hBorder,
            marginBottom: `${Math.max(6, Math.round(secGap * 0.75))}px`,
          }}
        >
          <tbody>
            {(
              [
                {
                  lKey: 'labelReceivedFrom' as const,
                  vKey: 'valueReceivedFrom' as const,
                  label: label1,
                  value: receivedFromVal,
                },
                {
                  lKey: 'amountLabel' as const,
                  vKey: 'amountValue' as const,
                  label: label2,
                  value: amountVal,
                },
                {
                  lKey: 'labelPurpose' as const,
                  vKey: 'valuePurpose' as const,
                  label: label3,
                  value: purposeVal,
                },
              ] as const
            ).map((row) => (
              <tr
                key={row.lKey}
                style={{ borderBottom: hBorder, height: `${bodyRowH}px` }}
              >
                <td
                  style={{
                    width: `${rTbl.labelColWidthPercent}%`,
                    borderRight: vBorder,
                    padding: `${cellPadY}px ${cellPadX}px`,
                    verticalAlign: rTbl.verticalAlign,
                    whiteSpace: 'nowrap',
                    ...receiptElCss(rFmt, row.lKey),
                  }}
                >
                  {row.label}
                </td>
                <td
                  style={{
                    padding: `${cellPadY}px ${cellPadX}px`,
                    verticalAlign: rTbl.verticalAlign,
                    backgroundColor:
                      row.lKey === 'amountLabel' && rTbl.amountBoxBgColor !== '#FFFFFF'
                        ? rTbl.amountBoxBgColor
                        : undefined,
                  }}
                >
                  <div className="flex items-end gap-2">
                    <span className="shrink-0">:</span>
                    <span
                      className="flex-1 min-h-[1.2em]"
                      style={{
                        borderBottom: dotLineBorder,
                        paddingBottom: '1px',
                        paddingLeft: '4px',
                        paddingRight: '4px',
                        ...receiptElCss(rFmt, row.vKey),
                      }}
                    >
                      {row.value || '\u00A0'}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* PART 3: TERBILANG & PARENTHETICAL LINE matching Word source image */}
        <div style={{ marginBottom: `${Math.max(4, Math.round(secGap * 0.6))}px` }}>
          <div
            className="flex items-end gap-1.5"
            style={{
              padding: `${Math.max(4, cellPadY - 2)}px ${cellPadX}px`,
              borderBottom: hBorder,
              ...receiptElCss(rFmt, 'terbilang'),
            }}
          >
            <span className="shrink-0 whitespace-nowrap">{terbilangLabelStr}</span>
            <span className="shrink-0">{settings.currency.symbol || 'Rp'}</span>
            <span
              className="flex-1 min-h-[1.15em]"
              style={{
                borderBottom: dotLineBorder,
                paddingBottom: '1px',
                paddingLeft: '4px',
                fontStyle: terbilangWords ? 'italic' : undefined,
              }}
            >
              {terbilangWords || '\u00A0'}
            </span>
          </div>

          {showTerbilangParen && (
            <div
              className="flex items-center justify-center gap-1"
              style={{
                padding: `${Math.max(4, cellPadY - 2)}px ${cellPadX}px`,
                borderBottom: hBorder,
                ...receiptElCss(rFmt, 'terbilangParen', {
                  baseFallback: { textAlign: 'center' },
                }),
              }}
            >
              <span>(</span>
              {parenCustom ? (
                <span className="px-2">{parenCustom}</span>
              ) : (
                <span
                  className="inline-block w-[82%] min-h-[1em]"
                  style={{ borderBottom: dotLineBorder }}
                >
                  {'\u00A0'}
                </span>
              )}
              <span>)</span>
            </div>
          )}
        </div>

        {/* PART 4: PLACE, DATE & YEAR (Right-aligned row matching source image) */}
        <div
          style={{
            padding: `${Math.max(6, cellPadY)}px ${cellPadX}px`,
            borderBottom: hBorder,
            marginBottom: `${secGap}px`,
            ...receiptElCss(rFmt, 'placeDate', { baseFallback: { textAlign: 'right' } }),
          }}
        >
          <span>{placeStr}, </span>
          {datePart ? (
            <span className="mx-1">{datePart}</span>
          ) : (
            <span
              className="inline-block w-24 mx-1 align-bottom"
              style={{ borderBottom: dotLineBorder }}
            >
              {'\u00A0'}
            </span>
          )}
          <span className="ml-1">{yearPart}</span>
        </div>

        {/* PART 5: THREE-COLUMN SIGNATURES (Exact fixed order: Mengetahui | Yang Menerima | Yang Menyetor) */}
        <div
          style={{
            pageBreakInside: 'avoid',
            transform: sigOffsetY !== 0 ? `translateY(${sigOffsetY}mm)` : undefined,
            position: sigOffsetY !== 0 ? 'relative' : undefined,
          }}
        >
          <table
            className="w-full table-fixed text-center"
            style={{
              borderTop: hBorder,
              borderBottom: hBorder,
              borderCollapse: sigGap > 0 ? 'separate' : 'collapse',
              borderSpacing: sigGap > 0 ? `${sigGap}px 0` : undefined,
              pageBreakInside: 'avoid',
            }}
          >
            <colgroup>
              <col style={{ width: sPct(rawS1) }} />
              <col style={{ width: sPct(rawS2) }} />
              <col style={{ width: sPct(rawS3) }} />
            </colgroup>
            <tbody>
              <tr>
                {(
                  [
                    {
                      slot: 'left' as const,
                      hKey: 'sig1Header' as const,
                      nKey: 'sig1Name' as const,
                      rKey: 'sig1Role' as const,
                      hdr: col1Hdr,
                      name: col1Name,
                      role: col1Role,
                      img: sigs.ketuaBpmj.signatureDataUrl,
                      rightDiv: showSigDividers,
                    },
                    {
                      slot: 'center' as const,
                      hKey: 'sig2Header' as const,
                      nKey: 'sig2Name' as const,
                      rKey: 'sig2Role' as const,
                      hdr: col2Hdr,
                      name: col2Name,
                      role: col2Role,
                      img: sigs.bendahara.signatureDataUrl,
                      rightDiv: showSigDividers,
                    },
                    {
                      slot: 'right' as const,
                      hKey: 'sig3Header' as const,
                      nKey: 'sig3Name' as const,
                      rKey: 'sig3Role' as const,
                      hdr: col3Hdr,
                      name: col3Name,
                      role: col3Role,
                      img: sigs.sekretaris.signatureDataUrl,
                      rightDiv: false,
                    },
                  ] as const
                ).map((col) => (
                  <td
                    key={col.slot}
                    className="align-top"
                    style={{
                      padding: `${Math.max(6, cellPadY)}px ${Math.max(4, cellPadX - 2)}px ${Math.max(
                        10,
                        cellPadY + 2
                      )}px`,
                      borderRight: col.rightDiv ? vBorder : 'none',
                    }}
                  >
                    <p
                      style={receiptElCss(rFmt, col.hKey, {
                        groupFallbackKey: 'signatoryHeader',
                        baseFallback: { bold: true, textAlign: 'center' },
                      })}
                    >
                      {col.hdr}
                    </p>
                    <div
                      className="mx-auto my-1 flex w-28 items-center justify-center relative"
                      style={{ height: `${sigSpaceH}px` }}
                    >
                      {col.img && (
                        <img
                          src={col.img}
                          alt={`TTD ${col.role}`}
                          style={{ maxHeight: `${sigSpaceH}px` }}
                          className="object-contain"
                        />
                      )}
                      {renderStamp(col.slot)}
                    </div>
                    <p
                      style={receiptElCss(rFmt, col.nKey, {
                        groupFallbackKey: 'signatoryName',
                        baseFallback: { bold: true, underline: true, textAlign: 'center' },
                      })}
                    >
                      {col.name}
                    </p>
                    <p
                      className="mt-0.5"
                      style={receiptElCss(rFmt, col.rKey, {
                        groupFallbackKey: 'signatoryRole',
                        baseFallback: { textAlign: 'center' },
                      })}
                    >
                      {col.role}
                    </p>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Optional footer note (only when owner explicitly enters text) */}
        {customFooter && (
          <p
            className="mt-3 text-[11px] text-slate-700"
            style={receiptElCss(rFmt, 'footerNote')}
          >
            {customFooter}
          </p>
        )}

        {/* Optional verification meta footer */}
        {showOptionalMeta && settings.receiptTemplate.showReferenceCode && (
          <div className="mt-3 pt-2 border-t border-slate-300 flex items-center justify-between text-[9.5px] text-slate-500">
            <span>Kode Verifikasi: {receipt.id.toUpperCase()}</span>
            <span>{settings.identity.bankAccount}</span>
          </div>
        )}
      </div>
    </div>
  );
}
