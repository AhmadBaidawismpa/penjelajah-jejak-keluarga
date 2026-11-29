import React, { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  LogIn,
  LogOut,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { ADMIN_EMAIL, auth, googleProvider } from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { LESSON_CONFIG } from '../config/lessonConfig';
import {
  deleteSubmissionByAdmin,
  StudentSubmissionRecord,
  subscribeSubmissionsForTeacher,
} from '../utils/submissionSync';

function formatTimestamp(ts: StudentSubmissionRecord['updatedAt']): string {
  if (!ts) return '-';
  try {
    const d = typeof ts.toDate === 'function' ? ts.toDate() : new Date();
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

export const TeacherRecapTab: React.FC = () => {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [authErrorCode, setAuthErrorCode] = useState<string>('');
  const [copiedDomain, setCopiedDomain] = useState<boolean>(false);
  const [records, setRecords] = useState<StudentSubmissionRecord[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [filterKelas, setFilterKelas] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchText, setSearchText] = useState<string>('');
  const [selectedRecord, setSelectedRecord] = useState<StudentSubmissionRecord | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const isTeacherAdmin = Boolean(
    user && !user.isAnonymous && user.email === ADMIN_EMAIL && user.emailVerified
  );

  useEffect(() => {
    if (!authReady || !isTeacherAdmin) {
      setRecords([]);
      return;
    }
    setLoadingData(true);
    const unsub = subscribeSubmissionsForTeacher((rows) => {
      setRecords(rows);
      setLoadingData(false);
    });
    return () => unsub();
  }, [authReady, isTeacherAdmin]);

  const handleTeacherLogin = async () => {
    setAuthError('');
    setAuthErrorCode('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setAuthErrorCode(code);
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domain "${window.location.hostname}" belum didaftarkan di Authorized domains Firebase Console.`
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Pop-up login Google diblokir oleh browser. Izinkan pop-up untuk situs ini lalu coba lagi.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Jendela login Google ditutup sebelum selesai.');
      } else {
        const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
        setAuthError(msg);
      }
    }
  };

  const handleCopyHostname = async () => {
    try {
      await navigator.clipboard.writeText(window.location.hostname);
      setCopiedDomain(true);
      setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // Abaikan jika clipboard dibatasi
    }
  };

  const handleTeacherLogout = async () => {
    setAuthError('');
    setAuthErrorCode('');
    await signOut(auth);
    setSelectedRecord(null);
  };

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (filterKelas !== 'ALL' && rec.kelas !== filterKelas) return false;
      if (filterStatus !== 'ALL' && rec.status !== filterStatus) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        const matchName = rec.nama.toLowerCase().includes(q);
        const matchAbsen = rec.absen.toLowerCase().includes(q);
        if (!matchName && !matchAbsen) return false;
      }
      return true;
    });
  }, [records, filterKelas, filterStatus, searchText]);

  const stats = useMemo(() => {
    const total = records.length;
    const selesai = records.filter((r) => r.status === 'selesai').length;
    const aktif = total - selesai;
    const avgScore =
      selesai > 0
        ? Math.round(
            records
              .filter((r) => r.status === 'selesai')
              .reduce((acc, r) => acc + (r.quizScore || 0), 0) / selesai
          )
        : 0;
    return { total, selesai, aktif, avgScore };
  }, [records]);

  const handleExportCsv = () => {
    const headers = [
      'Nama',
      'Kelas',
      'No_Absen',
      'Sekolah',
      'Status',
      'Tahap_Aktif',
      'Skor_Evaluasi',
      'Poin',
      'Jumlah_Uji_Lab',
      'Pertanyaan_Misi1',
      'Hipotesis_Misi1',
      'Catatan_Lab_Misi3',
      'Interpretasi_Misi4',
      'Strategi_Misi5',
      'Rancangan_Misi5',
      'Kesimpulan_Misi6',
      'Silsilah_Misi6',
      'Refleksi_Keuangan_Misi6',
    ];

    const escapeCsv = (val: unknown) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };

    const lines = [
      headers.join(','),
      ...filteredRecords.map((r) =>
        [
          r.nama,
          r.kelas,
          r.absen,
          r.sekolah,
          r.status,
          `${r.currentStep}/8`,
          r.quizScore,
          r.points,
          r.labTrials?.length || 0,
          r.misi1Pertanyaan,
          r.misi1DugaanAwal,
          r.misi3Catatan,
          r.misi4Interpretasi,
          r.misi5StrategiUtama,
          r.misi5Rancangan,
          r.misi6KesimpulanHipotesis,
          r.misi6SilsilahKeluarga,
          r.misi6RefleksiKeuangan,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekap_LKPD_IPS7_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  if (!authReady) {
    return (
      <div className="py-8 text-center text-sm text-slate-600">
        Memeriksa sesi autentikasi guru...
      </div>
    );
  }

  if (!user || user.isAnonymous) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center">
          <Users className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Masuk sebagai Guru untuk Melihat Rekap Siswa
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Siswa cukup mengisi Nama, Kelas, dan No. Absen (otomatis terekam via Anonymous Auth). Untuk menjaga privasi data siswa, halaman rekap kelas hanya dibuka setelah Guru masuk dengan akun Google terdaftar (<strong>{ADMIN_EMAIL}</strong>).
          </p>
        </div>
        {authError && (
          <div className="mx-auto max-w-lg rounded-xl border border-rose-200 bg-rose-50 p-4 text-left text-xs sm:text-sm text-rose-950 space-y-2.5">
            <p className="font-semibold text-rose-800">{authError}</p>
            {authErrorCode === 'auth/unauthorized-domain' && (
              <div className="space-y-2 text-xs text-slate-700">
                <p>
                  Salin domain berikut lalu tambahkan ke <strong>Firebase Console → Proyek {firebaseConfig.projectId} → Authentication → Settings → Authorized domains → Add domain</strong>:
                </p>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2">
                  <code className="font-mono-data text-slate-900 truncate">
                    {window.location.hostname}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyHostname}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
                  >
                    {copiedDomain ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Salin Domain</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={handleTeacherLogin}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 min-h-[44px]"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          <span>Masuk dengan Google (Guru)</span>
        </button>
      </div>
    );
  }

  if (!isTeacherAdmin) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-sm text-amber-950">
            <p className="font-bold">Akun Belum Terdaftar sebagai Guru Pengelola</p>
            <p className="text-xs sm:text-sm">
              Anda masuk sebagai <strong>{user.email}</strong>. Akses rekap seluruh siswa hanya diizinkan untuk akun guru <strong>{ADMIN_EMAIL}</strong>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleTeacherLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 min-h-[40px]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Keluar &amp; Ganti Akun Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header akun guru & ekspor CSV */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
        <div className="text-xs text-emerald-950">
          <span className="font-semibold">Guru Aktif:</span> {user.email}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={filteredRecords.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 min-h-[36px]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unduh Rekap CSV</span>
          </button>
          <button
            type="button"
            onClick={handleTeacherLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[36px]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs text-slate-600">Total Tercatat</p>
          <p className="font-mono-data text-xl font-bold text-slate-900 mt-0.5">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-amber-50/60 p-3">
          <p className="text-xs text-amber-900">Sedang Mengerjakan</p>
          <p className="font-mono-data text-xl font-bold text-amber-800 mt-0.5">{stats.aktif}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-emerald-50/60 p-3">
          <p className="text-xs text-emerald-900">Selesai Evaluasi</p>
          <p className="font-mono-data text-xl font-bold text-emerald-800 mt-0.5">{stats.selesai}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs text-slate-600">Rata-rata Skor</p>
          <p className="font-mono-data text-xl font-bold text-slate-900 mt-0.5">{stats.avgScore}/100</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Cari nama atau nomor absen..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-emerald-600 focus:outline-none min-h-[40px]"
          />
        </div>
        <select
          value={filterKelas}
          onChange={(e) => setFilterKelas(e.target.value)}
          aria-label="Filter kelas"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 min-h-[40px]"
        >
          <option value="ALL">Semua Kelas</option>
          <option value="7A">7A</option>
          <option value="7B">7B</option>
          <option value="7C">7C</option>
          <option value="7D">7D</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          aria-label="Filter status"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 min-h-[40px]"
        >
          <option value="ALL">Semua Status</option>
          <option value="aktif">Sedang Mengerjakan</option>
          <option value="selesai">Selesai</option>
        </select>
      </div>

      {/* Tabel Rekap */}
      {loadingData ? (
        <p className="text-sm text-slate-600 py-6 text-center">Memuat data siswa dari Firebase...</p>
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
          Belum ada data siswa yang cocok dengan filter saat ini.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Siswa</th>
                <th className="px-3 py-2.5 font-semibold">Kelas</th>
                <th className="px-3 py-2.5 font-semibold">Tahap</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Skor</th>
                <th className="px-3 py-2.5 font-semibold">Update</th>
                <th className="px-3 py-2.5 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5">
                    <p className="font-semibold text-slate-900">{rec.nama}</p>
                    <p className="text-xs text-slate-500 font-mono-data">Absen {rec.absen}</p>
                  </td>
                  <td className="px-3 py-2.5 font-mono-data">{rec.kelas}</td>
                  <td className="px-3 py-2.5 font-mono-data">
                    {rec.currentStep}/8 · {LESSON_CONFIG.tahapMisi[rec.currentStep]?.short || '-'}
                  </td>
                  <td className="px-3 py-2.5">
                    {rec.status === 'selesai' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Selesai
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Aktif
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono-data font-semibold">
                    {rec.misi7Submitted ? `${rec.quizScore}/100` : '-'}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                    {formatTimestamp(rec.updatedAt)}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedRecord(rec)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[32px]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Detail</span>
                      </button>
                      {deleteConfirmId === rec.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteSubmissionByAdmin(rec.id);
                            setDeleteConfirmId(null);
                            if (selectedRecord?.id === rec.id) setSelectedRecord(null);
                          }}
                          className="rounded-md bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-800 min-h-[32px]"
                        >
                          Ya, Hapus
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Hapus data ${rec.nama}`}
                          onClick={() => setDeleteConfirmId(rec.id)}
                          className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 min-h-[32px]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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

      {/* Panel Detail Jawaban Siswa */}
      {selectedRecord && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3 text-xs sm:text-sm">
          <div className="flex items-start justify-between gap-2 border-b border-emerald-200/70 pb-2.5">
            <div>
              <h4 className="font-display font-bold text-slate-900 text-base">
                Detail Jawaban: {selectedRecord.nama} ({selectedRecord.kelas} · Absen {selectedRecord.absen})
              </h4>
              <p className="text-xs text-slate-600">
                {selectedRecord.sekolah} · Poin: {selectedRecord.points} · Skor Kuis:{' '}
                {selectedRecord.misi7Submitted
                  ? `${selectedRecord.quizScore}/100 (${selectedRecord.quizCorrectCount}/${selectedRecord.quizTotal} benar)`
                  : 'Belum disubmit'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRecord(null)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Tutup Detail
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
              <p className="font-semibold text-slate-900">Misi 1 · Pertanyaan &amp; Hipotesis</p>
              <p className="text-slate-700">{selectedRecord.misi1Pertanyaan || '-'}</p>
              <p className="text-slate-600">Dugaan: {selectedRecord.misi1DugaanAwal || '-'}</p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
              <p className="font-semibold text-slate-900">
                Misi 3 &amp; 4 · Lab Maya ({selectedRecord.labTrials?.length || 0} Uji)
              </p>
              <p className="text-slate-700">Catatan: {selectedRecord.misi3Catatan || '-'}</p>
              <p className="text-slate-600">Interpretasi: {selectedRecord.misi4Interpretasi || '-'}</p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
              <p className="font-semibold text-slate-900">Misi 5 · Rancangan Solusi</p>
              <p className="text-emerald-900 font-medium">{selectedRecord.misi5StrategiUtama || '-'}</p>
              <p className="text-slate-700">{selectedRecord.misi5Rancangan || '-'}</p>
              <p className="text-slate-600">Alasan Data: {selectedRecord.misi5AlasanData || '-'}</p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
              <p className="font-semibold text-slate-900">Misi 6 · Kesimpulan &amp; Refleksi</p>
              <p className="text-slate-700">Kesimpulan: {selectedRecord.misi6KesimpulanHipotesis || '-'}</p>
              <p className="text-slate-600">Silsilah: {selectedRecord.misi6SilsilahKeluarga || '-'}</p>
              <p className="text-slate-600">Keuangan: {selectedRecord.misi6RefleksiKeuangan || '-'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
