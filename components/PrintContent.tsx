'use client';

import { useEffect, useState } from 'react';
import { numberToAlpha, formatRp } from '@/lib/utils/formatters';
import { DEFAULT_INSTANSI, DEFAULT_SIGNATURE, DocumentType, DOCUMENT_TYPE_LABELS } from '@/lib/utils/constants';
import { FileSpreadsheet, Printer, X, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

// Types based on Mongoose models
interface SatuanData {
  _id: string;
  kode: string;
  nama: string;
  urutan: number;
}

interface PersonilData {
  _id: string;
  event_id: string;
  satuan_id: string;
  no_urut_satuan: number;
  no_global: number;
  nama: string;
  pangkat: string;
  nrp: string;
  jabatan: string;
  jumlah_hari: number;
  uang_saku: number;
  pajak_pph21: number;
  jumlah_diterima: number;
}

interface EventData {
  _id: string;
  title: string;
  date: string;
  uang_saku_per_hari: number;
  status: 'draft' | 'published';
  instansi?: {
    nama?: string;
    daerah?: string;
    biro?: string;
  };
  kepala_biro?: {
    nama?: string;
    nrp?: string;
    jabatan?: string;
  };
  bendahara?: {
    nama?: string;
    nrp?: string;
    jabatan?: string;
  };
}

interface GroupedData {
  satuan: SatuanData | null;
  personil: PersonilData[];
}

interface PrintContentProps {
  event: EventData;
  grouped: GroupedData[];
  type?: DocumentType;
}

export default function PrintContent({ event, grouped, type = 'uang_saku' }: PrintContentProps) {
  const [mounted, setMounted] = useState(false);
  const ev = event;
  const [sigDate, setSigDate] = useState<string>(event.date || DEFAULT_SIGNATURE.date);
  const [sigCity, setSigCity] = useState<string>(DEFAULT_SIGNATURE.city);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalUang = grouped.reduce((s, g) => s + g.personil.reduce((ss: number, p: PersonilData) => ss + p.uang_saku, 0), 0);
  const totalPajak = grouped.reduce((s, g) => s + g.personil.reduce((ss: number, p: PersonilData) => ss + p.pajak_pph21, 0), 0);
  const totalDiterima = grouped.reduce((s, g) => s + g.personil.reduce((ss: number, p: PersonilData) => ss + p.jumlah_diterima, 0), 0);

  const fmtRp = formatRp;

  if (!mounted) return <div className="min-h-screen bg-white" />;

  const exportToExcel = () => {
    const data: Array<Array<string | number>> = [];
    
    // Header
    data.push([ev.instansi?.nama || DEFAULT_INSTANSI.nama]);
    data.push([ev.instansi?.daerah || DEFAULT_INSTANSI.daerah]);
    data.push([ev.instansi?.biro || DEFAULT_INSTANSI.biro]);
    data.push([]);
    data.push([DOCUMENT_TYPE_LABELS[type] || DOCUMENT_TYPE_LABELS.uang_saku]);
    data.push([ev.title]);
    data.push([ev.date]);
    data.push([]);

    const headers = type === 'kesehatan'
      ? ['NO', 'NO URUT', 'NAMA', 'PANGKAT', 'NRP', 'JABATAN', 'JML HARI', 'JML OBAT', 'SATUAN']
      : type === 'absensi'
      ? ['NO', 'NO URUT', 'NAMA', 'PANGKAT', 'JML HARI']
      : ['NO', 'NO URUT', 'NAMA', 'PANGKAT', 'NRP', 'JABATAN', 'JML HARI', 'UANG SAKU', 'PAJAK PPH21', 'JML DITERIMA'];
    
    grouped.forEach((group, gIdx) => {
      data.push([`${numberToAlpha(gIdx + 1)}. ${group.satuan?.kode} ${group.satuan?.nama || ''}`]);
      data.push(headers);
      
      group.personil.forEach((p: PersonilData) => {
        if (type === 'kesehatan') {
          data.push([
            p.no_global,
            p.no_urut_satuan,
            p.nama,
            p.pangkat,
            p.nrp,
            p.jabatan,
            p.jumlah_hari,
            p.jumlah_hari,
            'PAKET'
          ]);
        } else if (type === 'absensi') {
          data.push([
            p.no_global,
            p.no_urut_satuan,
            p.nama,
            p.pangkat,
            p.jumlah_hari
          ]);
        } else {
          data.push([
            p.no_global,
            p.no_urut_satuan,
            p.nama,
            p.pangkat,
            p.nrp,
            p.jabatan,
            p.jumlah_hari,
            p.uang_saku,
            p.pajak_pph21,
            p.jumlah_diterima
          ]);
        }
      });

      const subUang = group.personil.reduce((s: number, p: PersonilData) => s + p.uang_saku, 0);
      const subPajak = group.personil.reduce((s: number, p: PersonilData) => s + p.pajak_pph21, 0);
      const subDiterima = group.personil.reduce((s: number, p: PersonilData) => s + p.jumlah_diterima, 0);

      if (type === 'kesehatan') {
        const subHari = group.personil.reduce((s: number, p: PersonilData) => s + p.jumlah_hari, 0);
        data.push(['', '', '', '', '', '', 'SUBTOTAL:', subHari, 'PAKET']);
      } else if (type === 'absensi') {
        const subHari = group.personil.reduce((s: number, p: PersonilData) => s + p.jumlah_hari, 0);
        data.push(['', '', '', 'SUBTOTAL:', subHari]);
      } else {
        data.push(['', '', '', '', '', '', 'SUBTOTAL:', subUang, subPajak, subDiterima]);
      }
      data.push([]);
    });

    if (type === 'kesehatan') {
      const totalHari = grouped.reduce((s, g) => s + g.personil.reduce((ss: number, p: PersonilData) => ss + p.jumlah_hari, 0), 0);
      data.push(['', '', '', '', '', '', 'TOTAL KESELURUHAN:', totalHari, 'PAKET']);
    } else if (type === 'absensi') {
      const totalHari = grouped.reduce((s, g) => s + g.personil.reduce((ss: number, p: PersonilData) => ss + p.jumlah_hari, 0), 0);
      data.push(['', '', '', 'TOTAL KESELURUHAN:', totalHari]);
    } else {
      data.push(['', '', '', '', '', '', 'TOTAL KESELURUHAN:', totalUang, totalPajak, totalDiterima]);
    }

    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Nominatif");
    XLSX.writeFile(wb, `Nominatif_${ev.title.replace(/\s+/g, '_')}.xlsx`);
  };

  return (
    <div className="print-page-container">

      {/* Top Navigation Bar (Hanya Layar) */}
      <div className="no-print" style={{
        position: 'fixed', 
        top: 0, 
        left: 0, 
        right: 0, 
        zIndex: 1000,
        height: '64px',
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        background: 'white',
        borderBottom: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ 
            width: '40px', height: '40px', background: '#f1f5f9', borderRadius: '10px',
            display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center'
          }}>
            <Printer size={20} className="text-slate-600" />
          </div>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Cetak Dokumen</h2>
            <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>{ev.title}</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={exportToExcel}
            className="hover:bg-blue-700 transition-colors"
            style={{
              padding: '8px 16px', 
              background: '#2563eb', 
              color: 'white',
              border: 'none', 
              borderRadius: '8px', 
              cursor: 'pointer',
              fontSize: '13px', 
              fontWeight: '600',
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
            }}
          >
            <FileSpreadsheet size={16} />
            Export Excel
          </button>
          
          <button
            onClick={() => window.print()}
            className="hover:bg-emerald-700 transition-colors"
            style={{
              padding: '8px 16px', 
              background: '#059669', 
              color: 'white',
              border: 'none', 
              borderRadius: '8px', 
              cursor: 'pointer',
              fontSize: '13px', 
              fontWeight: '600',
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
            }}
          >
            <Download size={16} />
            Simpan / Download PDF
          </button>

          <div style={{ width: '1px', height: '24px', background: '#e2e8f0', margin: '0 4px' }} />

          <button
            onClick={() => window.close()}
            className="hover:bg-slate-100 transition-colors"
            style={{
              padding: '8px 16px', 
              background: '#f1f5f9',
              color: '#475569',
              border: 'none', 
              borderRadius: '8px', 
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <X size={16} />
            Tutup
          </button>
        </div>
      </div>

      {/* Spacer agar konten tidak tertutup Top Bar */}
      <div className="no-print" style={{ height: '80px' }} />

      <div className="print-page-content">
        {/* Tabel per Satuan */}
        {grouped.map((group, gIdx) => {
          const subUang = group.personil.reduce((s: number, p: PersonilData) => s + p.uang_saku, 0);
          const subPajak = group.personil.reduce((s: number, p: PersonilData) => s + p.pajak_pph21, 0);
          const subDiterima = group.personil.reduce((s: number, p: PersonilData) => s + p.jumlah_diterima, 0);

          return (
            <div key={group.satuan?._id?.toString() || gIdx} className="satuan-group">

              {/* Header Dokumen — hanya tampil di Satker pertama, agar tidak terpisah halaman */}
              {gIdx === 0 && (
                <div className="doc-header">
                  {/* Identitas instansi: rata kiri */}
                  <div style={{ textAlign: 'left', width: 'fit-content' }}>
                    <p style={{ fontWeight: 'bold', textTransform: 'uppercase', fontSize: '11px' }}>{ev.instansi?.nama || 'KEPOLISIAN NEGARA REPUBLIK INDONESIA'}</p>
                    <p style={{ fontWeight: 'bold', textTransform: 'uppercase', fontSize: '11px' }}>{ev.instansi?.daerah || 'DAERAH METROPOLITAN JAKARTA RAYA'}</p>
                    <p style={{ fontWeight: 'bold', textTransform: 'uppercase', fontSize: '11px', textAlign: 'center' }}>{ev.instansi?.biro || 'BIRO OPERASI'}</p>
                    <div style={{ borderBottom: '1.5px solid black', marginTop: '2px' }} />
                  </div>
                  {/* Judul dokumen: di tengah, digabung, bergaris bawah */}
                  <div style={{ textAlign: 'center', marginTop: '10px' }}>
                    <p style={{ fontWeight: 'bold', textTransform: 'uppercase', textDecoration: 'underline', fontSize: '13px' }}>
                      {type === 'kesehatan' ? 'PENDISTRIBUSIAN BEKAL KESEHATAN' : type === 'absensi' ? 'DAFTAR ABSENSI DALAM RANGKA' : 'DAFTAR NOMINATIF UANG SAKU'} {ev.title}
                      {type !== 'absensi' && ` PADA TANGGAL ${ev.date}`}
                    </p>
                  </div>
                </div>
              )}

              <p className="section-label">
                {numberToAlpha(gIdx)}. {group.satuan?.kode}
                {group.satuan?.nama && group.satuan.nama !== group.satuan.kode ? ` - ${group.satuan.nama}` : ''}
              </p>

              <table className="w-full text-xs border-collapse table-fixed">
                {type === 'kesehatan' ? (
                  <>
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
                    <thead>
                      <tr>
                        <th rowSpan={2}>NO</th>
                        <th rowSpan={2}>NO URUT</th>
                        <th rowSpan={2} style={{ textAlign: 'left' }}>NAMA</th>
                        <th rowSpan={2}>PANGKAT</th>
                        <th rowSpan={2}>NRP</th>
                        <th rowSpan={2} style={{ textAlign: 'left' }}>JABATAN</th>
                        <th rowSpan={2}>JUMLAH HARI</th>
                        <th colSpan={2}>JUMLAH OBAT YG DITERIMA</th>
                        <th colSpan={2}>TANDA TANGAN</th>
                      </tr>
                      <tr>
                        {['1','2','3','4','5','6','7','8','9','10','11'].map((n, i) => {
                          if (i < 7) return null;
                          return <th key={i} style={{ fontWeight: 'normal', fontSize: '7px', background: '#f8f8f8 !important' }}>{n}</th>;
                        })}
                      </tr>
                    </thead>
                  </>
                ) : type === 'absensi' ? (
                  <>
                    <colgroup>
                      <col style={{ width: '5%' }} />
                      <col style={{ width: '5%' }} />
                      <col style={{ width: '35%' }} />
                      <col style={{ width: '15%' }} />
                      <col style={{ width: '10%' }} />
                      <col style={{ width: '15%' }} />
                      <col style={{ width: '15%' }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>NO</th>
                        <th>NO URUT</th>
                        <th style={{ textAlign: 'left' }}>NAMA</th>
                        <th>PANGKAT</th>
                        <th>JUMLAH HARI</th>
                        <th colSpan={2}>TANDA TANGAN</th>
                      </tr>
                      <tr>
                        {['1','2','3','4','5','6','7'].map((n, i) => (
                          <th key={i} style={{ fontWeight: 'normal', fontSize: '7px', background: '#f8f8f8 !important' }}>{n}</th>
                        ))}
                      </tr>
                    </thead>
                  </>
                ) : (
                  <>
                    <colgroup>
                      <col style={{ width: '5%' }} />
                      <col style={{ width: '4%' }} />
                      <col style={{ width: '15%' }} />
                      <col style={{ width: '7%' }} />
                      <col style={{ width: '8%' }} />
                      <col style={{ width: '15%' }} />
                      <col style={{ width: '4%' }} />
                      <col style={{ width: '10%' }} />
                      <col style={{ width: '8%' }} />
                      <col style={{ width: '10%' }} />
                      <col style={{ width: '7%' }} />
                      <col style={{ width: '7%' }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>NO</th>
                        <th>NO URUT</th>
                        <th style={{ textAlign: 'left' }}>NAMA</th>
                        <th>PANGKAT</th>
                        <th>NRP</th>
                        <th style={{ textAlign: 'left' }}>JABATAN</th>
                        <th>JML HARI</th>
                        <th>UANG SAKU<br />Rp.{fmtRp(ev.uang_saku_per_hari)}</th>
                        <th>PAJAK PPH21</th>
                        <th>JML DITERIMA</th>
                        <th colSpan={2}>TANDA TANGAN</th>
                      </tr>
                      <tr>
                        {['1','2','3','4','5','6','7','8','9','10','11','12'].map((n, i) => (
                          <th key={i} style={{ fontWeight: 'normal', fontSize: '7px', background: '#f8f8f8 !important' }}>{n}</th>
                        ))}
                      </tr>
                    </thead>
                  </>
                )}

                <tbody>
                  {group.personil.map((p: PersonilData) => {
                    const isOdd = p.no_global % 2 !== 0;
                    return (
                      <tr key={p._id.toString()}>
                        <td className="center">{p.no_global}</td>
                        <td className="center">{p.no_urut_satuan}</td>
                        <td className="left" style={{ fontWeight: 'bold' }}>{p.nama}</td>
                        <td className="center">{p.pangkat}</td>
                        {type === 'absensi' ? null : (
                          <>
                            <td className="center">{p.nrp}</td>
                            <td className="left">{p.jabatan}</td>
                          </>
                        )}
                        <td className="center">{p.jumlah_hari}</td>
                        {type === 'kesehatan' ? (
                          <>
                            <td className="center">{p.jumlah_hari}</td>
                            <td className="center">PAKET</td>
                          </>
                        ) : type === 'absensi' ? null : (
                          <>
                            <td className="num">{fmtRp(p.uang_saku)}</td>
                            <td className="num">{fmtRp(p.pajak_pph21)}</td>
                            <td className="num">{fmtRp(p.jumlah_diterima)}</td>
                          </>
                        )}
                        <td className="ttd-cell">
                          {isOdd ? `${p.no_global}. ............` : ''}
                        </td>
                        <td className="ttd-cell">
                          {!isOdd ? `${p.no_global}. ............` : ''}
                        </td>
                      </tr>
                    );
                  })}
                  {/* Subtotal per satuan */}
                  {type === 'kesehatan' ? (
                    <tr className="row-subtotal">
                      <td colSpan={7} style={{ textAlign: 'right', paddingRight: '8px' }}>
                        SUBTOTAL {group.satuan?.kode}:
                      </td>
                      <td className="center" style={{ fontWeight: 'bold' }}>
                        {group.personil.reduce((s: number, p: PersonilData) => s + p.jumlah_hari, 0)}
                      </td>
                      <td className="center" style={{ fontWeight: 'bold' }}>PAKET</td>
                      <td colSpan={2} />
                    </tr>
                  ) : type === 'absensi' ? (
                    <tr className="row-subtotal">
                      <td colSpan={4} style={{ textAlign: 'right', paddingRight: '8px' }}>
                        SUBTOTAL {group.satuan?.kode}:
                      </td>
                      <td className="center" style={{ fontWeight: 'bold' }}>
                        {group.personil.reduce((s: number, p: PersonilData) => s + p.jumlah_hari, 0)}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  ) : (
                    <tr className="row-subtotal">
                      <td colSpan={7} style={{ textAlign: 'right', paddingRight: '8px' }}>
                        SUBTOTAL {group.satuan?.kode}:
                      </td>
                      <td className="num">{fmtRp(subUang)}</td>
                      <td className="num">{fmtRp(subPajak)}</td>
                      <td className="num">{fmtRp(subDiterima)}</td>
                      <td colSpan={2} />
                    </tr>
                  )}
                </tbody>
              </table>

            </div>
          );
        })}

        {/* Grand Total */}
        <div className="grand-total">
          <table className="w-full text-xs border-collapse table-fixed">
            {type === 'kesehatan' ? (
              <>
                <colgroup>
                  <col style={{ width: '76%' }} />
                  <col style={{ width: '5%' }} />
                  <col style={{ width: '5%' }} />
                  <col style={{ width: '14%' }} />
                </colgroup>
                <tbody>
                  <tr style={{ fontWeight: 'bold', background: '#f2f2f2 !important' }}>
                    <td style={{ textAlign: 'right', paddingRight: '8px' }}>TOTAL KESELURUHAN:</td>
                    <td className="center">{grouped.reduce((s, g) => s + g.personil.reduce((ss: number, p: PersonilData) => ss + p.jumlah_hari, 0), 0)}</td>
                    <td className="center">PAKET</td>
                    <td />
                  </tr>
                </tbody>
              </>
            ) : type === 'absensi' ? (
              <>
                <colgroup>
                  <col style={{ width: '60%' }} />
                  <col style={{ width: '10%' }} />
                  <col style={{ width: '30%' }} />
                </colgroup>
                <tbody>
                  <tr style={{ fontWeight: 'bold', background: '#f2f2f2 !important' }}>
                    <td style={{ textAlign: 'right', paddingRight: '8px' }}>TOTAL KESELURUHAN:</td>
                    <td className="center">{grouped.reduce((s, g) => s + g.personil.reduce((ss: number, p: PersonilData) => ss + p.jumlah_hari, 0), 0)}</td>
                    <td />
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
                  <tr style={{ fontWeight: 'bold', background: '#f2f2f2 !important' }}>
                    <td style={{ textAlign: 'center' }}>TOTAL KESELURUHAN:</td>
                    <td className="num">Rp {fmtRp(totalUang)}</td>
                    <td className="num">Rp {fmtRp(totalPajak)}</td>
                    <td className="num">Rp {fmtRp(totalDiterima)}</td>
                    <td />
                  </tr>
                </tbody>
              </>
            )}
          </table>
        </div>

        {/* Tanda Tangan */}
        <div className="signatures">
          <div className="sig-block">
            <p>MENGETAHUI,</p>
            <p>KEPALA BIRO OPERASI POLDA METRO JAYA</p>
            <div className="sig-space" />
            <p style={{ fontWeight: 'bold', textDecoration: 'underline', textTransform: 'uppercase' }}>{ev.kepala_biro?.nama || '...................................'}</p>
            <p>{ev.kepala_biro?.jabatan || 'KOMISARIS BESAR POLISI'} NRP {ev.kepala_biro?.nrp || '.............'}</p>
          </div>
          <div className="sig-block">
            <p>
              <input 
                value={sigCity} 
                onChange={e => setSigCity(e.target.value)} 
                className="border-none text-center bg-transparent outline-none hover:bg-yellow-100 print:bg-transparent inline-block"
                style={{ width: `${Math.max(sigCity.length, 5)}ch` }}
              />, 
              <input 
                value={sigDate} 
                onChange={e => setSigDate(e.target.value)} 
                className="border-none text-center bg-transparent outline-none hover:bg-yellow-100 print:bg-transparent inline-block ml-1"
                style={{ width: `${Math.max(sigDate.length, 10)}ch` }}
              />
            </p>
            <p>BENDAHARA PENGELUARAN</p>
            <div className="sig-space" />
            <p style={{ fontWeight: 'bold', textDecoration: 'underline', textTransform: 'uppercase' }}>{ev.bendahara?.nama || '...................................'}</p>
            <p>{ev.bendahara?.jabatan || 'INSPEKTUR POLISI SATU'} NRP {ev.bendahara?.nrp || '.............'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
