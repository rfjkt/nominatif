import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Event from '@/lib/models/Event';
import { getSession } from '@/lib/auth/session';
import { paginate, parsePaginationParams } from '@/lib/utils/query-builder';
import { handleApiError, ForbiddenError, UnauthorizedError } from '@/lib/api/error-handler';
import { logAudit } from '@/lib/services/audit.service';

/**
 * GET /api/recycle-bin
 * Get soft-deleted items
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new UnauthorizedError();
    
    // Only admin can access recycle bin
    if (!session.user.permissions.includes('bypass.scope')) {
      throw new ForbiddenError('Hanya admin yang dapat mengakses recycle bin');
    }

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const pagination = parsePaginationParams(searchParams);
    const type = searchParams.get('type') || 'event';

    // Get deleted items based on type
    let result: any;
    
    if (type === 'event') {
      result = await paginate(Event, pagination, {
        filter: { deletedAt: { $exists: true } },
        sort: 'deletedAt',
      });
    } else {
      return NextResponse.json({
        success: true,
        data: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    }

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/recycle-bin
 * Restore soft-deleted item
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new UnauthorizedError();
    
    if (!session.user.permissions.includes('bypass.scope')) {
      throw new ForbiddenError('Hanya admin yang dapat restore data');
    }

    const body = await req.json();
    const { id, type } = body;

    if (!id || !type) {
      return NextResponse.json(
        { success: false, error: 'ID dan type wajib diisi' },
        { status: 400 }
      );
    }

    await dbConnect();

    let restored: any;

    if (type === 'event') {
      restored = await Event.findByIdAndUpdate(
        id,
        { $unset: { deletedAt: 1 }, $set: { status: 'draft' } },
        { new: true }
      );
    }

    if (!restored) {
      return NextResponse.json(
        { success: false, error: 'Data tidak ditemukan' },
        { status: 404 }
      );
    }

    await logAudit({
      actor_id: session.user.id,
      action: 'RESTORE',
      entityType: type === 'event' ? 'Event' : 'User',
      entityId: id,
      req,
    });

    return NextResponse.json({
      success: true,
      message: 'Data berhasil di-restore',
      data: restored,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/recycle-bin
 * Permanently delete item
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new UnauthorizedError();
    
    if (!session.user.permissions.includes('bypass.scope')) {
      throw new ForbiddenError('Hanya admin yang dapat menghapus permanen');
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const type = searchParams.get('type');

    if (!id || !type) {
      return NextResponse.json(
        { success: false, error: 'ID dan type wajib diisi' },
        { status: 400 }
      );
    }

    await dbConnect();

    let deleted: any;

    if (type === 'event') {
      deleted = await Event.findByIdAndDelete(id);
    }

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Data tidak ditemukan' },
        { status: 404 }
      );
    }

    await logAudit({
      actor_id: session.user.id,
      action: 'PERMANENT_DELETE',
      entityType: type === 'event' ? 'Event' : 'User',
      entityId: id,
      req,
    });

    return NextResponse.json({
      success: true,
      message: 'Data berhasil dihapus permanen',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
