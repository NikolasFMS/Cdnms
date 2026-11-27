import React from 'react';
import { BookOpen, Camera, ChevronRight, Play, Trash2 } from 'lucide-react';
import {
  BlueSpyPortrait,
  DuetAgentPortrait,
  RedSpyPortrait,
} from '../components/SpyArtwork';
import { DUET_MISSIONS } from '../data/missions';
import { AppPage, GameSession, GameVariant } from '../types/game';
import { getClassicCounts, getDuetCounts } from '../utils/gameEngine';

interface HomePageProps {
  activeSession: GameSession | null;
  completedMissions: string[];
  onSelectVariant: (variant: GameVariant) => void;
  onResumeGame: () => void;
  onDiscardSession: () => void;
  onNavigate: (page: AppPage) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  activeSession,
  completedMissions,
  onSelectVariant,
  onResumeGame,
  onDiscardSession,
  onNavigate,
}) => {
  const sessionSummary = (() => {
    if (!activeSession) return null;
    if (activeSession.variant === 'classic') {
      const c = getClassicCounts(activeSession);
      return {
        title: 'Базовая версия',
        meta: `${activeSession.gridSize === 25 ? '5×5' : '4×4'} · Красные: ${c.remainingRed} · Синие: ${c.remainingBlue}`,
      };
    }
    const d = getDuetCounts(activeSession);
    return {
      title: `Дуэт · ${activeSession.missionName}`,
      meta: `${activeSession.gridSize === 25 ? '5×5' : '4×4'} · Агенты: ${d.foundAgents}/${d.targetAgents} · Ходов: ${d.tokensLeft}`,
    };
  })();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-6">
      {/* Resume Saved Session */}
      {activeSession && sessionSummary && (
        <section className="rounded-3xl bg-[#1E1A16] border border-amber-500/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-black/30">
          <div className="min-w-0">
            <div className="text-xs font-medium text-amber-400">
              Незавершённая партия
            </div>
            <div className="font-display text-xl sm:text-2xl font-bold text-stone-100 truncate mt-0.5">
              {sessionSummary.title}
            </div>
            <div className="text-xs text-stone-400 mt-1 tabular-nums">
              {sessionSummary.meta}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResumeGame}
              className="flex-1 sm:flex-initial min-h-[48px] px-5 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-[0.99] text-stone-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Продолжить
            </button>
            <button
              type="button"
              onClick={onDiscardSession}
              aria-label="Сбросить сохранённую партию"
              title="Удалить сохранённую партию"
              className="min-w-[48px] min-h-[48px] rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-400 hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Version Picker Heading */}
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-stone-100 text-balance">
          Выберите версию игры
        </h1>
        <p className="text-xs sm:text-sm text-stone-400">
          Сначала выберите режим — на следующем шаге настройте словари, ключ и вид карточек.
        </p>
      </div>

      {/* Two Dominant Version Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {/* Classic Codenames */}
        <button
          type="button"
          onClick={() => onSelectVariant('classic')}
          className="group text-left rounded-3xl bg-gradient-to-br from-[#281615] via-[#1B1815] to-[#121D28] border border-stone-800 hover:border-red-500/70 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all active:scale-[0.99] cursor-pointer"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-red-950/60 border border-red-900/60 p-1">
                  <RedSpyPortrait className="w-full h-full" />
                </div>
                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-sky-950/60 border border-sky-900/60 p-1">
                  <BlueSpyPortrait className="w-full h-full" />
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-stone-900/90 border border-stone-800 group-hover:border-amber-500/60 group-hover:text-amber-400 text-stone-400 flex items-center justify-center transition-colors">
                <ChevronRight className="w-5 h-5" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-red-300/90 font-medium">
                Командная игра · 2–10+ игроков
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-stone-50">
                Базовая версия
              </h2>
              <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
                Красные против Синих: 9 и 8 агентов, 7 мирных и 1 убийца. Включает словари 18+ и кооператив на двоих.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-800/80 flex items-center justify-between text-xs text-stone-400">
            <span>54 официальных ключа · Гибрид · QR</span>
            <span className="font-semibold text-amber-400 whitespace-nowrap">
              Настроить →
            </span>
          </div>
        </button>

        {/* Codenames Duet */}
        <button
          type="button"
          onClick={() => onSelectVariant('duet')}
          className="group text-left rounded-3xl bg-gradient-to-br from-[#12241A] via-[#1B1815] to-[#1A1612] border border-stone-800 hover:border-emerald-500/70 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all active:scale-[0.99] cursor-pointer"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-14 h-14 rounded-2xl overflow-hidden bg-emerald-950/60 border border-emerald-900/60 p-1">
                <DuetAgentPortrait className="w-full h-full" />
              </div>
              <div className="w-10 h-10 rounded-xl bg-stone-900/90 border border-stone-800 group-hover:border-emerald-500/60 group-hover:text-emerald-400 text-stone-400 flex items-center justify-center transition-colors">
                <ChevronRight className="w-5 h-5" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-emerald-300/90 font-medium">
                Кооператив · 2+ игрока · {completedMissions.length}/{DUET_MISSIONS.length} миссий
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-stone-50">
                Дуэт
              </h2>
              <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
                Двухсторонний ключ, 15 зелёных агентов, 3 убийцы на каждой стороне, жетоны времени и 26 городов-миссий.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-800/80 flex items-center justify-between text-xs text-stone-400">
            <span>Две стороны ключа · Карта миссий</span>
            <span className="font-semibold text-emerald-400 whitespace-nowrap">
              Настроить →
            </span>
          </div>
        </button>
      </div>

      {/* Quiet Secondary Shortcuts (no bottom bar) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={() => onNavigate('scanner')}
          className="min-h-[52px] px-4 rounded-2xl bg-[#1B1815] hover:bg-stone-900 border border-stone-800 flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3 text-sm font-medium text-stone-200">
            <Camera className="w-4 h-4 text-amber-500 shrink-0" />
            Сканер реального ключа
          </span>
          <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rules')}
          className="min-h-[52px] px-4 rounded-2xl bg-[#1B1815] hover:bg-stone-900 border border-stone-800 flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3 text-sm font-medium text-stone-200">
            <BookOpen className="w-4 h-4 text-amber-500 shrink-0" />
            Правила и карта миссий
          </span>
          <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
        </button>
      </div>
    </div>
  );
};
