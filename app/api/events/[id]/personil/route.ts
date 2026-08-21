import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import dbConnect from '@/lib/mongodb';
import Personil from '@/lib/models/Personil';
import Satuan from '@/lib/models/Satuan';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await dbConnect();

  const satuanList = await Satuan.find().sort({ urutan: 1 }).lean<any[]>();
  const satuanMap = new Map<string, any>(satuanList.map((s: any) => [String(s._id), s]));

  const personil = await Personil.find({ event_id: params.id })
    .sort({ no_global: 1 })
    .lean<any[]>();

  // Kelompokkan berdasarkan satuan
  const grouped: Record<string, { satuan: any; personil: any[] }> = {};
  for (const p of personil) {
    const sid = String(p.satuan_id);
    if (!grouped[sid]) {
      grouped[sid] = { satuan: satuanMap.get(sid) ?? null, personil: [] };
    }
    grouped[sid].personil.push(p);
  }

  // Urutkan berdasarkan satuan.urutan
  const result = Object.values(grouped).sort(
    (a, b) => (a.satuan?.urutan ?? 999) - (b.satuan?.urutan ?? 999)
  );

  return NextResponse.json({ personil, grouped: result, total: personil.length });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await dbConnect();
  const result = await Personil.deleteMany({ event_id: params.id });
  return NextResponse.json({ deleted: result.deletedCount });
}
