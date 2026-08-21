'use client';

import { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, Edit2, Search, Building2, Shield, User as UserIcon, Save, Key } from 'lucide-react';
import toast from 'react-hot-toast';

interface Satuan {
  _id: string;
  nama: string;
}

interface Role {
  _id: string;
  name: string;
}

interface User {
  _id: string;
  fullName: string;
  username: string;
  nrp?: string;
  jabatan?: string;
  status: string;
  role_id?: Role;
  satuan_id?: Satuan;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [satuans, setSatuans] = useState<Satuan[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [search, setSearch] = useState('');
  
  // Form State
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resettingUser, setResettingUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    password: '',
    nrp: '',
    jabatan: '',
    status: 'active',
    role_id: '',
    satuan_id: '',
  });

  const fetchData = async () => {
    try {
      const [uRes, rRes, sRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/roles'),
        fetch('/api/settings/satuan')
      ]);
      
      if (uRes.ok) {
        const userData = await uRes.json();
        // Handle paginated response format
        setUsers(userData.data || userData);
      }
      if (rRes.ok) setRoles(await rRes.json());
      if (sRes.ok) setSatuans(await sRes.json());
    } catch (e) {
      toast.error('Gagal mengambil data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Pengguna berhasil ditambahkan');
        setAdding(false);
        setForm({ fullName: '', username: '', password: '', nrp: '', jabatan: '', status: 'active', role_id: '', satuan_id: '' });
        fetchData();
      } else {
        toast.error(data.error || 'Gagal menyimpan pengguna');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus pengguna ${name}? Aksi ini bersifat soft-delete.`)) return;
    const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Pengguna dihapus');
      fetchData();
    } else {
      const data = await res.json();
      toast.error(data.error || 'Gagal menghapus pengguna');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingUser) return;
    
    setResetLoading(true);
    try {
      const res = await fetch(`/api/users/${resettingUser._id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      
      if (data.success) {
        toast.success(`Password ${resettingUser.fullName} berhasil direset`);
        setResettingUser(null);
        setNewPassword('');
      } else {
        toast.error(data.error || 'Gagal reset password');
      }
    } catch {
      toast.error('Terjadi kesalahan koneksi');
    } finally {
      setResetLoading(false);
    }
  };

  const filteredUsers = users.filter(u => 
    u.fullName.toLowerCase().includes(search.toLowerCase()) || 
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    (u.nrp && u.nrp.includes(search))
  );

  const inputCls = 'input text-sm py-2 px-3 w-full';
  const labelCls = 'block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5';

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen Pengguna</h1>
          <p className="text-slate-500 text-sm mt-1">Kelola akses, peran, dan data personel</p>
        </div>
        <button onClick={() => setAdding(!adding)} className="btn-primary whitespace-nowrap">
          <Plus className="w-4 h-4" /> {adding ? 'Batal Tambah' : 'Tambah Pengguna'}
        </button>
      </div>

      {adding && (
        <div className="card p-5 mb-6 border-blue-100 bg-white">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Informasi Pengguna Baru</h3>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={labelCls}>Nama Lengkap *</label>
              <input required className={inputCls} placeholder="John Doe" value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} />
            </div>
            <div>
              <label className={labelCls}>Username *</label>
              <input required className={inputCls} placeholder="johndoe" value={form.username} onChange={e => setForm({...form, username: e.target.value})} />
            </div>
            <div>
              <label className={labelCls}>NRP</label>
              <input className={inputCls} placeholder="Opsional" value={form.nrp} onChange={e => setForm({...form, nrp: e.target.value})} />
            </div>
            <div>
              <label className={labelCls}>Jabatan</label>
              <input className={inputCls} placeholder="Opsional" value={form.jabatan} onChange={e => setForm({...form, jabatan: e.target.value})} />
            </div>
            <div>
              <label className={labelCls}>Role / Peran *</label>
              <select required className={inputCls} value={form.role_id} onChange={e => setForm({...form, role_id: e.target.value})}>
                <option value="">Pilih Role...</option>
                {roles.map(r => <option key={r._id} value={r._id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Satuan / Unit *</label>
              <select required className={inputCls} value={form.satuan_id} onChange={e => setForm({...form, satuan_id: e.target.value})}>
                <option value="">Pilih Satuan...</option>
                {satuans.map(s => <option key={s._id} value={s._id}>{s.nama}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Password Sementara</label>
              <input type="password" placeholder="Kosongkan = Polda123!" className={inputCls} value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
              <p className="text-[10px] text-slate-400 mt-1">Pengguna akan diminta mengganti password saat login pertama kali.</p>
            </div>
            <div className="md:col-span-2 flex justify-end gap-3 mt-2 pt-4 border-t border-slate-100">
              <button type="button" onClick={() => setAdding(false)} className="btn-secondary">Batal</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Simpan Pengguna
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Cari nama, username, atau NRP..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-12 text-slate-500">Tidak ada data pengguna ditemukan.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500">
                  <th className="px-4 py-3 font-medium">Pengguna</th>
                  <th className="px-4 py-3 font-medium">Role & Satuan</th>
                  <th className="px-4 py-3 font-medium text-center">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr key={user._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900">{user.fullName}</span>
                        <span className="text-xs text-slate-500">@{user.username} {user.nrp ? `• NRP: ${user.nrp}` : ''}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded w-fit">
                          <Shield className="w-3 h-3" /> {user.role_id?.name || '-'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                          <Building2 className="w-3 h-3 text-slate-400" /> {user.satuan_id?.nama || '-'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider
                        ${user.status === 'active' ? 'bg-green-100 text-green-700' : 
                          user.status === 'locked' ? 'bg-orange-100 text-orange-700' : 
                          'bg-slate-100 text-slate-700'}`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Reset Password Button - Super Admin only */}
                        <button 
                          onClick={() => { setResettingUser(user); setNewPassword(''); }} 
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                          title="Reset Password"
                        >
                          <Key className="w-4 h-4" />
                        </button>
                        {user.username !== 'admin' && (
                          <button onClick={() => handleDelete(user._id, user.fullName)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reset Password Modal */}
      {resettingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                <Key className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Reset Password</h3>
                <p className="text-sm text-slate-500">{resettingUser.fullName} (@{resettingUser.username})</p>
              </div>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password Baru <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Password baru akan langsung aktif. User akan diminta ganti password saat login.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setResettingUser(null); setNewPassword(''); }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resetLoading || newPassword.length < 8}
                  className="px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors disabled:opacity-50"
                >
                  {resetLoading ? 'Menyimpan...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
