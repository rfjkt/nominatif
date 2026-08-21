import { z } from 'zod';

export const TaxRuleSchema = z.object({
  pangkat: z
    .string()
    .min(2, 'Pangkat minimal 2 karakter')
    .max(50, 'Pangkat maksimal 50 karakter')
    .trim()
    .toUpperCase(),
  golongan: z
    .enum(['PERWIRA', 'BINTARA', 'TAMTAMA']),
  pph21_rate: z
    .number()
    .min(0, 'Rate tidak boleh negatif')
    .max(1, 'Rate maksimal 100% (1.0)'),
  keterangan: z
    .string()
    .max(200, 'Keterangan maksimal 200 karakter')
    .trim()
    .optional(),
});

export const TaxRuleUpdateSchema = TaxRuleSchema.partial();

export type TaxRuleInput = z.infer<typeof TaxRuleSchema>;
export type TaxRuleUpdateInput = z.infer<typeof TaxRuleUpdateSchema>;
