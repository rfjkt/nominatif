import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import dbConnect from '@/lib/mongodb';
import Session from '@/lib/models/Session';
import { verifyToken } from '@/lib/auth/jwt';
import { logAudit } from '@/lib/services/audit.service';

export async function POST(req: Request) {
  try {
    const cookieStore = cookies();
    const accessToken = cookieStore.get('accessToken')?.value;
    
    if (accessToken) {
      const payload = await verifyToken(accessToken);
      if (payload && payload.sessionId) {
        await dbConnect();
        await Session.findByIdAndUpdate(payload.sessionId, { isRevoked: true });
        await logAudit({ actor_id: payload.userId, action: 'LOGOUT', entityType: 'User', req });
      }
    }

    cookieStore.delete('accessToken');
    cookieStore.delete('refreshToken');
    
    // Also delete next-auth cookies if migrating
    cookieStore.delete('next-auth.session-token');
    cookieStore.delete('next-auth.csrf-token');

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
