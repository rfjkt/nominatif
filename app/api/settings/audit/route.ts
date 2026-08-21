import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import AuditLog from '@/lib/models/AuditLog';
import { getSession } from '@/lib/auth/session';
import { paginate, parsePaginationParams, parseDateRange } from '@/lib/utils/query-builder';
import { handleApiError, ForbiddenError, UnauthorizedError } from '@/lib/api/error-handler';

/**
 * GET /api/settings/audit
 * Get audit logs with filtering and pagination
 * Requires: audit.read permission
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new UnauthorizedError();
    
    // Check permission
    if (!session.user.permissions.includes('audit.read')) {
      throw new ForbiddenError('Anda tidak memiliki akses untuk melihat audit log');
    }

    await dbConnect();

    // Parse query params
    const { searchParams } = new URL(req.url);
    const pagination = parsePaginationParams(searchParams);
    const actorId = searchParams.get('actor');
    const action = searchParams.get('action');
    const entityType = searchParams.get('entityType');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    // Build filter
    const filter: any = {};
    if (actorId) filter.actor_id = actorId;
    if (action) filter.action = action;
    if (entityType) filter.entityType = entityType;

    const dateRange = parseDateRange(from, to);
    if (dateRange) {
      filter.createdAt = dateRange;
    }

    // Execute paginated query with populate
    const result = await paginate(AuditLog, pagination, {
      filter,
      populate: [
        { path: 'actor_id', select: 'fullName username' },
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
