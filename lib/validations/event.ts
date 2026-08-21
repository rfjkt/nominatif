import { z } from 'zod';

export const EventSchema = z.object({
  title: z
    .string()
    .min(3, 'Judul minimal 3 karakter')
    .max(200, 'Judul maksimal 200 karakter')
    .trim(),
  date: z
    .string()
    .min(1, 'Tanggal wajib diisi')
    .regex(/^\d{1,2}\s+[A-Za-z]+\s+\d{4}$/, 'Format tanggal tidak valid (contoh: 15 Januari 2026)'),
  uang_saku_per_hari: z
    .number()
    .min(0, 'Nominal tidak boleh negatif')
    .max(10000000, 'Nominal terlalu besar (maks 10 juta)'),
  status: z
    .enum(['draft', 'published'])
    .default('draft'),
  kepala_biro: z.object({
    nama: z.string().min(2, 'Nama minimal 2 karakter').max(100).trim(),
    nrp: z.string().min(5, 'NRP minimal 5 karakter').max(20).trim(),
    jabatan: z.string().min(2, 'Jabatan minimal 2 karakter').max(100).trim(),
  }).default({ nama: '', nrp: '', jabatan: '' }),
  bendahara: z.object({
    nama: z.string().min(2, 'Nama minimal 2 karakter').max(100).trim(),
    nrp: z.string().min(5, 'NRP minimal 5 karakter').max(20).trim(),
    jabatan: z.string().min(2, 'Jabatan minimal 2 karakter').max(100).trim(),
  }).default({ nama: '', nrp: '', jabatan: '' }),
  instansi: z.object({
    nama: z.string().min(2).max(200).trim().default('KEPOLISIAN NEGARA REPUBLIK INDONESIA'),
    daerah: z.string().min(2).max(200).trim().default('DAERAH METROPOLITAN JAKARTA RAYA'),
    biro: z.string().min(2).max(200).trim().default('BIRO OPERASI'),
  }).default({
    nama: 'KEPOLISIAN NEGARA REPUBLIK INDONESIA',
    daerah: 'DAERAH METROPOLITAN JAKARTA RAYA',
    biro: 'BIRO OPERASI',
  }),
});

export const EventUpdateSchema = EventSchema.partial();

export type EventInput = z.infer<typeof EventSchema>;
export type EventUpdateInput = z.infer<typeof EventUpdateSchema>;
