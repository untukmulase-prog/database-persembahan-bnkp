import type { CSSProperties } from 'react';
import type { ChurchSettings, WeeklyRecord } from '../types/church';
import type {
  DocumentFormatSettings,
  PaperLayoutConfig,
  PaperPreset,
  ReceiptDocumentFormat,
  ReceiptElementKey,
  TextElementStyle,
  WeeklyDocumentFormat,
  WeeklyElementKey,
} from '../types/documentFormat';

export const PAPER_PRESETS: Record<
  Exclude<PaperPreset, 'Custom'>,
  { label: string; widthMm: number; heightMm: number }
> = {
  A4: { label: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
  F4: { label: 'F4 / Folio (215 × 330 mm)', widthMm: 215, heightMm: 330 },
  Letter: { label: 'Letter (216 × 279 mm)', widthMm: 216, heightMm: 279 },
  A5: { label: 'A5 (148 × 210 mm)', widthMm: 148, heightMm: 210 },
  'Half-Folio': { label: 'Half-Folio (215 × 165 mm)', widthMm: 215, heightMm: 165 },
};

export const FONT_FAMILY_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { label: 'Playfair Display', value: '"Playfair Display", Georgia, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Calibri', value: 'Calibri, Arial, sans-serif' },
  { label: 'Cambria', value: 'Cambria, Georgia, serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif' },
  { label: 'Garamond', value: 'Garamond, "Times New Roman", serif' },
  { label: 'Book Antiqua', value: '"Book Antiqua", Palatino, serif' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", ui-monospace, monospace' },
];

export const DEFAULT_WEEKLY_FORMAT: WeeklyDocumentFormat = {
  paper: {
    preset: 'A4',
    orientation: 'portrait',
    widthMm: 210,
    heightMm: 297,
    marginTopMm: 10,
    marginBottomMm: 10,
    marginLeftMm: 10,
    marginRightMm: 10,
  },
  table: {
    borderColor: '#000000',
    borderWidthPx: 1,
    rowHeightPx: 22,
    cellPaddingX: 6,
    cellPaddingY: 3,
    verticalAlign: 'middle',
    headerBgColor: '#DCE8F6',
    subtotalBgColor: '#FBF5E1',
    totalBgColor: '#DCE8F6',
    rowBgColor: '#FFFFFF',
    zebraBgColor: '#FFFFFF',
    columnWidths: {
      date: 19,
      no: 6,
      name: 37,
      amount: 18,
      note: 20,
    },
  },
  elements: {
    all: {
      fontFamily: '"Times New Roman", Times, serif',
      fontSizePx: 11.5,
      color: '#000000',
      lineHeight: 1.25,
      letterSpacingPx: 0,
    },
  },
};

export const DEFAULT_RECEIPT_FORMAT: ReceiptDocumentFormat = {
  paper: {
    preset: 'A4',
    orientation: 'portrait',
    widthMm: 210,
    heightMm: 297,
    marginTopMm: 14,
    marginBottomMm: 14,
    marginLeftMm: 14,
    marginRightMm: 14,
  },
  table: {
    borderColor: '#000000',
    borderWidthPx: 1,
    rowHeightPx: 40,
    cellPaddingX: 8,
    cellPaddingY: 8,
    verticalAlign: 'middle',
    labelColWidthPercent: 28,
    amountBoxBgColor: '#FFFFFF',
    outerBorderColor: '#000000',
    outerBorderWidthPx: 0,
    showPageBorder: false,
    pageBorderStyle: 'solid',
    innerBorderVisible: false,
    docOffsetXMm: 0,
    docOffsetYMm: 0,
    sectionGapPx: 14,
    signatoryGapPx: 0,
    signatorySpaceHeightPx: 64,
    signatoryOffsetYMm: 0,
    headerRowHeightPx: 26,
    showHorizontalBorders: true,
    horizontalBorderStyle: 'solid',
    verticalDividerStyle: 'dotted',
    verticalDividerColor: '#666666',
    verticalDividerWidthPx: 1,
    dottedLineStyle: 'dotted',
    dottedLineColor: '#000000',
    dottedLineWidthPx: 1.5,
    sig1ColWidthPercent: 33.3,
    sig2ColWidthPercent: 33.3,
    sig3ColWidthPercent: 33.4,
    showSigDividers: true,
    showTerbilangParenLine: true,
    showOptionalMetaFooter: false,
    showReceiptLogo: true,
    receiptLogoSizePx: 54,
    receiptLogoPosition: 'left',
    receiptLogoOffsetX: 0,
    receiptLogoOffsetY: 0,
  },
  elements: {
    all: {
      fontFamily: '"Times New Roman", Times, serif',
      fontSizePx: 13.5,
      color: '#000000',
      lineHeight: 1.35,
      letterSpacingPx: 0,
    },
    title: {
      fontFamily: '"Times New Roman", Times, serif',
      fontSizePx: 14,
      color: '#000000',
      bold: true,
      underline: false,
      textAlign: 'center',
    },
    subtitle1: {
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePx: 16,
      color: '#000000',
      bold: true,
      textAlign: 'center',
    },
    subtitle2: {
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePx: 16,
      color: '#000000',
      bold: true,
      textAlign: 'center',
    },
    labelReceivedFrom: {
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePx: 14,
      color: '#000000',
      bold: false,
    },
    amountLabel: {
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePx: 14,
      color: '#000000',
      bold: false,
    },
    labelPurpose: {
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePx: 14,
      color: '#000000',
      bold: false,
    },
    terbilang: {
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePx: 14,
      color: '#000000',
    },
    terbilangParen: {
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePx: 13.5,
      color: '#000000',
      textAlign: 'center',
    },
    placeDate: {
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePx: 14,
      color: '#000000',
      textAlign: 'right',
    },
    signatoryHeader: {
      fontFamily: '"Times New Roman", Times, serif',
      fontSizePx: 14,
      color: '#000000',
      bold: true,
      textAlign: 'center',
    },
    signatoryName: {
      fontFamily: '"Times New Roman", Times, serif',
      fontSizePx: 14,
      color: '#000000',
      bold: true,
      underline: true,
      textAlign: 'center',
    },
    signatoryRole: {
      fontFamily: '"Times New Roman", Times, serif',
      fontSizePx: 13.5,
      color: '#000000',
      bold: false,
      textAlign: 'center',
    },
  },
  customTexts: {},
};

export const DEFAULT_DOCUMENT_FORMAT: DocumentFormatSettings = {
  weekly: DEFAULT_WEEKLY_FORMAT,
  receipt: DEFAULT_RECEIPT_FORMAT,
  weeklyPeriodOverrides: {},
};

export function cloneWeeklyFormat(fmt: WeeklyDocumentFormat): WeeklyDocumentFormat {
  return JSON.parse(JSON.stringify(fmt)) as WeeklyDocumentFormat;
}

export function cloneReceiptFormat(fmt: ReceiptDocumentFormat): ReceiptDocumentFormat {
  return JSON.parse(JSON.stringify(fmt)) as ReceiptDocumentFormat;
}

export function mergeWeeklyFormat(
  partial?: Partial<WeeklyDocumentFormat>
): WeeklyDocumentFormat {
  return {
    paper: { ...DEFAULT_WEEKLY_FORMAT.paper, ...(partial?.paper ?? {}) },
    table: {
      ...DEFAULT_WEEKLY_FORMAT.table,
      ...(partial?.table ?? {}),
      columnWidths: {
        ...DEFAULT_WEEKLY_FORMAT.table.columnWidths,
        ...(partial?.table?.columnWidths ?? {}),
      },
    },
    elements: {
      ...DEFAULT_WEEKLY_FORMAT.elements,
      ...(partial?.elements ?? {}),
    },
  };
}

export function mergeReceiptFormat(
  partial?: Partial<ReceiptDocumentFormat>
): ReceiptDocumentFormat {
  return {
    paper: { ...DEFAULT_RECEIPT_FORMAT.paper, ...(partial?.paper ?? {}) },
    table: { ...DEFAULT_RECEIPT_FORMAT.table, ...(partial?.table ?? {}) },
    elements: {
      ...DEFAULT_RECEIPT_FORMAT.elements,
      ...(partial?.elements ?? {}),
    },
    customTexts: {
      ...(partial?.customTexts ?? {}),
    },
  };
}

export function mergeDocumentFormatSettings(
  partial?: Partial<DocumentFormatSettings>,
  legacyPrint?: ChurchSettings['print']
): DocumentFormatSettings {
  const baseWeekly = mergeWeeklyFormat(partial?.weekly);
  if (!partial?.weekly && legacyPrint) {
    const preset: PaperPreset =
      legacyPrint.paperSize === 'F4'
        ? 'F4'
        : legacyPrint.paperSize === 'Letter'
        ? 'Letter'
        : 'A4';
    const dims = PAPER_PRESETS[preset];
    baseWeekly.paper = {
      preset,
      orientation: legacyPrint.orientation ?? 'portrait',
      widthMm: dims.widthMm,
      heightMm: dims.heightMm,
      marginTopMm: legacyPrint.marginMm ?? 10,
      marginBottomMm: legacyPrint.marginMm ?? 10,
      marginLeftMm: legacyPrint.marginMm ?? 10,
      marginRightMm: legacyPrint.marginMm ?? 10,
    };
  }
  const overrides: Record<string, WeeklyDocumentFormat> = {};
  if (partial?.weeklyPeriodOverrides) {
    for (const [k, v] of Object.entries(partial.weeklyPeriodOverrides)) {
      if (v) overrides[k] = mergeWeeklyFormat(v);
    }
  }
  return {
    weekly: baseWeekly,
    receipt: mergeReceiptFormat(partial?.receipt),
    weeklyPeriodOverrides: overrides,
  };
}

export function getEffectiveWeeklyFormat(
  settings: ChurchSettings,
  recordOrPeriodKey?: Pick<WeeklyRecord, 'periodKey'> | string
): WeeklyDocumentFormat {
  const df = settings.documentFormat;
  const periodKey =
    typeof recordOrPeriodKey === 'string'
      ? recordOrPeriodKey
      : recordOrPeriodKey?.periodKey;
  if (periodKey && df?.weeklyPeriodOverrides?.[periodKey]) {
    return mergeWeeklyFormat(df.weeklyPeriodOverrides[periodKey]);
  }
  return mergeWeeklyFormat(df?.weekly);
}

export function getEffectiveReceiptFormat(settings: ChurchSettings): ReceiptDocumentFormat {
  return mergeReceiptFormat(settings.documentFormat?.receipt);
}

export function getEffectivePaperDimensionsMm(paper: PaperLayoutConfig): {
  widthMm: number;
  heightMm: number;
} {
  const w = Math.max(50, Number(paper.widthMm) || 210);
  const h = Math.max(50, Number(paper.heightMm) || 297);
  if (paper.orientation === 'landscape') {
    return w >= h ? { widthMm: w, heightMm: h } : { widthMm: h, heightMm: w };
  }
  return w <= h ? { widthMm: w, heightMm: h } : { widthMm: h, heightMm: w };
}

export function resolveElementStyle(
  ...layers: Array<TextElementStyle | undefined>
): TextElementStyle {
  const merged: TextElementStyle = {};
  for (const layer of layers) {
    if (!layer) continue;
    if (layer.fontFamily !== undefined && layer.fontFamily !== '') {
      merged.fontFamily = layer.fontFamily;
    }
    if (layer.fontSizePx !== undefined && Number.isFinite(layer.fontSizePx)) {
      merged.fontSizePx = layer.fontSizePx;
    }
    if (layer.color !== undefined && layer.color !== '') {
      merged.color = layer.color;
    }
    if (layer.bold !== undefined) {
      merged.bold = layer.bold;
    }
    if (layer.italic !== undefined) {
      merged.italic = layer.italic;
    }
    if (layer.underline !== undefined) {
      merged.underline = layer.underline;
    }
    if (layer.textAlign !== undefined) {
      merged.textAlign = layer.textAlign;
    }
    if (layer.lineHeight !== undefined && Number.isFinite(layer.lineHeight)) {
      merged.lineHeight = layer.lineHeight;
    }
    if (layer.letterSpacingPx !== undefined && Number.isFinite(layer.letterSpacingPx)) {
      merged.letterSpacingPx = layer.letterSpacingPx;
    }
    if (layer.backgroundColor !== undefined && layer.backgroundColor !== '') {
      merged.backgroundColor = layer.backgroundColor;
    }
    if (layer.offsetX !== undefined && Number.isFinite(layer.offsetX)) {
      merged.offsetX = layer.offsetX;
    }
    if (layer.offsetY !== undefined && Number.isFinite(layer.offsetY)) {
      merged.offsetY = layer.offsetY;
    }
    if (layer.marginTopPx !== undefined && Number.isFinite(layer.marginTopPx)) {
      merged.marginTopPx = layer.marginTopPx;
    }
    if (layer.marginBottomPx !== undefined && Number.isFinite(layer.marginBottomPx)) {
      merged.marginBottomPx = layer.marginBottomPx;
    }
  }
  return merged;
}

export function styleToCss(style: TextElementStyle, scale = 1): CSSProperties {
  const css: CSSProperties = {};
  if (style.fontFamily) css.fontFamily = style.fontFamily;
  if (style.fontSizePx !== undefined && Number.isFinite(style.fontSizePx)) {
    css.fontSize = `${Math.max(4, style.fontSizePx * scale)}px`;
  }
  if (style.color) css.color = style.color;
  if (style.bold !== undefined) css.fontWeight = style.bold ? 700 : 400;
  if (style.italic !== undefined) css.fontStyle = style.italic ? 'italic' : 'normal';
  if (style.underline !== undefined) {
    css.textDecorationLine = style.underline ? 'underline' : 'none';
  }
  if (style.textAlign) css.textAlign = style.textAlign;
  if (style.lineHeight !== undefined && Number.isFinite(style.lineHeight)) {
    css.lineHeight = style.lineHeight;
  }
  if (style.letterSpacingPx !== undefined && Number.isFinite(style.letterSpacingPx)) {
    css.letterSpacing = `${style.letterSpacingPx}px`;
  }
  if (style.backgroundColor) css.backgroundColor = style.backgroundColor;
  const ox = style.offsetX !== undefined && Number.isFinite(style.offsetX) ? style.offsetX : 0;
  const oy = style.offsetY !== undefined && Number.isFinite(style.offsetY) ? style.offsetY : 0;
  if (ox !== 0 || oy !== 0) {
    css.transform = `translate(${ox}px, ${oy}px)`;
    css.position = 'relative';
  }
  if (style.marginTopPx !== undefined && Number.isFinite(style.marginTopPx)) {
    css.marginTop = `${style.marginTopPx}px`;
  }
  if (style.marginBottomPx !== undefined && Number.isFinite(style.marginBottomPx)) {
    css.marginBottom = `${style.marginBottomPx}px`;
  }
  return css;
}

export function getWeeklySectionKey(sectionId: string): WeeklyElementKey | undefined {
  switch (sectionId.toUpperCase()) {
    case 'A':
      return 'sectionA';
    case 'B':
      return 'sectionB';
    case 'C':
      return 'sectionC';
    case 'D':
      return 'sectionD';
    case 'E':
      return 'sectionE';
    case 'F':
      return 'sectionF';
    case 'G':
      return 'sectionG';
    case 'H':
      return 'sectionH';
    default:
      return undefined;
  }
}

export function weeklyElCss(
  fmt: WeeklyDocumentFormat,
  key: WeeklyElementKey,
  options?: { sectionId?: string; scale?: number; baseFallback?: TextElementStyle }
): CSSProperties {
  const secKey = options?.sectionId ? getWeeklySectionKey(options.sectionId) : undefined;
  const resolved = resolveElementStyle(
    fmt.elements.all,
    options?.baseFallback,
    fmt.elements[key],
    secKey && secKey !== key ? fmt.elements[secKey] : undefined
  );
  return styleToCss(resolved, options?.scale ?? 1);
}

export function receiptElCss(
  fmt: ReceiptDocumentFormat,
  key: ReceiptElementKey,
  options?: {
    scale?: number;
    baseFallback?: TextElementStyle;
    groupFallbackKey?: ReceiptElementKey;
  }
): CSSProperties {
  const resolved = resolveElementStyle(
    fmt.elements.all,
    options?.baseFallback,
    options?.groupFallbackKey ? fmt.elements[options.groupFallbackKey] : undefined,
    fmt.elements[key]
  );
  return styleToCss(resolved, options?.scale ?? 1);
}

const DYNAMIC_STYLE_ID = 'bnkp-dynamic-page-style';

/**
 * Injects an exact @page CSS rule matching the configured paper width/height,
 * orientation, and individual top/right/bottom/left margins so browser Print
 * and Save as PDF apply them accurately.
 */
export function applyDynamicPrintPageStyle(paper: PaperLayoutConfig): void {
  if (typeof document === 'undefined') return;
  const { widthMm, heightMm } = getEffectivePaperDimensionsMm(paper);
  const top = Math.max(0, Number(paper.marginTopMm) || 0);
  const right = Math.max(0, Number(paper.marginRightMm) || 0);
  const bottom = Math.max(0, Number(paper.marginBottomMm) || 0);
  const left = Math.max(0, Number(paper.marginLeftMm) || 0);

  let styleEl = document.getElementById(DYNAMIC_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = DYNAMIC_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `
    @page {
      size: ${widthMm}mm ${heightMm}mm;
      margin: ${top}mm ${right}mm ${bottom}mm ${left}mm;
    }
    @media print {
      .print-sheet {
        width: 100% !important;
        min-height: auto !important;
        padding: 0 !important;
        margin: 0 !important;
        max-width: 100% !important;
      }
    }
  `;
}

export function clearDynamicPrintPageStyle(): void {
  if (typeof document === 'undefined') return;
  const styleEl = document.getElementById(DYNAMIC_STYLE_ID);
  if (styleEl) styleEl.remove();
}
