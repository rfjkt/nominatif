import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/lib/models/User';
import { getSession } from '@/lib/auth/session';
import { verifyPasswordHybrid, hashPassword } from '@/lib/auth/password';
import { logAudit } from '@/lib/services/audit.service';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { currentPassword, newPassword } = await req.json();

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Password lama dan baru wajib diisi' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ error: 'Password baru minimal 8 karakter' }, { status: 400 });
    }

    await dbConnect();
    const user = await User.findById(session.user.id);

    if (!user) {
      return NextResponse.json({ error: 'User tidak ditemukan' }, { status: 404 });
    }

    // Verify current password (supports both legacy bcrypt and argon2)
    const { valid: isMatch } = await verifyPasswordHybrid(user.password, currentPassword);
    if (!isMatch) {
      return NextResponse.json({ error: 'Password lama salah' }, { status: 400 });
    }

    // Hash and update
    const hashed = await hashPassword(newPassword);
    user.password = hashed;
    user.forcePasswordChange = false;
    await user.save();

    await logAudit({
      actor_id: user._id,
      action: 'PASSWORD_CHANGE',
      entityType: 'User',
      entityId: user._id,
      req
    });

    return NextResponse.json({ success: true, message: 'Password berhasil diperbarui' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
