'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Printer, FileDown, Loader2, Table as TableIcon, ClipboardCheck, Activity, Search, X } from 'lucide-react';
import { numberToAlpha } from '@/lib/utils/formatters';

interface Personil {
  _id: string;
  no_global: number;
  no_urut_satuan: number;
  nama: string;
  pangkat: string;
  nrp: string;
  jabatan: string;
  jumlah_hari: number;
  uang_saku: number;
  pajak_pph21: number;
  jumlah_diterima: number;
}

interface SatuanGroup {
  satuan: { _id: string; kode: string; nama: string; urutan: number };
  personil: Personil[];
}

interface EventData {
  _id: string;
  title: string;
  date: string;
  uang_saku_per_hari: number;
  kepala_biro: { nama: string; nrp: string; jabatan: string };
  bendahara: { nama: string; nrp: string; jabatan: string };
  instansi: { nama: string; daerah: string; biro: string };
}

type ViewType = 'uang_saku' | 'kesehatan' | 'absensi';

export default function PreviewPage() {
  const params = useParams();
  const id = params.id as string;

  const [event, setEvent] = useState<EventData | null>(null);
  const [groups, setGroups] = useState<SatuanGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewType, setViewType] = useState<ViewType>('uang_saku');
  const [searchQuery, setSearchQuery] = useState('');
  const [sigCity, setSigCity] = useState('Jakarta');
  const [sigDate, setSigDate] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      const [evRes, pRes] = await Promise.all([
        fetch(`/api/events/${id}`),
        fetch(`/api/events/${id}/personil`),
      ]);
      const ev = await evRes.json();
      const p = await pRes.json();
      setEvent(ev);
      setGroups(p.grouped || []);
      setSigDate(ev.date || '');
      setLoading(false);
    };
    fetchData();
  }, [id]);

  // Filter groups and personil based on search query
  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groups;
    
    const query = searchQuery.toLowerCase();
    return groups.map(group => ({
      ...group,
      personil: group.personil.filter(p => 
        p.nama.toLowerCase().includes(query) || 
        p.nrp.includes(query) || 
        p.jabatan.toLowerCase().includes(query) ||
        p.pangkat.toLowerCase().includes(query)
      )
    })).filter(group => group.personil.length > 0);
  }, [groups, searchQuery]);

  const handlePrint = (type: ViewType) => {
    window.open(`/print/${id}?type=${type}`, '_blank');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!event) return null;

  const totalPersonil = groups.reduce((s, g) => s + g.personil.length, 0);
  const totalUangSaku = groups.reduce((s, g) => s + g.personil.reduce((ss, p) => ss + p.uang_saku, 0), 0);
  const totalPajak = groups.reduce((s, g) => s + g.personil.reduce((ss, p) => ss + p.pajak_pph21, 0), 0);
  const totalDiterima = groups.reduce((s, g) => s + g.personil.reduce((ss, p) => ss + p.jumlah_diterima, 0), 0);
  const totalHari = groups.reduce((s, g) => s + g.personil.reduce((ss, p) => ss + p.jumlah_hari, 0), 0);

  const getTitle = () => {
    switch (viewType) {
      case 'kesehatan': return `DAFTAR BEKAL KESEHATAN ${event.title}`;
      case 'absensi': return `DAFTAR ABSENSI PERSONIL ${event.title}`;
      default: return `DAFTAR NOMINATIF UANG SAKU ${event.title}`;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between mb-6 no-print gap-4">
        <div className="flex items-center gap-3">
          <Link href={`/dashboard/events/${id}`} className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
            <ArrowLeft className="w-4 h-4 text-slate-500" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Preview Dokumen</h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {event.title} — {totalPersonil.toLocaleString('id-ID')} personil
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {/* Search Input */}
          <div className="relative group">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            <input 
              type="text"
              placeholder="Cari nama / NRP..."
              className="pl-9 pr-9 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all w-64 shadow-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 hover:bg-slate-100 rounded-md"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button onClick={() => handlePrint(viewType)} className="btn-primary whitespace-nowrap shadow-sm h-[38px]">
            <Printer className="w-4 h-4" />
            Cetak {viewType.replace('_', ' ').toUpperCase()}
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 mb-6 no-print overflow-x-auto bg-white rounded-t-xl">
        <button 
          onClick={() => setViewType('uang_saku')}
          className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-all ${
            viewType === 'uang_saku' 
            ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' 
            : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
          }`}
        >
          <TableIcon className="w-4 h-4" />
          Uang Saku
        </button>
        <button 
          onClick={() => setViewType('kesehatan')}
          className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-all ${
            viewType === 'kesehatan' 
            ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' 
            : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Activity className="w-4 h-4" />
          Bekal Kesehatan
        </button>
        <button 
          onClick={() => setViewType('absensi')}
          className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-all ${
            viewType === 'absensi' 
            ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' 
            : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          Absensi
        </button>
      </div>

      {/* Info Box */}
      {!searchQuery && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-start gap-3 no-print shadow-sm">
          <FileDown className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-900 mb-1">Tips Cetak PDF Profesional</p>
            <p className="text-xs text-amber-800 leading-relaxed">
              Klik tombol <strong>Cetak</strong> di kanan atas → Pilih tujuan <strong>Simpan sebagai PDF</strong>. 
              Gunakan orientasi <strong>Landscape</strong> dan ukuran kertas <strong>A4</strong>. 
              Pastikan opsi <strong>Grafik Latar Belakang</strong> dicentang agar warna tabel muncul sempurna.
            </p>
          </div>
        </div>
      )}

      {/* Document Preview Area */}
      <div className="card p-8 print-container shadow-xl border-slate-200">
        {/* Document Header */}
        <div className="mb-8 flex flex-col items-center">
          <div className="self-start">
            <p className="font-bold text-sm uppercase leading-tight">{event.instansi?.nama}</p>
            <p className="font-bold text-sm uppercase leading-tight">{event.instansi?.daerah}</p>
            <p className="font-bold text-sm uppercase leading-tight border-b-2 border-slate-900 pb-1 w-fit pr-8">
              {event.instansi?.biro}
            </p>
          </div>
          
          <div className="text-center mt-6 w-full">
            <p className="font-bold text-lg uppercase underline decoration-2 underline-offset-4">
              {getTitle()}
            </p>
            <p className="font-bold text-base uppercase mt-1">
              PADA TANGGAL {event.date}
            </p>
          </div>
        </div>

        <div className="space-y-10">
          {filteredGroups.length === 0 ? (
            <div className="text-center py-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 font-medium">Tidak ada personil yang sesuai dengan pencarian &quot;{searchQuery}&quot;</p>
              <button onClick={() => setSearchQuery('')} className="text-blue-600 text-sm mt-2 hover:underline">Hapus pencarian</button>
            </div>
          ) : (
            filteredGroups.map((group, groupIdx) => {
              const subUang = group.personil.reduce((s, p) => s + p.uang_saku, 0);
              const subPajak = group.personil.reduce((s, p) => s + p.pajak_pph21, 0);
              const subDiterima = group.personil.reduce((s, p) => s + p.jumlah_diterima, 0);
              const subHari = group.personil.reduce((s, p) => s + p.jumlah_hari, 0);

              return (
                <div key={group.satuan?._id}>
                  <p className="font-bold text-sm mb-3 text-slate-800">
                    {numberToAlpha(groupIdx + 1)}. {group.satuan?.kode}
                    {group.satuan?.nama && group.satuan.nama !== group.satuan.kode ? ` - ${group.satuan.nama}` : ''}
                    <span className="ml-2 text-xs font-normal text-slate-400">({group.personil.length} personil)</span>
                  </p>

                  <div className="overflow-x-auto border rounded-lg border-slate-300">
                    <table className="w-full text-xs border-collapse table-fixed">
                      {viewType === 'uang_saku' ? (
                        <colgroup>
                          <col style={{ width: '4%' }} />
                          <col style={{ width: '4%' }} />
                          <col style={{ width: '18%' }} />
                          <col style={{ width: '7%' }} />
                          <col style={{ width: '8%' }} />
                          <col style={{ width: '16%' }} />
                          <col style={{ width: '5%' }} />
                          <col style={{ width: '8%' }} />
                          <col style={{ width: '8%' }} />
                          <col style={{ width: '8%' }} />
                          <col style={{ width: '7%' }} />
                          <col style={{ width: '7%' }} />
                        </colgroup>
                      ) : viewType === 'kesehatan' ? (
                        <colgroup>
                          <col style={{ width: '4%' }} />
                          <col style={{ width: '4%' }} />
                          <col style={{ width: '22%' }} />
                          <col style={{ width: '10%' }} />
                          <col style={{ width: '10%' }} />
                          <col style={{ width: '20%' }} />
                          <col style={{ width: '6%' }} />
                          <col style={{ width: '5%' }} />
                          <col style={{ width: '5%' }} />
                          <col style={{ width: '7%' }} />
                          <col style={{ width: '7%' }} />
                        </colgroup>
                      ) : (
                        <colgroup>
                          <col style={{ width: '5%' }} />
                          <col style={{ width: '5%' }} />
                          <col style={{ width: '35%' }} />
                          <col style={{ width: '15%' }} />
                          <col style={{ width: '10%' }} />
                          <col style={{ width: '15%' }} />
                          <col style={{ width: '15%' }} />
                        </colgroup>
                      )}

                      <thead>
                        <tr className="bg-slate-100 font-bold">
                          {viewType === 'absensi' ? (
                            <>
                              <th className="border border-slate-300 py-2">NO</th>
                              <th className="border border-slate-300 py-2">NO URUT</th>
                              <th className="border border-slate-300 py-2 text-left px-2">NAMA</th>
                              <th className="border border-slate-300 py-2">PANGKAT</th>
                              <th className="border border-slate-300 py-2">JUMLAH HARI</th>
                              <th className="border border-slate-300 py-2" colSpan={2}>TANDA TANGAN</th>
                            </>
                          ) : viewType === 'kesehatan' ? (
                            <>
                              <th className="border border-slate-300 py-2" rowSpan={2}>NO</th>
                              <th className="border border-slate-300 py-2" rowSpan={2}>NO URUT</th>
                              <th className="border border-slate-300 py-2 text-left px-2" rowSpan={2}>NAMA</th>
                              <th className="border border-slate-300 py-2" rowSpan={2}>PANGKAT</th>
                              <th className="border border-slate-300 py-2" rowSpan={2}>NRP</th>
                              <th className="border border-slate-300 py-2 text-left px-2" rowSpan={2}>JABATAN</th>
                              <th className="border border-slate-300 py-2" rowSpan={2}>JML HARI</th>
                              <th className="border border-slate-300 py-2" colSpan={2}>JUMLAH OBAT YG DITERIMA</th>
                              <th className="border border-slate-300 py-2" colSpan={2}>TANDA TANGAN</th>
                            </>
                          ) : (
                            <>
                              <th className="border border-slate-300 py-2">NO</th>
                              <th className="border border-slate-300 py-2">NO URUT</th>
                              <th className="border border-slate-300 py-2 text-left px-2">NAMA</th>
                              <th className="border border-slate-300 py-2">PANGKAT</th>
                              <th className="border border-slate-300 py-2">NRP</th>
                              <th className="border border-slate-300 py-2 text-left px-2">JABATAN</th>
                              <th className="border border-slate-300 py-2">JML HARI</th>
                              <th className="border border-slate-300 py-2">UANG SAKU</th>
                              <th className="border border-slate-300 py-2">PAJAK PPH21</th>
                              <th className="border border-slate-300 py-2">JML DITERIMA</th>
                              <th className="border border-slate-300 py-2" colSpan={2}>TANDA TANGAN</th>
                            </>
                          )}
                        </tr>
                        {viewType !== 'absensi' && (
                          <tr className="bg-slate-50 text-slate-500">
                            {(viewType === 'kesehatan' 
                              ? ['1','2','3','4','5','6','7','8','9','10','11']
                              : ['1','2','3','4','5','6','7','8','9','10','11','12']
                            ).map(n => (
                              <th key={n} className="border border-slate-300 py-0.5 font-normal text-[9px]">{n}</th>
                            ))}
                          </tr>
                        )}
                      </thead>

                      <tbody>
                        {group.personil.map((p) => (
                          <tr key={p._id} className="hover:bg-slate-50 transition-colors">
                            <td className="border border-slate-200 py-1.5 text-center">{p.no_global}</td>
                            <td className="border border-slate-200 py-1.5 text-center">{p.no_urut_satuan}</td>
                            <td className="border border-slate-200 py-1.5 px-2 font-medium">{p.nama}</td>
                            <td className="border border-slate-200 py-1.5 text-center">{p.pangkat}</td>
                            
                            {viewType !== 'absensi' && (
                              <>
                                <td className="border border-slate-200 py-1.5 text-center font-mono">{p.nrp}</td>
                                <td className="border border-slate-200 py-1.5 px-2 text-[10px] leading-tight">{p.jabatan}</td>
                              </>
                            )}
                            
                            <td className="border border-slate-200 py-1.5 text-center">{p.jumlah_hari}</td>

                            {viewType === 'kesehatan' ? (
                              <>
                                <td className="border border-slate-200 py-1.5 text-center font-bold">{p.jumlah_hari}</td>
                                <td className="border border-slate-200 py-1.5 text-center font-bold">PAKET</td>
                              </>
                            ) : viewType === 'uang_saku' ? (
                              <>
                                <td className="border border-slate-200 py-1.5 text-right px-2 font-mono">
                                  {p.uang_saku.toLocaleString('id-ID')}
                                </td>
                                <td className="border border-slate-200 py-1.5 text-right px-2 font-mono">
                                  {p.pajak_pph21.toLocaleString('id-ID')}
                                </td>
                                <td className="border border-slate-200 py-1.5 text-right px-2 font-mono font-bold">
                                  {p.jumlah_diterima.toLocaleString('id-ID')}
                                </td>
                              </>
                            ) : null}

                            <td className="border border-slate-200 h-10 align-bottom text-left px-2 pb-1 text-[10px] font-medium">
                              {p.no_global % 2 !== 0 ? `${p.no_global}. ............` : ''}
                            </td>
                            <td className="border border-slate-200 h-10 align-bottom text-left px-2 pb-1 text-[10px] font-medium border-r-slate-300">
                              {p.no_global % 2 === 0 ? `${p.no_global}. ............` : ''}
                            </td>
                          </tr>
                        ))}

                        {/* Subtotal Row */}
                        {!searchQuery && (
                          <tr className="bg-slate-100 font-bold text-slate-800">
                            {viewType === 'absensi' ? (
                              <td colSpan={5} className="border border-slate-300 py-2 text-right px-4">
                                SUBTOTAL {group.satuan?.kode}:
                              </td>
                            ) : viewType === 'kesehatan' ? (
                              <>
                                <td colSpan={7} className="border border-slate-300 py-2 text-right px-4">
                                  SUBTOTAL {group.satuan?.kode}:
                                </td>
                                <td className="border border-slate-300 py-2 text-center">{subHari}</td>
                                <td className="border border-slate-300 py-2 text-center uppercase">PAKET</td>
                              </>
                            ) : (
                              <>
                                <td colSpan={7} className="border border-slate-300 py-2 text-right px-4">
                                  SUBTOTAL {group.satuan?.kode}:
                                </td>
                                <td className="border border-slate-300 py-2 text-right px-2 font-mono">
                                  {subUang.toLocaleString('id-ID')}
                                </td>
                                <td className="border border-slate-300 py-2 text-right px-2 font-mono">
                                  {subPajak.toLocaleString('id-ID')}
                                </td>
                                <td className="border border-slate-300 py-2 text-right px-2 font-mono">
                                  {subDiterima.toLocaleString('id-ID')}
                                </td>
                              </>
                            )}
                            <td colSpan={2} className="border border-slate-300 bg-slate-50/50" />
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}

          {/* Grand Total Footer */}
          {!searchQuery && (
            <div className="mt-6 pt-6 border-t-4 border-slate-800">
              <table className="w-full text-xs border-collapse table-fixed">
                {viewType === 'absensi' ? (
                  <tbody>
                    <tr className="font-bold bg-slate-900 text-white">
                      <td className="py-3 text-center border border-slate-800 uppercase tracking-wide">Total Keseluruhan Personil:</td>
                      <td className="py-3 text-center border border-slate-800 text-sm tracking-widest">{totalPersonil.toLocaleString('id-ID')} PERSONIL</td>
                    </tr>
                  </tbody>
                ) : viewType === 'kesehatan' ? (
                  <>
                    <colgroup>
                      <col style={{ width: '76%' }} />
                      <col style={{ width: '5%' }} />
                      <col style={{ width: '5%' }} />
                      <col style={{ width: '14%' }} />
                    </colgroup>
                    <tbody>
                      <tr className="font-bold bg-slate-900 text-white">
                        <td className="py-3 text-center border border-slate-800 uppercase tracking-wide">Total Keseluruhan:</td>
                        <td className="py-3 text-center border border-slate-800">{totalHari}</td>
                        <td className="py-3 text-center border border-slate-800 uppercase">Paket</td>
                        <td className="border border-slate-800 bg-slate-800/50" />
                      </tr>
                    </tbody>
                  </>
                ) : (
                  <>
                    <colgroup>
                      <col style={{ width: '58%' }} />
                      <col style={{ width: '10%' }} />
                      <col style={{ width: '8%' }} />
                      <col style={{ width: '10%' }} />
                      <col style={{ width: '14%' }} />
                    </colgroup>
                    <tbody>
                      <tr className="font-bold bg-slate-900 text-white">
                        <td className="py-3 text-center border border-slate-800 uppercase tracking-wide">Total Keseluruhan:</td>
                        <td className="py-3 text-right border border-slate-800 px-2 font-mono">Rp {totalUangSaku.toLocaleString('id-ID')}</td>
                        <td className="py-3 text-right border border-slate-800 px-2 font-mono">Rp {totalPajak.toLocaleString('id-ID')}</td>
                        <td className="py-3 text-right border border-slate-800 px-2 font-mono">Rp {totalDiterima.toLocaleString('id-ID')}</td>
                        <td className="border border-slate-800 bg-slate-800/50" />
                      </tr>
                    </tbody>
                  </>
                )}
              </table>
            </div>
          )}

          {/* Signatures Area */}
          {!searchQuery && (
            <div className="mt-12 flex justify-between px-10">
              <div className="text-center w-72">
                <p className="font-bold text-slate-900 mb-1">MENGETAHUI,</p>
                <p className="font-bold text-slate-900 leading-tight">KEPALA BIRO OPERASI POLDA METRO JAYA</p>
                <div className="h-32 flex items-center justify-center">
                  {/* Space for manual signature */}
                  <div className="w-48 border-b border-slate-200 border-dashed" />
                </div>
                <p className="font-bold underline uppercase text-base text-slate-900">{event.kepala_biro?.nama}</p>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">
                  {event.kepala_biro?.jabatan} NRP {event.kepala_biro?.nrp}
                </p>
              </div>
              
              <div className="text-center w-72">
                <p className="text-slate-900 font-medium mb-1">
                  {sigCity}, {sigDate}
                </p>
                <p className="font-bold text-slate-900 leading-tight uppercase">Bendahara Pengeluaran</p>
                <div className="h-32 flex items-center justify-center">
                  {/* Space for manual signature */}
                  <div className="w-48 border-b border-slate-200 border-dashed" />
                </div>
                <p className="font-bold underline uppercase text-base text-slate-900">{event.bendahara?.nama}</p>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">
                  {event.bendahara?.jabatan} NRP {event.bendahara?.nrp}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
