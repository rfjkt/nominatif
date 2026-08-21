/**
 * Seed script — run with: npm run seed
 * Seeds: admin user, tax rules, satuan, roles, permissions
 */
import mongoose from 'mongoose';
import { hashPassword } from '../lib/auth/password';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/nominatif';

// ---- Schemas (inline to avoid next.js server context issues in older setups, though tsx handles it better now) ----
// We will import them directly to ensure we use the exact schema.
import User from '../lib/models/User';
import Role from '../lib/models/Role';
import Permission from '../lib/models/Permission';
import TaxRule from '../lib/models/TaxRule';
import Satuan from '../lib/models/Satuan';

// ---- Seed Data ----

const defaultPermissions = [
  { code: 'users.read', module: 'Manajemen Pengguna', description: 'Melihat daftar pengguna' },
  { code: 'users.create', module: 'Manajemen Pengguna', description: 'Membuat pengguna baru' },
  { code: 'users.update', module: 'Manajemen Pengguna', description: 'Mengubah data pengguna' },
  { code: 'users.delete', module: 'Manajemen Pengguna', description: 'Menghapus pengguna' },
  { code: 'roles.manage', module: 'RBAC', description: 'Mengelola peran dan izin' },
  { code: 'events.read', module: 'Kegiatan', description: 'Melihat kegiatan' },
  { code: 'events.create', module: 'Kegiatan', description: 'Membuat kegiatan baru' },
  { code: 'events.update', module: 'Kegiatan', description: 'Mengubah kegiatan' },
  { code: 'events.delete', module: 'Kegiatan', description: 'Menghapus kegiatan' },
  { code: 'audit.read', module: 'Audit Log', description: 'Melihat jejak audit' },
  { code: 'bypass.scope', module: 'Sistem', description: 'Bypass batasan satuan (Akses semua data)' },
];

const defaultTaxRules = [
  { pangkat: 'IRJEN POL', golongan: 'PERWIRA', pph21_rate: 0.05, keterangan: 'Perwira Tinggi' },
  { pangkat: 'BRIGJEN POL', golongan: 'PERWIRA', pph21_rate: 0.05, keterangan: 'Perwira Tinggi' },
  { pangkat: 'KOMBES POL', golongan: 'PERWIRA', pph21_rate: 0.05, keterangan: 'Perwira Menengah' },
  { pangkat: 'AKBP', golongan: 'PERWIRA', pph21_rate: 0.05, keterangan: 'Perwira Menengah' },
  { pangkat: 'KOMPOL', golongan: 'PERWIRA', pph21_rate: 0.05, keterangan: 'Perwira Menengah' },
  { pangkat: 'AKP', golongan: 'PERWIRA', pph21_rate: 0.05, keterangan: 'Perwira Pertama' },
  { pangkat: 'IPTU', golongan: 'PERWIRA', pph21_rate: 0.05, keterangan: 'Perwira Pertama' },
  { pangkat: 'IPDA', golongan: 'PERWIRA', pph21_rate: 0.05, keterangan: 'Perwira Pertama' },
  { pangkat: 'AIPTU', golongan: 'BINTARA', pph21_rate: 0.05, keterangan: 'Bintara Tinggi' },
  { pangkat: 'AIPDA', golongan: 'BINTARA', pph21_rate: 0.05, keterangan: 'Bintara Tinggi' },
  { pangkat: 'BRIPKA', golongan: 'BINTARA', pph21_rate: 0, keterangan: 'Bintara' },
  { pangkat: 'BRIGADIR', golongan: 'BINTARA', pph21_rate: 0, keterangan: 'Bintara' },
  { pangkat: 'BRIPTU', golongan: 'BINTARA', pph21_rate: 0, keterangan: 'Bintara' },
  { pangkat: 'BRIPDA', golongan: 'BINTARA', pph21_rate: 0, keterangan: 'Bintara' },
  { pangkat: 'BHARAKA', golongan: 'TAMTAMA', pph21_rate: 0, keterangan: 'Tamtama' },
  { pangkat: 'BHARATU', golongan: 'TAMTAMA', pph21_rate: 0, keterangan: 'Tamtama' },
  { pangkat: 'BHARADA', golongan: 'TAMTAMA', pph21_rate: 0, keterangan: 'Tamtama' },
];

const defaultSatuan = [
  { kode: 'BIRO OPERASI', nama: 'Biro Operasi', urutan: 1 },
];

async function main() {
  console.log('🔌 Connecting to MongoDB:', MONGODB_URI);
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected!');

  // --- Permissions ---
  for (const perm of defaultPermissions) {
    await Permission.updateOne({ code: perm.code }, { $set: perm }, { upsert: true });
  }
  console.log('✅ Permissions seeded');

  // --- Roles ---
  const allPerms = await Permission.find();
  const permIds = allPerms.map(p => p._id);
  
  let superAdminRole = await Role.findOne({ name: 'Super Admin' });
  if (!superAdminRole) {
    superAdminRole = await Role.create({
      name: 'Super Admin',
      description: 'Administrator sistem dengan akses penuh',
      permissions: permIds,
      isSystemRole: true,
    });
    console.log('✅ Super Admin role created');
  } else {
    // Ensure Super Admin has all permissions
    superAdminRole.permissions = permIds;
    await superAdminRole.save();
    console.log('ℹ️  Super Admin role updated');
  }

  // --- Admin User ---
  const existing = await User.findOne({ username: 'admin' });
  if (!existing) {
    const hashed = await hashPassword('admin123');
    await User.create({ 
      fullName: 'Administrator',
      username: 'admin', 
      password: hashed, 
      role_id: superAdminRole._id, 
      status: 'active' 
    });
    console.log('✅ Admin user created (admin / admin123)');
  } else {
    // Only update role/metadata, don't rehash password if already exists
    if (!existing.fullName) existing.fullName = 'Administrator';
    existing.role_id = superAdminRole._id;
    existing.status = 'active';
    await existing.save();
    console.log('ℹ️  Admin user updated (role synced).');
  }

  // --- Tax Rules ---
  const taxCount = await TaxRule.countDocuments();
  if (taxCount === 0) {
    await TaxRule.insertMany(defaultTaxRules);
    console.log(`✅ Inserted ${defaultTaxRules.length} tax rules`);
  }

  // --- Satuan ---
  const satuanCount = await Satuan.countDocuments();
  if (satuanCount === 0) {
    await Satuan.insertMany(defaultSatuan);
    console.log(`✅ Inserted ${defaultSatuan.length} satuan`);
  }

  console.log('\n🎉 Enterprise RBAC Seed completed successfully!');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
