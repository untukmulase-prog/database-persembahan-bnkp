import type { ChurchSettings } from '../types/church';
import type { TextElementStyle } from '../types/documentFormat';
import { ChurchLogo } from './ChurchLogo';

interface LetterheadProps {
  settings: ChurchSettings;
  compact?: boolean;
  styleOverride?: TextElementStyle;
  textOverrides?: {
    synodName?: string;
    churchName?: string;
    resortName?: string;
  };
}

export function Letterhead({
  settings,
  compact = false,
  styleOverride,
  textOverrides,
}: LetterheadProps) {
  const { identity, media } = settings;
  const logoSize = compact ? Math.min(54, media.logoSizePx) : media.logoSizePx;
  const showLogo = media.showLogoInKop ?? true;
  const logoPos = media.logoPosition ?? 'left';

  const synodText = textOverrides?.synodName?.trim() || identity.synodName;
  const churchText = textOverrides?.churchName?.trim() || identity.churchName;
  const resortText = textOverrides?.resortName?.trim() || identity.resortName;

  const baseFont = styleOverride?.fontFamily || settings.appearance.kopFontFamily || 'Playfair Display';
  const baseColor = styleOverride?.color || settings.appearance.kopFontColor || '#0A2463';
  const baseWeight =
    styleOverride?.bold !== undefined
      ? styleOverride.bold
        ? 700
        : 400
      : (settings.appearance.kopFontBold ?? true)
      ? 700
      : 500;
  const baseAlign = styleOverride?.textAlign || 'center';
  const baseSize =
    styleOverride?.fontSizePx !== undefined && Number.isFinite(styleOverride.fontSizePx)
      ? styleOverride.fontSizePx
      : compact
      ? Math.min(20, Math.max(14, (settings.appearance.kopFontSizePx ?? 18) - 2))
      : (settings.appearance.kopFontSizePx ?? 20);
  const synodSize =
    styleOverride?.fontSizePx !== undefined && Number.isFinite(styleOverride.fontSizePx)
      ? Math.max(8, Math.round(styleOverride.fontSizePx * 0.72 * 10) / 10)
      : compact
      ? 11
      : 13;

  const ox = styleOverride?.offsetX !== undefined && Number.isFinite(styleOverride.offsetX) ? styleOverride.offsetX : 0;
  const oy = styleOverride?.offsetY !== undefined && Number.isFinite(styleOverride.offsetY) ? styleOverride.offsetY : 0;

  const sharedKopStyle = {
    fontFamily: baseFont,
    color: baseColor,
    fontWeight: baseWeight,
    fontStyle: styleOverride?.italic ? 'italic' : 'normal',
    textDecorationLine: styleOverride?.underline ? 'underline' : 'none',
    lineHeight: styleOverride?.lineHeight ?? 1.25,
    letterSpacing:
      styleOverride?.letterSpacingPx !== undefined
        ? `${styleOverride.letterSpacingPx}px`
        : undefined,
  } as const;

  const titleBlock = (
    <div
      className="flex-1 leading-tight"
      style={{
        textAlign: baseAlign,
        backgroundColor: styleOverride?.backgroundColor || undefined,
      }}
    >
      <p
        style={{
          ...sharedKopStyle,
          fontSize: `${synodSize}px`,
        }}
        className="tracking-wider uppercase"
      >
        {synodText}
      </p>
      <h2
        style={{
          ...sharedKopStyle,
          fontSize: `${baseSize}px`,
        }}
        className="tracking-wide mt-0.5 leading-tight"
      >
        {churchText} {resortText}
      </h2>
    </div>
  );

  return (
    <div
      className={`border-b-[3px] border-double border-[#0B2D5B] ${compact ? 'pb-3 mb-3' : 'pb-4 mb-5'}`}
      style={{
        transform: ox !== 0 || oy !== 0 ? `translate(${ox}px, ${oy}px)` : undefined,
        position: ox !== 0 || oy !== 0 ? 'relative' : undefined,
        marginTop: styleOverride?.marginTopPx !== undefined ? `${styleOverride.marginTopPx}px` : undefined,
        marginBottom: styleOverride?.marginBottomPx !== undefined ? `${styleOverride.marginBottomPx}px` : undefined,
      }}
    >
      {logoPos === 'center' ? (
        <div className="flex flex-col items-center gap-2">
          {showLogo && <ChurchLogo logoDataUrl={media.logoDataUrl} size={logoSize} />}
          {titleBlock}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4">
          {showLogo && logoPos === 'left' ? (
            <ChurchLogo logoDataUrl={media.logoDataUrl} size={logoSize} />
          ) : (
            <div style={{ width: logoSize }} className="shrink-0" aria-hidden="true" />
          )}

          {titleBlock}

          {showLogo && logoPos === 'right' ? (
            <ChurchLogo logoDataUrl={media.logoDataUrl} size={logoSize} />
          ) : (
            <div style={{ width: logoSize }} className="shrink-0" aria-hidden="true" />
          )}
        </div>
      )}

      <div className="mt-2.5 h-[2px] w-full bg-[#C9A227]" />
    </div>
  );
}
