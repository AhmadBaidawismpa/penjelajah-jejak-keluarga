import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Map as MapIcon,
  MapPin,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';

export interface TimelineMissionStep {
  id: number;
  short: string;
  title: string;
  location: string;
  durationLabel: string;
  narration: string;
}

interface MissionTimelineMapProps {
  steps: TimelineMissionStep[];
  currentStep: number;
  maxUnlockedStep: number;
  muted: boolean;
  onJumpStep: (stepId: number) => void;
  onPlayTone: (type: 'click' | 'success' | 'error') => void;
}

type SpeechStatus = 'idle' | 'speaking' | 'paused';

// Koordinat persentase (x, y) mengikuti jalur jalan pada ilustrasi peta_tantangan_karangharjo
const MAP_COORDS: Array<{ x: number; y: number }> = [
  { x: 9, y: 76 },  // 0: Gerbang SMP Al Falah
  { x: 20, y: 66 }, // 1: Kebun Kopi Karangharjo
  { x: 40, y: 74 }, // 2: Pendopo Silsilah & Peta
  { x: 37, y: 45 }, // 3: Jalur Lereng Gumitir
  { x: 54, y: 58 }, // 4: Balai Data Koperasi
  { x: 61, y: 41 }, // 5: Pasar Kec. Silo
  { x: 75, y: 51 }, // 6: Serambi Keluarga
  { x: 87, y: 65 }, // 7: Pos Ujian Nusantara
  { x: 89, y: 31 }, // 8: Tugu Penjelajah
];

const CHALLENGE_MAP_IMAGE = '/src/assets/images/peta_tantangan_karangharjo_1795924178896.jpg';

function scoreIndonesianVoice(voice: SpeechSynthesisVoice): number {
  const lang = (voice.lang || '').toLowerCase();
  const name = (voice.name || '').toLowerCase();
  const isId =
    lang.startsWith('id') ||
    lang.includes('id-id') ||
    lang.includes('id_id') ||
    name.includes('indonesia') ||
    name.includes('gadis') ||
    name.includes('ardi') ||
    name.includes('damayanti');

  if (!isId) return -1;

  let score = 10;
  if (lang === 'id-id' || lang === 'id_id') score += 20;
  if (name.includes('natural') || name.includes('online')) score += 40;
  if (name.includes('gadis') || name.includes('ardi')) score += 25;
  if (name.includes('google') && name.includes('indonesia')) score += 22;
  if (name.includes('damayanti')) score += 18;
  return score;
}

function splitIndonesianSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const MissionTimelineMap: React.FC<MissionTimelineMapProps> = ({
  steps,
  currentStep,
  maxUnlockedStep,
  muted,
  onJumpStep,
  onPlayTone,
}) => {
  const activeStep = steps[currentStep] || steps[0];

  // Auto-hidden Peta Timeline: tersembunyi secara ringkas secara bawaan agar ruang belajar lapang
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const [autoHideEnabled, setAutoHideEnabled] = useState<boolean>(true);
  const [imgError, setImgError] = useState<boolean>(false);

  // State Narasi Suara Halus Bahasa Indonesia
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>('idle');
  const [autoNarrate, setAutoNarrate] = useState<boolean>(false);
  const [showTranscript, setShowTranscript] = useState<boolean>(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(-1);
  const [speechNotice, setSpeechNotice] = useState<string>('');
  const [speakingStepId, setSpeakingStepId] = useState<number | null>(null);
  const [indonesianVoices, setIndonesianVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');

  const cancelFlagRef = useRef<boolean>(false);
  const pauseTimerRef = useRef<number | null>(null);
  const autoHideTimerRef = useRef<number | null>(null);
  const prevStepRef = useRef<number>(currentStep);

  const isSpeechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  // Muat dan urutkan suara Bahasa Indonesia paling alami (Natural / Google / Gadis / Damayanti)
  useEffect(() => {
    if (!isSpeechSupported) return;

    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices() || [];
      const ranked = all
        .map((v) => ({ voice: v, score: scoreIndonesianVoice(v) }))
        .filter((x) => x.score >= 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.voice);

      setIndonesianVoices(ranked);
      if (ranked.length > 0) {
        setSelectedVoiceURI((prev) =>
          prev && ranked.some((v) => v.voiceURI === prev) ? prev : ranked[0].voiceURI
        );
      }
    };

    loadVoices();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    }
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [isSpeechSupported]);

  // Auto-hide peta jika siswa menggulir layar ke bawah untuk fokus mengerjakan soal/simulasi
  useEffect(() => {
    if (!isMapOpen || !autoHideEnabled) return;
    const onScroll = () => {
      if (window.scrollY > 280) {
        setIsMapOpen(false);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isMapOpen, autoHideEnabled]);

  const clearTimers = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (autoHideTimerRef.current !== null) {
      window.clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  const stopNarration = useCallback(() => {
    cancelFlagRef.current = true;
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (isSpeechSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Abaikan jika browser membatasi speechSynthesis
      }
    }
    setSpeechStatus('idle');
    setActiveSentenceIdx(-1);
    setSpeakingStepId(null);
  }, [isSpeechSupported]);

  const activeSentences = useMemo(() => {
    const intro = `${activeStep.title}, berada di pos ${activeStep.location}.`;
    return [intro, ...splitIndonesianSentences(activeStep.narration)];
  }, [activeStep]);

  const speakStep = useCallback(
    (step: TimelineMissionStep) => {
      if (muted) {
        stopNarration();
        setSpeechNotice(
          'Suara sedang dibisukan. Klik "Suara Aktif" di bilah atas untuk mendengarkan narasi.'
        );
        return;
      }

      if (!isSpeechSupported) {
        setSpeechNotice(
          'Peramban ini belum mendukung suara otomatis. Silakan buka teks naskah narasi.'
        );
        setShowTranscript(true);
        return;
      }

      setSpeechNotice('');
      cancelFlagRef.current = true;
      if (pauseTimerRef.current !== null) {
        window.clearTimeout(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }

      try {
        window.speechSynthesis.cancel();
      } catch {
        // Abaikan
      }

      const sentences = [
        `${step.title}, berada di pos ${step.location}.`,
        ...splitIndonesianSentences(step.narration),
      ];

      const chosenVoice =
        indonesianVoices.find((v) => v.voiceURI === selectedVoiceURI) || indonesianVoices[0] || null;

      if (!chosenVoice) {
        setSpeechNotice(
          'Paket suara Bahasa Indonesia belum terpasang di perangkat ini. Narasi dibacakan memakai suara bawaan perangkat.'
        );
      }

      cancelFlagRef.current = false;
      setSpeechStatus('speaking');
      setSpeakingStepId(step.id);

      const speakSentenceAt = (idx: number) => {
        if (cancelFlagRef.current) return;
        if (idx >= sentences.length) {
          setSpeechStatus('idle');
          setActiveSentenceIdx(-1);
          setSpeakingStepId(null);
          return;
        }

        setActiveSentenceIdx(idx);
        const text = sentences[idx];
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'id-ID';
        // Tempo tenang dan intonasi hangat agar artikulasi Bahasa Indonesia jelas & halus
        utter.rate = 0.92;
        utter.pitch = text.endsWith('?') ? 1.07 : text.endsWith('!') ? 1.05 : 1.02;
        utter.volume = 1;
        if (chosenVoice) {
          utter.voice = chosenVoice;
        }

        utter.onend = () => {
          if (cancelFlagRef.current) return;
          // Jeda napas alami antar kalimat (220 ms) sehingga tidak terdengar terburu-buru
          pauseTimerRef.current = window.setTimeout(() => {
            speakSentenceAt(idx + 1);
          }, 220);
        };

        utter.onerror = () => {
          if (!cancelFlagRef.current) {
            setSpeechStatus('idle');
            setActiveSentenceIdx(-1);
            setSpeakingStepId(null);
          }
        };

        window.speechSynthesis.speak(utter);
      };

      // Beri jeda 60 ms setelah cancel() agar antrean speechSynthesis Chrome/Safari bersih
      pauseTimerRef.current = window.setTimeout(() => {
        speakSentenceAt(0);
      }, 60);
    },
    [indonesianVoices, isSpeechSupported, muted, selectedVoiceURI, stopNarration]
  );

  const handleTogglePlayPause = () => {
    onPlayTone('click');
    if (muted) {
      setSpeechNotice(
        'Suara sedang dibisukan. Klik "Suara Aktif" di bilah atas untuk mendengarkan narasi.'
      );
      return;
    }

    if (speechStatus === 'speaking' && speakingStepId === activeStep.id) {
      try {
        window.speechSynthesis.pause();
        setSpeechStatus('paused');
      } catch {
        stopNarration();
      }
      return;
    }

    if (speechStatus === 'paused' && speakingStepId === activeStep.id) {
      try {
        window.speechSynthesis.resume();
        setSpeechStatus('speaking');
      } catch {
        speakStep(activeStep);
      }
      return;
    }

    speakStep(activeStep);
  };

  useEffect(() => {
    if (muted) {
      stopNarration();
    } else {
      setSpeechNotice('');
    }
  }, [muted, stopNarration]);

  useEffect(() => {
    if (prevStepRef.current !== currentStep) {
      prevStepRef.current = currentStep;
      if (autoNarrate && !muted) {
        speakStep(activeStep);
      } else {
        stopNarration();
      }
    }
  }, [activeStep, autoNarrate, currentStep, muted, speakStep, stopNarration]);

  useEffect(() => {
    return () => {
      cancelFlagRef.current = true;
      clearTimers();
      if (isSpeechSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Abaikan
        }
      }
    };
  }, [clearTimers, isSpeechSupported]);

  const handleSelectChallengeNode = (stepId: number) => {
    onJumpStep(stepId);
    if (stepId <= maxUnlockedStep && autoHideEnabled) {
      if (autoHideTimerRef.current !== null) {
        window.clearTimeout(autoHideTimerRef.current);
      }
      autoHideTimerRef.current = window.setTimeout(() => {
        setIsMapOpen(false);
      }, 320);
    }
  };

  const progressPct = Math.round((currentStep / Math.max(1, steps.length - 1)) * 100);
  const sentencePct =
    speechStatus === 'idle' || activeSentenceIdx < 0
      ? 0
      : Math.round(((activeSentenceIdx + 1) / Math.max(1, activeSentences.length)) * 100);

  return (
    <section
      aria-label="Peta tantangan petualangan dan pemandu suara"
      className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
    >
      {/* BILAH RINGKAS (AUTO-HIDDEN VIEW) DENGAN LATAR MINI GAMBAR PETA TANTANGAN */}
      <div className="relative overflow-hidden">
        {!imgError ? (
          <img
            src={CHALLENGE_MAP_IMAGE}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-25 pointer-events-none"
          />
        ) : null}
        <div
          className="relative z-10 bg-gradient-to-r from-emerald-950/92 via-emerald-900/88 to-slate-900/90 px-4 sm:px-5 py-3.5 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-200">
                <span className="font-semibold text-amber-300">Peta Tantangan</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-data">Pos {currentStep} / {steps.length - 1}</span>
                <span aria-hidden="true">·</span>
                <span>{activeStep.location}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-data">{activeStep.durationLabel}</span>
              </div>
              <p className="font-display text-sm sm:text-base font-bold text-white truncate">
                {activeStep.title}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTogglePlayPause}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {speechStatus === 'speaking' ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Jeda Suara</span>
                </>
              ) : speechStatus === 'paused' ? (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lanjut Suara</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dengarkan Narasi</span>
                </>
              )}
            </button>

            {speechStatus !== 'idle' && (
              <button
                type="button"
                onClick={() => {
                  onPlayTone('click');
                  stopNarration();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <Square className="h-3 w-3" aria-hidden="true" />
                <span>Stop</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onPlayTone('click');
                setIsMapOpen((v) => !v);
              }}
              aria-expanded={isMapOpen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <MapIcon className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>{isMapOpen ? 'Sembunyikan Peta' : 'Buka Peta Tantangan'}</span>
              {isMapOpen ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Garis kemajuan tipis di bagian bawah bilah ringkas */}
        <div className="h-1.5 w-full bg-emerald-950/60">
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{ width: `${Math.max(5, progressPct)}%` }}
          />
        </div>
      </div>

      {/* PANEL PETA TANTANGAN BERGAMBAR (MUNCUL SAAT DIBUKA & AUTO-HIDE SAAT MULAI MISI / SCROLL) */}
      {isMapOpen && (
        <div className="p-3 sm:p-4 bg-slate-50 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
            <p className="font-semibold text-slate-900">
              Pilih Pos Tantangan di Peta Desa Karangharjo (Pos {maxUnlockedStep + 1} dari {steps.length} terbuka)
            </p>
            <button
              type="button"
              onClick={() => {
                onPlayTone('click');
                setAutoHideEnabled((v) => !v);
              }}
              aria-pressed={autoHideEnabled}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[34px]"
              title="Peta otomatis menutup saat memilih pos atau menggulir ke bawah"
            >
              {autoHideEnabled ? (
                <EyeOff className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
              )}
              <span>Auto-Sembunyi: {autoHideEnabled ? 'Aktif' : 'Mati'}</span>
            </button>
          </div>

          {/* Kanvas Peta Tantangan dengan Ilustrasi Latar & Jalur Pos */}
          <div className="overflow-x-auto rounded-xl border border-emerald-200 bg-emerald-950">
            <div className="relative min-w-[740px] w-full aspect-[16/8.2] select-none overflow-hidden">
              {!imgError ? (
                <img
                  src={CHALLENGE_MAP_IMAGE}
                  alt="Peta tantangan petualangan IPS Desa Karangharjo menuju Gunung Argopuro"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-900" />
              )}

              {/* Scrim lembut agar pin dan teks jalur terbaca kontras */}
              <div
                className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/15 to-slate-950/25 pointer-events-none"
                aria-hidden="true"
              />

              {/* Jalur SVG menghubungkan seluruh Pos Tantangan 0 -> 8 */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full pointer-events-none"
                aria-hidden="true"
              >
                {steps.slice(0, -1).map((step, i) => {
                  const p1 = MAP_COORDS[i];
                  const p2 = MAP_COORDS[i + 1];
                  const unlockedSegment = step.id < maxUnlockedStep;
                  return (
                    <line
                      key={step.id}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={unlockedSegment ? '#fbbf24' : 'rgba(255,255,255,0.6)'}
                      strokeWidth={unlockedSegment ? 1.1 : 0.7}
                      strokeDasharray={unlockedSegment ? undefined : '1.8 1.5'}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>

              {/* Tombol Pin Tantangan 0..8 di atas ilustrasi peta */}
              {steps.map((step, idx) => {
                const pos = MAP_COORDS[idx] || { x: 50, y: 50 };
                const isCurrent = currentStep === step.id;
                const isUnlocked = step.id <= maxUnlockedStep;
                const isDone = step.id < maxUnlockedStep;

                return (
                  <div
                    key={step.id}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectChallengeNode(step.id)}
                      aria-current={isCurrent ? 'step' : undefined}
                      aria-label={`Pos ${step.id}: ${step.title} di ${step.location}${
                        !isUnlocked ? ' (terkunci)' : ''
                      }`}
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-xs font-bold shadow-md transition-transform focus-visible:outline-2 focus-visible:outline-amber-300 ${
                        isCurrent
                          ? 'border-white bg-amber-400 text-slate-950 scale-115 ring-4 ring-amber-300/60'
                          : isDone
                          ? 'border-white bg-emerald-600 text-white hover:scale-105'
                          : isUnlocked
                          ? 'border-amber-200 bg-emerald-800 text-white hover:scale-105'
                          : 'border-slate-300 bg-slate-800/85 text-slate-300 cursor-not-allowed'
                      }`}
                    >
                      {!isUnlocked ? (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : isCurrent ? (
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                      ) : isDone ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <span className="font-mono-data">{step.id}</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectChallengeNode(step.id)}
                      className={`mt-1 rounded-md px-2 py-0.5 text-[10px] font-bold whitespace-nowrap shadow-xs transition-colors ${
                        isCurrent
                          ? 'bg-amber-400 text-slate-950'
                          : isUnlocked
                          ? 'bg-slate-950/85 text-white hover:bg-emerald-900'
                          : 'bg-slate-950/70 text-slate-300 cursor-not-allowed'
                      }`}
                    >
                      {step.id}. {step.short}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* KONTROL LANJUTAN NARASI SUARA & TRANSKRIP HALUS */}
      <div className="px-4 sm:px-5 py-2.5 bg-white flex flex-col gap-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onPlayTone('click');
                setAutoNarrate((prev) => !prev);
              }}
              aria-pressed={autoNarrate}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold transition-colors min-h-[34px] ${
                autoNarrate
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              )}
              <span>Narasi Otomatis Pindah Misi: {autoNarrate ? 'Aktif' : 'Mati'}</span>
            </button>

            {indonesianVoices.length > 1 && (
              <label className="inline-flex items-center gap-1.5 text-slate-600">
                <span>Suara:</span>
                <select
                  aria-label="Pilih suara narator Bahasa Indonesia"
                  value={selectedVoiceURI}
                  onChange={(e) => {
                    onPlayTone('click');
                    setSelectedVoiceURI(e.target.value);
                  }}
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 max-w-[190px]"
                >
                  {indonesianVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name.replace('Microsoft ', '').replace(' Online (Natural)', ' (Alami)')}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onPlayTone('click');
              setShowTranscript((v) => !v);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950 min-h-[32px]"
          >
            <span>{showTranscript ? 'Sembunyikan Teks Narasi' : 'Baca Teks Narasi'}</span>
            {showTranscript ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {speechStatus !== 'idle' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-emerald-900">
              <span>
                {speechStatus === 'paused'
                  ? 'Narasi dijeda sejenak'
                  : `Narator membacakan kalimat ${Math.max(1, activeSentenceIdx + 1)} dari ${activeSentences.length}...`}
              </span>
              <span className="font-mono-data">{sentencePct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-emerald-700 transition-all duration-300"
                style={{ width: `${sentencePct}%` }}
              />
            </div>
          </div>
        )}

        {speechNotice && (
          <p className="text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {speechNotice}
          </p>
        )}

        {showTranscript && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed space-y-1">
            {activeSentences.map((sentence, idx) => {
              const isSpokenNow = speechStatus !== 'idle' && idx === activeSentenceIdx;
              return (
                <span
                  key={idx}
                  className={
                    isSpokenNow
                      ? 'bg-amber-100 text-slate-950 font-medium rounded px-1 py-0.5 mr-1'
                      : 'mr-1'
                  }
                >
                  {sentence}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
