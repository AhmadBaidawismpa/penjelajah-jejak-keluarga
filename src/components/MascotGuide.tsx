import React, { useState } from 'react';
import { HelpCircle, Sparkles } from 'lucide-react';

interface MascotGuideProps {
  mascot: 'raka' | 'dara';
  message: string;
  hint1?: string;
  hint2?: string;
  muted?: boolean;
  onPlayClick?: () => void;
}

const MASCOT_DATA = {
  raka: {
    name: 'Raka',
    role: 'Penjelajah Kompas & Peta',
    imgSrc: '/src/assets/images/mascot_raka_1795920021938.jpg',
    fallbackColor: 'bg-emerald-100 text-emerald-800',
  },
  dara: {
    name: 'Dara',
    role: 'Pencatat Silsilah & Ekonomi',
    imgSrc: '/src/assets/images/mascot_dara_1795920023109.jpg',
    fallbackColor: 'bg-amber-100 text-amber-800',
  },
};

export const MascotGuide: React.FC<MascotGuideProps> = ({
  mascot,
  message,
  hint1,
  hint2,
  onPlayClick,
}) => {
  const [imgError, setImgError] = useState(false);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const info = MASCOT_DATA[mascot];

  const handleToggleHint = () => {
    onPlayClick?.();
    setHintLevel((prev) => {
      if (prev === 0) return 1;
      if (prev === 1 && hint2) return 2;
      return 0;
    });
  };

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="shrink-0 flex items-center gap-3">
          {!imgError ? (
            <img
              src={info.imgSrc}
              alt={`Maskot ${info.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-16 w-16 rounded-xl object-cover border border-emerald-200 bg-white shadow-xs"
            />
          ) : (
            <div
              className={`h-16 w-16 rounded-xl border border-emerald-200 flex items-center justify-center font-display font-bold text-xl ${info.fallbackColor}`}
              aria-label={`Maskot ${info.name}`}
            >
              {info.name[0]}
            </div>
          )}
          <div className="sm:hidden">
            <p className="font-display font-semibold text-slate-900">{info.name}</p>
            <p className="text-xs text-slate-600">{info.role}</p>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 mb-1">
            <span className="font-semibold text-emerald-900 text-sm">{info.name}</span>
            <span aria-hidden="true">·</span>
            <span>{info.role}</span>
          </div>
          <p className="text-sm sm:text-base text-slate-800 leading-relaxed">{message}</p>

          {(hint1 || hint2) && (
            <div className="mt-3">
              <button
                type="button"
                onClick={handleToggleHint}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 transition-colors min-h-[36px]"
              >
                <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {hintLevel === 0
                    ? 'Butuh Petunjuk 1?'
                    : hintLevel === 1 && hint2
                    ? 'Lihat Petunjuk 2'
                    : 'Sembunyikan Petunjuk'}
                </span>
              </button>

              {hintLevel >= 1 && hint1 && (
                <div className="mt-2.5 rounded-lg border border-amber-200 bg-white p-3 text-sm text-slate-700">
                  <p className="font-semibold text-amber-900 text-xs mb-1">Petunjuk 1</p>
                  <p>{hint1}</p>
                </div>
              )}

              {hintLevel >= 2 && hint2 && (
                <div className="mt-2 rounded-lg border border-emerald-200 bg-white p-3 text-sm text-slate-700">
                  <p className="font-semibold text-emerald-900 text-xs mb-1 flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Petunjuk 2 (Lebih Spesifik)
                  </p>
                  <p>{hint2}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
