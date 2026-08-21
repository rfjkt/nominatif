'use client';

import { useParams, useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Upload, Download, AlertCircle, CheckCircle2, Loader2, FileSpreadsheet, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface PreviewRow {
  rowIndex: number;
  satuan: string;
  nama: string;
  pangkat: string;
  nrp: string;
  jabatan: string;
  jumlah_hari: number;
  uang_saku?: number;
  pajak_pph21?: number;
  jumlah_diterima?: number;
  rate?: number;
  errors: string[];
}

interface PreviewResult {
  preview: PreviewRow[];
  totalRows: number;
  errorCount: number;
  readyToSave: boolean;
}

export default function UploadPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<PreviewResult | null>(null);

  const handleFile = (f: File) => {
    if (!f.name.endsWith('.xlsx') && !f.name.endsWith('.xls')) {
      toast.error('Hanya file .xlsx atau .xls yang diterima');
      return;
    }
    setFile(f);
    setPreview(null);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const handleParse = async () => {
    if (!file) return;
    setParsing(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`/api/events/${id}/upload`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Gagal parsing file');
        return;
      }
      setPreview(data);
      if (data.errorCount > 0) {
        toast.error(`Ditemukan ${data.errorCount} baris dengan error`);
      } else {
        toast.success(`${data.totalRows} baris berhasil diparsing`);
      }
    } catch {
      toast.error('Terjadi kesalahan saat parsing');
    } finally {
      setParsing(false);
    }
  };

  const handleConfirm = async () => {
    if (!file) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('confirm', 'true');
      const res = await fetch(`/api/events/${id}/upload`, { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok) {
        toast.success(`${data.saved} personil berhasil disimpan!`);
        router.push(`/dashboard/events/${id}/preview`);
      } else {
        toast.error(data.error || 'Gagal menyimpan data');
      }
    } catch {
      toast.error('Terjadi kesalahan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href={`/dashboard/events/${id}`} className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
          <ArrowLeft className="w-4 h-4 text-slate-500" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Upload Data Personil</h1>
          <p className="text-slate-500 text-sm mt-0.5">Upload file Excel sesuai template yang telah disediakan</p>
        </div>
      </div>

      {/* Template download */}
      <div className="card p-4 mb-6 flex items-center justify-between bg-blue-50 border-blue-100">
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="w-5 h-5 text-blue-600" />
          <div>
            <p className="text-sm font-medium text-blue-900">Download Template Excel</p>
            <p className="text-xs text-blue-600">Kolom: SATUAN | NAMA | PANGKAT | NRP | JABATAN | JUMLAH_HARI</p>
          </div>
        </div>
        <a href="/api/template" className="btn-secondary text-blue-700 border-blue-200 hover:bg-blue-100">
          <Download className="w-4 h-4" />
          Download Template
        </a>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`card p-10 text-center border-2 border-dashed transition-all cursor-pointer mb-6
          ${dragging ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
        onClick={() => document.getElementById('file-input')?.click()}
      >
        <input
          id="file-input"
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
        />
        <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        {file ? (
          <div>
            <p className="text-sm font-semibold text-slate-900">{file.name}</p>
            <p className="text-xs text-slate-500 mt-1">{(file.size / 1024).toFixed(1)} KB</p>
            <button
              onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); }}
              className="mt-2 text-xs text-red-500 hover:text-red-600"
            >
              <X className="w-3 h-3 inline mr-1" />Hapus file
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm font-medium text-slate-700">Drag & drop file Excel di sini</p>
            <p className="text-xs text-slate-400 mt-1">atau klik untuk memilih file (.xlsx, .xls)</p>
          </>
        )}
      </div>

      {/* Action buttons */}
      {file && !preview && (
        <div className="flex justify-end mb-6">
          <button onClick={handleParse} disabled={parsing} className="btn-primary">
            {parsing ? <><Loader2 className="w-4 h-4 animate-spin" /> Parsing...</> : <><Upload className="w-4 h-4" /> Parse & Preview</>}
          </button>
        </div>
      )}

      {/* Preview Table */}
      {preview && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span className="text-sm text-slate-700">{preview.totalRows - preview.errorCount} baris valid</span>
              </div>
              {preview.errorCount > 0 && (
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500" />
                  <span className="text-sm text-red-600">{preview.errorCount} baris error (akan dilewati)</span>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setPreview(null); }} className="btn-secondary">Ulang</button>
              <button
                onClick={handleConfirm}
                disabled={saving || preview.totalRows - preview.errorCount === 0}
                className="btn-primary"
              >
                {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...</> : '✓ Konfirmasi & Simpan'}
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="card overflow-hidden overflow-x-auto">
            <table className="w-full text-xs min-w-[900px]">
              <thead className="border-b border-slate-100">
                <tr>
                  <th className="table-header text-left">Baris</th>
                  <th className="table-header text-left">Satuan</th>
                  <th className="table-header text-left">Nama</th>
                  <th className="table-header text-left">Pangkat</th>
                  <th className="table-header text-left">NRP</th>
                  <th className="table-header text-right">Hari</th>
                  <th className="table-header text-right">Uang Saku</th>
                  <th className="table-header text-right">PPH21</th>
                  <th className="table-header text-right">Diterima</th>
                  <th className="table-header text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.preview.map((row) => (
                  <tr key={row.rowIndex} className={row.errors.length > 0 ? 'bg-red-50' : ''}>
                    <td className="table-cell text-slate-400">{row.rowIndex}</td>
                    <td className="table-cell font-medium">{row.satuan}</td>
                    <td className="table-cell">{row.nama}</td>
                    <td className="table-cell">{row.pangkat}</td>
                    <td className="table-cell font-mono">{row.nrp}</td>
                    <td className="table-cell text-right">{row.jumlah_hari}</td>
                    <td className="table-cell text-right font-mono">
                      {row.uang_saku != null ? `Rp ${row.uang_saku.toLocaleString('id-ID')}` : '—'}
                    </td>
                    <td className="table-cell text-right font-mono">
                      {row.pajak_pph21 != null ? `Rp ${row.pajak_pph21.toLocaleString('id-ID')}` : '—'}
                    </td>
                    <td className="table-cell text-right font-mono">
                      {row.jumlah_diterima != null ? `Rp ${row.jumlah_diterima.toLocaleString('id-ID')}` : '—'}
                    </td>
                    <td className="table-cell text-center">
                      {row.errors.length > 0 ? (
                        <span title={row.errors.join('\n')} className="text-red-500 cursor-help">
                          <AlertCircle className="w-4 h-4 inline" />
                        </span>
                      ) : (
                        <CheckCircle2 className="w-4 h-4 inline text-green-500" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
