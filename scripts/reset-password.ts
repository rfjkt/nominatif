/**
 * Reset password script
 * Usage: npx tsx scripts/reset-password.ts [username] [newPassword]
 * Default: username=admin, newPassword=admin123
 */
import mongoose from 'mongoose';
import { hashPassword } from '../lib/auth/password';
import User from '../lib/models/User';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/nominatif';

async function main() {
  const username = process.argv[2] || 'admin';
  const newPassword = process.argv[3] || 'admin123';

  console.log(`🔌 Connecting to MongoDB: ${MONGODB_URI}...`);
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected!');

  const user = await User.findOne({ username: username.toLowerCase().trim() });
  if (!user) {
    console.error(`❌ User '${username}' not found in database!`);
    const allUsers = await User.find({}, 'username fullName status');
    console.log('Available users:', allUsers.map(u => ({ username: u.username, name: u.fullName, status: u.status })));
    await mongoose.disconnect();
    process.exit(1);
  }

  const hashed = await hashPassword(newPassword);
  user.password = hashed;
  user.status = 'active';
  user.loginAttempts = 0;
  user.lockUntil = undefined;
  user.forcePasswordChange = false;
  await user.save();

  console.log(`\n🎉 Success! Password for user '${user.username}' (${user.fullName}) has been reset.`);
  console.log(`👉 Username: ${user.username}`);
  console.log(`👉 Password: ${newPassword}\n`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('❌ Reset failed:', err);
  process.exit(1);
});
