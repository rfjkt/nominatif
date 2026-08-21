/**
 * PPH21 Tax Calculator for Polri personnel pocket money
 */

export function calculateUangSaku(jumlahHari: number, nominalPerHari: number): number {
  return jumlahHari * nominalPerHari;
}

export function calculatePPH21(uangSaku: number, rate: number): number {
  return Math.round(uangSaku * rate);
}

export function calculateJumlahDiterima(uangSaku: number, pajak: number): number {
  return uangSaku - pajak;
}

export function calculateAll(
  jumlahHari: number,
  nominalPerHari: number,
  rate: number
): { uang_saku: number; pajak_pph21: number; jumlah_diterima: number } {
  const uang_saku = calculateUangSaku(jumlahHari, nominalPerHari);
  const pajak_pph21 = calculatePPH21(uang_saku, rate);
  const jumlah_diterima = calculateJumlahDiterima(uang_saku, pajak_pph21);
  return { uang_saku, pajak_pph21, jumlah_diterima };
}
