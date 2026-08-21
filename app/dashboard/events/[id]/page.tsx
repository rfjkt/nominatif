'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Upload, Eye, FileDown, Users, Edit2, Save, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate, reverseFormatDate } from '@/lib/utils/formatters';

interface Event {
  _id: string;
  title: string;
  date: string;
  uang_saku_per_hari: number;
  status: string;
  kepala_biro: { nama: string; nrp: string; jabatan: string };
  bendahara: { nama: string; nrp: string; jabatan: string };
  instansi: { nama: string; daerah: string; biro: string };
}

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [event, setEvent] = useState<Event | null>(null);
  const [personilCount, setPersonilCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<Event>>({});

  useEffect(() => {
    const fetchData = async () => {
      const [evRes, pRes] = await Promise.all([
        fetch(`/api/events/${id}`),
        fetch(`/api/events/${id}/personil`),
      ]);
      if (!evRes.ok) { router.push('/dashboard/events'); return; }
      const ev = await evRes.json();
      const p = await pRes.json();
      setEvent(ev);
      setForm(ev);
      setPersonilCount(p.total || 0);
      setLoading(false);
    };
    fetchData();
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/events/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          date: form.date ? formatDate(form.date) : (event?.date || '')
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setEvent(data);
        setForm(data);
        setEditing(false);
        toast.success('Event berhasil diperbarui');
      } else {
        toast.error(data.error || 'Gagal menyimpan');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (path: string, value: string | number) => {
    setForm((prev) => {
      const keys = path.split('.');
      const updated: any = { ...prev };
      let obj: any = updated;
      for (let i = 0; i < keys.length - 1; i++) {
        obj[keys[i]] = { ...obj[keys[i]] };
        obj = obj[keys[i]];
      }
      obj[keys[keys.length - 1]] = value;
      return updated;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!event) return null;

  const inputCls = 'input text-sm';

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-start gap-3">
          <Link href="/dashboard/events" className="p-2 rounded-lg hover:bg-slate-100 transition-colors mt-0.5">
            <ArrowLeft className="w-4 h-4 text-slate-500" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-slate-500 text-sm">{event.date}</span>
              <span className={event.status === 'published' ? 'badge-published' : 'badge-draft'}>
                {event.status === 'published' ? 'Selesai' : 'Draft'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button onClick={() => { setEditing(false); setForm(event); }} className="btn-secondary">
                <X className="w-4 h-4" /> Batal
              </button>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Simpan
              </button>
            </>
          ) : (
            <button onClick={() => {
              setEditing(true);
              setForm({
                ...event,
                date: event ? reverseFormatDate(event.date) : ''
              });
            }} className="btn-secondary">
              <Edit2 className="w-4 h-4" /> Edit
            </button>
          )}
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Link href={`/dashboard/events/${id}/upload`}
          className="card p-4 hover:border-blue-200 hover:shadow-sm transition-all group flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center group-hover:bg-blue-100 transition-colors">
            <Upload className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Upload Data</p>
            <p className="text-xs text-slate-500">Upload file Excel</p>
          </div>
        </Link>

        <Link href={`/dashboard/events/${id}/preview`}
          className="card p-4 hover:border-green-200 hover:shadow-sm transition-all group flex items-center gap-4">
          <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center group-hover:bg-green-100 transition-colors">
            <Eye className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Preview Dokumen</p>
            <p className="text-xs text-slate-500">Lihat & cetak nominatif</p>
          </div>
        </Link>

        <div className="card p-4 flex items-center gap-4">
          <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center">
            <Users className="w-5 h-5 text-slate-500" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{personilCount.toLocaleString('id-ID')} Personil</p>
            <p className="text-xs text-slate-500">Data terdaftar</p>
          </div>
        </div>
      </div>

      {/* Event Details / Edit Form */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Info */}
        <div className="card p-6 space-y-4">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Informasi Kegiatan</h2>
          {editing ? (
            <>
              <div><label className="label">Judul</label><input className={inputCls} value={(form as any).title || ''} onChange={(e) => handleChange('title', e.target.value)} /></div>
              <div><label className="label">Tanggal</label><input type="date" className={inputCls} value={(form as any).date || ''} onChange={(e) => handleChange('date', e.target.value)} /></div>
              <div><label className="label">Nominal / Hari (Rp)</label><input type="number" className={inputCls} value={(form as any).uang_saku_per_hari || ''} onChange={(e) => handleChange('uang_saku_per_hari', Number(e.target.value))} /></div>
              <div><label className="label">Status</label>
                <select className={inputCls} value={(form as any).status || 'draft'} onChange={(e) => handleChange('status', e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="published">Selesai / Published</option>
                </select>
              </div>
            </>
          ) : (
            <dl className="space-y-3">
              <div><dt className="text-xs text-slate-400">Tanggal</dt><dd className="text-sm font-medium text-slate-900">{event.date}</dd></div>
              <div><dt className="text-xs text-slate-400">Nominal Uang Saku / Hari</dt><dd className="text-sm font-medium text-slate-900">Rp {event.uang_saku_per_hari?.toLocaleString('id-ID')}</dd></div>
              <div><dt className="text-xs text-slate-400">Status</dt><dd><span className={event.status === 'published' ? 'badge-published' : 'badge-draft'}>{event.status === 'published' ? 'Selesai' : 'Draft'}</span></dd></div>
            </dl>
          )}
        </div>

        {/* Instansi */}
        <div className="card p-6 space-y-4">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Instansi</h2>
          {editing ? (
            <>
              <div><label className="label">Nama Instansi</label><input className={inputCls} value={(form as any).instansi?.nama || ''} onChange={(e) => handleChange('instansi.nama', e.target.value)} /></div>
              <div><label className="label">Daerah</label><input className={inputCls} value={(form as any).instansi?.daerah || ''} onChange={(e) => handleChange('instansi.daerah', e.target.value)} /></div>
              <div><label className="label">Biro</label><input className={inputCls} value={(form as any).instansi?.biro || ''} onChange={(e) => handleChange('instansi.biro', e.target.value)} /></div>
            </>
          ) : (
            <dl className="space-y-3">
              <div><dt className="text-xs text-slate-400">Nama</dt><dd className="text-sm font-medium text-slate-900">{event.instansi?.nama}</dd></div>
              <div><dt className="text-xs text-slate-400">Daerah</dt><dd className="text-sm font-medium text-slate-900">{event.instansi?.daerah}</dd></div>
              <div><dt className="text-xs text-slate-400">Biro</dt><dd className="text-sm font-medium text-slate-900">{event.instansi?.biro}</dd></div>
            </dl>
          )}
        </div>

        {/* Kepala Biro */}
        <div className="card p-6 space-y-4">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Kepala Biro</h2>
          {editing ? (
            <>
              <div><label className="label">Nama</label><input className={inputCls} value={(form as any).kepala_biro?.nama || ''} onChange={(e) => handleChange('kepala_biro.nama', e.target.value)} /></div>
              <div><label className="label">NRP</label><input className={inputCls} value={(form as any).kepala_biro?.nrp || ''} onChange={(e) => handleChange('kepala_biro.nrp', e.target.value)} /></div>
              <div><label className="label">Jabatan</label><input className={inputCls} value={(form as any).kepala_biro?.jabatan || ''} onChange={(e) => handleChange('kepala_biro.jabatan', e.target.value)} /></div>
            </>
          ) : (
            <dl className="space-y-3">
              <div><dt className="text-xs text-slate-400">Nama</dt><dd className="text-sm font-medium text-slate-900">{event.kepala_biro?.nama || '—'}</dd></div>
              <div><dt className="text-xs text-slate-400">NRP</dt><dd className="text-sm font-mono text-slate-900">{event.kepala_biro?.nrp || '—'}</dd></div>
              <div><dt className="text-xs text-slate-400">Jabatan</dt><dd className="text-sm text-slate-900">{event.kepala_biro?.jabatan || '—'}</dd></div>
            </dl>
          )}
        </div>

        {/* Bendahara */}
        <div className="card p-6 space-y-4">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Bendahara</h2>
          {editing ? (
            <>
              <div><label className="label">Nama</label><input className={inputCls} value={(form as any).bendahara?.nama || ''} onChange={(e) => handleChange('bendahara.nama', e.target.value)} /></div>
              <div><label className="label">NRP</label><input className={inputCls} value={(form as any).bendahara?.nrp || ''} onChange={(e) => handleChange('bendahara.nrp', e.target.value)} /></div>
              <div><label className="label">Jabatan</label><input className={inputCls} value={(form as any).bendahara?.jabatan || ''} onChange={(e) => handleChange('bendahara.jabatan', e.target.value)} /></div>
            </>
          ) : (
            <dl className="space-y-3">
              <div><dt className="text-xs text-slate-400">Nama</dt><dd className="text-sm font-medium text-slate-900">{event.bendahara?.nama || '—'}</dd></div>
              <div><dt className="text-xs text-slate-400">NRP</dt><dd className="text-sm font-mono text-slate-900">{event.bendahara?.nrp || '—'}</dd></div>
              <div><dt className="text-xs text-slate-400">Jabatan</dt><dd className="text-sm text-slate-900">{event.bendahara?.jabatan || '—'}</dd></div>
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}
