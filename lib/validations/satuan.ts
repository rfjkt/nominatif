import { z } from 'zod';

export const SatuanSchema = z.object({
  kode: z
    .string()
    .min(2, 'Kode minimal 2 karakter')
    .max(50, 'Kode maksimal 50 karakter')
    .trim()
    .toUpperCase(),
  nama: z
    .string()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter')
    .trim(),
  urutan: z
    .number()
    .min(1, 'Urutan minimal 1')
    .max(999, 'Urutan maksimal 999'),
});

export const SatuanUpdateSchema = SatuanSchema.partial();

export type SatuanInput = z.infer<typeof SatuanSchema>;
export type SatuanUpdateInput = z.infer<typeof SatuanUpdateSchema>;
