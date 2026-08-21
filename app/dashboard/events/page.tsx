'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar, Plus, Trash2, Eye, Upload, Loader2, Filter, Keyboard } from 'lucide-react';
import toast from 'react-hot-toast';
import { Pagination } from '@/components/Pagination';
import { SearchInput } from '@/components/SearchInput';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

interface Event {
  _id: string;
  title: string;
  date: string;
  uang_saku_per_hari: number;
  status: 'draft' | 'published';
  createdAt: string;
}

interface PaginationData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export default function EventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'draft' | 'published'>('all');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(search && { search }),
        ...(status !== 'all' && { status }),
      });
      
      const res = await fetch(`/api/events?${params}`);
      const data = await res.json();
      
      if (data.success) {
        setEvents(data.data);
        setPagination(data.pagination);
      } else {
        toast.error(data.error || 'Gagal mengambil data');
      }
    } catch {
      toast.error('Terjadi kesalahan koneksi');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, search, status]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Reset to page 1 when search/filter changes
  useEffect(() => {
    setPagination(prev => ({ ...prev, page: 1 }));
  }, [search, status]);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'ctrl+n': () => router.push('/dashboard/events/new'),
  });

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Hapus event "${title}"? Semua data personil akan ikut terhapus.`)) return;
    setDeleting(id);
    try {
      const res = await fetch(`/api/events/${id}`, { method: 'DELETE' });
      const data = await res.json();
      
      if (data.success) {
        toast.success('Event berhasil dihapus');
        fetchEvents(); // Refresh list
      } else {
        toast.error(data.error || 'Gagal menghapus event');
      }
    } catch {
      toast.error('Terjadi kesalahan');
    } finally {
      setDeleting(null);
    }
  };

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Event / Kegiatan</h1>
          <p className="text-slate-500 text-sm mt-1">Kelola kegiatan pengamanan Polri</p>
        </div>
        <Link href="/dashboard/events/new" className="btn-primary">
          <Plus className="w-4 h-4" />
          Buat Event
        </Link>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex-1 max-w-md">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari event..."
            debounceMs={300}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Semua Status</option>
            <option value="draft">Draft</option>
            <option value="published">Selesai</option>
          </select>
        </div>
      </div>

      {/* Keyboard Shortcuts Hint */}
      <div className="mb-4 flex items-center gap-2 text-xs text-slate-500">
        <Keyboard className="w-3.5 h-3.5" />
        <span>Shortcut: <kbd className="px-1.5 py-0.5 bg-slate-100 rounded border border-slate-200 font-mono">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 bg-slate-100 rounded border border-slate-200 font-mono">N</kbd> untuk buat event baru</span>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          </div>
        ) : events.length === 0 ? (
          <div className="py-16 text-center">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">Belum ada event</p>
            <p className="text-slate-400 text-sm mt-1">Buat event pertama untuk mulai</p>
            <Link href="/dashboard/events/new" className="btn-primary mt-4 inline-flex">
              <Plus className="w-4 h-4" />
              Buat Event Baru
            </Link>
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-slate-100">
              <tr>
                <th className="table-header text-left">Judul Event</th>
                <th className="table-header text-left hidden md:table-cell">Tanggal</th>
                <th className="table-header text-right hidden sm:table-cell">Nominal/Hari</th>
                <th className="table-header text-center">Status</th>
                <th className="table-header text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => (
                <tr key={event._id} className="hover:bg-slate-50 transition-colors">
                  <td className="table-cell">
                    <Link
                      href={`/dashboard/events/${event._id}`}
                      className="font-medium text-slate-900 hover:text-blue-600 transition-colors"
                    >
                      {event.title}
                    </Link>
                  </td>
                  <td className="table-cell hidden md:table-cell text-slate-500 text-sm">{event.date}</td>
                  <td className="table-cell text-right hidden sm:table-cell font-mono text-sm text-slate-700">
                    Rp {event.uang_saku_per_hari?.toLocaleString('id-ID')}
                  </td>
                  <td className="table-cell text-center">
                    <span className={event.status === 'published' ? 'badge-published' : 'badge-draft'}>
                      {event.status === 'published' ? 'Selesai' : 'Draft'}
                    </span>
                  </td>
                  <td className="table-cell">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/dashboard/events/${event._id}/upload`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Upload Data"
                      >
                        <Upload className="w-4 h-4" />
                      </Link>
                      <Link
                        href={`/dashboard/events/${event._id}/preview`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-green-600 hover:bg-green-50 transition-colors"
                        title="Preview Dokumen"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(event._id, event.title)}
                        disabled={deleting === event._id}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                        title="Hapus"
                      >
                        {deleting === event._id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        
        {/* Pagination */}
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          hasNextPage={pagination.hasNextPage}
          hasPrevPage={pagination.hasPrevPage}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  );
}
