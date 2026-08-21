import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/lib/models/User';
import { getSession } from '@/lib/auth/session';
import { logAudit } from '@/lib/services/audit.service';
import { hashPassword } from '@/lib/auth/password';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session || !session.user.permissions.includes('users.read')) {
      return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
    }

    await dbConnect();
    const user = await User.findById(params.id)
      .select('-password')
      .populate('role_id', 'name')
      .populate('satuan_id', 'nama');

    if (!user) return NextResponse.json({ error: 'Pengguna tidak ditemukan' }, { status: 404 });

    // Scoping check
    if (!session.user.permissions.includes('bypass.scope') && user.satuan_id?._id?.toString() !== session.user.satuanId) {
      return NextResponse.json({ error: 'Akses ditolak ke data satuan lain' }, { status: 403 });
    }

    return NextResponse.json(user);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session || !session.user.permissions.includes('users.update')) {
      return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
    }

    await dbConnect();
    const body = await req.json();
    const existing = await User.findById(params.id);

    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    if (!session.user.permissions.includes('bypass.scope') && existing.satuan_id?.toString() !== session.user.satuanId) {
      return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
    }

    // Password update handling
    if (body.password) {
      body.password = await hashPassword(body.password);
    } else {
      delete body.password; // Prevent overwriting with empty
    }

    const updatedUser = await User.findByIdAndUpdate(params.id, body, { new: true, runValidators: true }).select('-password');

    await logAudit({
      actor_id: session.user.id,
      action: 'UPDATE',
      entityType: 'User',
      entityId: params.id,
      oldValue: existing,
      newValue: updatedUser,
      req,
    });

    return NextResponse.json(updatedUser);
  } catch (error: any) {
    if (error.code === 11000) {
      return NextResponse.json({ error: 'Username atau NRP sudah digunakan.' }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session || !session.user.permissions.includes('users.delete')) {
      return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });
    }

    await dbConnect();
    const user = await User.findById(params.id);
    
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    if (user.username === 'admin') {
       return NextResponse.json({ error: 'Super admin tidak dapat dihapus' }, { status: 400 });
    }

    // Soft delete
    user.deletedAt = new Date();
    user.status = 'inactive';
    await user.save();

    await logAudit({
      actor_id: session.user.id,
      action: 'SOFT_DELETE',
      entityType: 'User',
      entityId: params.id,
      req,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
