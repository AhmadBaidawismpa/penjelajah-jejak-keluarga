import React, { useState } from 'react';
import { BookOpen, CheckCircle2, AlertCircle, HelpCircle, Compass } from 'lucide-react';
import { LESSON_CONFIG } from '../config/lessonConfig';
import { MatchingAnswer } from '../types/lesson';
import { MascotGuide } from './MascotGuide';
import { ConceptMiniGame } from './ConceptMiniGames';

interface ConceptExplorerProps {
  tabsVisited: string[];
  matching: MatchingAnswer;
  matchingChecked: boolean;
  onVisitTab: (tabId: string) => void;
  onUpdateMatching: (itemId: string, category: string) => void;
  onCheckMatching: () => void;
  onPlayTone: (type: 'click' | 'success' | 'error') => void;
}

export const ConceptExplorer: React.FC<ConceptExplorerProps> = ({
  tabsVisited,
  matching,
  matchingChecked,
  onVisitTab,
  onUpdateMatching,
  onCheckMatching,
  onPlayTone,
}) => {
  const [activeTabId, setActiveTabId] = useState<string>(LESSON_CONFIG.konsepTabs[0].id);
  const [openHints, setOpenHints] = useState<{ [id: string]: 0 | 1 | 2 }>({});

  const activeTab = LESSON_CONFIG.konsepTabs.find((t) => t.id === activeTabId) || LESSON_CONFIG.konsepTabs[0];

  const handleSelectTab = (tabId: string) => {
    setActiveTabId(tabId);
    onVisitTab(tabId);
    onPlayTone('click');
  };

  const handleCycleHint = (itemId: string) => {
    onPlayTone('click');
    setOpenHints((prev) => {
      const cur = prev[itemId] || 0;
      const next = cur === 0 ? 1 : cur === 1 ? 2 : 0;
      return { ...prev, [itemId]: next };
    });
  };

  const allSelected = LESSON_CONFIG.matchingItems.every((item) => Boolean(matching[item.id]));
  const correctCount = LESSON_CONFIG.matchingItems.filter(
    (item) => matching[item.id] === item.correctCategory
  ).length;

  return (
    <div className="space-y-8">
      <MascotGuide
        mascot={activeTab.mascot}
        message={`Jelajahi 4 tab konsep di bawah ini untuk bekal Lab Maya! (${tabsVisited.length} dari ${LESSON_CONFIG.konsepTabs.length} tab sudah kamu baca).`}
        onPlayClick={() => onPlayTone('click')}
      />

      {/* Tab Navigasi Konsep */}
      <div>
        <div
          role="tablist"
          aria-label="Pilihan Materi Konsep IPS"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 bg-slate-100 rounded-xl border border-slate-200"
        >
          {LESSON_CONFIG.konsepTabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            const visited = tabsVisited.includes(tab.id);
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.id)}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-left text-sm font-semibold transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-white text-emerald-900 shadow-xs border border-emerald-200'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-white/60'
                }`}
              >
                <span className="truncate">{tab.title}</span>
                {visited && (
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-700 shrink-0"
                    aria-label="Sudah dibaca"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Konten Tab Aktif */}
        <div
          role="tabpanel"
          className="mt-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg sm:text-xl font-display font-bold text-slate-900">
                {activeTab.title}
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">{activeTab.subtitle}</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800 shrink-0">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Ringkasan Inti</span>
            </div>
          </div>

          <ul className="space-y-3">
            {activeTab.keyPoints.map((point, idx) => (
              <li key={idx} className="flex items-start gap-3 text-slate-800 text-sm sm:text-base leading-relaxed">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-emerald-900 font-mono-data text-xs font-bold">
                  {idx + 1}
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-xs font-semibold text-emerald-900 flex items-center gap-1.5 mb-1.5">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Konteks Desa Karangharjo, Silo
              </p>
              <p className="text-sm text-slate-800 leading-relaxed">{activeTab.localExample}</p>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-xs font-semibold text-amber-900 flex items-center gap-1.5 mb-1.5">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                Waspada Miskonsepsi
              </p>
              <p className="text-sm text-slate-800 leading-relaxed">{activeTab.misconceptionAlert}</p>
            </div>
          </div>

          {/* Simulasi Semi-3D & Mini-Game Sesuai Materi Aktif */}
          <div className="pt-2">
            <ConceptMiniGame tabId={activeTab.id} onPlayTone={onPlayTone} />
          </div>
        </div>
      </div>

      {/* Aktivitas Klasifikasi Konsep (Wajib diisi) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4">
          <h3 className="text-lg font-display font-bold text-slate-900">
            Aktivitas Misi 2: Klasifikasi Kasus Desa Karangharjo
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Pasangkan setiap pernyataan berikut dengan konsep IPS yang paling tepat sebelum masuk ke Lab Maya.
          </p>
        </div>

        <div className="space-y-4">
          {LESSON_CONFIG.matchingItems.map((item, idx) => {
            const chosen = matching[item.id] || '';
            const isCorrect = matchingChecked && chosen === item.correctCategory;
            const isWrong = matchingChecked && chosen !== item.correctCategory;
            const hintStage = openHints[item.id] || 0;

            return (
              <div
                key={item.id}
                className={`rounded-lg border p-4 transition-colors ${
                  isCorrect
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : isWrong
                    ? 'border-rose-300 bg-rose-50/50'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-sm sm:text-base font-medium text-slate-900">
                      <span className="font-mono-data text-slate-500 mr-2">{idx + 1}.</span>
                      {item.statement}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label htmlFor={`match-${item.id}`} className="sr-only">
                      Pilih kategori untuk pernyataan {idx + 1}
                    </label>
                    <select
                      id={`match-${item.id}`}
                      value={chosen}
                      onChange={(e) => {
                        onPlayTone('click');
                        onUpdateMatching(item.id, e.target.value);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 min-h-[44px] focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    >
                      <option value="">-- Pilih Konsep --</option>
                      {LESSON_CONFIG.matchingCategories.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {matchingChecked && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Tepat! Konsep sesuai dengan fakta kasus.
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-rose-800">
                          <AlertCircle className="h-4 w-4" aria-hidden="true" />
                          Belum tepat. Coba periksa lagi dengan petunjuk!
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCycleHint(item.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          {hintStage === 0 ? 'Petunjuk 1' : hintStage === 1 ? 'Petunjuk 2' : 'Tutup Petunjuk'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {hintStage >= 1 && (
                  <p className="mt-2 text-xs sm:text-sm text-amber-950 bg-amber-50 border border-amber-200 rounded-md p-2.5">
                    <strong>Petunjuk 1:</strong> {item.hint1}
                  </p>
                )}
                {hintStage >= 2 && (
                  <p className="mt-1.5 text-xs sm:text-sm text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md p-2.5">
                    <strong>Petunjuk 2:</strong> {item.hint2}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            disabled={!allSelected}
            onClick={() => {
              onCheckMatching();
              onPlayTone(correctCount === LESSON_CONFIG.matchingItems.length ? 'success' : 'click');
            }}
            className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors min-h-[44px]"
          >
            Periksa Klasifikasi
          </button>

          {matchingChecked && (
            <p className="text-sm font-semibold text-slate-800 font-mono-data">
              Hasil: {correctCount} / {LESSON_CONFIG.matchingItems.length} Tepat
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
