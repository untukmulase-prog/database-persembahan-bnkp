import * as XLSX from 'xlsx';
import type { ChurchSettings, ReceiptRecord, WeeklyRecord } from '../types/church';
import { resolveSignatories } from './signatures';
import {
  entryKey,
  formatDateId,
  getRecordGrandTotal,
  getSectionSubtotal,
  getSubGroupSubtotal,
  toTerbilang,
} from './format';

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
}

export function exportWeeklyRecordToXlsx(
  record: WeeklyRecord,
  settings: ChurchSettings
): string {
  const wb = XLSX.utils.book_new();
  const rows: (string | number | { f: string; t: 'n' })[][] = [];

  if (settings.excel.includeHeaderKop) {
    rows.push([settings.identity.synodName]);
    rows.push([`${settings.identity.churchName} ${settings.identity.resortName}`]);
    rows.push([]);
  }

  rows.push(['CATATAN PERSEMBAHAN KEBAKTIAN MINGGU/HARI BESAR GEREJAWI']);
  rows.push(['BUKTI PENERIMAAN PERSEMBAHAN KEBAKTIAN MINGGU']);
  rows.push([]);

  // Exact 5-column header matching Word source specification:
  // Hari/Tanggal | No | Jenis persembahan | Jumlah | Keterangan
  rows.push([
    'Hari/Tanggal',
    'No',
    'Jenis persembahan',
    'Jumlah',
    'Keterangan',
  ]);

  const activeSections = settings.tableStructure.filter((s) => s.active);
  const subtotalExcelRows: number[] = [];

  activeSections.forEach((section, secIdx) => {
    const prevSec = secIdx > 0 ? activeSections[secIdx - 1] : null;
    if (section.id === 'H' && prevSec?.id === 'G') {
      rows.push(['', '', '', '', '']);
    }

    // Section banner row
    rows.push([`${section.code}. ${section.title}`, '', '', '', '']);

    const activeItems = section.items.filter((i) => i.active);
    const dataItemExcelRows: number[] = [];
    const groupItemExcelRows: Record<string, number[]> = {};

    activeItems.forEach((item) => {
      if (item.rowType === 'subHeader') {
        rows.push(['', item.code, item.label, '', '']);
        return;
      }
      if (item.rowType === 'subTotal') {
        const gRows = item.subGroupId ? groupItemExcelRows[item.subGroupId] ?? [] : [];
        const sgVal = item.subGroupId ? getSubGroupSubtotal(record, section, item.subGroupId) : 0;
        if (settings.excel.useExcelFormulas && gRows.length > 0) {
          rows.push([
            '',
            '',
            item.label,
            { f: `SUM(${gRows.map((r) => `D${r}`).join(',')})`, t: 'n' },
            '',
          ]);
        } else {
          rows.push(['', '', item.label, sgVal, '']);
        }
        return;
      }
      const entry = record.entries[entryKey(section.id, item.id)];
      const rowDate = entry?.date || record.date;
      const amount = entry?.amount ?? 0;
      rows.push([
        rowDate ? formatDateId(rowDate, 'short-id', true) : '',
        item.code,
        item.label,
        amount,
        entry?.note ?? '',
      ]);
      const excelRowNum = rows.length;
      dataItemExcelRows.push(excelRowNum);
      if (item.subGroupId) {
        if (!groupItemExcelRows[item.subGroupId]) groupItemExcelRows[item.subGroupId] = [];
        groupItemExcelRows[item.subGroupId].push(excelRowNum);
      }
    });

    const subtotalVal = getSectionSubtotal(record, section);
    const subtotalText = section.subtotalLabel || 'Jumlah';

    if (settings.excel.useExcelFormulas && dataItemExcelRows.length > 0) {
      rows.push([
        '',
        '',
        subtotalText,
        { f: `SUM(${dataItemExcelRows.map((r) => `D${r}`).join(',')})`, t: 'n' },
        '',
      ]);
    } else {
      rows.push(['', '', subtotalText, subtotalVal, '']);
    }
    subtotalExcelRows.push(rows.length); // 1-indexed row of this section subtotal
  });

  const grandTotalVal = getRecordGrandTotal(record, settings.tableStructure);
  if (settings.excel.useExcelFormulas && subtotalExcelRows.length > 0) {
    const formula = subtotalExcelRows.map((r) => `D${r}`).join('+');
    rows.push([
      'JUMALAH TOTAL A-B-C-D-E-F-G-H',
      '',
      '',
      { f: formula, t: 'n' },
      '',
    ]);
  } else {
    rows.push([
      'JUMALAH TOTAL A-B-C-D-E-F-G-H',
      '',
      '',
      grandTotalVal,
      '',
    ]);
  }

  rows.push([
    'Terbilang',
    '',
    toTerbilang(grandTotalVal, settings.currency.terbilangSuffix),
    '',
    '',
  ]);

  if (record.notes) {
    rows.push([]);
    rows.push(['Catatan Tambahan', '', record.notes, '', '']);
  }

  if (settings.excel.includeSignatureRows) {
    const sigs = resolveSignatories(settings);
    rows.push([]);
    rows.push(['Yang Menerima,', '', 'Petugas Kolekto 1,', '', 'Petugas Kolekto 2,']);
    rows.push([]);
    rows.push([]);
    rows.push([sigs.sekretaris.name, '', sigs.kolektor1.name, '', sigs.kolektor2.name]);
    rows.push([sigs.sekretaris.roleLabel, '', '', '', '']);
    rows.push([]);
    rows.push(['', '', 'Dibenarkan Oleh,', '', '']);
    rows.push([]);
    rows.push([]);
    rows.push(['', '', sigs.ketuaBpmj.name, '', '']);
    rows.push(['', '', sigs.ketuaBpmj.roleLabel, '', '']);
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 22 }, // Hari/Tanggal
    { wch: 9 },  // Nomor
    { wch: 44 }, // Jenis Persembahan
    { wch: 20 }, // Jumlah
    { wch: 34 }, // Keterangan
  ];

  // Apply currency number format to column D numeric cells
  const range = XLSX.utils.decode_range(ws['!ref'] ?? 'A1:E1');
  for (let R = 0; R <= range.e.r; R++) {
    const cellRef = XLSX.utils.encode_cell({ r: R, c: 3 });
    const cell = ws[cellRef];
    if (cell && cell.t === 'n') {
      cell.z = '#,##0';
    }
  }

  XLSX.utils.book_append_sheet(wb, ws, 'Catatan Mingguan A-H');

  if (settings.excel.includeSummarySheet) {
    const summaryRows: (string | number)[][] = [
      ['RINGKASAN PERSEMBAHAN PER BAGIAN (A s/d H)'],
      ['Tanggal', formatDateId(record.date, 'long-id')],
      [],
      ['Kode', 'Bagian', `Jumlah (${settings.currency.symbol})`, 'Persentase (%)'],
    ];
    activeSections.forEach((sec) => {
      const sub = getSectionSubtotal(record, sec);
      const pct = grandTotalVal > 0 ? Number(((sub / grandTotalVal) * 100).toFixed(1)) : 0;
      summaryRows.push([sec.code, `${sec.code}. ${sec.title}`, sub, pct]);
    });
    summaryRows.push(['', 'JUMLAH TOTAL', grandTotalVal, 100]);
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary['!cols'] = [{ wch: 10 }, { wch: 40 }, { wch: 22 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan A-H');
  }

  const fileStamp = record.date || record.periodKey || 'Minggu_5';
  const fileName = `${sanitizeFileName(settings.excel.filePrefix)}_${fileStamp}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}

export function exportRecapToXlsx(
  records: WeeklyRecord[],
  periodLabel: string,
  settings: ChurchSettings,
  signingDate?: string
): string {
  const wb = XLSX.utils.book_new();
  const activeSections = settings.tableStructure.filter((s) => s.active);

  const headerRow = [
    'No.',
    'Hari/Tanggal',
    ...activeSections.map((s) => `${s.code}. ${s.title}`),
    'Jumlah Total',
  ];

  const rows: (string | number)[][] = [
    [settings.identity.synodName],
    [`${settings.identity.churchName} ${settings.identity.resortName}`],
    [`REKAPITULASI PERSEMBAHAN — ${periodLabel.toUpperCase()}`],
    [],
    headerRow,
  ];

  const sectionTotals = activeSections.map(() => 0);
  let grandTotalAll = 0;

  records.forEach((rec, idx) => {
    const secVals = activeSections.map((s, sIdx) => {
      const val = getSectionSubtotal(rec, s);
      sectionTotals[sIdx] += val;
      return val;
    });
    const rowTotal = secVals.reduce((a, b) => a + b, 0);
    grandTotalAll += rowTotal;
    rows.push([
      idx + 1,
      formatDateId(rec.date, 'short-id', true),
      ...secVals,
      rowTotal,
    ]);
  });

  rows.push([
    '',
    'TOTAL KESELURUHAN',
    ...sectionTotals,
    grandTotalAll,
  ]);

  if (settings.showSignaturesInPrint) {
    const sigs = resolveSignatories(settings);
    const totalCols = headerRow.length;
    const place = (settings.print.placeOfSigning || 'Dima Muzoi').trim() || 'Dima Muzoi';
    const rawDate =
      signingDate ||
      records.filter((r) => r.date).slice(-1)[0]?.date ||
      new Date().toISOString().slice(0, 10);
    const dateParts = rawDate.split('-').map(Number);
    const formattedDate =
      dateParts.length === 3 && !dateParts.some(isNaN)
        ? `${String(dateParts[2]).padStart(2, '0')} ${formatDateId(rawDate, 'long-id').replace(/^\d+\s+/, '')}`
        : formatDateId(rawDate, 'long-id');

    const colLeft = 0;
    const colMid = Math.max(2, Math.floor(totalCols / 2) - 1);
    const colRight = Math.max(colMid + 2, totalCols - 2);

    const makeSigRow = (left: string, mid: string, right: string) => {
      const r: (string | number)[] = Array(totalCols).fill('');
      r[colLeft] = left;
      r[colMid] = mid;
      r[colRight] = right;
      return r;
    };

    const placeRow: (string | number)[] = Array(totalCols).fill('');
    placeRow[Math.max(0, totalCols - 2)] = `${place}, ${formattedDate}`;

    rows.push([]);
    rows.push(placeRow);
    rows.push(makeSigRow('Mengetahui,', 'Dibenarkan Oleh', 'Yang Menyetor,'));
    rows.push([]);
    rows.push([]);
    rows.push([]);
    rows.push(makeSigRow(sigs.ketuaMajelis.name, sigs.ketuaBpmj.name, sigs.sekretaris.name));
    rows.push(
      makeSigRow(sigs.ketuaMajelis.roleLabel, sigs.ketuaBpmj.roleLabel, sigs.sekretaris.roleLabel)
    );
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 22 },
    ...activeSections.map(() => ({ wch: 18 })),
    { wch: 22 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Rekap Persembahan');
  const fileName = `${sanitizeFileName(settings.excel.filePrefix)}_Rekap_${sanitizeFileName(periodLabel)}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}

export function exportReceiptsToXlsx(
  receipts: ReceiptRecord[],
  settings: ChurchSettings
): string {
  const wb = XLSX.utils.book_new();
  const rows: (string | number)[][] = [
    [settings.identity.synodName],
    [`${settings.identity.churchName} ${settings.identity.resortName}`],
    ['REGISTER BUKTI TANDA TERIMA'],
    [],
    [
      'No.',
      'No. Bukti',
      'Hari/Tanggal',
      'Telah Terima Dari',
      'Lingkungan / Alamat',
      'Jenis Persembahan',
      'Untuk Keperluan',
      'Metode',
      'Referensi',
      `Jumlah (${settings.currency.symbol})`,
      'Penerima',
    ],
  ];

  let total = 0;
  receipts.forEach((r, idx) => {
    total += r.amount;
    rows.push([
      idx + 1,
      r.receiptNumber,
      formatDateId(r.date, 'short-id', true),
      r.receivedFrom,
      r.addressOrSector,
      r.categoryName,
      r.purpose,
      r.paymentMethod,
      r.bankReference || '-',
      r.amount,
      r.receiverName,
    ]);
  });

  rows.push(['', '', '', '', '', '', '', '', 'JUMLAH TOTAL', total, '']);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 22 },
    { wch: 20 },
    { wch: 28 },
    { wch: 22 },
    { wch: 22 },
    { wch: 36 },
    { wch: 15 },
    { wch: 20 },
    { wch: 18 },
    { wch: 22 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Bukti Tanda Terima');
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = `Bukti_Tanda_Terima_BNKP_Dima_Muzoi_${dateStamp}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}
