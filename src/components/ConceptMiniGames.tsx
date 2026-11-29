import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Coins,
  Gamepad2,
  GitBranch,
  RotateCcw,
  Users,
  XCircle,
} from 'lucide-react';

interface MiniGameProps {
  tabId: string;
  onPlayTone: (type: 'click' | 'success' | 'error') => void;
}

type GamePhase = 'TITLE' | 'PLAYING' | 'FINISHED';

/* ============================================================================
   1. SEMI-3D SIMULASI & GAME: SILSILAH KELUARGA & SUMBER SEJARAH
   ============================================================================ */
const SILSILAH_ITEMS = [
  { id: 'gen1', label: 'Kakek & Nenek', targetSlot: 'generasi1', desc: 'Generasi perintis keluarga besar' },
  { id: 'gen2', label: 'Ayah & Ibu', targetSlot: 'generasi2', desc: 'Inti pembimbing utama di rumah' },
  { id: 'gen3', label: 'Aku & Adik', targetSlot: 'generasi3', desc: 'Generasi penerus keluarga' },
  { id: 'doc', label: 'Kartu Keluarga & Akta', targetSlot: 'sumber_tulis', desc: 'Bukti sejarah tertulis resmi' },
  { id: 'lisan', label: 'Cerita Kakek-Nenek', targetSlot: 'sumber_lisan', desc: 'Sejarah lisan turun-temurun' },
];

const SILSILAH_SLOTS = [
  { id: 'generasi1', title: 'Puncak Pohon (Generasi 1)', tier: 1 },
  { id: 'generasi2', title: 'Cabang Tengah (Generasi 2)', tier: 2 },
  { id: 'generasi3', title: 'Tunas Muda (Generasi 3)', tier: 3 },
  { id: 'sumber_tulis', title: 'Arsip Dokumen Tertulis', tier: 4 },
  { id: 'sumber_lisan', title: 'Tutur Sejarah Lisan', tier: 4 },
];

const Silsilah3DGame: React.FC<{ onPlayTone: MiniGameProps['onPlayTone'] }> = ({ onPlayTone }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [placed, setPlaced] = useState<{ [slotId: string]: string }>({});
  const [feedback, setFeedback] = useState<string>('Pilih kartu di bawah, lalu klik kotak pohon 3D yang sesuai!');
  const [mistakes, setMistakes] = useState<number>(0);

  const startGame = () => {
    onPlayTone('click');
    setPhase('PLAYING');
    setSelectedTokenId(null);
    setPlaced({});
    setMistakes(0);
    setFeedback('Klik salah satu kartu keluarga/sumber sejarah, lalu pasang pada cabang pohon 3D.');
  };

  const handleSlotClick = (slotId: string) => {
    if (phase !== 'PLAYING' || placed[slotId]) return;
    if (!selectedTokenId) {
      setFeedback('Pilih kartu dari daftar kartu terlebih dahulu ya!');
      onPlayTone('error');
      return;
    }
    const item = SILSILAH_ITEMS.find((i) => i.id === selectedTokenId);
    if (!item) return;

    if (item.targetSlot === slotId) {
      const nextPlaced = { ...placed, [slotId]: item.id };
      setPlaced(nextPlaced);
      setSelectedTokenId(null);
      setFeedback(`Tepat! "${item.label}" terhubung (${item.desc}).`);
      onPlayTone('success');
      if (Object.keys(nextPlaced).length === SILSILAH_ITEMS.length) {
        setPhase('FINISHED');
      }
    } else {
      setMistakes((m) => m + 1);
      setFeedback(`Kurang pas! Perhatikan kembali peran "${item.label}" pada pohon silsilah.`);
      onPlayTone('error');
    }
  };

  const remainingItems = SILSILAH_ITEMS.filter(
    (it) => !Object.values(placed).includes(it.id)
  );
  const score = Math.max(40, 100 - mistakes * 10);

  return (
    <div className="rounded-xl border border-emerald-200 bg-gradient-to-b from-emerald-50/70 to-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center shadow-xs">
            <GitBranch className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h4 className="font-display font-bold text-slate-900 text-sm sm:text-base">
              Simulasi &amp; Game 3D: Pohon Silsilah &amp; Jejak Sejarah
            </h4>
            <p className="text-xs text-slate-600">
              Terpasang: <span className="font-mono-data font-bold">{Object.keys(placed).length}/5</span> · Salah: <span className="font-mono-data">{mistakes}</span>
            </p>
          </div>
        </div>

        {phase !== 'TITLE' && (
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[36px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Main Lagi</span>
          </button>
        )}
      </div>

      {/* Ilustrasi Pohon Isometrik Semi-3D */}
      <div className="rounded-xl border border-emerald-200 bg-[#F2FBF4] p-4 space-y-3">
        <svg
          viewBox="0 0 600 110"
          className="w-full max-w-xl mx-auto h-auto block"
          role="img"
          aria-label="Diagram pohon silsilah tiga generasi semi-3D"
        >
          {/* Batang & cabang 3D */}
          <path d="M 300 95 L 300 24" stroke="#78350f" strokeWidth="10" strokeLinecap="round" />
          <path d="M 300 65 L 175 44" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />
          <path d="M 300 65 L 425 44" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />
          {/* Kanopi semi-3D berlapis */}
          <ellipse cx="300" cy="28" rx="92" ry="22" fill={placed.generasi1 ? '#15803d' : '#bbf7d0'} />
          <ellipse cx="180" cy="46" rx="68" ry="18" fill={placed.generasi2 ? '#16a34a' : '#dcfce7'} />
          <ellipse cx="420" cy="46" rx="68" ry="18" fill={placed.generasi3 ? '#22c55e' : '#dcfce7'} />
          <text x="300" y="32" textAnchor="middle" fontSize="11" fontWeight="700" fill={placed.generasi1 ? '#ffffff' : '#14532d'}>
            {placed.generasi1 ? 'Kakek & Nenek' : 'Generasi 1'}
          </text>
          <text x="180" y="50" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={placed.generasi2 ? '#ffffff' : '#14532d'}>
            {placed.generasi2 ? 'Ayah & Ibu' : 'Generasi 2'}
          </text>
          <text x="420" y="50" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={placed.generasi3 ? '#ffffff' : '#14532d'}>
            {placed.generasi3 ? 'Aku & Adik' : 'Generasi 3'}
          </text>
        </svg>

        {phase === 'TITLE' ? (
          <div className="text-center py-2 space-y-3">
            <p className="text-sm text-slate-700 max-w-lg mx-auto">
              Bantu Dara melengkapi pohon silsilah 3 generasi dan membedakan sumber sejarah tertulis serta sejarah lisan!
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 min-h-[44px]"
            >
              <Gamepad2 className="h-4 w-4" aria-hidden="true" />
              <span>Mulai Game Silsilah</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm font-medium text-emerald-950 bg-white border border-emerald-200 rounded-lg px-3 py-2">
              {feedback}
            </p>

            {/* Slot Target Semi-3D */}
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {SILSILAH_SLOTS.map((slot) => {
                const filledId = placed[slot.id];
                const filledItem = SILSILAH_ITEMS.find((i) => i.id === filledId);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={Boolean(filledId)}
                    onClick={() => handleSlotClick(slot.id)}
                    className={`rounded-xl border p-3 text-left transition-transform min-h-[72px] ${
                      filledItem
                        ? 'border-emerald-400 bg-emerald-700 text-white shadow-[0_4px_0_0_#14532d]'
                        : selectedTokenId
                        ? 'border-amber-400 bg-amber-50 hover:-translate-y-0.5 text-slate-900 shadow-[0_4px_0_0_#d97706]'
                        : 'border-slate-300 bg-white text-slate-800 shadow-[0_4px_0_0_#cbd5e1]'
                    }`}
                  >
                    <p className="text-[11px] opacity-85 font-semibold">{slot.title}</p>
                    <p className="text-xs font-bold mt-1">
                      {filledItem ? filledItem.label : 'Klik untuk pasang'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Kartu yang tersedia */}
            {phase === 'PLAYING' && (
              <div className="flex flex-wrap gap-2 pt-1">
                {remainingItems.map((item) => {
                  const isSelected = selectedTokenId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onPlayTone('click');
                        setSelectedTokenId(item.id);
                      }}
                      className={`rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all min-h-[42px] ${
                        isSelected
                          ? 'border-emerald-700 bg-emerald-700 text-white -translate-y-0.5 shadow-sm'
                          : 'border-slate-300 bg-white text-slate-900 hover:border-emerald-500 shadow-[0_3px_0_0_#cbd5e1]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            {phase === 'FINISHED' && (
              <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-950 text-sm font-semibold">
                  <Award className="h-5 w-5 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>Hebat! Pohon Silsilah &amp; Sejarah Lengkap (Skor: {score}/100)</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   2. SEMI-3D SIMULASI & GAME: LOKASI & RUTE INTERAKSI ANTARWILAYAH
   ============================================================================ */
const MAP_CHALLENGES = [
  {
    prompt: 'Desa Karangharjo berada pada koordinat tetap 8°12\' LS dan 113°52\' BT. Konsep apakah ini?',
    options: ['Lokasi Absolut', 'Lokasi Relatif', 'Skala Peta'],
    correct: 0,
    targetNode: 0,
  },
  {
    prompt: 'Karangharjo menghasilkan kopi, sementara Puger menghasilkan ikan laut. Mengapa keduanya berdagang?',
    options: ['Saling Melengkapi', 'Kesamaan Wilayah', 'Sosialisasi Primer'],
    correct: 0,
    targetNode: 2,
  },
  {
    prompt: 'Jalan ke Kota Jember (32 km) macet dan jauh, sehingga petani memilih mengirim ke Pasar Silo (12 km). Pasar Silo disebut...',
    options: ['Lokasi Absolut', 'Kesempatan Antara', 'Norma Adat'],
    correct: 1,
    targetNode: 1,
  },
];

const KompasPeta3DGame: React.FC<{ onPlayTone: MiniGameProps['onPlayTone'] }> = ({ onPlayTone }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [qIdx, setQIdx] = useState<number>(0);
  const [truckProgress, setTruckProgress] = useState<number>(0); // 0 (KH) -> 1 (Silo) -> 2 (Jember)
  const [score, setScore] = useState<number>(0);
  const [msg, setMsg] = useState<string>('');

  const targetProgressRef = useRef<number>(truckProgress);
  useEffect(() => {
    targetProgressRef.current = truckProgress;
  }, [truckProgress]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 580;
    const H = 200;
    canvas.width = W;
    canvas.height = H;

    let animId = 0;
    let displayPos = targetProgressRef.current;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function drawIsoBlock(x: number, y: number, w: number, h: number, depth: number, top: string, side: string) {
      if (!ctx) return;
      // Sisi depan 3D
      ctx.fillStyle = side;
      ctx.fillRect(x - w / 2, y, w, depth);
      // Atas isometrik
      ctx.fillStyle = top;
      ctx.fillRect(x - w / 2, y - h, w, h);
    }

    function render(time: number) {
      if (!ctx) return;
      const target = targetProgressRef.current;
      displayPos = prefersReduced ? target : displayPos + (target - displayPos) * 0.08;

      // Latar medan semi-3D
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#e0f2fe');
      bg.addColorStop(0.55, '#dcfce7');
      bg.addColorStop(1, '#bbf7d0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Gunung Argopuro 3D di kanan
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(420, 115);
      ctx.lineTo(495, 22);
      ctx.lineTo(570, 115);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.moveTo(495, 22);
      ctx.lineTo(570, 115);
      ctx.lineTo(508, 122);
      ctx.closePath();
      ctx.fill();

      // Jalan semi-3D antar 3 wilayah
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(475, 138);
      ctx.quadraticCurveTo(375, 160, 290, 132);
      ctx.quadraticCurveTo(190, 105, 95, 135);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(475, 138);
      ctx.quadraticCurveTo(375, 160, 290, 132);
      ctx.quadraticCurveTo(190, 105, 95, 135);
      ctx.stroke();
      ctx.setLineDash([]);

      // Bangunan 3D Wilayah
      drawIsoBlock(475, 128, 36, 22, 10, '#16a34a', '#14532d'); // Karangharjo
      drawIsoBlock(290, 122, 40, 24, 10, '#f59e0b', '#b45309'); // Pasar Silo
      drawIsoBlock(95, 125, 44, 28, 12, '#0284c7', '#0369a1');  // Kota Jember

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Karangharjo (8°12\' LS)', 475, 174);
      ctx.fillText('Pasar Silo (12 km)', 290, 168);
      ctx.fillText('Kota Jember (32 km)', 95, 174);

      // Truk pengangkut kopi 3D bergerak sepanjang jalur
      const t = Math.max(0, Math.min(2, displayPos));
      let tx = 475;
      let ty = 138;
      if (t <= 1) {
        tx = 475 - t * (475 - 290);
        ty = 138 - t * 6 + Math.sin(t * Math.PI) * 14;
      } else {
        const u = t - 1;
        tx = 290 - u * (290 - 95);
        ty = 132 + u * 3 - Math.sin(u * Math.PI) * 12;
      }
      const bounce = prefersReduced ? 0 : Math.sin(time * 0.012) * 1.3;
      ctx.save();
      ctx.translate(tx, ty - 10 + bounce);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-14, -9, 20, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-24, -7, 10, 10);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-18, 4, 4, 0, Math.PI * 2);
      ctx.arc(0, 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      animId = requestAnimationFrame(render);
    }

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const startGame = () => {
    onPlayTone('click');
    setPhase('PLAYING');
    setQIdx(0);
    setScore(0);
    setTruckProgress(0);
    setMsg('Jawab tantangan kompas agar truk kopi Karangharjo melaju ke pasar tujuan!');
  };

  const handleAnswer = (optIdx: number) => {
    const q = MAP_CHALLENGES[qIdx];
    if (optIdx === q.correct) {
      onPlayTone('success');
      setScore((s) => s + 33);
      setTruckProgress(q.targetNode);
      setMsg('Benar! Truk pengangkut melaju menuju titik wilayah.');
      if (qIdx + 1 >= MAP_CHALLENGES.length) {
        setScore(100);
        setPhase('FINISHED');
      } else {
        setQIdx((i) => i + 1);
      }
    } else {
      onPlayTone('error');
      setMsg('Belum tepat — ingat perbedaan koordinat tetap (Absolut), komoditas berbeda, dan jalur lebih dekat (Kesempatan Antara).');
    }
  };

  return (
    <div className="rounded-xl border border-sky-200 bg-gradient-to-b from-sky-50/60 to-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-sky-700 text-white flex items-center justify-center">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h4 className="font-display font-bold text-slate-900 text-sm sm:text-base">
              Simulasi &amp; Game 3D: Ekspedisi Peta Lereng Argopuro
            </h4>
            <p className="text-xs text-slate-600 font-mono-data">
              Tantangan {Math.min(qIdx + 1, MAP_CHALLENGES.length)} / {MAP_CHALLENGES.length} · Skor: {score}
            </p>
          </div>
        </div>
        {phase !== 'TITLE' && (
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[36px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ulangi</span>
          </button>
        )}
      </div>

      <div className="rounded-lg border border-sky-200 overflow-hidden bg-white">
        <canvas
          ref={canvasRef}
          className="w-full h-auto block"
          role="img"
          aria-label="Simulasi relief peta semi-3D Karangharjo, Pasar Silo, dan Kota Jember dengan truk bergerak"
        />
      </div>

      {phase === 'TITLE' && (
        <div className="text-center space-y-2.5">
          <p className="text-sm text-slate-700">
            Uji pemahaman Lokasi Absolut, Saling Melengkapi, dan Kesempatan Antara untuk memandu truk panen kopi!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 min-h-[44px]"
          >
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
            <span>Mulai Ekspedisi Peta</span>
          </button>
        </div>
      )}

      {phase === 'PLAYING' && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          {msg && <p className="text-xs font-medium text-sky-900">{msg}</p>}
          <p className="text-sm font-bold text-slate-900">{MAP_CHALLENGES[qIdx].prompt}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {MAP_CHALLENGES[qIdx].options.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(idx)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 hover:bg-sky-50 hover:border-sky-400 min-h-[44px]"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'FINISHED' && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 flex items-center gap-2 text-sm font-semibold text-emerald-950">
          <Award className="h-5 w-5 text-amber-600 shrink-0" aria-hidden="true" />
          <span>Ekspedisi Peta Tuntas! Truk panen berhasil mencapai tujuan dengan tepat (Skor 100/100).</span>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   3. SEMI-3D SIMULASI & GAME: SOSIALISASI, NILAI & NORMA PANDHALUNGAN
   ============================================================================ */
const NORMA_CASES = [
  {
    text: 'Ibu membiasakan anak mengucapkan salam dan mencium tangan sebelum berangkat ke SMP Al Falah.',
    agent: 'Keluarga (Primer)',
  },
  {
    text: 'Siswa membiasakan budaya antre di kantin dan berdiskusi tertib saat kerja kelompok.',
    agent: 'Sekolah (SMP Al Falah)',
  },
  {
    text: 'Remaja saling mengingatkan teman sebaya agar berkata jujur saat bermain bersama.',
    agent: 'Kelompok Sebaya',
  },
  {
    text: 'Warga bergotong royong (sambatan) membersihkan saluran irigasi kebun kopi bersama.',
    agent: 'Masyarakat & Adat',
  },
];

const NormaDesa3DGame: React.FC<{ onPlayTone: MiniGameProps['onPlayTone'] }> = ({ onPlayTone }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [idx, setIdx] = useState<number>(0);
  const [harmony, setHarmony] = useState<number>(20);
  const [note, setNote] = useState<string>('');

  const start = () => {
    onPlayTone('click');
    setPhase('PLAYING');
    setIdx(0);
    setHarmony(20);
    setNote('Pilih agen sosialisasi atau lingkungan yang tepat untuk setiap situasi di desa!');
  };

  const pickAgent = (agent: string) => {
    const current = NORMA_CASES[idx];
    if (agent === current.agent) {
      onPlayTone('success');
      const nextH = Math.min(100, harmony + 20);
      setHarmony(nextH);
      setNote(`Tepat! Harmoni warga meningkat menjadi ${nextH}%.`);
      if (idx + 1 >= NORMA_CASES.length) {
        setPhase('FINISHED');
      } else {
        setIdx((i) => i + 1);
      }
    } else {
      onPlayTone('error');
      setNote(`Kurang tepat. Perhatikan siapa pembimbing utama dalam situasi tersebut.`);
    }
  };

  const zones = [
    { name: 'Keluarga (Primer)', color: 'bg-emerald-600', shadow: 'shadow-[0_4px_0_0_#14532d]' },
    { name: 'Sekolah (SMP Al Falah)', color: 'bg-sky-600', shadow: 'shadow-[0_4px_0_0_#075985]' },
    { name: 'Kelompok Sebaya', color: 'bg-amber-600', shadow: 'shadow-[0_4px_0_0_#92400e]' },
    { name: 'Masyarakat & Adat', color: 'bg-teal-700', shadow: 'shadow-[0_4px_0_0_#115e59]' },
  ];

  return (
    <div className="rounded-xl border border-teal-200 bg-gradient-to-b from-teal-50/60 to-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-teal-700 text-white flex items-center justify-center">
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h4 className="font-display font-bold text-slate-900 text-sm sm:text-base">
              Simulasi &amp; Game 3D: Penjaga Harmoni Pandhalungan
            </h4>
            <p className="text-xs text-slate-600 font-mono-data">
              Harmoni Warga: {harmony}% · Kasus {Math.min(idx + 1, NORMA_CASES.length)}/{NORMA_CASES.length}
            </p>
          </div>
        </div>
        {phase !== 'TITLE' && (
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[36px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ulangi</span>
          </button>
        )}
      </div>

      {/* Meteran Harmoni */}
      <div className="h-4 w-full rounded-full bg-slate-200 overflow-hidden border border-slate-300">
        <div
          className="h-full bg-teal-600 transition-all duration-300"
          style={{ width: `${harmony}%` }}
        />
      </div>

      {phase === 'TITLE' ? (
        <div className="text-center py-2 space-y-3">
          <p className="text-sm text-slate-700">
            Cocokkan 4 perilaku nilai dan norma di Desa Karangharjo dengan agen sosialisasi pembentuknya!
          </p>
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 min-h-[44px]"
          >
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
            <span>Mulai Game Harmoni Desa</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {phase === 'PLAYING' && (
            <div className="rounded-xl border border-teal-200 bg-white p-4 space-y-2">
              <p className="text-xs font-semibold text-teal-800">{note}</p>
              <p className="text-sm sm:text-base font-bold text-slate-900">
                &ldquo;{NORMA_CASES[idx].text}&rdquo;
              </p>
            </div>
          )}

          {/* 4 Zona Bangunan Semi-3D */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {zones.map((z) => (
              <button
                key={z.name}
                type="button"
                disabled={phase !== 'PLAYING'}
                onClick={() => pickAgent(z.name)}
                className={`rounded-xl p-4 text-left text-white transition-transform hover:-translate-y-0.5 disabled:opacity-75 min-h-[70px] ${z.color} ${z.shadow}`}
              >
                <p className="text-[11px] opacity-85">Agen Sosialisasi</p>
                <p className="font-display font-bold text-sm mt-0.5">{z.name}</p>
              </button>
            ))}
          </div>

          {phase === 'FINISHED' && (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 flex items-center gap-2 text-sm font-semibold text-emerald-950">
              <Award className="h-5 w-5 text-amber-600 shrink-0" aria-hidden="true" />
              <span>Harmoni Desa Mencapai 100%! Semua agen sosialisasi bekerja selaras.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   4. SEMI-3D SIMULASI & GAME: KEBUTUHAN & LITERASI FINANSIAL
   ============================================================================ */
const BUDGET_CARDS = [
  { name: 'Beras & Sayur Keluarga', cost: 450000, type: 'primer', shouldBuy: true },
  { name: 'Seragam & Buku SMP Al Falah', cost: 250000, type: 'primer', shouldBuy: true },
  { name: 'Top-Up Item Game Mewah', cost: 350000, type: 'keinginan', shouldBuy: false },
  { name: 'Sisihkan Tabungan Darurat (10%+)', cost: 250000, type: 'tabungan', shouldBuy: true },
  { name: 'Ganti HP Baru Demi Tren', cost: 900000, type: 'keinginan', shouldBuy: false },
];

const Finansial3DGame: React.FC<{ onPlayTone: MiniGameProps['onPlayTone'] }> = ({ onPlayTone }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [cardIdx, setCardIdx] = useState<number>(0);
  const [wallet, setWallet] = useState<number>(1500000);
  const [savings, setSavings] = useState<number>(0);
  const [correctPicks, setCorrectPicks] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const start = () => {
    onPlayTone('click');
    setPhase('PLAYING');
    setCardIdx(0);
    setWallet(1500000);
    setSavings(0);
    setCorrectPicks(0);
    setStatusMsg('Tentukan mana yang perlu dipenuhi sekarang dan mana yang harus ditunda!');
  };

  const handleChoice = (buy: boolean) => {
    const item = BUDGET_CARDS[cardIdx];
    const isGood = buy === item.shouldBuy;

    if (buy) {
      if (item.type === 'tabungan') {
        setWallet((w) => w - item.cost);
        setSavings((s) => s + item.cost);
      } else {
        setWallet((w) => w - item.cost);
      }
    }

    if (isGood) {
      onPlayTone('success');
      setCorrectPicks((c) => c + 1);
      setStatusMsg(
        buy
          ? `Bijak! "${item.name}" adalah prioritas penting.`
          : `Hebat! Menunda "${item.name}" menjaga dompet tetap aman.`
      );
    } else {
      onPlayTone('error');
      setStatusMsg(
        buy
          ? `Hati-hati! "${item.name}" hanyalah keinginan yang bisa menguras anggaran.`
          : `Sayang sekali, "${item.name}" seharusnya menjadi prioritas!`
      );
    }

    if (cardIdx + 1 >= BUDGET_CARDS.length) {
      setPhase('FINISHED');
    } else {
      setCardIdx((i) => i + 1);
    }
  };

  // Tinggi tumpukan koin 3D proporsional
  const walletCoins = Math.max(1, Math.round(wallet / 180000));
  const savingsCoins = Math.max(0, Math.round(savings / 80000));

  return (
    <div className="rounded-xl border border-amber-200 bg-gradient-to-b from-amber-50/70 to-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-amber-600 text-white flex items-center justify-center">
            <Coins className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h4 className="font-display font-bold text-slate-900 text-sm sm:text-base">
              Simulasi &amp; Game 3D: Celengan Skala Prioritas
            </h4>
            <p className="text-xs text-slate-600 font-mono-data">
              Sisa Dompet: Rp {wallet.toLocaleString('id-ID')} · Celengan: Rp {savings.toLocaleString('id-ID')}
            </p>
          </div>
        </div>
        {phase !== 'TITLE' && (
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[36px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ulangi</span>
          </button>
        )}
      </div>

      {/* Visualisasi Tumpukan Koin & Celengan Semi-3D */}
      <div className="grid grid-cols-2 gap-4 rounded-xl border border-amber-200 bg-white p-4 items-end">
        <div className="flex flex-col items-center justify-end h-28">
          <div className="flex flex-col-reverse items-center gap-0.5">
            {Array.from({ length: Math.min(8, walletCoins) }).map((_, i) => (
              <div
                key={i}
                className="w-16 h-3 rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-600 border border-amber-700 shadow-xs"
              />
            ))}
          </div>
          <p className="text-xs font-semibold text-slate-700 mt-2 font-mono-data">
            Dompet: Rp {wallet.toLocaleString('id-ID')}
          </p>
        </div>

        <div className="flex flex-col items-center justify-end h-28">
          <div className="flex flex-col-reverse items-center gap-0.5">
            {savingsCoins === 0 ? (
              <div className="w-16 h-3 rounded-full bg-slate-200 border border-slate-300" />
            ) : (
              Array.from({ length: Math.min(8, savingsCoins) }).map((_, i) => (
                <div
                  key={i}
                  className="w-16 h-3 rounded-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-700 border border-emerald-800 shadow-xs"
                />
              ))
            )}
          </div>
          <p className="text-xs font-semibold text-emerald-900 mt-2 font-mono-data">
            Tabungan: Rp {savings.toLocaleString('id-ID')}
          </p>
        </div>
      </div>

      {phase === 'TITLE' && (
        <div className="text-center space-y-2.5">
          <p className="text-sm text-slate-700">
            Kelola dana Rp 1.500.000 dengan memilih kebutuhan primer dan tabungan, sambil menahan keinginan tersier!
          </p>
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 min-h-[44px]"
          >
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
            <span>Mulai Game Prioritas</span>
          </button>
        </div>
      )}

      {phase === 'PLAYING' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <p className="text-xs font-medium text-amber-900">{statusMsg}</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm sm:text-base font-bold text-slate-900">
              Item {cardIdx + 1}/{BUDGET_CARDS.length}: {BUDGET_CARDS[cardIdx].name}
            </p>
            <span className="font-mono-data text-sm font-bold text-amber-800">
              Rp {BUDGET_CARDS[cardIdx].cost.toLocaleString('id-ID')}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleChoice(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 min-h-[44px]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Penuhi / Tabung</span>
            </button>
            <button
              type="button"
              onClick={() => handleChoice(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-100 min-h-[44px]"
            >
              <XCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
              <span>Tunda (Keinginan)</span>
            </button>
          </div>
        </div>
      )}

      {phase === 'FINISHED' && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 flex items-center gap-2 text-sm font-semibold text-emerald-950">
          <Award className="h-5 w-5 text-amber-600 shrink-0" aria-hidden="true" />
          <span>
            Selesai! Keputusan tepat: {correctPicks}/{BUDGET_CARDS.length} · Sisa Dompet Rp{' '}
            {wallet.toLocaleString('id-ID')} · Tabungan Rp {savings.toLocaleString('id-ID')}.
          </span>
        </div>
      )}
    </div>
  );
};

export const ConceptMiniGame: React.FC<MiniGameProps> = ({ tabId, onPlayTone }) => {
  if (tabId === 'keluarga') return <Silsilah3DGame onPlayTone={onPlayTone} />;
  if (tabId === 'lokasi') return <KompasPeta3DGame onPlayTone={onPlayTone} />;
  if (tabId === 'sosialisasi') return <NormaDesa3DGame onPlayTone={onPlayTone} />;
  return <Finansial3DGame onPlayTone={onPlayTone} />;
};
