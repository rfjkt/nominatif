'use client';

import { useEffect, useState } from 'react';
import {
  BarChart3,
  PieChart,
  TrendingUp,
  Users,
  Calendar,
  Building2,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface AnalyticsData {
  overview: {
    totalEvents: number;
    draftEvents: number;
    publishedEvents: number;
    totalPersonil: number;
  };
  topEvents: Array<{
    _id: string;
    title: string;
    date: string;
    count: number;
  }>;
  satuanStats: Array<{
    _id: string;
    kode: string;
    nama: string;
    count: number;
  }>;
  monthlyEvents: Array<{
    label: string;
    count: number;
  }>;
  recentEvents: Array<{
    _id: string;
    title: string;
    date: string;
    status: string;
    createdAt: string;
  }>;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/analytics');
      const result = await res.json();

      if (result.success) {
        setData(result.data);
      } else {
        toast.error(result.error || 'Gagal mengambil data analytics');
      }
    } catch {
      toast.error('Terjadi kesalahan koneksi');
    } finally {
      setLoading(false);
    }
  };

  // Simple bar chart component
  const SimpleBarChart = ({ data, maxValue }: { data: number[]; maxValue: number }) => {
    return (
      <div className="flex items-end gap-1 h-32">
        {data.map((value, i) => (
          <div
            key={i}
            className="flex-1 bg-blue-500 rounded-t hover:bg-blue-600 transition-colors relative group"
            style={{ height: `${(value / maxValue) * 100}%` }}
          >
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              {value}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Simple pie chart using conic gradient
  const SimplePieChart = ({ data }: { data: { label: string; value: number; color: string }[] }) => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    let currentAngle = 0;

    return (
      <div className="flex items-center gap-6">
        <div className="relative w-32 h-32">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            {data.map((item, i) => {
              const angle = (item.value / total) * 360;
              const x1 = 50 + 40 * Math.cos((currentAngle * Math.PI) / 180);
              const y1 = 50 + 40 * Math.sin((currentAngle * Math.PI) / 180);
              const x2 = 50 + 40 * Math.cos(((currentAngle + angle) * Math.PI) / 180);
              const y2 = 50 + 40 * Math.sin(((currentAngle + angle) * Math.PI) / 180);
              const largeArc = angle > 180 ? 1 : 0;

              const path = `M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`;
              const result = <path key={i} d={path} fill={item.color} />;
              currentAngle += angle;
              return result;
            })}
            <circle cx="50" cy="50" r="20" fill="white" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-bold text-slate-700">{total}</span>
          </div>
        </div>
        <div className="space-y-2">
          {data.map((item, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: item.color }} />
              <span className="text-slate-600">{item.label}</span>
              <span className="font-medium text-slate-900">({item.value})</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 text-center">
        <p className="text-slate-500">Gagal memuat data analytics</p>
      </div>
    );
  }

  const { overview, topEvents, satuanStats, monthlyEvents, recentEvents } = data;

  // Prepare chart data
  const eventStatusData = [
    { label: 'Published', value: overview.publishedEvents, color: '#22c55e' },
    { label: 'Draft', value: overview.draftEvents, color: '#f59e0b' },
  ];

  const monthlyCounts = monthlyEvents.map((m) => m.count);
  const maxMonthly = Math.max(...monthlyCounts, 1);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics Dashboard</h1>
          <p className="text-slate-500 text-sm">Statistik dan visualisasi data</p>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Total Event</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{overview.totalEvents}</p>
            </div>
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Total Personil</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{overview.totalPersonil.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Published</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{overview.publishedEvents}</p>
            </div>
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Draft</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{overview.draftEvents}</p>
            </div>
            <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
              <PieChart className="w-5 h-5 text-amber-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Event Status Distribution */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Distribusi Status Event</h3>
          <SimplePieChart data={eventStatusData} />
        </div>

        {/* Monthly Events */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Event per Bulan (12 Bulan Terakhir)</h3>
          <SimpleBarChart data={monthlyCounts} maxValue={maxMonthly} />
          <div className="flex justify-between mt-2 text-xs text-slate-500">
            {monthlyEvents.map((m, i) => (
              <span key={i} className="rotate-45 origin-left translate-y-2">{m.label}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Events by Personil */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-lg font-semibold text-slate-900">Top 5 Event (Personil Terbanyak)</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {topEvents.length === 0 ? (
              <p className="py-8 text-center text-slate-500">Belum ada data</p>
            ) : (
              topEvents.map((event, i) => (
                <div key={event._id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-sm font-bold text-blue-600">
                      {i + 1}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{event.title}</p>
                      <p className="text-sm text-slate-500">{event.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-medium text-slate-700">
                    <Users className="w-4 h-4" />
                    {event.count}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Personil per Satuan */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-lg font-semibold text-slate-900">Personil per Satuan (Top 10)</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {satuanStats.length === 0 ? (
              <p className="py-8 text-center text-slate-500">Belum ada data</p>
            ) : (
              satuanStats.map((satuan, i) => (
                <div key={satuan._id} className="px-6 py-3 flex items-center justify-between hover:bg-slate-50">
                  <div className="flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="font-medium text-slate-900">{satuan.kode}</p>
                      <p className="text-xs text-slate-500">{satuan.nama}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-purple-500 rounded-full"
                        style={{
                          width: `${(satuan.count / (satuanStats[0]?.count || 1)) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium text-slate-700 w-8 text-right">
                      {satuan.count}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Events */}
      <div className="card mt-6 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Event Terbaru</h3>
          <Link
            href="/dashboard/events"
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            Lihat Semua
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {recentEvents.length === 0 ? (
            <p className="py-8 text-center text-slate-500">Belum ada event</p>
          ) : (
            recentEvents.map((event) => (
              <div key={event._id} className="px-6 py-3 flex items-center justify-between hover:bg-slate-50">
                <div>
                  <p className="font-medium text-slate-900">{event.title}</p>
                  <p className="text-sm text-slate-500">{event.date}</p>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    event.status === 'published'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {event.status === 'published' ? 'Selesai' : 'Draft'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
