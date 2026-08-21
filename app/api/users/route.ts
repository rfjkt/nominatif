import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/lib/models/User';
import Role from '@/lib/models/Role';
import Satuan from '@/lib/models/Satuan';
import { getSession } from '@/lib/auth/session';
import { logAudit } from '@/lib/services/audit.service';
import { hashPassword } from '@/lib/auth/password';
import { UserSchema } from '@/lib/validations/user';
import { paginate, parsePaginationParams } from '@/lib/utils/query-builder';
import { handleApiError, ValidationError, ForbiddenError, UnauthorizedError } from '@/lib/api/error-handler';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || (!session.user.permissions.includes('users.read') && !session.user.permissions.includes('bypass.scope'))) {
      throw new ForbiddenError();
    }

    await dbConnect();
    
    const { searchParams } = new URL(req.url);
    const pagination = parsePaginationParams(searchParams);
    const satuanId = searchParams.get('satuanId');
    const roleId = searchParams.get('roleId');

    // Build filter with scoping
    const filter: any = { deletedAt: { $exists: false } };

    if (!session.user.permissions.includes('bypass.scope')) {
      filter.satuan_id = session.user.satuanId;
    } else if (satuanId) {
      filter.satuan_id = satuanId;
    }

    if (roleId) filter.role_id = roleId;

    // Execute paginated query
    const result = await paginate(User, pagination, {
      searchFields: ['fullName', 'username', 'nrp'],
      filter,
      select: '-password -loginAttempts -lockUntil',
      populate: [
        { path: 'role_id', select: 'name' },
        { path: 'satuan_id', select: 'nama kode' },
      ],
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.user.permissions.includes('users.create')) {
      throw new ForbiddenError();
    }

    await dbConnect();
    
    const body = await req.json();

    // Validate with Zod
    const validated = UserSchema.safeParse(body);
    if (!validated.success) {
      throw new ValidationError(
        validated.error.errors.reduce((acc, err) => {
          const path = err.path.join('.');
          acc[path] = err.message;
          return acc;
        }, {} as Record<string, string>)
      );
    }

    // Prevent cross-scope creation unless authorized
    if (!session.user.permissions.includes('bypass.scope')) {
      if (validated.data.satuan_id !== session.user.satuanId) {
        throw new ForbiddenError('Anda hanya dapat membuat pengguna untuk satuan Anda sendiri.');
      }
    }

    // Hash password
    const passwordToHash = validated.data.password || 'Polda123!';
    const hashedPassword = await hashPassword(passwordToHash);

    const newUser = await User.create({
      ...validated.data,
      password: hashedPassword,
      forcePasswordChange: true,
    });

    await logAudit({
      actor_id: session.user.id,
      action: 'CREATE',
      entityType: 'User',
      entityId: newUser._id,
      newValue: validated.data,
      req,
    });

    return NextResponse.json(
      { success: true, data: newUser },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
