'use client';

import { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, Edit2, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface TaxRule {
  _id: string;
  pangkat: string;
  golongan: 'PERWIRA' | 'BINTARA' | 'TAMTAMA';
  pph21_rate: number;
  keterangan: string;
}

const GOLONGAN_COLORS: Record<string, string> = {
  PERWIRA: 'bg-blue-50 text-blue-700 border-blue-100',
  BINTARA: 'bg-green-50 text-green-700 border-green-100',
  TAMTAMA: 'bg-amber-50 text-amber-700 border-amber-100',
};

export default function PajakPage() {
  const [rules, setRules] = useState<TaxRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<TaxRule>>({});
  const [adding, setAdding] = useState(false);
  const [newRule, setNewRule] = useState({ pangkat: '', golongan: 'PERWIRA', pph21_rate: 0, keterangan: '' });
  const [saving, setSaving] = useState(false);

  const fetchRules = async () => {
    const res = await fetch('/api/settings/pajak');
    const data = await res.json();
    setRules(data);
    setLoading(false);
  };

  useEffect(() => { fetchRules(); }, []);

  const grouped = rules.reduce((acc: Record<string, TaxRule[]>, r) => {
    if (!acc[r.golongan]) acc[r.golongan] = [];
    acc[r.golongan].push(r);
    return acc;
  }, {});

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/settings/pajak/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editForm, pph21_rate: (editForm.pph21_rate || 0) / 100 }),
      });
      if (res.ok) {
        toast.success('Perubahan disimpan');
        fetchRules();
        setEditId(null);
      } else {
        toast.error('Gagal menyimpan');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, pangkat: string) => {
    if (!confirm(`Hapus aturan pajak untuk pangkat ${pangkat}?`)) return;
    const res = await fetch(`/api/settings/pajak/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Aturan dihapus');
      setRules((prev) => prev.filter((r) => r._id !== id));
    } else {
      toast.error('Gagal menghapus');
    }
  };

  const handleAdd = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/settings/pajak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newRule, pph21_rate: Number(newRule.pph21_rate) / 100 }),
      });
      if (res.ok) {
        toast.success('Aturan pajak ditambahkan');
        setAdding(false);
        setNewRule({ pangkat: '', golongan: 'PERWIRA', pph21_rate: 0, keterangan: '' });
        fetchRules();
      } else {
        toast.error('Gagal menambah aturan');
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
          <h1 className="text-2xl font-bold text-slate-900">Aturan Pajak PPH21</h1>
          <p className="text-slate-500 text-sm mt-1">Konfigurasi tarif pajak per pangkat / golongan</p>
        </div>
        <button onClick={() => setAdding(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Tambah Aturan
        </button>
      </div>

      {/* Add form */}
      {adding && (
        <div className="card p-4 mb-6 border-blue-100 bg-blue-50">
          <h3 className="text-sm font-semibold text-blue-900 mb-3">Tambah Aturan Baru</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="label">Pangkat *</label>
              <input className={inputCls} placeholder="KOMPOL" value={newRule.pangkat}
                onChange={(e) => setNewRule((p) => ({ ...p, pangkat: e.target.value.toUpperCase() }))} />
            </div>
            <div>
              <label className="label">Golongan *</label>
              <select className={inputCls} value={newRule.golongan}
                onChange={(e) => setNewRule((p) => ({ ...p, golongan: e.target.value as any }))}>
                <option value="PERWIRA">PERWIRA</option>
                <option value="BINTARA">BINTARA</option>
                <option value="TAMTAMA">TAMTAMA</option>
              </select>
            </div>
            <div>
              <label className="label">Tarif PPH21 (%)</label>
              <input type="number" min="0" max="100" step="1" className={inputCls} value={newRule.pph21_rate}
                onChange={(e) => setNewRule((p) => ({ ...p, pph21_rate: parseFloat(e.target.value) || 0 }))} />
            </div>
            <div>
              <label className="label">Keterangan</label>
              <input className={inputCls} placeholder="Opsional" value={newRule.keterangan}
                onChange={(e) => setNewRule((p) => ({ ...p, keterangan: e.target.value }))} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <button onClick={() => setAdding(false)} className="btn-secondary">Batal</button>
            <button onClick={handleAdd} disabled={saving || !newRule.pangkat} className="btn-primary">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Tambah
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
      ) : (
        <div className="space-y-6">
          {(['PERWIRA', 'BINTARA', 'TAMTAMA'] as const).map((golongan) => {
            const items = grouped[golongan] || [];
            if (items.length === 0) return null;
            return (
              <div key={golongan} className="card overflow-hidden">
                <div className={`px-4 py-3 border-b border-slate-100 flex items-center gap-2`}>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${GOLONGAN_COLORS[golongan]}`}>
                    {golongan}
                  </span>
                  <span className="text-xs text-slate-400">{items.length} pangkat</span>
                </div>
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-header text-left">Pangkat</th>
                      <th className="table-header text-center">Tarif PPH21</th>
                      <th className="table-header text-left hidden md:table-cell">Keterangan</th>
                      <th className="table-header text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((rule) => (
                      <tr key={rule._id} className="hover:bg-slate-50">
                        <td className="table-cell">
                          {editId === rule._id ? (
                            <input className={inputCls} value={editForm.pangkat || ''} onChange={(e) => setEditForm((p) => ({ ...p, pangkat: e.target.value.toUpperCase() }))} />
                          ) : (
                            <span className="font-semibold text-slate-900">{rule.pangkat}</span>
                          )}
                        </td>
                        <td className="table-cell text-center">
                          {editId === rule._id ? (
                            <div className="relative w-24 mx-auto">
                              <input type="number" min="0" max="100" step="1" className={`${inputCls} w-full pr-6 text-center`}
                                value={editForm.pph21_rate ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, pph21_rate: parseFloat(e.target.value) || 0 }))} />
                              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">%</span>
                            </div>
                          ) : (
                            <span className={`font-semibold px-2 py-0.5 rounded text-xs ${rule.pph21_rate > 0 ? 'bg-orange-50 text-orange-700' : 'bg-green-50 text-green-700'}`}>
                              {(rule.pph21_rate * 100).toFixed(0)}%
                            </span>
                          )}
                        </td>
                        <td className="table-cell hidden md:table-cell text-slate-500 text-sm">
                          {editId === rule._id ? (
                            <input className={inputCls} value={editForm.keterangan || ''} onChange={(e) => setEditForm((p) => ({ ...p, keterangan: e.target.value }))} />
                          ) : (
                            rule.keterangan
                          )}
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center justify-end gap-1">
                            {editId === rule._id ? (
                              <>
                                <button onClick={() => setEditId(null)} className="p-1.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                                  <X className="w-4 h-4" />
                                </button>
                                <button onClick={handleSaveEdit} disabled={saving} className="p-1.5 rounded text-blue-600 hover:bg-blue-50">
                                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                </button>
                              </>
                            ) : (
                              <>
                                <button onClick={() => { setEditId(rule._id); setEditForm({ ...rule, pph21_rate: rule.pph21_rate * 100 }); }}
                                  className="p-1.5 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50">
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDelete(rule._id, rule.pangkat)}
                                  className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
