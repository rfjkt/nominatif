'use client';

import { useEffect, useState, useCallback } from 'react';
import { Shield, Calendar, User, Filter, Download, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { Pagination } from '@/components/Pagination';
import { SearchInput } from '@/components/SearchInput';

interface AuditLog {
  _id: string;
  actor_id: {
    _id: string;
    fullName: string;
    username: string;
  } | null;
  action: string;
  entityType: string;
  entityId?: string;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string;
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

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Membuat',
  UPDATE: 'Mengubah',
  DELETE: 'Menghapus',
  SOFT_DELETE: 'Soft Delete',
  LOGIN_SUCCESS: 'Login',
  LOGOUT: 'Logout',
  PASSWORD_CHANGE: 'Ganti Password',
  PASSWORD_HASH_MIGRATED: 'Migrasi Hash',
  ACCOUNT_LOCKED: 'Akun Terkunci',
  TOKEN_REFRESH: 'Refresh Token',
};

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'bg-green-100 text-green-700',
  UPDATE: 'bg-blue-100 text-blue-700',
  DELETE: 'bg-red-100 text-red-700',
  SOFT_DELETE: 'bg-orange-100 text-orange-700',
  LOGIN_SUCCESS: 'bg-emerald-100 text-emerald-700',
  LOGOUT: 'bg-slate-100 text-slate-700',
  PASSWORD_CHANGE: 'bg-purple-100 text-purple-700',
  ACCOUNT_LOCKED: 'bg-red-100 text-red-700',
};

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(search && { search }),
        ...(action !== 'all' && { action }),
      });

      const res = await fetch(`/api/settings/audit?${params}`);
      const data = await res.json();

      if (data.success) {
        setLogs(data.data);
        setPagination(data.pagination);
      } else {
        toast.error(data.error || 'Gagal mengambil data audit');
      }
    } catch {
      toast.error('Terjadi kesalahan koneksi');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, search, action]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [search, action]);

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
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

  const renderDiff = (log: AuditLog) => {
    const hasOld = log.oldValue !== null && log.oldValue !== undefined;
    const hasNew = log.newValue !== null && log.newValue !== undefined;
    
    if (!hasOld && !hasNew) return null;

    return (
      <div className="space-y-2 text-sm">
        {hasOld && (
          <div>
            <p className="font-medium text-red-600">Sebelumnya:</p>
            <pre className="bg-red-50 p-2 rounded text-xs overflow-auto max-h-32">
              {JSON.stringify(log.oldValue, null, 2)}
            </pre>
          </div>
        )}
        {hasNew && (
          <div>
            <p className="font-medium text-green-600">Setelahnya:</p>
            <pre className="bg-green-50 p-2 rounded text-xs overflow-auto max-h-32">
              {JSON.stringify(log.newValue, null, 2)}
            </pre>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
          <Shield className="w-5 h-5 text-purple-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit Log</h1>
          <p className="text-slate-500 text-sm">Jejak aktivitas sistem</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex-1 max-w-md">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari aktor atau entity..."
            debounceMs={300}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Semua Aksi</option>
            <option value="CREATE">Membuat</option>
            <option value="UPDATE">Mengubah</option>
            <option value="DELETE">Menghapus</option>
            <option value="LOGIN_SUCCESS">Login</option>
            <option value="PASSWORD_CHANGE">Ganti Password</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center">
            <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">Tidak ada data audit</p>
            <p className="text-slate-400 text-sm mt-1">
              Jejak aktivitas akan muncul di sini
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-slate-100 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                  Waktu
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                  Aktor
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                  Aksi
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                  Entity
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600 uppercase">
                  Detail
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-sm text-slate-600">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(log.createdAt)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {log.actor_id?.fullName || 'Unknown'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {log.actor_id?.username}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                        ACTION_COLORS[log.action] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {ACTION_LABELS[log.action] || log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm">
                      <span className="text-slate-600">{log.entityType}</span>
                      {log.entityId && (
                        <p className="text-xs text-slate-400 truncate max-w-[150px]">
                          {log.entityId}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => setSelectedLog(log)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          hasNextPage={pagination.hasNextPage}
          hasPrevPage={pagination.hasPrevPage}
          onPageChange={handlePageChange}
        />
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Detail Audit Log
              </h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Waktu</p>
                  <p className="font-medium">{formatDate(selectedLog.createdAt)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Aksi</p>
                  <span
                    className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                      ACTION_COLORS[selectedLog.action] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ACTION_LABELS[selectedLog.action] || selectedLog.action}
                  </span>
                </div>
                <div>
                  <p className="text-slate-500">Aktor</p>
                  <p className="font-medium">
                    {selectedLog.actor_id?.fullName || 'Unknown'} ({selectedLog.actor_id?.username})
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Entity</p>
                  <p className="font-medium">
                    {selectedLog.entityType} {selectedLog.entityId && `(${selectedLog.entityId})`}
                  </p>
                </div>
                {selectedLog.ipAddress && (
                  <div>
                    <p className="text-slate-500">IP Address</p>
                    <p className="font-medium">{selectedLog.ipAddress}</p>
                  </div>
                )}
              </div>

              {(selectedLog.oldValue !== null || selectedLog.newValue !== null) && (
                <div className="border-t border-slate-100 pt-4">
                  <p className="text-sm font-medium text-slate-700 mb-3">Perubahan Data</p>
                  {renderDiff(selectedLog)}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
