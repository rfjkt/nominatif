import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/lib/models/User';
import { getSession } from '@/lib/auth/session';
import { hashPassword } from '@/lib/auth/password';
import { logAudit } from '@/lib/services/audit.service';
import { handleApiError, ForbiddenError, UnauthorizedError, ValidationError } from '@/lib/api/error-handler';
import { z } from 'zod';

const ResetPasswordSchema = z.object({
  password: z.string().min(8, 'Password minimal 8 karakter'),
});

/**
 * POST /api/users/[id]/reset-password
 * Admin reset password for any user (no current password required)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session) throw new UnauthorizedError();

    // Only admin with bypass.scope can reset passwords
    if (!session.user.permissions.includes('bypass.scope')) {
      throw new ForbiddenError('Hanya Super Admin yang dapat reset password');
    }

    const body = await req.json();
    
    // Validate password
    const validated = ResetPasswordSchema.safeParse(body);
    if (!validated.success) {
      throw new ValidationError({
        password: validated.error.errors[0]?.message || 'Password tidak valid'
      });
    }

    await dbConnect();

    // Find user
    const user = await User.findById(params.id);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Pengguna tidak ditemukan' },
        { status: 404 }
      );
    }

    // Hash new password
    const hashedPassword = await hashPassword(validated.data.password);

    // Update user
    user.password = hashedPassword;
    user.forcePasswordChange = true; // Force user to change on next login
    await user.save();

    // Log audit
    await logAudit({
      actor_id: session.user.id,
      action: 'PASSWORD_RESET',
      entityType: 'User',
      entityId: user._id,
      req,
    });

    return NextResponse.json({
      success: true,
      message: 'Password berhasil direset',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
