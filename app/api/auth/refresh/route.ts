import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import dbConnect from '@/lib/mongodb';
import Session from '@/lib/models/Session';
import User from '@/lib/models/User';
import { verifyToken, signJWT } from '@/lib/auth/jwt';
import { logAudit } from '@/lib/services/audit.service';
import { handleApiError, UnauthorizedError } from '@/lib/api/error-handler';

/**
 * POST /api/auth/refresh
 * Refresh access token using refresh token
 */
export async function POST(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const refreshToken = cookieStore.get('refreshToken')?.value;

    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token tidak ditemukan');
    }

    await dbConnect();

    // Find session by refresh token
    const session = await Session.findOne({
      refreshToken,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      throw new UnauthorizedError('Session tidak valid atau sudah expired');
    }

    // Get user data
    const user = await User.findById(session.user_id)
      .populate('role_id', 'name permissions');

    if (!user || user.status !== 'active') {
      throw new UnauthorizedError('User tidak ditemukan atau tidak aktif');
    }

    // Extract permissions from role
    let permissions: string[] = [];
    const roleData = user.role_id as any;
    if (roleData && roleData.permissions) {
      permissions = roleData.permissions.map((p: any) => 
        typeof p === 'string' ? p : p.code
      );
    }

    // Generate new access token
    const accessToken = await signJWT(
      {
        userId: user._id.toString(),
        roleId: roleData?._id?.toString(),
        satuanId: user.satuan_id?.toString(),
        permissions,
        sessionId: session._id.toString(),
        forcePasswordChange: user.forcePasswordChange,
      },
      '15m'
    );

    // Update cookie
    cookieStore.set('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60, // 15 mins
      path: '/',
    });

    // Log refresh (optional - can be disabled for performance)
    await logAudit({
      actor_id: user._id.toString(),
      action: 'TOKEN_REFRESH',
      entityType: 'Session',
      entityId: session._id.toString(),
      req,
    });

    return NextResponse.json({
      success: true,
      message: 'Token berhasil di-refresh',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
