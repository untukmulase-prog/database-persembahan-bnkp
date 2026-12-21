import type { ChurchSettings, ReceiptRecord, WeeklyRecord } from '../types/church';
import { resolveSignatories } from './signatures';
import {
  entryKey,
  formatCurrency,
  formatDateId,
  formatNumberPlain,
  getRecordGrandTotal,
  getSectionSubtotal,
  getSubGroupSubtotal,
  toTerbilang,
} from './format';

function escapeHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadDocFile(htmlContent: string, fileName: string): void {
  const fullHtml = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(fileName)}</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; color: #0F1E36; }
    .kop { text-align: center; border-bottom: 3px double #0B2D5B; padding-bottom: 8px; margin-bottom: 14px; }
    .kop h2 { margin: 0; font-size: 13pt; color: #0B2D5B; }
    .kop h1 { margin: 2px 0; font-size: 15pt; color: #0B2D5B; }
    .kop p { margin: 2px 0; font-size: 9.5pt; color: #334155; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { background: #0B2D5B; color: #ffffff; border: 1px solid #0B2D5B; padding: 5px; font-size: 9.5pt; }
    td { border: 1px solid #475569; padding: 4px 6px; font-size: 9.5pt; }
    .sec td { background: #E3ECF5; font-weight: bold; color: #0B2D5B; }
    .sub td { background: #FBF5E1; font-weight: bold; color: #0B2D5B; }
    .grand td { background: #0B2D5B; color: #ffffff; font-weight: bold; }
    .num { text-align: right; white-space: nowrap; }
    .center { text-align: center; }
    .sig-table { width: 100%; table-layout: fixed; border-collapse: collapse; margin-top: 18px; }
    .sig-table td { border: none; text-align: center; padding: 6px 8px; vertical-align: top; width: 33.33%; }
  </style>
</head>
<body>
${htmlContent}
</body>
</html>`;

  const blob = new Blob(['\ufeff', fullHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportWeeklyRecordToWord(
  record: WeeklyRecord,
  settings: ChurchSettings
): string {
  const activeSections = settings.tableStructure.filter((s) => s.active);
  const page1Sections = activeSections.filter((s) =>
    s.pageNumber ? s.pageNumber === 1 : s.id === 'A' || s.id === 'B' || s.id === 'C'
  );
  const page2Sections = activeSections.filter((s) =>
    s.pageNumber ? s.pageNumber === 2 : !['A', 'B', 'C'].includes(s.id)
  );
  const grandTotal = getRecordGrandTotal(record, settings.tableStructure);
  const sigs = resolveSignatories(settings);

  const buildRows = (sections: typeof activeSections) =>
    sections
      .map((sec, secIdx) => {
        const sub = getSectionSubtotal(record, sec);
        const currencyLabel = sec.id === 'H' ? 'RP' : settings.currency.symbol;
        const prevSec = secIdx > 0 ? sections[secIdx - 1] : null;
        const spacer =
          sec.id === 'H' && prevSec?.id === 'G'
            ? '<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td></tr>'
            : '';

        const itemRows = sec.items
          .filter((i) => i.active)
          .map((item) => {
            if (item.rowType === 'subHeader') {
              return `
                <tr>
                  <td></td>
                  <td class="center">${escapeHtml(item.code)}</td>
                  <td style="${sec.id === 'H' ? 'font-weight:bold;' : ''}">${escapeHtml(item.label)}</td>
                  <td></td>
                  <td></td>
                </tr>`;
            }
            if (item.rowType === 'subTotal') {
              const sgVal = item.subGroupId
                ? getSubGroupSubtotal(record, sec, item.subGroupId)
                : 0;
              return `
                <tr class="sub">
                  <td></td>
                  <td></td>
                  <td><em>${escapeHtml(item.label)}</em></td>
                  <td class="num">${escapeHtml(currencyLabel)}${sgVal > 0 ? ' ' + escapeHtml(formatNumberPlain(sgVal, settings.currency.thousandSeparator)) : ''}</td>
                  <td></td>
                </tr>`;
            }
            const entry = record.entries[entryKey(sec.id, item.id)];
            const rowDate = entry?.date || record.date;
            const amount = entry?.amount ?? 0;
            const showRp = item.showRp !== false || amount > 0;
            return `
              <tr>
                <td>${rowDate ? escapeHtml(formatDateId(rowDate, 'short-id', true)) : ''}</td>
                <td class="center">${escapeHtml(item.code)}</td>
                <td>${escapeHtml(item.label || '')}&nbsp;</td>
                <td class="num">${showRp ? escapeHtml(currencyLabel) : ''}${amount > 0 ? ' ' + escapeHtml(formatNumberPlain(amount, settings.currency.thousandSeparator)) : ''}</td>
                <td>${escapeHtml(entry?.note ?? '')}</td>
              </tr>`;
          })
          .join('');

        return `
          ${spacer}
          <tr class="sec">
            <td colspan="5">${escapeHtml(sec.code)}. ${escapeHtml(sec.title)}</td>
          </tr>
          ${itemRows}
          <tr class="sub">
            <td></td>
            <td></td>
            <td>${escapeHtml(sec.subtotalLabel || 'Jumlah')}</td>
            <td class="num">${escapeHtml(currencyLabel)}${sub > 0 ? ' ' + escapeHtml(formatNumberPlain(sub, settings.currency.thousandSeparator)) : ''}</td>
            <td></td>
          </tr>`;
      })
      .join('');

  const html = `
    <div class="kop">
      <h2>${escapeHtml(settings.identity.synodName)}</h2>
      <h1>${escapeHtml(settings.identity.churchName)} ${escapeHtml(settings.identity.resortName)}</h1>
    </div>
    <h3 style="text-align:center;color:#000000;margin:4px 0 2px;">CATATAN PERSEMBAHAN KEBAKTIAN MINGGU/HARI BESAR GEREJAWI</h3>
    <p style="text-align:center;font-weight:bold;color:#000000;margin:0 0 8px;">BUKTI PENERIMAAN PERSEMBAHAN KEBAKTIAN MINGGU</p>
    <table>
      <thead>
        <tr>
          <th style="width:19%">Hari/Tanggal</th>
          <th style="width:6%">No</th>
          <th>Jenis persembahan</th>
          <th style="width:18%">Jumlah</th>
          <th style="width:20%">Keterangan</th>
        </tr>
      </thead>
      <tbody>
        ${buildRows(page1Sections)}
      </tbody>
    </table>
    <br style="page-break-before:always;" />
    <table>
      <tbody>
        ${buildRows(page2Sections)}
        <tr class="grand">
          <td colspan="3">JUMALAH TOTAL A-B-C-D-E-F-G-H</td>
          <td class="num">RP ${escapeHtml(formatNumberPlain(grandTotal, settings.currency.thousandSeparator))}</td>
          <td></td>
        </tr>
      </tbody>
    </table>
    <p style="background:#FBF5E1;border:1px solid #000000;padding:6px;margin-top:6px;">
      <strong>Terbilang:</strong> <em># ${escapeHtml(toTerbilang(grandTotal, settings.currency.terbilangSuffix))} #</em>
    </p>
    <br style="page-break-before:always;" />
    <table class="sig-table">
      <tr>
        <td style="width:33.33%;text-align:center;">Yang Menerima,<br/><br/><br/><br/><u><strong>${escapeHtml(sigs.sekretaris.name)}</strong></u><br/>${escapeHtml(sigs.sekretaris.roleLabel)}</td>
        <td style="width:33.33%;text-align:center;">Petugas Kolekto 1,<br/><br/><br/><br/><u><strong>${escapeHtml(sigs.kolektor1.name)}</strong></u></td>
        <td style="width:33.33%;text-align:center;">Petugas Kolekto 2,<br/><br/><br/><br/><u><strong>${escapeHtml(sigs.kolektor2.name)}</strong></u></td>
      </tr>
    </table>
    <table class="sig-table" style="margin-top:20px;">
      <tr>
        <td style="width:33.33%;"></td>
        <td style="width:33.33%;text-align:center;">Dibenarkan Oleh,<br/><br/><br/><br/><u><strong>${escapeHtml(sigs.ketuaBpmj.name)}</strong></u><br/>${escapeHtml(sigs.ketuaBpmj.roleLabel)}</td>
        <td style="width:33.33%;"></td>
      </tr>
    </table>`;

  const fileStamp = record.date || record.periodKey || 'Minggu_5';
  const fileName = `Catatan_Persembahan_BNKP_Dima_Muzoi_${fileStamp}.doc`;
  downloadDocFile(html, fileName);
  return fileName;
}

export function exportReceiptToWord(
  receipt: ReceiptRecord,
  settings: ChurchSettings
): string {
  const sigs = resolveSignatories(settings);

  const html = `
    <div class="kop">
      <h2>${escapeHtml(settings.identity.synodName)}</h2>
      <h1>${escapeHtml(settings.identity.churchName)} ${escapeHtml(settings.identity.resortName)}</h1>
    </div>
    <h2 style="text-align:center;color:#0B2D5B;text-decoration:underline;margin-bottom:4px;">${escapeHtml(settings.receiptTemplate.title)}</h2>
    <p style="text-align:center;font-weight:bold;color:#9E7B12;margin-top:0;">No. ${escapeHtml(receipt.receiptNumber)}</p>
    <p>${escapeHtml(settings.receiptTemplate.openingText)}</p>
    <table>
      <tr><td style="width:30%;font-weight:bold;">Telah Terima Dari</td><td><strong>${escapeHtml(receipt.receivedFrom)}</strong></td></tr>
      <tr><td style="font-weight:bold;">Lingkungan / Alamat</td><td>${escapeHtml(receipt.addressOrSector)}</td></tr>
      <tr><td style="font-weight:bold;">Jenis Persembahan</td><td>${escapeHtml(receipt.categoryName)}</td></tr>
      <tr><td style="font-weight:bold;">Untuk Keperluan</td><td>${escapeHtml(receipt.purpose)}</td></tr>
      <tr><td style="font-weight:bold;">Metode Pembayaran</td><td>${escapeHtml(receipt.paymentMethod)} ${receipt.bankReference ? `(${escapeHtml(receipt.bankReference)})` : ''}</td></tr>
      <tr class="sub"><td style="font-weight:bold;">JUMLAH UANG</td><td style="font-size:12pt;font-weight:bold;">${escapeHtml(formatCurrency(receipt.amount, settings))}</td></tr>
      <tr><td style="font-weight:bold;">Terbilang</td><td><em># ${escapeHtml(toTerbilang(receipt.amount, settings.currency.terbilangSuffix))} #</em></td></tr>
    </table>
    <p style="margin-top:10px;font-style:italic;">${escapeHtml(settings.receiptTemplate.closingText)}</p>
    <table class="sig-table">
      <tr>
        <td style="width:33.33%;text-align:center;">Mengetahui,<br/><br/><br/><br/><u><strong>${escapeHtml(sigs.ketuaBpmj.name)}</strong></u><br/>${escapeHtml(sigs.ketuaBpmj.roleLabel)}</td>
        <td style="width:33.33%;text-align:center;">Yang Menerima,<br/><br/><br/><br/><u><strong>${escapeHtml(sigs.bendahara.name)}</strong></u><br/>${escapeHtml(sigs.bendahara.roleLabel)}</td>
        <td style="width:33.33%;text-align:center;">Yang Menyetor,<br/><br/><br/><br/><u><strong>${escapeHtml(sigs.sekretaris.name)}</strong></u><br/>${escapeHtml(sigs.sekretaris.roleLabel)}</td>
      </tr>
    </table>`;

  const fileName = `Bukti_Tanda_Terima_BNKP_Dima_Muzoi_${receipt.date}.doc`;
  downloadDocFile(html, fileName);
  return fileName;
}
