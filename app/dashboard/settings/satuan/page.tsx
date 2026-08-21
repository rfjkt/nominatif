'use client';

import { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, Edit2, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface Satuan {
  _id: string;
  kode: string;
  nama: string;
  urutan: number;
}

export default function SatuanPage() {
  const [satuan, setSatuan] = useState<Satuan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Satuan>>({});
  const [adding, setAdding] = useState(false);
  const [newForm, setNewForm] = useState({ kode: '', nama: '', urutan: 0 });
  const [saving, setSaving] = useState(false);

  const fetchSatuan = async () => {
    const res = await fetch('/api/settings/satuan');
    const data = await res.json();
    setSatuan(data);
    setLoading(false);
  };

  useEffect(() => { fetchSatuan(); }, []);

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/settings/satuan/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        toast.success('Satuan diperbarui');
        fetchSatuan();
        setEditId(null);
      } else {
        toast.error('Gagal menyimpan');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, kode: string) => {
    if (!confirm(`Hapus satuan ${kode}?`)) return;
    const res = await fetch(`/api/settings/satuan/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Satuan dihapus');
      setSatuan((prev) => prev.filter((s) => s._id !== id));
    }
  };

  const handleAdd = async () => {
    setSaving(true);
    try {
      const nextUrutan = satuan.length > 0 ? Math.max(...satuan.map((s) => s.urutan)) + 1 : 1;
      const res = await fetch('/api/settings/satuan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newForm, urutan: newForm.urutan || nextUrutan }),
      });
      if (res.ok) {
        toast.success('Satuan ditambahkan');
        setAdding(false);
        setNewForm({ kode: '', nama: '', urutan: 0 });
        fetchSatuan();
      } else {
        toast.error('Gagal menambah');
      }
    } finally {
      setSaving(false);
    }
  };

  const inputCls = 'input text-sm py-1.5';

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Satuan / Unit</h1>
          <p className="text-slate-500 text-sm mt-1">Kelola daftar satuan/unit dalam urutan dokumen</p>
        </div>
        <button onClick={() => setAdding(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Tambah Satuan
        </button>
      </div>

      {adding && (
        <div className="card p-4 mb-6 border-blue-100 bg-blue-50">
          <h3 className="text-sm font-semibold text-blue-900 mb-3">Tambah Satuan Baru</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Kode *</label>
              <input className={inputCls} placeholder="DITINTELKAM" value={newForm.kode}
                onChange={(e) => setNewForm((p) => ({ ...p, kode: e.target.value.toUpperCase() }))} />
            </div>
            <div>
              <label className="label">Nama Satuan</label>
              <input className={inputCls} placeholder="Direktorat Intelijen..." value={newForm.nama}
                onChange={(e) => setNewForm((p) => ({ ...p, nama: e.target.value }))} />
            </div>
            <div>
              <label className="label">Urutan</label>
              <input type="number" min="1" className={inputCls} placeholder="Otomatis" value={newForm.urutan || ''}
                onChange={(e) => setNewForm((p) => ({ ...p, urutan: parseInt(e.target.value) || 0 }))} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <button onClick={() => setAdding(false)} className="btn-secondary">Batal</button>
            <button onClick={handleAdd} disabled={saving || !newForm.kode} className="btn-primary">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Tambah
            </button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
        ) : satuan.length === 0 ? (
          <div className="py-12 text-center text-slate-500">Belum ada satuan</div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-slate-100">
              <tr>
                <th className="table-header text-center w-16">Urutan</th>
                <th className="table-header text-left">Kode</th>
                <th className="table-header text-left">Nama Satuan</th>
                <th className="table-header text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {satuan.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50">
                  <td className="table-cell text-center text-slate-400 text-sm">
                    {editId === s._id ? (
                      <input type="number" className={`${inputCls} w-16 text-center`}
                        value={editForm.urutan ?? ''}
                        onChange={(e) => setEditForm((p) => ({ ...p, urutan: parseInt(e.target.value) || 0 }))} />
                    ) : s.urutan}
                  </td>
                  <td className="table-cell">
                    {editId === s._id ? (
                      <input className={`${inputCls} w-40`} value={editForm.kode || ''}
                        onChange={(e) => setEditForm((p) => ({ ...p, kode: e.target.value.toUpperCase() }))} />
                    ) : <span className="font-semibold text-slate-900">{s.kode}</span>}
                  </td>
                  <td className="table-cell text-slate-600">
                    {editId === s._id ? (
                      <input className={inputCls} value={editForm.nama || ''}
                        onChange={(e) => setEditForm((p) => ({ ...p, nama: e.target.value }))} />
                    ) : s.nama}
                  </td>
                  <td className="table-cell">
                    <div className="flex items-center justify-end gap-1">
                      {editId === s._id ? (
                        <>
                          <button onClick={() => setEditId(null)} className="p-1.5 rounded text-slate-400 hover:bg-slate-100"><X className="w-4 h-4" /></button>
                          <button onClick={handleSaveEdit} disabled={saving} className="p-1.5 rounded text-blue-600 hover:bg-blue-50">
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          </button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => { setEditId(s._id); setEditForm(s); }} className="p-1.5 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => handleDelete(s._id, s.kode)} className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                        </>
                      )}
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
