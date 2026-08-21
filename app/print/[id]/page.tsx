import dbConnect from '@/lib/mongodb';
import Event from '@/lib/models/Event';
import Personil from '@/lib/models/Personil';
import Satuan from '@/lib/models/Satuan';
import PrintContent from '@/components/PrintContent';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface Props {
  params: { id: string };
  searchParams?: { type?: string };
}

async function getData(id: string) {
  await dbConnect();
  
  const eventRaw = await Event.findById(id).lean();
  if (!eventRaw) return null;

  const satuanListRaw = await Satuan.find().lean();
  const personilRaw = await Personil.find({ event_id: id }).sort({ no_global: 1 }).lean();

  const satuanMap = new Map((satuanListRaw as any[]).map((s) => [s._id.toString(), s]));

  // Kelompokkan per satuan
  const groupsMap = new Map<string, { satuan: any; personil: any[] }>();

  for (const p of personilRaw as any[]) {
    const sid = p.satuan_id.toString();
    if (!groupsMap.has(sid)) {
      groupsMap.set(sid, { satuan: satuanMap.get(sid), personil: [] });
    }
    groupsMap.get(sid)!.personil.push(p);
  }

  // Ubah Map ke Array dan SORTING
  const sortedGroups = Array.from(groupsMap.values()).sort((a, b) => {
    const valA = Number(a.personil[0]?.no_global || 999999);
    const valB = Number(b.personil[0]?.no_global || 999999);
    return valA - valB;
  });

  // AGGRESSIVE CLEANING
  const cleanData = JSON.parse(JSON.stringify({
    event: eventRaw,
    grouped: sortedGroups
  }));

  return cleanData;
}

export default async function PrintPage({ params, searchParams }: Props) {
  const data = await getData(params.id);
  const type = searchParams?.type || 'uang_saku';

  if (!data) {
    return (
      <div style={{ padding: '20px', fontFamily: 'Arial' }}>
        <p>Event tidak ditemukan.</p>
      </div>
    );
  }

  const { event, grouped } = data;

  return (
    <div className="min-h-screen bg-white">
      <style dangerouslySetInnerHTML={{ __html: `
        @page { margin: 0; }
        @media print {
          body { margin: 0; padding: 0; -webkit-print-color-adjust: exact; }
          /* Hilangkan padding top global agar tidak double saat digabung dengan padding satuan-group */
          .print-page-content { padding: 0 15mm 15mm 15mm !important; }
          .no-print { display: none !important; }
        }
        .print-page-content { background: white; width: 100%; min-height: 100vh; }
        @media screen {
          .print-page-container { background: #f0f0f0; padding: 20px 0; }
          .print-page-content { padding: 0 15mm 15mm 15mm; max-width: 297mm; margin: 0 auto; box-shadow: 0 0 15px rgba(0,0,0,0.2); }
        }
        .doc-header { text-align: left; margin-bottom: 15px; page-break-inside: avoid; page-break-after: avoid; }
        .doc-header p { line-height: 1.4; margin: 0; }
        .doc-header .title { font-size: 13px; font-weight: bold; margin-top: 6px; }
        .section-label { font-weight: bold; font-size: 10px; text-transform: uppercase; margin: 12px 0 5px; page-break-after: avoid; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 5px; table-layout: fixed; }
        th, td { border: 1px solid black; padding: 3px 5px; vertical-align: middle; word-wrap: break-word; }
        th { background: #f2f2f2 !important; font-weight: bold; text-align: center; font-size: 8px; }
        td { font-size: 8.5px; }
        td.num { 
          text-align: right; 
          font-weight: 700 !important; 
          color: black !important;
          font-size: 9.5px;
          font-family: Arial, sans-serif !important;
        }
        td { color: black !important; font-family: Arial, sans-serif !important; }

        /* Layout Tanda Tangan */
        .signatures { display: flex; justify-content: space-between; margin-top: 25px; page-break-inside: avoid; }
        .sig-block { text-align: center; width: 40%; }
        .sig-space { height: 65px; }
        .ttd-cell { height: 32px; font-size: 7px; vertical-align: bottom; padding-bottom: 4px; padding-left: 4px; white-space: nowrap; overflow: hidden; }
        td:first-child { width: 5% !important; }

        /* Pemisah halaman per Satuan */
        @media print {
          .satuan-group { 
            page-break-before: always !important;
          }
          .satuan-group:first-child { 
            page-break-before: auto !important;
            padding-top: 15mm !important;
          }
        }

        @media screen {
          .satuan-group {
            border-bottom: 2px dashed #ccc;
            margin-bottom: 40px;
            padding-bottom: 20px;
            padding-top: 15mm;
          }
          .satuan-group:first-child {
            padding-top: 0 !important;
          }
          .satuan-group:last-child { border-bottom: none; }
        }
      `}} />
      <PrintContent event={event} grouped={grouped} type={type} />
    </div>
  );
}
