import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import dbConnect from '@/lib/mongodb';
import Event from '@/lib/models/Event';
import Personil from '@/lib/models/Personil';
import Satuan from '@/lib/models/Satuan';
import TaxRule from '@/lib/models/TaxRule';
import { parseExcel } from '@/lib/utils/excelParser';
import { calculateAll } from '@/lib/utils/taxCalculator';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await dbConnect();

  // Verify event exists
  const event = await Event.findById(params.id);
  if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

  // Parse multipart form data
  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  const confirmStr = formData.get('confirm') as string | null;

  if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Parse excel
  const { rows, totalRows, errorCount } = parseExcel(buffer);

  if (rows.length === 0) {
    return NextResponse.json({ error: 'File kosong atau format tidak sesuai' }, { status: 400 });
  }

  // Load all tax rules for lookup
  const taxRules = await TaxRule.find().lean<any[]>();
  const taxMap = new Map<string, number>();
  taxRules.forEach((r) => taxMap.set(r.pangkat.toUpperCase(), r.pph21_rate));

  // Load/create satuan
  const satuanList = await Satuan.find().sort({ urutan: 1 }).lean<any[]>();
  const satuanByKode = new Map(satuanList.map((s) => [s.kode.toUpperCase(), s]));

  // Preview mode — return parsed data without saving
  if (!confirmStr || confirmStr !== 'true') {
    const preview = rows.map((row, idx) => {
      const rate = taxMap.get(row.pangkat.toUpperCase()) ?? null;
      const calc =
        rate !== null ? calculateAll(row.jumlah_hari, event.uang_saku_per_hari, rate) : null;
      const unknownPangkat = rate === null && row.pangkat ? [`Pangkat '${row.pangkat}' tidak dikenali`] : [];

      return {
        ...row,
        errors: [...row.errors, ...unknownPangkat],
        rate,
        ...calc,
        satuan_found: satuanByKode.has(row.satuan.toUpperCase()),
      };
    });

    return NextResponse.json({
      preview,
      totalRows,
      errorCount: preview.filter((r) => r.errors.length > 0).length,
      readyToSave: preview.every((r) => r.errors.length === 0),
    });
  }

  // Confirm mode — save to DB
  // Delete existing personil for this event first (re-upload)
  await Personil.deleteMany({ event_id: params.id });

  // Build personil docs
  const docs = [];
  let noGlobal = 1;
  const satuanCounter = new Map<string, number>();

  // Group by satuan maintaining order of appearance
  const satuanOrder: string[] = [];
  for (const row of rows) {
    const kode = row.satuan.toUpperCase();
    if (!satuanOrder.includes(kode)) satuanOrder.push(kode);
  }

  // Ensure satuan exist in DB and update their order based on current Excel appearance
  const updatedSatuanByKode = new Map();
  for (let i = 0; i < satuanOrder.length; i++) {
    const kode = satuanOrder[i];
    const s = await Satuan.findOneAndUpdate(
      { kode },
      { 
        kode,
        nama: kode,
        urutan: i + 1 // Urutan mengikuti kemunculan di Excel (1, 2, 3...)
      },
      { upsert: true, new: true }
    );
    updatedSatuanByKode.set(kode, s);
  }

  for (const row of rows) {
    if (row.errors.length > 0) continue; // skip rows with base errors

    const kode = row.satuan.toUpperCase();
    const satuan = updatedSatuanByKode.get(kode)!;
    const rate = taxMap.get(row.pangkat.toUpperCase()) ?? 0;
    const { uang_saku, pajak_pph21, jumlah_diterima } = calculateAll(
      row.jumlah_hari,
      event.uang_saku_per_hari,
      rate
    );

    const noSatuan = (satuanCounter.get(kode) ?? 0) + 1;
    satuanCounter.set(kode, noSatuan);

    docs.push({
      event_id: params.id,
      satuan_id: satuan._id,
      no_urut_satuan: noSatuan,
      no_global: noGlobal++,
      nama: row.nama,
      pangkat: row.pangkat.toUpperCase(),
      nrp: row.nrp,
      jabatan: row.jabatan,
      jumlah_hari: row.jumlah_hari,
      uang_saku,
      pajak_pph21,
      jumlah_diterima,
    });
  }

  await Personil.insertMany(docs, { ordered: false });

  return NextResponse.json({
    success: true,
    saved: docs.length,
    skipped: rows.length - docs.length,
  });
}
