import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import dbConnect from '@/lib/mongodb';
import Event from '@/lib/models/Event';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await dbConnect();
  const event = await Event.findById(params.id).lean<any>();
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(event);
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await dbConnect();
    const body = await req.json();
    const event = await Event.findByIdAndUpdate(params.id, body, { new: true, runValidators: true });
    if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(event);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await dbConnect();
  
  // Soft delete - set deletedAt timestamp
  const event = await Event.findByIdAndUpdate(
    params.id,
    { deletedAt: new Date() },
    { new: true }
  );
  
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  
  return NextResponse.json({ 
    success: true, 
    message: 'Event dipindahkan ke recycle bin' 
  });
}
