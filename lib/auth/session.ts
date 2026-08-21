import { cookies } from 'next/headers';
import { verifyToken } from './jwt';
import User from '@/lib/models/User';
import Role from '@/lib/models/Role';
import dbConnect from '@/lib/mongodb';

export async function getSession() {
  const cookieStore = cookies();
  const token = cookieStore.get('accessToken')?.value;

  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  await dbConnect();
  
  const user = await User.findById(payload.userId).select('fullName username');
  
  return {
    user: {
      id: payload.userId,
      name: user ? (user.fullName || user.username) : 'User',
      role: payload.roleId,
      satuanId: payload.satuanId,
      permissions: payload.permissions || [],
      sessionId: payload.sessionId,
    }
  };
}
