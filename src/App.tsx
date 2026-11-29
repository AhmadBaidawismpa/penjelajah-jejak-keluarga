import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Download,
  HelpCircle,
  RotateCcw,
  Type,
  Volume2,
  VolumeX,
  AlertCircle,
  BookOpen,
  Sparkles,
  Info,
} from 'lucide-react';
import { LESSON_CONFIG } from './config/lessonConfig';
import { LabTrial, LessonState } from './types/lesson';
import { launchConfetti, playTone } from './utils/audioAndConfetti';
import { calculateQuizScore, exportLessonToPDF, getExplorerLevel } from './utils/pdfExport';
import { MascotGuide } from './components/MascotGuide';
import { ConceptExplorer } from './components/ConceptExplorer';
import { VirtualLabMaya } from './components/VirtualLabMaya';
import { DataAnalysisCanvas } from './components/DataAnalysisCanvas';
import { TeacherGuideModal } from './components/TeacherGuideModal';
import { SchoolWalkHeroScene } from './components/SchoolWalkHeroScene';
import { MissionTimelineMap } from './components/MissionTimelineMap';
import { resetSessionId, saveStudentProgress } from './utils/submissionSync';

const STORAGE_KEY = 'lkpd_ips7_karangharjo_v2_state';

function getTodayFormatted(): string {
  return new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function createInitialState(): LessonState {
  return {
    currentStep: 0,
    maxUnlockedStep: 0,
    identity: {
      nama: '',
      kelas: '7A',
      absen: '',
      sekolah: LESSON_CONFIG.identitas.sekolahDefault,
      tanggal: getTodayFormatted(),
    },
    misi1Pertanyaan: '',
    misi1DugaanAwal: '',
    misi2TabsVisited: ['keluarga'],
    misi2Matching: {},
    misi2MatchingChecked: false,
    misi3VariabelBebas: '',
    misi3VariabelTerikat: '',
    misi3VariabelKontrol: '',
    misi3Catatan: '',
    labTrials: [],
    misi4Interpretasi: '',
    misi5StrategiUtama: 'Koperasi Desa & Titik Kumpul Pasar Silo',
    misi5Rancangan: '',
    misi5AlasanData: '',
    misi5Prediksi: '',
    misi6KesimpulanHipotesis: '',
    misi6SilsilahKeluarga: '',
    misi6RefleksiKeuangan: '',
    misi7Answers: {},
    misi7Submitted: false,
    points: 0,
    earnedBadges: [],
  };
}

function loadSavedState(): LessonState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<LessonState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      identity: {
        ...base.identity,
        ...(parsed.identity || {}),
        tanggal: parsed.identity?.tanggal || getTodayFormatted(),
      },
    };
  } catch {
    return createInitialState();
  }
}

export default function App() {
  const [state, setState] = useState<LessonState>(() => loadSavedState());
  const [muted, setMuted] = useState<boolean>(false);
  const [largeText, setLargeText] = useState<boolean>(false);
  const [validationMsg, setValidationMsg] = useState<string>('');
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [showTeacherGuide, setShowTeacherGuide] = useState<boolean>(false);
  const [showDevInfo, setShowDevInfo] = useState<boolean>(false);
  const [chartDataUrl, setChartDataUrl] = useState<string | null>(null);
  const [lineChartDataUrl, setLineChartDataUrl] = useState<string | null>(null);
  const [quizHintsOpen, setQuizHintsOpen] = useState<{ [qId: string]: boolean }>({});
  const [pdfNotice, setPdfNotice] = useState<string>('');
  const [anonymousDisabledNotice, setAnonymousDisabledNotice] = useState<boolean>(false);

  const syncStateToFirebase = useCallback((targetState: LessonState) => {
    void saveStudentProgress(targetState)
      .then((res) => {
        if (res.anonymousDisabled) {
          setAnonymousDisabledNotice(true);
        } else if (res.synced) {
          setAnonymousDisabledNotice(false);
        }
      })
      .catch((err) => {
        console.error('Sinkronisasi Firebase tertunda:', err);
      });
  }, []);

  // Simpan otomatis ke localStorage (dibungkus try/catch)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Abaikan jika penyimpanan penuh atau diblokir mode privat
    }
  }, [state]);

  const triggerTone = useCallback(
    (type: 'click' | 'success' | 'record' | 'error' | 'complete') => {
      playTone(type, muted);
    },
    [muted]
  );

  const validateStep = (step: number): string | null => {
    if (step === 0) {
      if (!state.identity.nama.trim()) return 'Tuliskan nama lengkapmu terlebih dahulu ya.';
      if (!state.identity.kelas.trim()) return 'Pilih atau isi kelasmu terlebih dahulu.';
      if (!state.identity.absen.trim()) return 'Isi nomor absenmu agar tercatat di LKPD.';
      return null;
    }
    if (step === 1) {
      if (state.misi1Pertanyaan.trim().length < 10)
        return 'Tuliskan pertanyaan penyelidikan minimal 10 karakter agar Raka & Dara bisa membantumu.';
      if (state.misi1DugaanAwal.trim().length < 10)
        return 'Tuliskan dugaan awal (hipotesis) minimal 10 karakter sebelum lanjut.';
      return null;
    }
    if (step === 2) {
      const allSelected = LESSON_CONFIG.matchingItems.every((it) => Boolean(state.misi2Matching[it.id]));
      if (!allSelected) return 'Pasangkan kelima pernyataan kasus terlebih dahulu.';
      if (!state.misi2MatchingChecked)
        return 'Klik tombol "Periksa Klasifikasi" agar kamu mendapatkan umpan balik konsep.';
      return null;
    }
    if (step === 3) {
      if (state.labTrials.length < 3)
        return `Rekam minimal 3 percobaan simulasi ke tabel (saat ini baru ${state.labTrials.length} percobaan).`;
      if (
        !state.misi3VariabelBebas.trim() ||
        !state.misi3VariabelTerikat.trim() ||
        !state.misi3VariabelKontrol.trim()
      ) {
        return 'Lengkapi isian Variabel Bebas, Variabel Terikat, dan Variabel Kontrol.';
      }
      if (state.misi3Catatan.trim().length < 8)
        return 'Tuliskan catatan pengamatan singkat dari hasil simulasi Lab Maya.';
      return null;
    }
    if (step === 4) {
      if (state.misi4Interpretasi.trim().length < 15)
        return 'Tuliskan interpretasi pola data grafik minimal 15 karakter.';
      return null;
    }
    if (step === 5) {
      if (
        state.misi5Rancangan.trim().length < 12 ||
        state.misi5AlasanData.trim().length < 10 ||
        state.misi5Prediksi.trim().length < 10
      ) {
        return 'Lengkapi rancangan solusi, alasan berbasis data lab, dan prediksi dampaknya.';
      }
      return null;
    }
    if (step === 6) {
      if (
        state.misi6KesimpulanHipotesis.trim().length < 12 ||
        state.misi6SilsilahKeluarga.trim().length < 12 ||
        state.misi6RefleksiKeuangan.trim().length < 12
      ) {
        return 'Lengkapi kesimpulan hipotesis, jejak keluarga, dan refleksi literasi finansialmu.';
      }
      return null;
    }
    if (step === 7) {
      const allAnswered = LESSON_CONFIG.evaluasiSoal.every(
        (q) => state.misi7Answers[q.id] !== undefined
      );
      if (!allAnswered) return 'Jawab semua 5 soal evaluasi terlebih dahulu.';
      if (!state.misi7Submitted) return 'Klik tombol "Periksa Jawaban Evaluasi" untuk melihat skor dan penjelasan.';
      return null;
    }
    return null;
  };

  const handleNextStep = () => {
    const err = validateStep(state.currentStep);
    if (err) {
      setValidationMsg(err);
      triggerTone('error');
      return;
    }
    setValidationMsg('');

    // Pemberian lencana & poin sesuai misi yang baru diselesaikan
    let bonusPts = 0;
    let newBadge: string | null = null;
    if (state.currentStep === 1 && !state.earnedBadges.includes('b_mulai')) {
      newBadge = 'b_mulai';
      bonusPts = 80;
    }
    if (state.currentStep === 2 && !state.earnedBadges.includes('b_konsep')) {
      newBadge = 'b_konsep';
      bonusPts = 90;
    }
    if (state.currentStep === 3 && !state.earnedBadges.includes('b_lab')) {
      newBadge = 'b_lab';
      bonusPts = 110;
    }
    if (state.currentStep === 6 && !state.earnedBadges.includes('b_solusi')) {
      newBadge = 'b_solusi';
      bonusPts = 100;
    }

    const next = Math.min(8, state.currentStep + 1);
    const nextState: LessonState = {
      ...state,
      currentStep: next,
      maxUnlockedStep: Math.max(state.maxUnlockedStep, next),
      points: state.points + bonusPts,
      earnedBadges: newBadge ? [...state.earnedBadges, newBadge] : state.earnedBadges,
    };

    setState(nextState);
    syncStateToFirebase(nextState);
    triggerTone(next === 8 ? 'complete' : 'success');
    if (next === 8) launchConfetti();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrevStep = () => {
    setValidationMsg('');
    triggerTone('click');
    setState((prev) => ({
      ...prev,
      currentStep: Math.max(0, prev.currentStep - 1),
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpStep = (stepId: number) => {
    if (stepId > state.maxUnlockedStep) {
      setValidationMsg('Selesaikan isian wajib pada tahap aktif terlebih dahulu untuk membuka tahap berikutnya.');
      triggerTone('error');
      return;
    }
    setValidationMsg('');
    triggerTone('click');
    const nextState: LessonState = { ...state, currentStep: stepId };
    setState(nextState);
    if (state.identity.nama.trim() && state.identity.absen.trim() && state.maxUnlockedStep >= 1) {
      syncStateToFirebase(nextState);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmReset = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Abaikan
    }
    resetSessionId();
    setState(createInitialState());
    setValidationMsg('');
    setPdfNotice('');
    setShowResetConfirm(false);
    triggerTone('click');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitQuiz = () => {
    const allAnswered = LESSON_CONFIG.evaluasiSoal.every(
      (q) => state.misi7Answers[q.id] !== undefined
    );
    if (!allAnswered) {
      setValidationMsg('Pilih jawaban untuk seluruh 5 soal sebelum memeriksa hasil.');
      triggerTone('error');
      return;
    }
    setValidationMsg('');
    const { score } = calculateQuizScore(state.misi7Answers);
    const hasMaster = state.earnedBadges.includes('b_master');
    const bonusPts = hasMaster ? 0 : score >= 80 ? 120 : 70;
    const nextState: LessonState = {
      ...state,
      misi7Submitted: true,
      points: state.points + bonusPts,
      earnedBadges: hasMaster ? state.earnedBadges : [...state.earnedBadges, 'b_master'],
    };
    setState(nextState);
    syncStateToFirebase(nextState);
    if (score >= 80) {
      launchConfetti();
    }
    triggerTone('success');
  };

  const handleDownloadPDF = () => {
    if (!state.identity.nama.trim()) {
      setValidationMsg('Isi nama siswa di Tahap 0 terlebih dahulu sebelum mengunduh PDF.');
      triggerTone('error');
      return;
    }
    const filename = exportLessonToPDF(state, chartDataUrl, lineChartDataUrl);
    setPdfNotice(`Berhasil mengunduh ${filename}`);
    triggerTone('complete');
  };

  const progressPct = Math.round((state.currentStep / 8) * 100);
  const quizSummary = calculateQuizScore(state.misi7Answers);
  const isPdfReady = state.maxUnlockedStep >= 7 && state.misi7Submitted && Boolean(state.identity.nama.trim());

  return (
    <div className={`min-h-screen flex flex-col bg-[#F6F8F5] text-slate-900 ${largeText ? 'text-scale-lg' : ''}`}>
      {/* TOP BAR CONTRACT: 3 zona bersih satu baris */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
          {/* Zona 1: Brand Wordmark satu baris */}
          <button
            type="button"
            onClick={() => handleJumpStep(0)}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-emerald-700 rounded"
          >
            Penjelajah Nusantara
          </button>

          {/* Zona 2: Tautan navigasi ringkas satu baris */}
          <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => handleJumpStep(0)}
              className="hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => handleJumpStep(Math.min(state.maxUnlockedStep, 2))}
              className="hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              Konsep IPS
            </button>
            <button
              type="button"
              onClick={() => handleJumpStep(state.maxUnlockedStep >= 3 ? 3 : state.currentStep)}
              className="hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              Lab Maya
            </button>
            <button
              type="button"
              onClick={() => {
                triggerTone('click');
                setShowTeacherGuide(true);
              }}
              className="hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              Panduan Guru
            </button>
          </nav>

          {/* Zona 3: 1 Aksi Utama */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                if (state.maxUnlockedStep >= 8) {
                  handleJumpStep(8);
                } else {
                  setShowTeacherGuide(true);
                }
                triggerTone('click');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {state.maxUnlockedStep >= 8 ? (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Rekap PDF</span>
                </>
              ) : (
                <>
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Info Guru</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* WORKSPACE UTILITY TOOLBAR (Aksesibilitas, Progres, Skor & Reset) */}
      <div className="border-b border-slate-200 bg-slate-50/90">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Metadata teks bersih tanpa pil */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-700">
            <span className="font-semibold text-slate-900">
              {state.identity.nama ? state.identity.nama : 'Siswa Kelas 7'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-data">{state.points} Poin</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-data">{state.earnedBadges.length} / 5 Lencana</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-data font-semibold text-emerald-800">Progres {progressPct}%</span>
          </div>

          {/* Kontrol utilitas fungsional */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLargeText((v) => !v);
                triggerTone('click');
              }}
              aria-pressed={largeText}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 min-h-[36px]"
              title="Perbesar atau kembalikan ukuran huruf"
            >
              <Type className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{largeText ? 'Huruf Normal' : 'Huruf Besar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-pressed={muted}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 min-h-[36px]"
              title={muted ? 'Nyalakan efek suara' : 'Bisukan efek suara'}
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{muted ? 'Bisukan' : 'Suara Aktif'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerTone('click');
                setShowResetConfirm(true);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 min-h-[36px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mulai Ulang</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerTone('click');
                setShowDevInfo(true);
              }}
              aria-label="Info Pengembang"
              title="Info Pengembang"
              className="inline-flex items-center justify-center rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 min-h-[36px] min-w-[36px]"
            >
              <Info className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* PETA TIMELINE & NARASI SUARA MISI */}
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-5">
        <MissionTimelineMap
          steps={LESSON_CONFIG.tahapMisi}
          currentStep={state.currentStep}
          maxUnlockedStep={state.maxUnlockedStep}
          muted={muted}
          onJumpStep={handleJumpStep}
          onPlayTone={(t) => triggerTone(t)}
        />
      </div>

      {/* KONTEN UTAMA TAHAP AKTIF */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 space-y-6">
        {/* Judul Tahap Aktif */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-600">
              {LESSON_CONFIG.identitas.mataPelajaran} · {LESSON_CONFIG.identitas.jenjang}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 text-balance mt-1">
              {LESSON_CONFIG.tahapMisi[state.currentStep].title}
            </h1>
          </div>
          <p className="text-xs text-slate-600">{LESSON_CONFIG.identitas.durasi}</p>
        </div>

        {/* Pesan Validasi Ramah */}
        {validationMsg && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 bg-rose-50 p-4 flex items-start gap-3 text-sm text-rose-950"
          >
            <AlertCircle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Lengkapi Terlebih Dahulu</p>
              <p>{validationMsg}</p>
            </div>
          </div>
        )}

        {anonymousDisabledNotice && (
          <div
            role="status"
            className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs sm:text-sm text-amber-950"
          >
            <strong>Info Guru/Admin:</strong> Penyimpanan lokal aktif, tetapi <strong>Anonymous Sign-in</strong> belum diaktifkan di Firebase Console (<em>Authentication → Sign-in method → Anonymous → Enable</em>) sehingga data belum terkirim ke cloud.
          </div>
        )}

        {/* ==================== TAHAP 0: PEMBUKA & IDENTITAS ==================== */}
        {state.currentStep === 0 && (
          <div className="space-y-6">
            {/* Hero Petualangan Desa Karangharjo */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="lg:col-span-6 relative min-h-[260px] bg-emerald-950">
                <SchoolWalkHeroScene onPlayClick={() => triggerTone('click')} />
              </div>

              <div className="lg:col-span-6 p-5 sm:p-7 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-emerald-800">
                    {LESSON_CONFIG.identitas.konteksLokal}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 text-balance">
                    Bab 1: Keluarga Awal Kehidupan
                  </h2>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    Ikuti petualangan <strong>Raka &amp; Dara</strong> menjelajahi silsilah keluarga, membaca peta lereng Argopuro, memahami budaya gotong royong Pandhalungan, serta menguji interaksi ekonomi warga di Lab Maya!
                  </p>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <p className="text-xs font-bold text-slate-800">Tujuan Pembelajaran:</p>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pl-4">
                    {LESSON_CONFIG.tujuanPembelajaran.map((tp, idx) => (
                      <li key={idx}>{tp}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <MascotGuide
              mascot="dara"
              message="Halo teman-teman SMP Al Falah! Aku Dara bersama Raka siap menemani perjalananmu hari ini. Sebelum membuka kompas misi pertama, isi dulu data dirimu dengan lengkap ya."
              onPlayClick={() => triggerTone('click')}
            />

            {/* Form Identitas Siswa (Tanpa tag <form> submit bawaan) */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Identitas Penjelajah
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="id-nama" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Lengkap Siswa (Wajib)
                  </label>
                  <input
                    id="id-nama"
                    type="text"
                    value={state.identity.nama}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        identity: { ...prev.identity, nama: e.target.value },
                      }))
                    }
                    placeholder="Contoh: Ahmad Fauzan"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200 min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="id-kelas" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Kelas
                    </label>
                    <select
                      id="id-kelas"
                      value={state.identity.kelas}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          identity: { ...prev.identity, kelas: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200 min-h-[44px]"
                    >
                      <option value="7A">7A</option>
                      <option value="7B">7B</option>
                      <option value="7C">7C</option>
                      <option value="7D">7D</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="id-absen" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      No. Absen (Wajib)
                    </label>
                    <input
                      id="id-absen"
                      type="number"
                      min="1"
                      max="50"
                      value={state.identity.absen}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          identity: { ...prev.identity, absen: e.target.value },
                        }))
                      }
                      placeholder="01"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 font-mono-data focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200 min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="id-sekolah" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Asal Sekolah
                  </label>
                  <input
                    id="id-sekolah"
                    type="text"
                    value={state.identity.sekolah}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        identity: { ...prev.identity, sekolah: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200 min-h-[44px]"
                  />
                </div>

                <div>
                  <label htmlFor="id-tanggal" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tanggal Pengerjaan (Otomatis)
                  </label>
                  <input
                    id="id-tanggal"
                    type="text"
                    readOnly
                    value={state.identity.tanggal}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 min-h-[44px]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAHAP 1: TEMUKAN MASALAH ==================== */}
        {state.currentStep === 1 && (
          <div className="space-y-6">
            <MascotGuide
              mascot="raka"
              message="Kita tiba di Desa Karangharjo, lereng Pegunungan Argopuro! Bacalah kisah nyata tantangan warga berikut, lalu rumuskan pertanyaan penyelidikan dan dugaan awalmu."
              hint1="Pikirkan mengapa keluarga petani di lereng gunung membutuhkan pasar di luar desa, dan apa kendala jalan yang menanjak."
              hint2="Pertanyaan yang baik diawali kata 'Mengapa' atau 'Bagaimana' tentang hubungan jarak/kondisi jalan dengan keuntungan dan pemenuhan kebutuhan keluarga."
              onPlayClick={() => triggerTone('click')}
            />

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                Fenomena Lapangan: Dilema Panen Kopi Keluarga Pak Budi di Karangharjo
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                Keluarga Pak Budi tinggal di Dusun lereng Desa Karangharjo (480 mdpl). Sejak zaman kakeknya, keluarga ini mewarisi kebun kopi dan karet serta aktif dalam tradisi gotong royong Pandhalungan. Musim panen kali ini, harga kopi di Pasar Induk Kota Jember (32 km) lebih tinggi Rp 3.000/kg dibanding harga di desa, namun sebagian jalan lereng menuju jalan raya Gumitir sedang berlubang.
              </p>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                Di sisi lain, Ibu Budi harus membeli ikan laut, seragam sekolah anak untuk SMP Al Falah, dan menabung untuk masa paceklik agar kebutuhan pokok keluarga tetap aman. Sementara itu, Pasar Kecamatan Silo berjarak hanya 12 km dari Karangharjo.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
              <div>
                <label htmlFor="misi1-tanya" className="block text-sm font-bold text-slate-900 mb-1.5">
                  1. Pertanyaan Penyelidikanmu (Wajib Diisi)
                </label>
                <p className="text-xs text-slate-600 mb-2">
                  Tuliskan satu atau dua pertanyaan yang ingin kamu buktikan di Lab Maya nanti.
                </p>
                <textarea
                  id="misi1-tanya"
                  rows={3}
                  value={state.misi1Pertanyaan}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, misi1Pertanyaan: e.target.value }))
                  }
                  placeholder="Contoh: Bagaimana pengaruh kondisi jalan lereng dan jarak pasar terhadap keuntungan bersih petani Karangharjo dan tabungan keluarganya?"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div>
                <label htmlFor="misi1-dugaan" className="block text-sm font-bold text-slate-900 mb-1.5">
                  2. Dugaan Awal / Hipotesis (Wajib Diisi)
                </label>
                <p className="text-xs text-slate-600 mb-2">
                  Menurut dugaanmu, apakah menjual langsung ke Kota Jember selalu lebih menguntungkan daripada ke Pasar Silo? Dan bagaimana agar keuangan keluarga tetap aman?
                </p>
                <textarea
                  id="misi1-dugaan"
                  rows={3}
                  value={state.misi1DugaanAwal}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, misi1DugaanAwal: e.target.value }))
                  }
                  placeholder="Contoh: Saya menduga jika jalan rusak dan jarak terlalu jauh ke Jember, biaya angkut akan memakan keuntungan sehingga menjual ke Pasar Silo bisa lebih menguntungkan..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAHAP 2: PELAJARI KONSEP ==================== */}
        {state.currentStep === 2 && (
          <ConceptExplorer
            tabsVisited={state.misi2TabsVisited}
            matching={state.misi2Matching}
            matchingChecked={state.misi2MatchingChecked}
            onVisitTab={(tabId) =>
              setState((prev) => ({
                ...prev,
                misi2TabsVisited: prev.misi2TabsVisited.includes(tabId)
                  ? prev.misi2TabsVisited
                  : [...prev.misi2TabsVisited, tabId],
              }))
            }
            onUpdateMatching={(itemId, category) =>
              setState((prev) => ({
                ...prev,
                misi2MatchingChecked: false,
                misi2Matching: { ...prev.misi2Matching, [itemId]: category },
              }))
            }
            onCheckMatching={() =>
              setState((prev) => ({ ...prev, misi2MatchingChecked: true }))
            }
            onPlayTone={(t) => triggerTone(t)}
          />
        )}

        {/* ==================== TAHAP 3: LAB MAYA ==================== */}
        {state.currentStep === 3 && (
          <VirtualLabMaya
            trials={state.labTrials}
            variabelBebas={state.misi3VariabelBebas}
            variabelTerikat={state.misi3VariabelTerikat}
            variabelKontrol={state.misi3VariabelKontrol}
            catatan={state.misi3Catatan}
            onAddTrial={(trial: LabTrial) => {
              const nextState: LessonState = {
                ...state,
                labTrials: [...state.labTrials, trial],
              };
              setState(nextState);
              if (state.identity.nama.trim() && state.identity.absen.trim()) {
                syncStateToFirebase(nextState);
              }
            }}
            onRemoveTrial={(id: string) => {
              const nextState: LessonState = {
                ...state,
                labTrials: state.labTrials
                  .filter((t) => t.id !== id)
                  .map((t, idx) => ({ ...t, percobaanKe: idx + 1 })),
              };
              setState(nextState);
              if (state.identity.nama.trim() && state.identity.absen.trim()) {
                syncStateToFirebase(nextState);
              }
            }}
            onUpdateField={(field, val) => {
              const mapKey = {
                variabelBebas: 'misi3VariabelBebas',
                variabelTerikat: 'misi3VariabelTerikat',
                variabelKontrol: 'misi3VariabelKontrol',
                catatan: 'misi3Catatan',
              } as const;
              setState((prev) => ({ ...prev, [mapKey[field]]: val }));
            }}
            onPlayTone={(t) => triggerTone(t)}
          />
        )}

        {/* ==================== TAHAP 4: OLAH DATA ==================== */}
        {state.currentStep === 4 && (
          <DataAnalysisCanvas
            trials={state.labTrials}
            interpretasi={state.misi4Interpretasi}
            onUpdateInterpretasi={(val) =>
              setState((prev) => ({ ...prev, misi4Interpretasi: val }))
            }
            onChartDataUrl={(url) => setChartDataUrl(url)}
            onLineChartDataUrl={(url) => setLineChartDataUrl(url)}
            onPlayTone={(t) => triggerTone(t)}
          />
        )}

        {/* ==================== TAHAP 5: RANCANG SOLUSI ==================== */}
        {state.currentStep === 5 && (
          <div className="space-y-6">
            <MascotGuide
              mascot="raka"
              message="Sekarang kamu berperan sebagai perencana muda Desa Karangharjo! Gunakan data Lab Maya untuk merancang solusi teknologi, kerja sama sosial (gotong royong), dan pengelolaan keuangan keluarga."
              hint1="Pikirkan bagaimana petani bisa menekan biaya angkut per kilogram (misalnya angkutan bersama lewat koperasi desa) sekaligus menjaga tabungan keluarga minimal 10%."
              hint2="Kaitkan alasanmu dengan angka surplus/kg yang kamu peroleh pada percobaan di Pasar Silo vs Kota Jember."
              onPlayClick={() => triggerTone('click')}
            />

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
              <div>
                <label htmlFor="misi5-strategi" className="block text-sm font-bold text-slate-900 mb-1.5">
                  1. Pilih Pendekatan Strategi Utama
                </label>
                <select
                  id="misi5-strategi"
                  value={state.misi5StrategiUtama}
                  onChange={(e) => {
                    triggerTone('click');
                    setState((prev) => ({ ...prev, misi5StrategiUtama: e.target.value }));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 min-h-[44px] focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  <option value="Koperasi Desa & Titik Kumpul Pasar Silo">
                    Koperasi Desa &amp; Titik Kumpul Pasar Silo (Kesempatan Antara)
                  </option>
                  <option value="Gotong Royong Perbaikan Jalan Kebun & Angkutan Bersama">
                    Gotong Royong Perbaikan Jalan Kebun &amp; Angkutan Bersama
                  </option>
                  <option value="Papan Harga Kopi Digital & Perencanaan Anggaran Keluarga">
                    Papan Harga Kopi Digital &amp; Perencanaan Anggaran Keluarga
                  </option>
                </select>
              </div>

              <div>
                <label htmlFor="misi5-rancangan" className="block text-sm font-bold text-slate-900 mb-1.5">
                  2. Uraikan Rancangan Solusimu (Teknologi, Sosial/Gotong Royong, &amp; Ekonomi)
                </label>
                <textarea
                  id="misi5-rancangan"
                  rows={3}
                  value={state.misi5Rancangan}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, misi5Rancangan: e.target.value }))
                  }
                  placeholder="Jelaskan langkah konkret yang bisa dilakukan warga Karangharjo dan keluarga Pak Budi..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div>
                <label htmlFor="misi5-alasan" className="block text-sm font-bold text-slate-900 mb-1.5">
                  3. Alasan Berbasis Data Lab Maya
                </label>
                <textarea
                  id="misi5-alasan"
                  rows={3}
                  value={state.misi5AlasanData}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, misi5AlasanData: e.target.value }))
                  }
                  placeholder="Sertakan bukti angka biaya angkut/kg atau surplus bersih/kg dari tabel simulasi..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div>
                <label htmlFor="misi5-prediksi" className="block text-sm font-bold text-slate-900 mb-1.5">
                  4. Prediksi Dampak bagi Warga &amp; Keluarga
                </label>
                <textarea
                  id="misi5-prediksi"
                  rows={2}
                  value={state.misi5Prediksi}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, misi5Prediksi: e.target.value }))
                  }
                  placeholder="Apa perubahan yang akan terjadi jika rancangan ini diterapkan?"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAHAP 6: SIMPULKAN & REFLEKSI ==================== */}
        {state.currentStep === 6 && (
          <div className="space-y-6">
            <MascotGuide
              mascot="dara"
              message="Perjalanan pengamatan hampir selesai! Mari kita bandingkan hasil temuan Lab Maya dengan dugaan awalmu, lalu hubungkan dengan sejarah keluargamu sendiri serta kebiasaan menabung sehari-hari."
              onPlayClick={() => triggerTone('click')}
            />

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs sm:text-sm text-slate-700">
                <p className="font-semibold text-slate-900 mb-1">Pengingat Dugaan Awalmu (Misi 1):</p>
                <p className="italic">&ldquo;{state.misi1DugaanAwal || '-'}&rdquo;</p>
              </div>

              <div>
                <label htmlFor="misi6-hipotesis" className="block text-sm font-bold text-slate-900 mb-1.5">
                  1. Kesimpulan terhadap Dugaan Awal (Hipotesis)
                </label>
                <textarea
                  id="misi6-hipotesis"
                  rows={3}
                  value={state.misi6KesimpulanHipotesis}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, misi6KesimpulanHipotesis: e.target.value }))
                  }
                  placeholder="Apakah dugaan awalmu terbukti atau perlu diperbaiki setelah melihat data Lab Maya? Jelaskan!"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div>
                <label htmlFor="misi6-silsilah" className="block text-sm font-bold text-slate-900 mb-1.5">
                  2. Jejak Asal-Usul &amp; Nilai Baik Keluargamu (TP 1 &amp; TP 2)
                </label>
                <textarea
                  id="misi6-silsilah"
                  rows={3}
                  value={state.misi6SilsilahKeluarga}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, misi6SilsilahKeluarga: e.target.value }))
                  }
                  placeholder="Ceritakan secara singkat asal daerah kakek/nenek atau orang tuamu, pekerjaan keluarga, dan satu nilai/kebiasaan baik yang diajarkan di rumah!"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div>
                <label htmlFor="misi6-keuangan" className="block text-sm font-bold text-slate-900 mb-1.5">
                  3. Refleksi Norma Sosial &amp; Literasi Finansial Pribadi (TP 2 &amp; TP 3)
                </label>
                <textarea
                  id="misi6-keuangan"
                  rows={3}
                  value={state.misi6RefleksiKeuangan}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, misi6RefleksiKeuangan: e.target.value }))
                  }
                  placeholder="Tuliskan satu kebiasaan baik yang akan kamu praktikkan dalam bergaul di sekolah/masyarakat dan satu rencana menabung uang sakumu!"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAHAP 7: EVALUASI ==================== */}
        {state.currentStep === 7 && (
          <div className="space-y-6">
            <MascotGuide
              mascot="raka"
              message="Saatnya uji pemahaman akhir! Jawab 5 soal berikut dengan cermat. Setelah menekan tombol periksa, setiap soal akan menampilkan penjelasan ilmiah lengkap."
              onPlayClick={() => triggerTone('click')}
            />

            <div className="space-y-4">
              {LESSON_CONFIG.evaluasiSoal.map((q, qIdx) => {
                const selected = state.misi7Answers[q.id];
                const isCorrect = state.misi7Submitted && selected === q.correctIndex;
                const showHint = quizHintsOpen[q.id] || false;

                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-800">{q.tpTag}</span>
                      <button
                        type="button"
                        onClick={() => {
                          triggerTone('click');
                          setQuizHintsOpen((prev) => ({ ...prev, [q.id]: !showHint }));
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:text-amber-950"
                      >
                        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{showHint ? 'Tutup Petunjuk' : 'Petunjuk'}</span>
                      </button>
                    </div>

                    <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                      <span className="font-mono-data mr-2">{qIdx + 1}.</span>
                      {q.question}
                    </p>

                    {showHint && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs sm:text-sm text-amber-950">
                        <strong>Petunjuk:</strong> {q.hint1}
                      </div>
                    )}

                    <div className="space-y-2 pt-1">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = selected === optIdx;
                        const isOptionCorrect = state.misi7Submitted && optIdx === q.correctIndex;
                        const isOptionWrongPicked =
                          state.misi7Submitted && isPicked && optIdx !== q.correctIndex;

                        return (
                          <label
                            key={optIdx}
                            className={`flex items-start gap-3 rounded-lg border p-3 text-sm cursor-pointer transition-colors min-h-[44px] ${
                              isOptionCorrect
                                ? 'border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold'
                                : isOptionWrongPicked
                                ? 'border-rose-300 bg-rose-50 text-rose-950'
                                : isPicked
                                ? 'border-emerald-600 bg-emerald-50/50 text-slate-900 font-medium'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`quiz-${q.id}`}
                              checked={isPicked}
                              disabled={state.misi7Submitted}
                              onChange={() => {
                                triggerTone('click');
                                setState((prev) => ({
                                  ...prev,
                                  misi7Answers: { ...prev.misi7Answers, [q.id]: optIdx },
                                }));
                              }}
                              className="mt-1 h-4 w-4 accent-emerald-700"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>

                    {state.misi7Submitted && (
                      <div
                        className={`rounded-lg border p-3.5 text-xs sm:text-sm leading-relaxed ${
                          isCorrect
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                            : 'border-amber-200 bg-amber-50 text-slate-900'
                        }`}
                      >
                        <p className="font-bold mb-1">
                          {isCorrect ? 'Jawaban Kamu Tepat!' : 'Pembahasan Jawaban:'}
                        </p>
                        <p>{q.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
              {!state.misi7Submitted ? (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors min-h-[44px]"
                >
                  Periksa Jawaban Evaluasi
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between w-full gap-3">
                  <div>
                    <p className="text-xs text-slate-600">Skor Evaluasi Pemahaman</p>
                    <p className="font-display text-2xl font-bold text-emerald-900 font-mono-data">
                      {quizSummary.score} / 100 ({quizSummary.correctCount} dari {quizSummary.total} benar)
                    </p>
                  </div>
                  {state.maxUnlockedStep < 8 ? (
                    <button
                      type="button"
                      onClick={() => {
                        triggerTone('click');
                        setState((prev) => ({ ...prev, misi7Submitted: false }));
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[40px]"
                    >
                      Ulangi Jawaban Evaluasi
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-emerald-800">
                      Evaluasi sudah dikunci karena LKPD telah selesai dikumpulkan.
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAHAP 8: REKAP, LENCANA & UNDUH PDF ==================== */}
        {state.currentStep === 8 && (
          <div className="space-y-6">
            <MascotGuide
              mascot="dara"
              message={`Selamat ${state.identity.nama}! Kamu telah menuntaskan seluruh Misi Penjelajah Jejak Keluarga & Nusantara. Unduh file LKPD PDF di bawah ini untuk dikumpulkan kepada Bapak/Ibu Guru IPS.`}
              onPlayClick={() => triggerTone('click')}
            />

            {/* Kartu Pencapaian & Tombol Unduh PDF */}
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-7 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-slate-100 pb-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-emerald-800">
                    {state.identity.sekolah} · Kelas {state.identity.kelas} (No. {state.identity.absen})
                  </p>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    {state.identity.nama}
                  </h2>
                  <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    <span>{getExplorerLevel(state.points)}</span>
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
                    <p className="text-xs text-slate-600">Skor Evaluasi</p>
                    <p className="font-mono-data text-xl font-bold text-emerald-800">
                      {quizSummary.score}/100
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
                    <p className="text-xs text-slate-600">Total Poin</p>
                    <p className="font-mono-data text-xl font-bold text-amber-700">{state.points}</p>
                  </div>
                </div>
              </div>

              {/* Daftar Lencana */}
              <div className="space-y-3">
                <h3 className="font-display font-bold text-slate-900 text-base">
                  Lencana Penjelajah yang Diraih
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {LESSON_CONFIG.badgesList.map((badge) => {
                    const unlocked = state.earnedBadges.includes(badge.id);
                    return (
                      <div
                        key={badge.id}
                        className={`rounded-xl border p-3.5 space-y-1.5 ${
                          unlocked
                            ? 'border-amber-300 bg-amber-50/70 text-slate-900'
                            : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Award
                            className={`h-5 w-5 shrink-0 ${
                              unlocked ? 'text-amber-600' : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                          <p className="font-display font-bold text-sm">{badge.name}</p>
                        </div>
                        <p className="text-xs leading-relaxed">{badge.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tombol Unduh PDF Utama */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-emerald-950 text-base">
                    Ekspor Seluruh Jawaban ke PDF
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                    File PDF memuat identitas, jawaban Misi 1–6, tabel Data Simulasi, grafik canvas, skor, dan lencana.
                  </p>
                  {pdfNotice && (
                    <p className="text-xs font-semibold text-emerald-800 mt-1.5">{pdfNotice}</p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!isPdfReady}
                  onClick={handleDownloadPDF}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-6 py-3.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-600 transition-colors whitespace-nowrap shrink-0 min-h-[48px]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Unduh LKPD PDF</span>
                </button>
              </div>

              {/* Ringkasan Jawaban Tersimpan */}
              <div className="space-y-3 border-t border-slate-100 pt-5">
                <h3 className="font-display font-bold text-slate-900 text-base">
                  Pratinjau Ringkas Jawabanmu
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
                    <p className="font-semibold text-slate-900">Misi 1 · Pertanyaan &amp; Hipotesis</p>
                    <p className="text-slate-700">{state.misi1Pertanyaan}</p>
                    <p className="text-slate-600 pt-1">Dugaan: {state.misi1DugaanAwal}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
                    <p className="font-semibold text-slate-900">Misi 3 &amp; 4 · Lab Maya ({state.labTrials.length} Uji)</p>
                    <p className="text-slate-700">Variabel Bebas: {state.misi3VariabelBebas}</p>
                    <p className="text-slate-600 pt-1">Interpretasi: {state.misi4Interpretasi}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
                    <p className="font-semibold text-slate-900">Misi 5 · Rancangan Solusi</p>
                    <p className="text-emerald-900 font-medium">{state.misi5StrategiUtama}</p>
                    <p className="text-slate-700 pt-1">{state.misi5Rancangan}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
                    <p className="font-semibold text-slate-900">Misi 6 · Jejak Keluarga &amp; Refleksi</p>
                    <p className="text-slate-700">{state.misi6SilsilahKeluarga}</p>
                    <p className="text-slate-600 pt-1">{state.misi6RefleksiKeuangan}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* NAVIGASI BAWAH ANTAR-TAHAP */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-5">
          <button
            type="button"
            disabled={state.currentStep === 0}
            onClick={handlePrevStep}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Sebelumnya</span>
          </button>

          {state.currentStep < 8 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors min-h-[44px]"
            >
              <span>{state.currentStep === 7 ? 'Lihat Rekap & Unduh PDF' : 'Simpan & Lanjut'}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors min-h-[44px]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh PDF</span>
            </button>
          )}
        </div>
      </main>

      {/* FOOTER RINGKAS: Fakta Sains / Sumber Rujukan */}
      <footer className="border-t border-slate-200 bg-white mt-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 flex flex-col md:flex-row md:items-start justify-between gap-6 text-xs text-slate-600">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-semibold text-slate-800">Fakta Sains &amp; Sumber Rujukan:</p>
            <ul className="list-disc pl-4 space-y-1">
              {LESSON_CONFIG.sumberRujukan.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="text-slate-600 space-y-1 shrink-0">
            <p className="font-semibold text-slate-800">{LESSON_CONFIG.identitas.sekolahDefault}</p>
            <p>Pengembang: Ahmad Baidawi-SMP AL FALAH-Silo</p>
            <p>Media Pembelajaran Inkuiri IPS Kelas 7 · Simpan Otomatis Lokal &amp; Cloud Firebase</p>
          </div>
        </div>
      </footer>

      {/* MODAL INFO PENGEMBANG */}
      {showDevInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dev-info-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <Info className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="dev-info-title" className="font-display text-lg font-bold text-slate-900">
                    Info Pengembang Media
                  </h2>
                  <p className="text-xs text-slate-600">Penjelajah Jejak Keluarga &amp; Nusantara</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 text-sm">
              <div>
                <p className="text-xs font-semibold text-emerald-900">Pengembang</p>
                <p className="font-display font-bold text-base text-slate-950">
                  Ahmad Baidawi-SMP AL FALAH-Silo
                </p>
              </div>
              <div className="border-t border-emerald-200/70 pt-2 text-xs text-slate-700 space-y-1">
                <p>Mata Pelajaran: {LESSON_CONFIG.identitas.mataPelajaran}</p>
                <p>Jenjang / Topik: {LESSON_CONFIG.identitas.jenjang} · {LESSON_CONFIG.identitas.subJudul}</p>
                <p>Konteks Lokal: Desa Karangharjo, Kec. Silo, Kab. Jember</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowDevInfo(false);
                  setShowTeacherGuide(true);
                }}
                className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 min-h-[40px]"
              >
                Buka Panduan Guru
              </button>
              <button
                type="button"
                onClick={() => setShowDevInfo(false)}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 min-h-[40px]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI MULAI ULANG */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <h2 id="reset-title" className="font-display text-lg font-bold text-slate-900">
              Mulai Ulang LKPD?
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Semua jawaban, data percobaan Lab Maya, dan lencana yang tersimpan di perangkat ini akan dihapus. Pastikan kamu sudah mengunduh PDF jika perlu.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 min-h-[40px]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 min-h-[40px]"
              >
                Ya, Mulai Ulang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PANDUAN GURU */}
      <TeacherGuideModal isOpen={showTeacherGuide} onClose={() => setShowTeacherGuide(false)} />
    </div>
  );
}
