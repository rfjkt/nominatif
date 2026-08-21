import { z } from 'zod';

export const UserSchema = z.object({
  fullName: z
    .string()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(100, 'Nama lengkap maksimal 100 karakter')
    .trim(),
  username: z
    .string()
    .min(3, 'Username minimal 3 karakter')
    .max(50, 'Username maksimal 50 karakter')
    .regex(/^[a-z0-9_]+$/, 'Username hanya boleh huruf kecil, angka, dan underscore')
    .trim()
    .toLowerCase(),
  email: z
    .string()
    .email('Email tidak valid')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .regex(/^\d{10,15}$/, 'Nomor telepon tidak valid (10-15 digit)')
    .optional()
    .or(z.literal('')),
  nrp: z
    .string()
    .min(5, 'NRP minimal 5 karakter')
    .max(20, 'NRP maksimal 20 karakter')
    .optional()
    .or(z.literal('')),
  jabatan: z
    .string()
    .min(2, 'Jabatan minimal 2 karakter')
    .max(100, 'Jabatan maksimal 100 karakter')
    .optional()
    .or(z.literal('')),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .max(100, 'Password maksimal 100 karakter')
    .regex(/[A-Z]/, 'Password harus mengandung huruf besar')
    .regex(/[a-z]/, 'Password harus mengandung huruf kecil')
    .regex(/\d/, 'Password harus mengandung angka'),
  status: z
    .enum(['active', 'inactive', 'locked'])
    .default('active'),
  role_id: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, 'Role ID tidak valid')
    .optional(),
  satuan_id: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, 'Satuan ID tidak valid')
    .optional(),
});

export const UserUpdateSchema = UserSchema.partial().omit({ password: true }).extend({
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .max(100, 'Password maksimal 100 karakter')
    .regex(/[A-Z]/, 'Password harus mengandung huruf besar')
    .regex(/[a-z]/, 'Password harus mengandung huruf kecil')
    .regex(/\d/, 'Password harus mengandung angka')
    .optional(),
});

export type UserInput = z.infer<typeof UserSchema>;
export type UserUpdateInput = z.infer<typeof UserUpdateSchema>;
