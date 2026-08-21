import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import dbConnect from '@/lib/mongodb';
import Event from '@/lib/models/Event';
import { EventSchema } from '@/lib/validations/event';
import { paginate, parsePaginationParams, parseDateRange } from '@/lib/utils/query-builder';
import { handleApiError, ValidationError, UnauthorizedError } from '@/lib/api/error-handler';
import { logAudit } from '@/lib/services/audit.service';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new UnauthorizedError();

    await dbConnect();

    // Parse query params
    const { searchParams } = new URL(req.url);
    const pagination = parsePaginationParams(searchParams);
    const status = searchParams.get('status');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    // Build filter
    const filter: any = {};
    if (status) filter.status = status;
    
    const dateRange = parseDateRange(from, to);
    if (dateRange) {
      filter.createdAt = dateRange;
    }

    // Execute paginated query
    const result = await paginate(Event, pagination, {
      searchFields: ['title'],
      filter,
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) throw new UnauthorizedError();

    await dbConnect();

    // Parse and validate body
    const body = await req.json();
    const validated = EventSchema.safeParse(body);

    if (!validated.success) {
      throw new ValidationError(
        validated.error.errors.reduce((acc, err) => {
          const path = err.path.join('.');
          acc[path] = err.message;
          return acc;
        }, {} as Record<string, string>)
      );
    }

    const event = await Event.create(validated.data);

    await logAudit({
      actor_id: session.user.id,
      action: 'CREATE',
      entityType: 'Event',
      entityId: event._id,
      newValue: validated.data,
      req,
    });

    return NextResponse.json(
      { success: true, data: event },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
