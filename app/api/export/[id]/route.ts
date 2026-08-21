import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import dbConnect from '@/lib/mongodb';
import Event from '@/lib/models/Event';

/**
 * GET /api/export/[id]
 *
 * Mengembalikan URL halaman print dokumen nominatif.
 * PDF di-generate oleh browser via Ctrl+P / window.print()
 * tanpa perlu Chromium di server.
 */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await dbConnect();
  const event = await Event.findById(params.id).lean<any>();
  if (!event) return NextResponse.json({ error: 'Event tidak ditemukan' }, { status: 404 });

  const ev = event as any;
  const filename = `Nominatif_${ev.title.replace(/\s+/g, '_')}_${ev.date.replace(/\s+/g, '_')}`;

  return NextResponse.json({
    printUrl: `/print/${params.id}`,
    filename,
    message: 'Buka printUrl di browser, lalu gunakan Ctrl+P atau tombol Print untuk simpan sebagai PDF.',
  });
}
