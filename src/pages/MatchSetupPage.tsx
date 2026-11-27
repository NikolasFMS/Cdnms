import React from 'react';
import {
  Camera,
  ChevronRight,
  Compass,
  Hand,
  Layers,
  Play,
  Sparkles,
  Users,
} from 'lucide-react';
import { CardDisplayPicker } from '../components/CardDisplayPicker';
import { DUET_MISSIONS } from '../data/missions';
import { BUILTIN_WORD_PACKS, WordPack } from '../data/wordPacks';
import { AppPage, GameSettings, GridSize, KeyMode } from '../types/game';
import { collectWordsFromPacks } from '../utils/gameEngine';

interface MatchSetupPageProps {
  settings: GameSettings;
  customPacks: WordPack[];
  completedMissions: string[];
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onStartGame: () => void;
  onNavigate: (page: AppPage) => void;
}

export const MatchSetupPage: React.FC<MatchSetupPageProps> = ({
  settings,
  customPacks,
  completedMissions,
  onUpdateSettings,
  onStartGame,
  onNavigate,
}) => {
  const isClassic = settings.variant === 'classic';
  const allPacks = [...BUILTIN_WORD_PACKS, ...customPacks];
  const selectedPacks = allPacks.filter((p) =>
    settings.selectedPackIds.includes(p.id)
  );
  const uniqueWordCount = collectWordsFromPacks(
    settings.selectedPackIds,
    customPacks
  ).length;
  const activeMission = DUET_MISSIONS.find(
    (m) => m.id === settings.duetMissionId
  );

  const keyModes: Array<{
    id: KeyMode;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'auto',
      title: 'Только приложение',
      subtitle: 'Ключ создаётся автоматически. Отправьте QR или картинку ведущим.',
      icon: <Sparkles className="w-5 h-5" />,
    },
    {
      id: 'manual',
      title: 'Реальная карточка (ручной)',
      subtitle: 'Играете по бумажному ключу и сами отмечаете цвет открытого слова.',
      icon: <Hand className="w-5 h-5" />,
    },
    {
      id: 'scanned',
      title: 'Сканер реального ключа',
      subtitle: 'Наведите камеру на ключ из коробки — приложение перенесёт его на поле.',
      icon: <Camera className="w-5 h-5" />,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-12 space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div
            className={`text-xs font-medium ${
              isClassic ? 'text-red-300' : 'text-emerald-300'
            }`}
          >
            {isClassic ? 'Базовая версия · Команды' : 'Дуэт · Кооператив'}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-stone-100 mt-0.5">
            Настройки партии
          </h1>
        </div>

        {/* Quick switch between Classic / Duet right here if user changes mind */}
        <div className="flex items-center gap-1 p-1 bg-[#1B1815] border border-stone-800 rounded-xl">
          <button
            type="button"
            onClick={() => onUpdateSettings({ variant: 'classic' })}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isClassic
                ? 'bg-red-700/40 text-red-100'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Базовая
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ variant: 'duet' })}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              !isClassic
                ? 'bg-emerald-700/40 text-emerald-100'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Дуэт
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Key Mode + Card Display Mode */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Key Mode */}
          <section className="space-y-2.5">
            <h2 className="text-sm font-semibold text-stone-200">
              1. Работа с ключом ведущего
            </h2>
            <div className="space-y-2">
              {keyModes.map((m) => {
                const active = settings.keyMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onUpdateSettings({ keyMode: m.id })}
                    className={`w-full text-left p-3.5 rounded-2xl border flex items-start gap-3 transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-600/15 border-amber-500/80 text-stone-50'
                        : 'bg-[#1B1815] border-stone-800 text-stone-300 hover:border-stone-700'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-stone-900 text-stone-400'
                      }`}
                    >
                      {m.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{m.title}</div>
                      <div className="text-xs text-stone-400 mt-0.5 leading-relaxed">
                        {m.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Card View Style */}
          <section className="space-y-2.5">
            <div>
              <h2 className="text-sm font-semibold text-stone-200">
                2. Вид отображения карточек
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                Можно переключить в любой момент во время партии через настройки
              </p>
            </div>
            <CardDisplayPicker
              mode={settings.cardDisplayMode}
              bilingualMirrorTop={settings.bilingualMirrorTop}
              onChangeMode={(cardDisplayMode) =>
                onUpdateSettings({ cardDisplayMode })
              }
              onToggleBilingualMirror={(bilingualMirrorTop) =>
                onUpdateSettings({ bilingualMirrorTop })
              }
            />
          </section>
        </div>

        {/* Right Column: Word Packs + Board Params + Start CTA */}
        <div className="lg:col-span-5 space-y-5">
          {/* 3. Word Packs */}
          <section className="rounded-2xl bg-[#1B1815] border border-stone-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-semibold text-stone-100">
                  3. Паки слов
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-stone-400">
                {uniqueWordCount} слов
              </span>
            </div>

            <div className="text-xs text-stone-400 leading-relaxed">
              {selectedPacks.length > 0
                ? selectedPacks.map((p) => p.name).join(' · ')
                : 'Кодовые имена (База GaGa)'}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('packs')}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-200 text-xs font-medium flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>Выбрать или объединить словари ({allPacks.length})</span>
              <ChevronRight className="w-4 h-4 text-stone-500" />
            </button>
          </section>

          {/* 4. Board Parameters */}
          <section className="rounded-2xl bg-[#1B1815] border border-stone-800 p-4 space-y-4">
            <h2 className="text-sm font-semibold text-stone-100">
              4. Параметры стола
            </h2>

            {/* Grid Size */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-stone-200">
                  Размер поля
                </div>
                <div className="text-[11px] text-stone-500">
                  5×5 стандарт · 4×4 быстрая партия
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 bg-stone-900 rounded-lg">
                {([25, 16] as GridSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onUpdateSettings({ gridSize: sz })}
                    className={`min-h-[34px] px-3 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      settings.gridSize === sz
                        ? 'bg-stone-700 text-white'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {sz === 25 ? '5×5' : '4×4'}
                  </button>
                ))}
              </div>
            </div>

            {/* Classic 2-player option */}
            {isClassic && (
              <label className="flex items-center justify-between gap-3 pt-3 border-t border-stone-800/80 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-stone-200 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-stone-400" />
                    Кооператив на 2 игроков
                  </div>
                  <div className="text-[11px] text-stone-500">
                    Одна команда против счётчика соперника (очки 1–8)
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.twoPlayerCoop}
                  onChange={(e) =>
                    onUpdateSettings({ twoPlayerCoop: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-500 shrink-0"
                />
              </label>
            )}

            {/* Duet Difficulty / Mission Picker */}
            {!isClassic && (
              <div className="space-y-3 pt-3 border-t border-stone-800/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-stone-200">
                    Жетоны времени
                  </span>
                  <span className="text-xs font-mono tabular-nums text-emerald-400 truncate">
                    {activeMission
                      ? `${activeMission.name} (${activeMission.turns}–${activeMission.mistakes})`
                      : `${settings.duetTokens} ходов · ${settings.duetMistakes} ош.`}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: '9 (Норма)', t: 9, m: 9, id: 'prague' },
                    { label: '10 (Легче)', t: 10, m: 10, id: null },
                    { label: '11 (Старт)', t: 11, m: 11, id: null },
                  ].map((opt) => {
                    const active =
                      settings.duetTokens === opt.t &&
                      settings.duetMistakes === opt.m &&
                      settings.duetMissionId === opt.id;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            duetTokens: opt.t,
                            duetMistakes: opt.m,
                            duetMissionId: opt.id,
                          })
                        }
                        className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-700/40 border border-emerald-500 text-emerald-100'
                            : 'bg-stone-900 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('rules')}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-300 text-xs font-medium flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Compass className="w-3.5 h-3.5 text-emerald-400" />
                    Выбрать миссию ({completedMissions.length}/{DUET_MISSIONS.length})
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-500" />
                </button>
              </div>
            )}
          </section>

          {/* Primary Launch Button */}
          {settings.keyMode === 'scanned' ? (
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="w-full min-h-[54px] rounded-2xl bg-amber-600 hover:bg-amber-500 active:scale-[0.99] text-stone-950 font-semibold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-amber-900/20 transition-all cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              Открыть сканер и начать
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartGame}
              disabled={uniqueWordCount < settings.gridSize}
              className="w-full min-h-[54px] rounded-2xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 active:scale-[0.99] text-stone-950 font-semibold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-amber-900/20 transition-all cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Начать партию
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
