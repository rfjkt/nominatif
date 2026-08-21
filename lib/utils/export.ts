/**
 * Export utilities for data export
 */

/**
 * Export data to CSV format
 */
export function exportToCSV(data: Array<Record<string, any>>, filename: string) {
  if (!data || data.length === 0) return;

  const headers = Object.keys(data[0]);
  
  // Create CSV content
  const csvContent = [
    headers.join(','),
    ...data.map(row =>
      headers
        .map(header => {
          const value = row[header];
          // Escape values containing commas or quotes
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value ?? '';
        })
        .join(',')
    ),
  ].join('\n');

  // Download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export data to JSON format
 */
export function exportToJSON(data: any, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Prepare event data for CSV export
 */
export function prepareEventForExport(event: any, personil: any[]) {
  const rows: Array<Record<string, any>> = [];
  
  personil.forEach((group: any) => {
    group.personil.forEach((p: any) => {
      rows.push({
        'Event Title': event.title,
        'Event Date': event.date,
        'Satuan': group.satuan?.kode || '',
        'Nama Satuan': group.satuan?.nama || '',
        'No Urut': p.no_urut_satuan,
        'Nama': p.nama,
        'Pangkat': p.pangkat,
        'NRP': p.nrp,
        'Jabatan': p.jabatan,
        'Jumlah Hari': p.jumlah_hari,
        'Uang Saku': p.uang_saku,
        'Pajak PPh21': p.pajak_pph21,
        'Jumlah Diterima': p.jumlah_diterima,
      });
    });
  });
  
  return rows;
}
