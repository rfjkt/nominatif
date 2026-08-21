import { z } from 'zod';

export const PersonilRowSchema = z.object({
  satuan: z
    .string()
    .min(1, 'Satuan wajib diisi')
    .max(50, 'Satuan maksimal 50 karakter')
    .trim(),
  nama: z
    .string()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter')
    .trim(),
  pangkat: z
    .string()
    .min(2, 'Pangkat minimal 2 karakter')
    .max(50, 'Pangkat maksimal 50 karakter')
    .trim(),
  nrp: z
    .string()
    .min(5, 'NRP minimal 5 karakter')
    .max(20, 'NRP maksimal 20 karakter')
    .trim(),
  jabatan: z
    .string()
    .min(2, 'Jabatan minimal 2 karakter')
    .max(100, 'Jabatan maksimal 100 karakter')
    .trim(),
  jumlah_hari: z
    .number()
    .min(1, 'Jumlah hari minimal 1')
    .max(365, 'Jumlah hari maksimal 365'),
  errors: z.array(z.string()).optional().default([]),
});

export const PersonilUploadSchema = z.array(PersonilRowSchema).min(1, 'Minimal 1 personil yang diupload');

export type PersonilRow = z.infer<typeof PersonilRowSchema>;
export type PersonilUpload = z.infer<typeof PersonilUploadSchema>;
