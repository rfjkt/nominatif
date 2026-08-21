'use client';

import { useEffect, useState } from 'react';
import { Trash2, RotateCcw, AlertTriangle, Calendar, Loader2, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

interface DeletedItem {
  _id: string;
  title: string;
  date: string;
  status: string;
  deletedAt: string;
  createdAt: string;
}

export default function RecycleBinPage() {
  const [items, setItems] = useState<DeletedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetchDeletedItems();
  }, []);

  const fetchDeletedItems = async () => {
    try {
      const res = await fetch('/api/recycle-bin?type=event');
      const data = await res.json();

      if (data.success) {
        setItems(data.data);
      } else {
        toast.error(data.error || 'Gagal mengambil data');
      }
    } catch {
      toast.error('Terjadi kesalahan koneksi');
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (id: string, title: string) => {
    if (!confirm(`Restore event "${title}"?`)) return;
    
    setRestoring(id);
    try {
      const res = await fetch('/api/recycle-bin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type: 'event' }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success('Event berhasil di-restore');
        setItems(items.filter((item) => item._id !== id));
      } else {
        toast.error(data.error || 'Gagal restore');
      }
    } catch {
      toast.error('Terjadi kesalahan');
    } finally {
      setRestoring(null);
    }
  };

  const handlePermanentDelete = async (id: string, title: string) => {
    if (!confirm(`⚠️ PERMANEN HAPUS event "${title}"?\n\nTindakan ini tidak dapat dibatalkan!`)) return;
    
    setDeleting(id);
    try {
      const res = await fetch(`/api/recycle-bin?id=${id}&type=event`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (data.success) {
        toast.success('Event berhasil dihapus permanen');
        setItems(items.filter((item) => item._id !== id));
      } else {
        toast.error(data.error || 'Gagal menghapus');
      }
    } catch {
      toast.error('Terjadi kesalahan');
    } finally {
      setDeleting(null);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
          <Trash2 className="w-5 h-5 text-red-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Recycle Bin</h1>
          <p className="text-slate-500 text-sm">Data yang telah dihapus (soft delete)</p>
        </div>
      </div>

      {/* Warning Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-amber-800">Perhatian</p>
          <p className="text-sm text-amber-700 mt-0.5">
            Data di recycle bin dapat di-restore atau dihapus permanen. 
            Penghapusan permanen tidak dapat dibatalkan.
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <Trash2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">Recycle bin kosong</p>
            <p className="text-slate-400 text-sm mt-1">
              Tidak ada data yang dihapus
            </p>
            <Link
              href="/dashboard/events"
              className="text-blue-600 hover:text-blue-700 text-sm mt-4 inline-block"
            >
              Kembali ke Events
            </Link>
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-slate-100 bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                  Event
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                  Dihapus Pada
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 uppercase">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 text-slate-400" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{item.title}</p>
                        <p className="text-sm text-slate-500">{item.date}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-sm text-slate-600">
                      <Calendar className="w-4 h-4" />
                      {formatDate(item.deletedAt)}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleRestore(item._id, item.title)}
                        disabled={restoring === item._id}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-green-700 bg-green-50 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50"
                      >
                        {restoring === item._id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RotateCcw className="w-4 h-4" />
                        )}
                        Restore
                      </button>
                      <button
                        onClick={() => handlePermanentDelete(item._id, item.title)}
                        disabled={deleting === item._id}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
                      >
                        {deleting === item._id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                        Hapus Permanen
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
