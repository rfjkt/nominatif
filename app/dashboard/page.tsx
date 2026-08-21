import { getSession } from '@/lib/auth/session';
import dbConnect from '@/lib/mongodb';
import Event from '@/lib/models/Event';
import Personil from '@/lib/models/Personil';
import Satuan from '@/lib/models/Satuan';
import { Calendar, Users, Building2, FileText } from 'lucide-react';
import Link from 'next/link';

async function getStats() {
  await dbConnect();
  const [eventCount, personilCount, satuanCount, recentEvents] = await Promise.all([
    Event.countDocuments(),
    Personil.countDocuments(),
    Satuan.countDocuments(),
    Event.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  return { eventCount, personilCount, satuanCount, recentEvents };
}

export default async function DashboardPage() {
  const session = await getSession();
  const { eventCount, personilCount, satuanCount, recentEvents } = await getStats();

  const stats = [
    { label: 'Total Event', value: eventCount, icon: Calendar, color: 'bg-blue-50 text-blue-700' },
    { label: 'Total Personil', value: personilCount.toLocaleString('id-ID'), icon: Users, color: 'bg-green-50 text-green-700' },
    { label: 'Satuan Terdaftar', value: satuanCount, icon: Building2, color: 'bg-purple-50 text-purple-700' },
    { label: 'Dokumen Siap', value: recentEvents.filter((e: any) => e.status === 'published').length, icon: FileText, color: 'bg-amber-50 text-amber-700' },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">
          Selamat datang, <span className="font-medium capitalize">{session?.user?.name}</span>. Sistem Daftar Nominatif Uang Saku Polri.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Events */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Event Terbaru</h2>
          <Link href="/dashboard/events" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            Lihat semua →
          </Link>
        </div>

        {recentEvents.length === 0 ? (
          <div className="py-12 text-center">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">Belum ada event. Buat event pertama Anda.</p>
            <Link href="/dashboard/events/new" className="btn-primary mt-4 inline-flex">
              + Buat Event
            </Link>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header text-left">Judul Event</th>
                <th className="table-header text-left hidden md:table-cell">Tanggal</th>
                <th className="table-header text-right">Nominal/Hari</th>
                <th className="table-header text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentEvents.map((event: any) => (
                <tr key={event._id.toString()} className="hover:bg-slate-50 transition-colors">
                  <td className="table-cell">
                    <Link
                      href={`/dashboard/events/${event._id}`}
                      className="font-medium text-slate-900 hover:text-blue-600 transition-colors"
                    >
                      {event.title}
                    </Link>
                  </td>
                  <td className="table-cell hidden md:table-cell text-slate-500">{event.date}</td>
                  <td className="table-cell text-right font-mono text-sm">
                    Rp {event.uang_saku_per_hari?.toLocaleString('id-ID')}
                  </td>
                  <td className="table-cell text-center">
                    <span className={event.status === 'published' ? 'badge-published' : 'badge-draft'}>
                      {event.status === 'published' ? 'Selesai' : 'Draft'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Quick Actions */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/dashboard/events/new"
          className="card p-5 hover:border-blue-200 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center mb-3 group-hover:bg-blue-100 transition-colors">
            <Calendar className="w-5 h-5 text-blue-600" />
          </div>
          <p className="font-semibold text-slate-900 text-sm">Buat Event Baru</p>
          <p className="text-xs text-slate-500 mt-1">Tambah kegiatan pengamanan baru</p>
        </Link>
        <Link
          href="/dashboard/settings/pajak"
          className="card p-5 hover:border-purple-200 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center mb-3 group-hover:bg-purple-100 transition-colors">
            <FileText className="w-5 h-5 text-purple-600" />
          </div>
          <p className="font-semibold text-slate-900 text-sm">Atur Pajak PPH21</p>
          <p className="text-xs text-slate-500 mt-1">Konfigurasi tarif per pangkat</p>
        </Link>
        <Link
          href="/dashboard/settings/satuan"
          className="card p-5 hover:border-green-200 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center mb-3 group-hover:bg-green-100 transition-colors">
            <Building2 className="w-5 h-5 text-green-600" />
          </div>
          <p className="font-semibold text-slate-900 text-sm">Kelola Satuan</p>
          <p className="text-xs text-slate-500 mt-1">Tambah / edit satuan / unit</p>
        </Link>
      </div>
    </div>
  );
}