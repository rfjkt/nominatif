/**
 * Format number to Indonesian Rupiah style without depending on system locale
 * to avoid hydration errors in Next.js.
 * Example: 75000 -> "75.000"
 */
export function formatRp(n: number | string): string {
  const num = typeof n === 'string' ? parseFloat(n) : n;
  if (isNaN(num)) return '0';
  
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * 1 -> A, 2 -> B, 27 -> AA, etc.
 */
export function numberToAlpha(n: number): string {
  let ordA = 'A'.charCodeAt(0);
  let ordZ = 'Z'.charCodeAt(0);
  let len = ordZ - ordA + 1;

  let s = "";
  while (n >= 0) {
    s = String.fromCharCode((n % len) + ordA) + s;
    n = Math.floor(n / len) - 1;
  }
  return s;
}

/**
 * Format YYYY-MM-DD to DD MMMM YYYY (Indonesian)
 * Example: 2026-05-27 -> 27 Mei 2026
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;

  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = d.getFullYear();

  return `${day} ${month} ${year}`;
}

/**
 * Format DD MMMM YYYY (Indonesian) back to YYYY-MM-DD
 * Example: 27 Mei 2026 -> 2026-05-27
 */
export function reverseFormatDate(dateStr: string): string {
  if (!dateStr) return "";
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  
  // Clean up the string and handle potential double spaces
  const cleanStr = dateStr.trim().replace(/\s+/g, ' ');
  const parts = cleanStr.split(" ");
  
  if (parts.length !== 3) return dateStr;

  const day = parts[0].padStart(2, "0");
  const monthIdx = months.findIndex(m => m.toLowerCase() === parts[1].toLowerCase());
  if (monthIdx === -1) return dateStr;
  
  const month = (monthIdx + 1).toString().padStart(2, "0");
  const year = parts[2];

  // Return only if it looks like a valid date components
  if (day.length === 2 && month.length === 2 && year.length === 4) {
    return `${year}-${month}-${day}`;
  }
  
  return dateStr;
}
