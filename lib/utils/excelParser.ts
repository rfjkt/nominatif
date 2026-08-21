import * as XLSX from 'xlsx';

export interface ParsedRow {
  satuan: string;
  nama: string;
  pangkat: string;
  nrp: string;
  jabatan: string;
  jumlah_hari: number;
  rowIndex: number;
  errors: string[];
}

export interface ParseResult {
  rows: ParsedRow[];
  totalRows: number;
  errorCount: number;
}

export function parseExcel(buffer: Buffer): ParseResult {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const rawData = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
  });

  if (rawData.length < 2) {
    return { rows: [], totalRows: 0, errorCount: 0 };
  }

  const rows: ParsedRow[] = [];
  
  let currentSatuan = 'TIDAK TERIDENTIFIKASI';
  let headerFound = false;

  for (let i = 0; i < rawData.length; i++) {
    const rawRow = rawData[i] as any[];
    const rowStr = rawRow.map(c => String(c ?? '').trim());
    
    // 1. Detect Header
    if (!headerFound) {
      if (rowStr.some(c => c.toUpperCase() === 'NAMA') && rowStr.some(c => c.toUpperCase() === 'PANGKAT')) {
        headerFound = true;
      }
      continue;
    }

    // 2. Skip numeric index row (1, 2, 3...) or empty rows
    const isIndexRow = rowStr.every(c => !isNaN(parseInt(c)) && parseInt(c) < 20) && rowStr.filter(c => c !== '').length > 3;
    const isEmpty = rowStr.every(c => c === '');
    if (isIndexRow || isEmpty) continue;

    // 3. Detect Data Row vs Satuan Row
    // Data row usually has a number in first or second column
    const col0 = parseInt(rowStr[0]);
    const col1 = parseInt(rowStr[1]);
    
    const isDataRow = !isNaN(col0) && !isNaN(col1);

    if (isDataRow) {
      const errors: string[] = [];
      
      const nama = rowStr[2] || '';
      const pangkat = rowStr[3] || '';
      const nrp = rowStr[4] || '';
      const jabStruktural = rowStr[5] || '';
      const jabPenugasan = rowStr[6] || '';
      const jmlHariStr = rowStr[7] || '1'; // Default 1 if missing
      
      const jabatan = [jabStruktural, jabPenugasan].filter(j => j).join(' / ');

      if (!nama) errors.push('Nama kosong');
      if (!nrp) errors.push('NRP kosong');
      if (!pangkat) errors.push('Pangkat kosong');
      
      let jumlah_hari = parseInt(jmlHariStr);
      if (isNaN(jumlah_hari) || jumlah_hari < 1) {
        jumlah_hari = 1;
      }

      rows.push({
        satuan: currentSatuan,
        nama,
        pangkat,
        nrp,
        jabatan,
        jumlah_hari,
        rowIndex: i + 1,
        errors,
      });
    } else {
      // It's likely a Satuan name row or a header label
      // If it has text in column A/B/C and most columns are empty
      const filledCols = rowStr.filter(c => c !== '');
      if (filledCols.length > 0 && filledCols.length <= 2) {
        const potentialSatuan = filledCols[0].toUpperCase();
        // Ignore "NO", "NAMA", etc if header detection failed or repeated
        if (!['NO', 'NO URUT', 'NAMA', 'PANGKAT', 'NRP', 'JABATAN', 'KET'].includes(potentialSatuan)) {
          currentSatuan = potentialSatuan;
        }
      }
    }
  }

  const errorCount = rows.filter((r) => r.errors.length > 0).length;
  return { rows, totalRows: rows.length, errorCount };
}

export function generateTemplate(): Buffer {
  const wb = XLSX.utils.book_new();
  
  // Headers matching the image
  const headers = [
    ['NO', 'NO URUT', 'NAMA', 'PANGKAT', 'NRP', 'JABATAN', '', 'JML HARI', 'KET'],
    ['', '', '', '', '', 'STRUKTURAL', 'PENUGASAN', '', ''],
    ['1', '2', '3', '4', '5', '6', '7', '8', '9']
  ];

  const data = [
    ['DITINTELKAM'], // Satuan separator
    ['1', '1', 'BOYKE SIREGAR, S.Sos.', 'KOMPOL', '75121201', 'KANIT 3 SUBDIT 3', 'PELAKSANA PAM', 3, ''],
    ['2', '2', 'WALYONO, S.H.', 'IPTU', '83061365', 'PANIT 3 SUBDIT 3', 'PELAKSANA PAM', 3, ''],
    ['DITRESKRIMUM'], // Another Satuan
    ['3', '1', 'INDRA HERNAWAN, SH', 'AKP', '75010646', 'PA SUBDITJATANRAS', 'PELAKSANA PAM', 3, ''],
  ];

  const wsData = [...headers, ...data];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Set column widths
  ws['!cols'] = [
    { wch: 5 }, { wch: 8 }, { wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 25 }, { wch: 25 }, { wch: 10 }, { wch: 10 }
  ];

  // Optional: Merges for headers (JABATAN spans F and G)
  ws['!merges'] = [
    { s: { r: 0, c: 5 }, e: { r: 0, c: 6 } }, // JABATAN merge
    { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } }, // NO
    { s: { r: 0, c: 1 }, e: { r: 1, c: 1 } }, // NO URUT
    { s: { r: 0, c: 2 }, e: { r: 1, c: 2 } }, // NAMA
    { s: { r: 0, c: 3 }, e: { r: 1, c: 3 } }, // PANGKAT
    { s: { r: 0, c: 4 }, e: { r: 1, c: 4 } }, // NRP
    { s: { r: 0, c: 7 }, e: { r: 1, c: 7 } }, // JML HARI
    { s: { r: 0, c: 8 }, e: { r: 1, c: 8 } }, // KET
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Data Personil');

  // Pangkat reference sheet
  const pangkatRef = [
    ['PANGKAT', 'GOLONGAN', 'PPH21'],
    ['IRJEN POL', 'PERWIRA', '5%'],
    ['BRIGJEN POL', 'PERWIRA', '5%'],
    ['KOMBES POL', 'PERWIRA', '5%'],
    ['AKBP', 'PERWIRA', '5%'],
    ['KOMPOL', 'PERWIRA', '5%'],
    ['AKP', 'PERWIRA', '5%'],
    ['IPTU', 'PERWIRA', '5%'],
    ['IPDA', 'PERWIRA', '5%'],
    ['AIPTU', 'BINTARA', '5%'],
    ['AIPDA', 'BINTARA', '5%'],
    ['BRIPKA', 'BINTARA', '0%'],
    ['BRIGADIR', 'BINTARA', '0%'],
    ['BRIPTU', 'BINTARA', '0%'],
    ['BRIPDA', 'BINTARA', '0%'],
    ['BHARAKA', 'TAMTAMA', '0%'],
    ['BHARATU', 'TAMTAMA', '0%'],
    ['BHARADA', 'TAMTAMA', '0%'],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(pangkatRef);
  XLSX.utils.book_append_sheet(wb, ws2, 'Referensi Pangkat');

  return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
