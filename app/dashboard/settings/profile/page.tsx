'use client';

import { useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Shield, Key, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.newPassword !== formData.confirmPassword) {
      toast.error('Konfirmasi password baru tidak cocok');
      return;
    }

    if (formData.newPassword.length < 8) {
      toast.error('Password baru minimal 8 karakter');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: formData.currentPassword,
          newPassword: formData.newPassword,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success('Password berhasil diperbarui');
        setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        
        // Redirect to dashboard after successful password change
        setTimeout(() => {
          router.push('/dashboard');
        }, 1000);
      } else {
        toast.error(data.error || 'Gagal memperbarui password');
      }
    } catch (err) {
      toast.error('Terjadi kesalahan koneksi');
    } finally {
      setLoading(false);
    }
  };

  const searchParams = useSearchParams();
  const isForced = searchParams.get('force') === '1';

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {isForced && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex gap-3 items-start animate-in fade-in slide-in-from-top-4 duration-500">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-amber-900">Keamanan Wajib</h3>
            <p className="text-xs text-amber-700 mt-1">
              Demi alasan keamanan, Anda wajib memperbarui password sebelum dapat mengakses fitur sistem lainnya.
            </p>
          </div>
        </div>
      )}

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Profil & Keamanan</h1>
        <p className="text-slate-500 mt-1">Kelola informasi akun dan pengaturan keamanan Anda</p>
      </div>

      <div className="grid gap-6">
        {/* Password Change Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
              <Key className="w-4 h-4" />
            </div>
            <h2 className="font-semibold text-slate-900">Ganti Password</h2>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password Saat Ini
              </label>
              <input
                type="password"
                required
                className="input w-full"
                placeholder="••••••••"
                value={formData.currentPassword}
                onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password Baru
                </label>
                <input
                  type="password"
                  required
                  className="input w-full"
                  placeholder="Min. 8 karakter"
                  value={formData.newPassword}
                  onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Konfirmasi Password Baru
                </label>
                <input
                  type="password"
                  required
                  className="input w-full"
                  placeholder="Ulangi password baru"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                />
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 flex gap-3">
              <Shield className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs text-blue-700 leading-relaxed">
                <p className="font-semibold mb-1">Tips Keamanan:</p>
                <ul className="list-disc ml-4 space-y-1">
                  <li>Gunakan minimal 8 karakter</li>
                  <li>Gunakan kombinasi huruf besar, kecil, angka, dan simbol</li>
                  <li>Jangan gunakan password yang mudah ditebak (seperti tanggal lahir)</li>
                </ul>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary px-8"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  'Perbarui Password'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
