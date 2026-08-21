/**
 * Application-wide constants
 * Centralized configuration to avoid hardcoded values
 */

// Default institution settings
export const DEFAULT_INSTANSI = {
  nama: 'KEPOLISIAN NEGARA REPUBLIK INDONESIA',
  daerah: 'DAERAH METROPOLITAN JAKARTA RAYA',
  biro: 'BIRO OPERASI',
} as const;

// Default signature settings
export const DEFAULT_SIGNATURE = {
  city: 'Jakarta',
  date: new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
} as const;

// Document types for print/export
export type DocumentType = 'uang_saku' | 'kesehatan' | 'absensi';

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  uang_saku: 'DAFTAR NOMINATIF UANG SAKU',
  kesehatan: 'PENDISTRIBUSIAN BEKAL KESEHATAN',
  absensi: 'DAFTAR ABSENSI DALAM RANGKA',
} as const;

// Currency settings
export const CURRENCY = {
  code: 'IDR',
  symbol: 'Rp',
  locale: 'id-ID',
} as const;

// Pagination & Limits
export const LIMITS = {
  maxUploadSize: 10 * 1024 * 1024, // 10MB
  maxPersonilPerEvent: 10000,
  auditLogRetentionDays: 90,
} as const;

// Session settings
export const SESSION = {
  accessTokenExpiry: '15m',
  refreshTokenExpiryDays: 7,
  maxLoginAttempts: 5,
  lockDurationMinutes: 15,
} as const;
