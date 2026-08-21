import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import dbConnect from '@/lib/mongodb';
import User from '@/lib/models/User';
import Session from '@/lib/models/Session';
import Role from '@/lib/models/Role';
import Permission from '@/lib/models/Permission';
import { verifyPasswordHybrid, hashPassword, detectHashAlgorithm } from '@/lib/auth/password';
import { signJWT } from '@/lib/auth/jwt';
import { logAudit } from '@/lib/services/audit.service';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: 'Username dan password wajib diisi' }, { status: 400 });
    }

    await dbConnect();

    const user = await User.findOne({ username }).populate('role_id');

    if (!user) {
      return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
    }

    if (user.status !== 'active') {
      return NextResponse.json({ error: 'Akun Anda tidak aktif atau terkunci' }, { status: 403 });
    }

    // Check brute force
    if (user.lockUntil && user.lockUntil > new Date()) {
      return NextResponse.json({ error: 'Akun terkunci sementara. Coba lagi nanti.' }, { status: 429 });
    }

    // Verify password with hybrid support (bcrypt legacy + argon2 current)
    const { valid: isValid, needsMigration } = await verifyPasswordHybrid(user.password, password);
    
    // Auto-migrate legacy bcrypt hashes to argon2
    if (isValid && needsMigration) {
      console.log(`[AUTH] Migrating password hash for user: ${user.username}`);
      user.password = await hashPassword(password);
      await logAudit({ 
        actor_id: user._id, 
        action: 'PASSWORD_HASH_MIGRATED', 
        entityType: 'User', 
        entityId: user._id,
        req 
      });
    }

    if (!isValid) {
      user.loginAttempts += 1;
      if (user.loginAttempts >= 5) {
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // Lock for 15 mins
        await logAudit({ actor_id: user._id, action: 'ACCOUNT_LOCKED', entityType: 'User', req });
      }
      await user.save();
      return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
    }

    // Reset login attempts
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    user.lastLogin = new Date();
    await user.save();

    // Permissions extraction
    let permissions: string[] = [];
    if (user.role_id) {
      const role = await Role.findById(user.role_id);
      if (role && role.permissions && role.permissions.length > 0) {
        const perms = await Permission.find({ _id: { $in: role.permissions } });
        permissions = perms.map((p: any) => p.code);
      }
    }

    // Session Management
    const ipAddress = req.headers.get('x-forwarded-for') || '';
    const userAgent = req.headers.get('user-agent') || '';

    // Create cryptographically secure refresh token (32 bytes = 64 hex chars)
    const refreshToken = randomBytes(32).toString('hex');
    
    const sessionDb = await Session.create({
      user_id: user._id,
      refreshToken, 
      userAgent,
      ipAddress,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    });

    // JWT Payload
    const payload = {
      userId: user._id.toString(),
      roleId: user.role_id?._id ? user.role_id._id.toString() : user.role_id?.toString(),
      satuanId: user.satuan_id?._id ? user.satuan_id._id.toString() : user.satuan_id?.toString(),
      permissions,
      sessionId: sessionDb._id.toString(),
      forcePasswordChange: user.forcePasswordChange
    };

    const accessToken = await signJWT(payload, '15m'); // 15 mins

    await logAudit({ actor_id: user._id, action: 'LOGIN_SUCCESS', entityType: 'User', req });

    // Set Cookies
    const cookieStore = cookies();
    cookieStore.set('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60, // 15 mins
      path: '/'
    });
    
    cookieStore.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    });

    return NextResponse.json({ success: true });

  } catch (error: any) {
    console.error('LOGIN_ERROR_DEBUG:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
