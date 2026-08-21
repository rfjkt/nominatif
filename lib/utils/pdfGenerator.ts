/**
 * PDF Generator — menggunakan browser print dialog (tanpa Puppeteer/Chromium)
 *
 * Strategi:
 * - Halaman /print/[id] di-render sebagai dokumen bersih dengan CSS @media print
 * - Pengguna menekan Ctrl+P atau klik tombol Print untuk menyimpan sebagai PDF
 * - Tidak memerlukan Chromium di server — lebih ringan dan cepat
 */

export function getPrintUrl(eventId: string, baseUrl?: string): string {
  const base = baseUrl || process.env.NEXTAUTH_URL || 'http://localhost:3000';
  return `${base}/print/${eventId}`;
}

/**
 * Catatan penggunaan:
 * Di sisi klien (browser), buka URL print dengan:
 *   window.open(`/print/${eventId}`, '_blank')
 * Lalu di halaman print, panggil:
 *   window.print()
 */
