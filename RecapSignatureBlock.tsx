import type { ChurchSettings } from '../types/church';
import { getMonthNameId, getTodayIso } from '../utils/format';
import { resolveSignatories } from '../utils/signatures';

interface RecapSignatureBlockProps {
  settings: ChurchSettings;
  signingDateIso?: string;
  compact?: boolean;
  forPrint?: boolean;
}

export function formatRecapSigningDate(isoDate?: string): string {
  const source = isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : getTodayIso();
  const [y, m, d] = source.split('-').map(Number);
  if (!y || !m || !d) return source;
  const paddedDay = String(d).padStart(2, '0');
  const monthName = getMonthNameId(m - 1);
  return `${paddedDay} ${monthName} ${y}`;
}

/**
 * Exact 3-column signature layout for Rekap Mingguan, Bulanan, dan Tahunan
 * matching the user's attached Word template:
 * - Top right: Dima Muzoi, DD Bulan YYYY
 * - Left:   Mengetahui,       / Yamani Waruwu S.Th / Ketua Majelis
 * - Middle: Dibenarkan Oleh   / KHRISTIAN LASE     / Ketua BPMJ
 * - Right:  Yang Menyetor,    / ALIRAN BERKAT LASE / Sekertaris BPMJ
 */
export function RecapSignatureBlock({
  settings,
  signingDateIso,
  compact = false,
  forPrint = false,
}: RecapSignatureBlockProps) {
  const sigs = resolveSignatories(settings);
  const place = (settings.print.placeOfSigning || 'Dima Muzoi').trim() || 'Dima Muzoi';
  const formattedDate = formatRecapSigningDate(signingDateIso);

  const stampPos = settings.media.stampPosition ?? 'center';
  const stampSize = compact ? Math.min(settings.media.stampSizePx ?? 64, 52) : (settings.media.stampSizePx ?? 64);

  const renderStamp = (slot: 'left' | 'center' | 'right') =>
    forPrint && settings.showStampInPrint && settings.media.stampDataUrl && stampPos === slot ? (
      <img
        src={settings.media.stampDataUrl}
        alt=""
        style={{ width: stampSize, height: stampSize }}
        className="pointer-events-none absolute -left-2 object-contain opacity-65"
      />
    ) : null;

  const sigSpaceCls = compact ? 'h-12' : 'h-16 sm:h-20';
  const textCls = compact ? 'text-[11px]' : 'text-xs sm:text-[13px]';
  const borderCls = forPrint ? 'border border-black/30' : 'border border-slate-200';

  return (
    <div
      className={
        forPrint
          ? 'mt-6 text-black'
          : 'rounded-xl border border-[#D4DFEC] bg-white shadow-sm overflow-hidden text-black'
      }
      style={{ pageBreakInside: 'avoid' }}
    >
      {/* Top Right: Place & Date */}
      <div
        className={`px-4 py-2 text-right font-bold ${textCls} ${
          forPrint ? 'border-b border-black/30' : 'border-b border-slate-200 bg-[#F8FAFC]'
        }`}
      >
        {place}, {formattedDate}
      </div>

      {/* 3-Column Signatory Table */}
      <div className="overflow-x-auto">
        <table className={`w-full min-w-[460px] table-fixed border-collapse text-center ${textCls}`}>
          <tbody>
            <tr>
              {/* Kolom Kiri: Mengetahui, — Yamani Waruwu S.Th — Ketua Majelis */}
              <td className={`w-1/3 align-top px-3 py-3 ${borderCls}`}>
                <p className="font-bold text-black">Mengetahui,</p>
                <div className={`${sigSpaceCls} flex items-center justify-center relative`}>
                  {sigs.ketuaMajelis.signatureDataUrl && (
                    <img
                      src={sigs.ketuaMajelis.signatureDataUrl}
                      alt=""
                      className="max-h-full object-contain"
                    />
                  )}
                  {renderStamp('left')}
                </div>
                <p className="font-bold text-black underline underline-offset-4">
                  {sigs.ketuaMajelis.name}
                </p>
                <p className="mt-0.5 text-black">{sigs.ketuaMajelis.roleLabel}</p>
              </td>

              {/* Kolom Tengah: Dibenarkan Oleh — KHRISTIAN LASE — Ketua BPMJ */}
              <td className={`w-1/3 align-top px-3 py-3 ${borderCls}`}>
                <p className="font-bold text-black">Dibenarkan Oleh</p>
                <div className={`${sigSpaceCls} flex items-center justify-center relative`}>
                  {sigs.ketuaBpmj.signatureDataUrl && (
                    <img
                      src={sigs.ketuaBpmj.signatureDataUrl}
                      alt=""
                      className="max-h-full object-contain"
                    />
                  )}
                  {renderStamp('center')}
                </div>
                <p className="font-bold text-black underline underline-offset-4">
                  {sigs.ketuaBpmj.name}
                </p>
                <p className="mt-0.5 text-black underline underline-offset-2">
                  {sigs.ketuaBpmj.roleLabel}
                </p>
              </td>

              {/* Kolom Kanan: Yang Menyetor, — ALIRAN BERKAT LASE — Sekertaris BPMJ */}
              <td className={`w-1/3 align-top px-3 py-3 ${borderCls}`}>
                <p className="font-bold text-black">Yang Menyetor,</p>
                <div className={`${sigSpaceCls} flex items-center justify-center relative`}>
                  {sigs.sekretaris.signatureDataUrl && (
                    <img
                      src={sigs.sekretaris.signatureDataUrl}
                      alt=""
                      className="max-h-full object-contain"
                    />
                  )}
                  {renderStamp('right')}
                </div>
                <p className="font-bold text-black underline underline-offset-4">
                  {sigs.sekretaris.name}
                </p>
                <p className="mt-0.5 text-black">{sigs.sekretaris.roleLabel}</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
