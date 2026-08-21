'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { formatDate } from '@/lib/utils/formatters';
import { EventSchema, EventInput } from '@/lib/validations/event';
import Link from 'next/link';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Selesai / Published' },
];

export default function NewEventPage() {
  const router = useRouter();
  
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EventInput>({
    resolver: zodResolver(EventSchema),
    mode: 'onChange',
    defaultValues: {
      title: '',
      date: '',
      uang_saku_per_hari: 75000,
      status: 'draft',
      kepala_biro: { nama: '', nrp: '', jabatan: 'KOMISARIS BESAR POLISI' },
      bendahara: { nama: '', nrp: '', jabatan: 'BENDAHARA PENGELUARAN' },
      instansi: {
        nama: 'KEPOLISIAN NEGARA REPUBLIK INDONESIA',
        daerah: 'DAERAH METROPOLITAN JAKARTA RAYA',
        biro: 'BIRO OPERASI',
      },
    },
  });

  const onSubmit = async (data: EventInput) => {
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          date: formatDate(data.date),
        }),
      });
      const result = await res.json();
      
      if (result.success) {
        toast.success('Event berhasil dibuat!');
        router.push(`/dashboard/events/${result.data._id}`);
      } else {
        toast.error(result.error || 'Gagal membuat event');
      }
    } catch {
      toast.error('Terjadi kesalahan koneksi');
    }
  };

  const inputCls = (hasError: boolean) => 
    `w-full px-3 py-2 bg-white border rounded-lg text-sm focus:outline-none focus:ring-2 transition-colors ${
      hasError 
        ? 'border-red-300 focus:border-red-500 focus:ring-red-200' 
        : 'border-slate-200 focus:border-blue-500 focus:ring-blue-200'
    }`;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/events" className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
          <ArrowLeft className="w-4 h-4 text-slate-500" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Buat Event Baru <span className="text-[10px] font-normal text-slate-400">v1.2</span></h1>
          <p className="text-slate-500 text-sm mt-0.5">Isi detail kegiatan pengamanan</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Info */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide border-b border-slate-100 pb-3">
            Informasi Kegiatan
          </h2>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Judul Event <span className="text-red-500">*</span>
            </label>
            <input
              {...register('title')}
              className={inputCls(!!errors.title)}
              placeholder="cth. Pengamanan International FIFA Series"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Tanggal <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                {...register('date')}
                className={inputCls(!!errors.date)}
              />
              {errors.date && (
                <p className="mt-1 text-xs text-red-600">{errors.date.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Nominal Uang Saku / Hari (Rp) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                {...register('uang_saku_per_hari', { valueAsNumber: true })}
                className={inputCls(!!errors.uang_saku_per_hari)}
                placeholder="75000"
              />
              {errors.uang_saku_per_hari && (
                <p className="mt-1 text-xs text-red-600">{errors.uang_saku_per_hari.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <select {...field} className={inputCls(false)}>
                  {STATUS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              )}
            />
          </div>
        </div>

        {/* Instansi */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide border-b border-slate-100 pb-3">
            Instansi (Header Dokumen)
          </h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Nama Instansi</label>
            <input {...register('instansi.nama')} className={inputCls(!!errors.instansi?.nama)} />
            {errors.instansi?.nama && <p className="mt-1 text-xs text-red-600">{errors.instansi.nama.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Daerah</label>
            <input {...register('instansi.daerah')} className={inputCls(!!errors.instansi?.daerah)} />
            {errors.instansi?.daerah && <p className="mt-1 text-xs text-red-600">{errors.instansi.daerah.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Biro</label>
            <input {...register('instansi.biro')} className={inputCls(!!errors.instansi?.biro)} />
            {errors.instansi?.biro && <p className="mt-1 text-xs text-red-600">{errors.instansi.biro.message}</p>}
          </div>
        </div>

        {/* Kepala Biro */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide border-b border-slate-100 pb-3">
            Kepala Biro
          </h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Nama Lengkap</label>
            <input {...register('kepala_biro.nama')} className={inputCls(!!errors.kepala_biro?.nama)} placeholder="I KETUT GEDE WIJATMIKA, S.I.K." />
            {errors.kepala_biro?.nama && <p className="mt-1 text-xs text-red-600">{errors.kepala_biro.nama.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">NRP</label>
              <input {...register('kepala_biro.nrp')} className={inputCls(!!errors.kepala_biro?.nrp)} placeholder="72050226" />
              {errors.kepala_biro?.nrp && <p className="mt-1 text-xs text-red-600">{errors.kepala_biro.nrp.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Jabatan</label>
              <input {...register('kepala_biro.jabatan')} className={inputCls(!!errors.kepala_biro?.jabatan)} />
              {errors.kepala_biro?.jabatan && <p className="mt-1 text-xs text-red-600">{errors.kepala_biro.jabatan.message}</p>}
            </div>
          </div>
        </div>

        {/* Bendahara */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide border-b border-slate-100 pb-3">
            Bendahara
          </h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Nama Bendahara</label>
            <input {...register('bendahara.nama')} className={inputCls(!!errors.bendahara?.nama)} placeholder="FITRI SULIS SETIYOWATI" />
            {errors.bendahara?.nama && <p className="mt-1 text-xs text-red-600">{errors.bendahara.nama.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">NRP</label>
              <input {...register('bendahara.nrp')} className={inputCls(!!errors.bendahara?.nrp)} placeholder="85061234" />
              {errors.bendahara?.nrp && <p className="mt-1 text-xs text-red-600">{errors.bendahara.nrp.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Jabatan</label>
              <input {...register('bendahara.jabatan')} className={inputCls(!!errors.bendahara?.jabatan)} />
              {errors.bendahara?.jabatan && <p className="mt-1 text-xs text-red-600">{errors.bendahara.jabatan.message}</p>}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link href="/dashboard/events" className="btn-secondary">Batal</Link>
          <button id="submit-event" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...</> : 'Simpan Event'}
          </button>
        </div>
      </form>
    </div>
  );
}
