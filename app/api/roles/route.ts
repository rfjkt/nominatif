import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Role from '@/lib/models/Role';
import { getSession } from '@/lib/auth/session';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Akses ditolak' }, { status: 401 });
    }

    await dbConnect();
    
    // Everyone logged in usually needs to see roles to create users or filter them.
    // However, if we want strict permissions, we'd check 'roles.read'.
    // For now, if they can manage users or read users, they can read roles.
    if (!session.user.permissions.includes('users.read') && !session.user.permissions.includes('users.create') && !session.user.permissions.includes('roles.manage')) {
      return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
    }

    const roles = await Role.find().select('name description isSystemRole').sort({ name: 1 });
    return NextResponse.json(roles);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
