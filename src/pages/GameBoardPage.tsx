import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  Camera,
  Check,
  Eye,
  Hourglass,
  KeyRound,
  MessageSquarePlus,
  RotateCcw,
  Settings,
  ShieldAlert,
  Trophy,
  Undo2,
  X,
} from 'lucide-react';
import { getBilingualPair } from '../data/bilingualMap';
import {
  BaseRole,
  CardDisplayMode,
  ClassicGameState,
  DuetGameState,
  GameSession,
  GameSettings,
} from '../types/game';
import {
  AssassinMark,
  BlueSpyPortrait,
  DuetAgentPortrait,
  RedSpyPortrait,
} from '../components/SpyArtwork';
import { SandTimerModal } from '../components/SandTimerModal';
import { SpymasterSheet } from '../components/SpymasterSheet';
import {
  calculateDuetScore,
  endDuetTurn,
  getClassicCounts,
  getDuetCounts,
  revealClassicCard,
  revealDuetCard,
} from '../utils/gameEngine';
import { hapticFx, soundFx } from '../utils/sound';

interface GameBoardPageProps {
  session: GameSession;
  settings: GameSettings;
  canUndo: boolean;
  onUpdateSession: (next: GameSession, pushHistory?: boolean) => void;
  onUndo: () => void;
  onNewGame: () => void;
  onGoHome: () => void;
  onOpenScanner: () => void;
  onOpenSettings: () => void;
  onMissionWon?: (missionId: string) => void;
}

const TWO_PLAYER_RANKS: Record<number, string> = {
  8: 'В это невозможно поверить!',
  7: 'Миссия невыполнима.',
  6: 'Ого!',
  5: 'Вами заинтересовались в МИ-6.',
  4: 'Доступ к секретной информации.',
  3: 'Ваши часы сверены.',
  2: 'Хорошо. Но вы можете лучше.',
  1: 'Что ж, победа есть победа, верно?',
  0: 'Победа в последнем раунде!',
};

function getSingleWordFontClass(word: string, gridSize: 25 | 16): string {
  const len = word.length;
  if (gridSize === 16) {
    if (len > 14) return 'text-[10.5px] sm:text-xs md:text-sm';
    if (len > 10) return 'text-xs sm:text-sm md:text-base';
    return 'text-sm sm:text-base md:text-lg';
  }
  if (len > 15) return 'text-[8.5px] sm:text-[10.5px] md:text-xs';
  if (len > 11) return 'text-[9.5px] sm:text-xs md:text-sm';
  if (len > 8) return 'text-[10.5px] sm:text-xs md:text-sm';
  return 'text-[12px] sm:text-sm md:text-[15px]';
}

function getDualWordFontClass(word: string, gridSize: 25 | 16): string {
  const len = word.length;
  if (gridSize === 16) {
    if (len > 13) return 'text-[8.5px] sm:text-[10.5px] md:text-xs';
    if (len > 9) return 'text-[9.5px] sm:text-xs md:text-sm';
    return 'text-[11px] sm:text-sm md:text-base';
  }
  if (len > 14) return 'text-[7px] sm:text-[9px] md:text-[10.5px]';
  if (len > 10) return 'text-[8px] sm:text-[10px] md:text-xs';
  if (len > 7) return 'text-[9px] sm:text-[11px] md:text-xs';
  return 'text-[10px] sm:text-xs md:text-[13px]';
}

function renderCardWords(params: {
  word: string;
  secondaryWord?: string | null;
  displayMode: CardDisplayMode;
  bilingualMirrorTop: boolean;
  gridSize: 25 | 16;
  isLightSurface: boolean;
}) {
  const {
    word,
    secondaryWord,
    displayMode,
    bilingualMirrorTop,
    gridSize,
    isLightSurface,
  } = params;

  const dividerClass = isLightSurface
    ? 'bg-stone-600/25'
    : 'bg-white/25';

  if (displayMode === 'mirrored') {
    const cls = getDualWordFontClass(word, gridSize);
    return (
      <div className="w-full flex flex-col items-center justify-center gap-0.5 sm:gap-1 leading-none">
        <span
          className={`font-display font-bold uppercase tracking-wide leading-[1.05] break-words w-full rotate-180 opacity-90 ${cls}`}
        >
          {word}
        </span>
        <span className={`w-3/4 h-px ${dividerClass}`} aria-hidden="true" />
        <span
          className={`font-display font-bold uppercase tracking-wide leading-[1.05] break-words w-full ${cls}`}
        >
          {word}
        </span>
      </div>
    );
  }

  if (displayMode === 'bilingual') {
    const resolvedSecondary =
      secondaryWord !== undefined
        ? secondaryWord
        : getBilingualPair(word).secondary;

    if (resolvedSecondary) {
      const topCls = getDualWordFontClass(resolvedSecondary, gridSize);
      const bottomCls = getDualWordFontClass(word, gridSize);
      return (
        <div className="w-full flex flex-col items-center justify-center gap-0.5 sm:gap-1 leading-none">
          <span
            className={`font-display font-semibold uppercase tracking-wide leading-[1.05] break-words w-full opacity-80 ${
              bilingualMirrorTop ? 'rotate-180' : ''
            } ${topCls}`}
          >
            {resolvedSecondary}
          </span>
          <span className={`w-3/4 h-px ${dividerClass}`} aria-hidden="true" />
          <span
            className={`font-display font-bold uppercase tracking-wide leading-[1.05] break-words w-full ${bottomCls}`}
          >
            {word}
          </span>
        </div>
      );
    }
  }

  return (
    <span
      className={`font-display font-bold uppercase tracking-wide leading-tight break-words w-full ${getSingleWordFontClass(
        word,
        gridSize
      )}`}
    >
      {word}
    </span>
  );
}

export const GameBoardPage: React.FC<GameBoardPageProps> = ({
  session,
  settings,
  canUndo,
  onUpdateSession,
  onUndo,
  onNewGame,
  onGoHome,
  onOpenScanner,
  onOpenSettings,
  onMissionWon,
}) => {
  const [selectedCardIdx, setSelectedCardIdx] = useState<number | null>(null);
  const [showSpymaster, setShowSpymaster] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [showClueModal, setShowClueModal] = useState(false);
  const [showAllAtEnd, setShowAllAtEnd] = useState(false);
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState<number | 'unlimited'>(2);

  const isClassic = session.variant === 'classic';
  const n = Math.round(Math.sqrt(session.gridSize));
  const isManual = session.keyMode === 'manual';
  const isDualText = settings.cardDisplayMode !== 'single';

  const classicCounts = isClassic ? getClassicCounts(session) : null;
  const duetCounts = !isClassic ? getDuetCounts(session) : null;

  const isGameOver = isClassic
    ? session.winner !== null
    : session.status !== 'playing';

  const tileAspectClass = isDualText
    ? 'aspect-[1.05/1] sm:aspect-[1.35/1]'
    : 'aspect-[1.25/1] sm:aspect-[1.58/1]';

  const handleCardTap = (idx: number) => {
    if (isGameOver) return;

    if (isClassic) {
      const card = session.cards[idx];
      if (isManual) {
        hapticFx.tap(settings.hapticsEnabled);
        setSelectedCardIdx(idx);
        return;
      }
      if (card.revealedRole !== null) return;

      if (selectedCardIdx !== idx) {
        setSelectedCardIdx(idx);
        soundFx.flip(settings.soundEnabled, settings.hapticsEnabled);
        return;
      }

      const { nextState, outcome } = revealClassicCard(session, idx);
      setSelectedCardIdx(null);
      if (outcome === 'assassin')
        soundFx.assassinHit(settings.soundEnabled, settings.hapticsEnabled);
      else if (nextState.winner)
        soundFx.victory(settings.soundEnabled, settings.hapticsEnabled);
      else if (outcome === 'own')
        soundFx.agentHit(settings.soundEnabled, settings.hapticsEnabled);
      else soundFx.neutralHit(settings.soundEnabled, settings.hapticsEnabled);

      onUpdateSession(nextState, true);
    } else {
      const card = session.cards[idx];
      if (card.revealedAs !== null && !isManual) return;

      if (isManual) {
        hapticFx.tap(settings.hapticsEnabled);
        setSelectedCardIdx(idx);
        return;
      }

      const activeRole = session.clueGiver === 'A' ? card.roleA : card.roleB;
      if (activeRole === null) {
        hapticFx.tap(settings.hapticsEnabled);
        setSelectedCardIdx(idx);
        return;
      }

      const guesser = session.clueGiver === 'A' ? 'B' : 'A';
      if (
        (guesser === 'A' && card.bystanderByA) ||
        (guesser === 'B' && card.bystanderByB)
      ) {
        return;
      }

      if (selectedCardIdx !== idx) {
        setSelectedCardIdx(idx);
        soundFx.flip(settings.soundEnabled, settings.hapticsEnabled);
        return;
      }

      const { nextState, outcome } = revealDuetCard(session, idx);
      setSelectedCardIdx(null);
      if (outcome === 'assassin')
        soundFx.assassinHit(settings.soundEnabled, settings.hapticsEnabled);
      else if (nextState.status === 'won') {
        soundFx.victory(settings.soundEnabled, settings.hapticsEnabled);
        if (nextState.missionId && onMissionWon) onMissionWon(nextState.missionId);
      } else if (outcome === 'agent')
        soundFx.agentHit(settings.soundEnabled, settings.hapticsEnabled);
      else soundFx.neutralHit(settings.soundEnabled, settings.hapticsEnabled);

      onUpdateSession(nextState, true);
    }
  };

  const handleManualClassicAssign = (role: BaseRole | 'CLEAR') => {
    if (!isClassic || selectedCardIdx === null) return;
    if (role === 'CLEAR') {
      const cards = session.cards.map((c, i) =>
        i === selectedCardIdx ? { ...c, revealedRole: null } : c
      );
      onUpdateSession({ ...session, cards }, true);
      hapticFx.tap(settings.hapticsEnabled);
      setSelectedCardIdx(null);
      return;
    }

    const { nextState, outcome } = revealClassicCard(
      session,
      selectedCardIdx,
      role
    );
    setSelectedCardIdx(null);
    if (outcome === 'assassin')
      soundFx.assassinHit(settings.soundEnabled, settings.hapticsEnabled);
    else if (nextState.winner)
      soundFx.victory(settings.soundEnabled, settings.hapticsEnabled);
    else if (outcome === 'own')
      soundFx.agentHit(settings.soundEnabled, settings.hapticsEnabled);
    else soundFx.neutralHit(settings.soundEnabled, settings.hapticsEnabled);
    onUpdateSession(nextState, true);
  };

  const handleManualDuetAssign = (
    outcomeChoice: 'G' | 'N_BY_A' | 'N_BY_B' | 'X' | 'CLEAR'
  ) => {
    if (isClassic || selectedCardIdx === null) return;
    if (outcomeChoice === 'CLEAR') {
      const cards = session.cards.map((c, i) =>
        i === selectedCardIdx
          ? {
              ...c,
              revealedAs: null,
              foundBy: null,
              bystanderByA: false,
              bystanderByB: false,
            }
          : c
      );
      onUpdateSession({ ...session, cards }, true);
      hapticFx.tap(settings.hapticsEnabled);
      setSelectedCardIdx(null);
      return;
    }

    const { nextState, outcome } = revealDuetCard(
      session,
      selectedCardIdx,
      outcomeChoice
    );
    setSelectedCardIdx(null);
    if (outcome === 'assassin')
      soundFx.assassinHit(settings.soundEnabled, settings.hapticsEnabled);
    else if (nextState.status === 'won') {
      soundFx.victory(settings.soundEnabled, settings.hapticsEnabled);
      if (nextState.missionId && onMissionWon) onMissionWon(nextState.missionId);
    } else if (outcome === 'agent')
      soundFx.agentHit(settings.soundEnabled, settings.hapticsEnabled);
    else soundFx.neutralHit(settings.soundEnabled, settings.hapticsEnabled);
    onUpdateSession(nextState, true);
  };

  const handleEndTurn = () => {
    setSelectedCardIdx(null);
    if (isClassic) {
      const nextTurn = session.currentTurn === 'red' ? 'blue' : 'red';
      onUpdateSession(
        { ...session, currentTurn: nextTurn, activeClue: null },
        true
      );
      soundFx.flip(settings.soundEnabled, settings.hapticsEnabled);
    } else {
      const next = endDuetTurn(session);
      onUpdateSession(next, true);
      soundFx.flip(settings.soundEnabled, settings.hapticsEnabled);
    }
  };

  const handleSubmitClue = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = clueWord.trim().toUpperCase();
    if (!cleaned) return;

    if (isClassic) {
      const entry = {
        word: cleaned,
        count: clueCount,
        by: session.currentTurn,
        guessesMade: 0,
      };
      onUpdateSession(
        {
          ...session,
          activeClue: entry,
          clueHistory: [entry, ...session.clueHistory],
        },
        false
      );
    } else {
      const entry = {
        word: cleaned,
        count: clueCount,
        by: session.clueGiver,
        guessesMade: 0,
      };
      onUpdateSession(
        {
          ...session,
          activeClue: entry,
          clueHistory: [entry, ...session.clueHistory],
        },
        false
      );
    }
    hapticFx.tap(settings.hapticsEnabled);
    setClueWord('');
    setShowClueModal(false);
  };

  const handleToggleFirstTeamManual = () => {
    if (!isClassic || !isManual) return;
    const nextFirst = session.firstTurn === 'red' ? 'blue' : 'red';
    onUpdateSession(
      { ...session, firstTurn: nextFirst, currentTurn: nextFirst },
      true
    );
    hapticFx.tap(settings.hapticsEnabled);
  };

  const renderClassicSidePanel = (
    team: 'red' | 'blue',
    state: ClassicGameState
  ) => {
    const isRed = team === 'red';
    const isActive = !state.winner && state.currentTurn === team;
    const remaining = isRed
      ? classicCounts!.remainingRed
      : classicCounts!.remainingBlue;
    const total = isRed ? classicCounts!.targetRed : classicCounts!.targetBlue;

    return (
      <aside
        className={`hidden md:flex flex-col items-center justify-between w-32 lg:w-40 shrink-0 rounded-2xl p-2.5 border transition-all ${
          isRed
            ? isActive
              ? 'bg-gradient-to-b from-red-950/90 to-[#240B0B] border-red-500 shadow-[0_0_24px_rgba(220,38,38,0.28)]'
              : 'bg-gradient-to-b from-red-950/45 to-[#1A0D0D] border-red-950/80 opacity-80'
            : isActive
            ? 'bg-gradient-to-b from-sky-950/90 to-[#091C2B] border-sky-400 shadow-[0_0_24px_rgba(14,165,233,0.28)]'
            : 'bg-gradient-to-b from-sky-950/45 to-[#0B1620] border-sky-950/80 opacity-80'
        }`}
      >
        <div className="w-full space-y-1.5 text-center">
          {isRed ? (
            <RedSpyPortrait className="w-full h-20 lg:h-24" />
          ) : (
            <BlueSpyPortrait className="w-full h-20 lg:h-24" />
          )}
          <div
            className={`font-display text-sm font-bold tracking-wider uppercase ${
              isRed ? 'text-red-200' : 'text-sky-200'
            }`}
          >
            {isRed ? 'Красные' : 'Синие'}
          </div>
        </div>

        <div className="text-center my-1">
          <div className="font-display text-5xl font-bold tabular-nums text-white leading-none">
            {remaining}
          </div>
          <div className="text-[11px] text-stone-400 mt-1 tabular-nums">
            из {total}
          </div>
        </div>

        <div className="w-full text-center">
          {isActive ? (
            <div
              className={`py-1 px-2 rounded-lg text-[11px] font-semibold ${
                isRed ? 'bg-red-600/35 text-red-100' : 'bg-sky-600/35 text-sky-100'
              }`}
            >
              Ход команды
            </div>
          ) : (
            <div className="py-1 text-[11px] text-stone-500">
              {state.winner === team ? 'Победа' : 'Ожидание'}
            </div>
          )}
        </div>
      </aside>
    );
  };

  const renderDuetSidePanels = (state: DuetGameState) => {
    const counts = duetCounts!;
    return {
      left: (
        <aside className="hidden md:flex flex-col items-center justify-between w-32 lg:w-40 shrink-0 rounded-2xl p-2.5 border bg-gradient-to-b from-emerald-950/80 to-[#0B1A11] border-emerald-800/70">
          <div className="w-full space-y-1.5 text-center">
            <DuetAgentPortrait className="w-full h-20 lg:h-24" />
            <div className="font-display text-sm font-bold tracking-wider text-emerald-200 uppercase">
              Агенты
            </div>
          </div>

          <div className="text-center my-1">
            <div className="font-display text-5xl font-bold tabular-nums text-white leading-none">
              {counts.remainingAgents}
            </div>
            <div className="text-[11px] text-emerald-300/70 mt-1 tabular-nums">
              {counts.foundAgents} из {counts.targetAgents}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateSession(
                { ...state, clueGiver: state.clueGiver === 'A' ? 'B' : 'A' },
                false
              )
            }
            className="w-full py-1.5 px-2 rounded-lg bg-emerald-700/40 hover:bg-emerald-700/60 border border-emerald-500/50 text-emerald-100 text-xs font-semibold transition-colors cursor-pointer"
          >
            Игрок {state.clueGiver === 'A' ? '1 → 2' : '2 → 1'}
          </button>
        </aside>
      ),
      right: (
        <aside
          className={`hidden md:flex flex-col items-center justify-between w-32 lg:w-40 shrink-0 rounded-2xl p-2.5 border ${
            state.suddenDeath
              ? 'bg-gradient-to-b from-amber-950/90 to-[#1F1209] border-amber-500'
              : 'bg-gradient-to-b from-stone-900/90 to-[#151210] border-stone-800'
          }`}
        >
          <div className="w-full text-center space-y-0.5">
            <div className="font-display text-sm font-bold tracking-wider text-stone-200 uppercase">
              {state.suddenDeath ? 'Шанс' : 'Время'}
            </div>
            <div className="text-[11px] text-stone-400 truncate">
              {state.missionName}
            </div>
          </div>

          <div className="text-center my-1">
            <div
              className={`font-display text-5xl font-bold tabular-nums leading-none ${
                state.suddenDeath
                  ? 'text-amber-400'
                  : counts.tokensLeft <= 2
                  ? 'text-red-400'
                  : 'text-stone-100'
              }`}
            >
              {counts.tokensLeft}
            </div>
            <div className="text-[11px] text-stone-400 mt-1 tabular-nums">
              {state.suddenDeath
                ? 'Без ошибок'
                : `ош: ${state.bystanderTokensLeft} · ✓: ${state.checkmarkTokensLeft}`}
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-1 w-full">
            {Array.from({ length: state.bystanderTokensLeft }).map((_, i) => (
              <span
                key={`b-${i}`}
                title="Жетон времени (допустимая ошибка)"
                className="w-3.5 h-3.5 rounded-full bg-[#D5C3A1] border border-amber-800"
              />
            ))}
            {Array.from({ length: state.checkmarkTokensLeft }).map((_, i) => (
              <span
                key={`c-${i}`}
                title="Жетон с галочкой (ошибка стоит 2 жетона)"
                className="w-3.5 h-3.5 rounded-full bg-emerald-600 border border-emerald-300 flex items-center justify-center text-[8px] text-white font-bold"
              >
                ✓
              </span>
            ))}
          </div>
        </aside>
      ),
    };
  };

  const duetPanels = !isClassic ? renderDuetSidePanels(session) : null;

  return (
    <div className="min-h-dvh tabletop-surface flex flex-col justify-between select-none">
      {/* Slim Game Top Bar */}
      <header className="px-2 sm:px-4 pt-1.5 pb-1 flex items-center justify-between gap-1.5 max-w-[1440px] w-full mx-auto">
        {/* Left: Back to Start */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label="На главный экран"
          title="На главный экран"
          className="min-w-[40px] min-h-[40px] rounded-xl bg-[#1E1A17] hover:bg-stone-800 border border-stone-800 text-stone-300 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        {/* Center: Compact Live Status */}
        {isClassic ? (
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <div
              className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs sm:text-sm font-display font-bold tabular-nums transition-colors ${
                session.currentTurn === 'red' && !session.winner
                  ? 'bg-red-700/40 border-red-500 text-white'
                  : 'bg-red-950/40 border-red-900/60 text-red-200/80'
              }`}
            >
              <span>◆</span>
              <span>{classicCounts!.remainingRed}</span>
            </div>

            <div className="text-center min-w-0">
              {session.activeClue ? (
                <div className="text-xs sm:text-sm font-semibold text-amber-300 truncate">
                  {session.activeClue.word}:{' '}
                  {session.activeClue.count === 'unlimited'
                    ? '∞'
                    : session.activeClue.count}
                </div>
              ) : (
                <div className="text-[11px] sm:text-xs font-medium text-stone-300 truncate">
                  {session.winner
                    ? `Победа: ${session.winner === 'red' ? 'Красные' : 'Синие'}`
                    : `Ход: ${session.currentTurn === 'red' ? 'Красные' : 'Синие'}`}
                </div>
              )}
              {isManual && (
                <button
                  type="button"
                  onClick={handleToggleFirstTeamManual}
                  className="text-[10px] text-amber-400/90 underline cursor-pointer"
                >
                  Ручной ({session.firstTurn === 'red' ? '9 кр' : '9 син'})
                </button>
              )}
            </div>

            <div
              className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs sm:text-sm font-display font-bold tabular-nums transition-colors ${
                session.currentTurn === 'blue' && !session.winner
                  ? 'bg-sky-700/40 border-sky-400 text-white'
                  : 'bg-sky-950/40 border-sky-900/60 text-sky-200/80'
              }`}
            >
              <span>●</span>
              <span>{classicCounts!.remainingBlue}</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-950/60 border border-emerald-700/70 text-emerald-200 text-xs font-display font-bold tabular-nums">
              <span>★</span>
              <span>
                {duetCounts!.foundAgents}/{duetCounts!.targetAgents}
              </span>
            </div>
            <div className="text-center min-w-0">
              {session.activeClue ? (
                <div className="text-xs sm:text-sm font-semibold text-amber-300 truncate">
                  И{session.activeClue.by === 'A' ? '1' : '2'}:{' '}
                  {session.activeClue.word}:{' '}
                  {session.activeClue.count === 'unlimited'
                    ? '∞'
                    : session.activeClue.count}
                </div>
              ) : (
                <div className="text-[11px] sm:text-xs font-medium text-stone-200 truncate">
                  {session.suddenDeath
                    ? 'Последний шанс!'
                    : `Подсказывает И${session.clueGiver === 'A' ? '1' : '2'}`}
                </div>
              )}
            </div>
            <div
              className={`px-2 py-1 rounded-lg border text-xs font-mono font-bold tabular-nums ${
                session.suddenDeath
                  ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                  : 'bg-stone-900 border-stone-700 text-stone-200'
              }`}
            >
              {duetCounts!.tokensLeft}
            </div>
          </div>
        )}

        {/* Right: Undo, Timer, Settings Icon */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#1E1A17] hover:bg-stone-800 disabled:opacity-35 border border-stone-800 text-stone-300 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Отменить ход"
            title="Отменить последнее действие"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowTimer(true)}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#1E1A17] hover:bg-stone-800 border border-stone-800 text-stone-300 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Песочные часы"
            title="Песочные часы"
          >
            <Hourglass className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#1E1A17] hover:bg-stone-800 border border-stone-800 text-stone-300 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Настройки"
            title="Настройки звука, вибрации и вида карточек"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Duet Side Completion Alert Banner */}
      {!isClassic &&
        session.status === 'playing' &&
        (duetCounts!.sideADone || duetCounts!.sideBDone) && (
          <div className="mx-2 sm:mx-auto max-w-2xl px-3 py-1.5 rounded-xl bg-emerald-950/70 border border-emerald-600/70 text-emerald-100 text-xs text-center">
            Все 9 агентов на стороне{' '}
            {duetCounts!.sideADone ? 'Игрока 1' : 'Игрока 2'} найдены! Теперь
            подсказки даёт только напарник.
          </div>
        )}

      {/* Main Minimal-Gap Card Field */}
      <main className="flex-1 flex items-center justify-center px-1.5 sm:px-3 py-1 max-w-[1440px] w-full mx-auto">
        <div className="w-full flex items-stretch gap-2 lg:gap-3 justify-center">
          {isClassic ? renderClassicSidePanel('red', session) : duetPanels!.left}

          {/* Tight-Gap Word Grid */}
          <div className="flex-1 max-w-4xl">
            <div
              className="grid gap-1 sm:gap-1.5"
              style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
            >
              {isClassic
                ? session.cards.map((card, idx) => {
                    const effectiveRole =
                      card.revealedRole ?? (showAllAtEnd ? card.secretRole : null);
                    const isFocused = selectedCardIdx === idx && !isManual;
                    const isGhostReveal = card.revealedRole === null && showAllAtEnd;

                    let tileClass = 'word-tile-unrevealed text-[#1D1812]';
                    let isLightSurface = true;
                    let symbol = '';
                    if (effectiveRole === 'R') {
                      tileClass = 'word-tile-red text-white';
                      isLightSurface = false;
                      symbol = '◆';
                    } else if (effectiveRole === 'B') {
                      tileClass = 'word-tile-blue text-white';
                      isLightSurface = false;
                      symbol = '●';
                    } else if (effectiveRole === 'N') {
                      tileClass = 'word-tile-neutral text-[#2A2218]';
                      isLightSurface = true;
                      symbol = '—';
                    } else if (effectiveRole === 'X') {
                      tileClass = 'word-tile-assassin text-white';
                      isLightSurface = false;
                      symbol = '✕';
                    }

                    return (
                      <button
                        key={card.index}
                        type="button"
                        onClick={() => handleCardTap(idx)}
                        className={`relative ${tileAspectClass} rounded-lg sm:rounded-xl px-1 sm:px-1.5 py-0.5 flex flex-col items-center justify-center text-center transition-all duration-150 cursor-pointer ${tileClass} ${
                          isFocused
                            ? 'ring-2 ring-amber-400 scale-[1.03] z-10'
                            : 'hover:brightness-[1.03]'
                        } ${isGhostReveal ? 'opacity-65' : ''}`}
                      >
                        {settings.colorblindSymbols && effectiveRole && (
                          <span className="absolute top-0.5 right-1 text-[8px] sm:text-[11px] font-bold opacity-85 leading-none">
                            {symbol}
                          </span>
                        )}

                        {renderCardWords({
                          word: card.word,
                          secondaryWord: card.secondaryWord,
                          displayMode: settings.cardDisplayMode,
                          bilingualMirrorTop: settings.bilingualMirrorTop,
                          gridSize: session.gridSize,
                          isLightSurface,
                        })}

                        {isFocused && (
                          <span className="absolute bottom-0.5 inset-x-1 text-[8px] sm:text-[9px] font-sans font-semibold text-amber-950 bg-amber-300/95 px-1 py-0.2 rounded shadow-sm leading-tight">
                            Открыть?
                          </span>
                        )}
                      </button>
                    );
                  })
                : session.cards.map((card, idx) => {
                    const isFocused = selectedCardIdx === idx && !isManual;
                    const bothNeutral = card.bystanderByA && card.bystanderByB;

                    let tileClass = 'word-tile-unrevealed text-[#1D1812]';
                    let isLightSurface = true;
                    let symbol = '';

                    if (card.revealedAs === 'G') {
                      tileClass = 'word-tile-green text-white';
                      isLightSurface = false;
                      symbol = '★';
                    } else if (card.revealedAs === 'X') {
                      tileClass = 'word-tile-assassin text-white';
                      isLightSurface = false;
                      symbol = '✕';
                    } else if (bothNeutral) {
                      tileClass = 'word-tile-neutral text-[#2A2218] opacity-70';
                      isLightSurface = true;
                      symbol = '—';
                    } else if (showAllAtEnd) {
                      if (card.roleA === 'G' || card.roleB === 'G') {
                        tileClass = 'word-tile-green text-white opacity-60';
                        isLightSurface = false;
                        symbol = '★';
                      } else if (card.roleA === 'X' || card.roleB === 'X') {
                        tileClass = 'word-tile-assassin text-white opacity-70';
                        isLightSurface = false;
                        symbol = '✕';
                      }
                    }

                    return (
                      <button
                        key={card.index}
                        type="button"
                        onClick={() => handleCardTap(idx)}
                        className={`relative ${tileAspectClass} rounded-lg sm:rounded-xl px-1 sm:px-1.5 py-0.5 flex flex-col items-center justify-center text-center transition-all duration-150 cursor-pointer ${tileClass} ${
                          isFocused
                            ? 'ring-2 ring-amber-400 scale-[1.03] z-10'
                            : 'hover:brightness-[1.03]'
                        }`}
                      >
                        {settings.colorblindSymbols && symbol && (
                          <span className="absolute top-0.5 right-1 text-[8px] sm:text-[11px] font-bold opacity-85 leading-none">
                            {symbol}
                          </span>
                        )}

                        {renderCardWords({
                          word: card.word,
                          secondaryWord: card.secondaryWord,
                          displayMode: settings.cardDisplayMode,
                          bilingualMirrorTop: settings.bilingualMirrorTop,
                          gridSize: session.gridSize,
                          isLightSurface,
                        })}

                        {(card.bystanderByA || card.bystanderByB) && (
                          <div className="absolute bottom-0.5 inset-x-0.5 flex items-center justify-center gap-0.5 pointer-events-none">
                            {card.bystanderByA && (
                              <span
                                title="Игрок 1 попал в мирного"
                                className="px-1 rounded bg-stone-900/85 text-[#EFE2C6] text-[7.5px] sm:text-[8.5px] font-mono font-bold leading-tight"
                              >
                                ↓И1
                              </span>
                            )}
                            {card.bystanderByB && (
                              <span
                                title="Игрок 2 попал в мирного"
                                className="px-1 rounded bg-stone-900/85 text-[#EFE2C6] text-[7.5px] sm:text-[8.5px] font-mono font-bold leading-tight"
                              >
                                ↑И2
                              </span>
                            )}
                          </div>
                        )}

                        {isFocused && (
                          <span className="absolute bottom-0.5 inset-x-1 text-[8px] sm:text-[9px] font-sans font-semibold text-amber-950 bg-amber-300/95 px-1 py-0.2 rounded shadow-sm leading-tight">
                            Открыть?
                          </span>
                        )}
                      </button>
                    );
                  })}
            </div>
          </div>

          {isClassic ? renderClassicSidePanel('blue', session) : duetPanels!.right}
        </div>
      </main>

      {/* Victory / Defeat Inline Banner */}
      {isGameOver && (
        <div className="px-2 sm:px-4 pb-1.5 max-w-4xl w-full mx-auto">
          <div className="rounded-2xl bg-[#1E1A16] border border-amber-500/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                {isClassic ? (
                  session.winReason === 'assassin' ? (
                    <ShieldAlert className="w-5 h-5 text-red-400" />
                  ) : (
                    <Trophy className="w-5 h-5" />
                  )
                ) : session.status === 'won' ? (
                  <Trophy className="w-5 h-5 text-emerald-400" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-red-400" />
                )}
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-stone-100">
                  {isClassic
                    ? `Победили ${session.winner === 'red' ? 'Красные' : 'Синие'}!`
                    : session.status === 'won'
                    ? 'Миссия выполнена! Все 15 агентов найдены!'
                    : session.status === 'lost_assassin'
                    ? 'Поражение — вы наткнулись на убийцу'
                    : 'Время вышло — агенты не успели выйти на связь'}
                </h2>
                <p className="text-xs text-stone-400 mt-0.5">
                  {isClassic
                    ? session.winReason === 'assassin'
                      ? 'Команда соперников открыла чёрную карточку убийцы.'
                      : session.twoPlayerCoop
                      ? `Ранг 2 игроков: ${
                          TWO_PLAYER_RANKS[
                            Math.min(
                              8,
                              session.winner === 'red'
                                ? classicCounts!.remainingBlue
                                : classicCounts!.remainingRed
                            )
                          ]
                        }`
                      : 'Все агенты команды раскрыты.'
                    : session.status === 'won'
                    ? `Очки миссии: ${calculateDuetScore(session)} (осталось ходов: ${duetCounts!.tokensLeft}, галочек: ${session.earnedCheckmarks})`
                    : 'Перемешайте слова и попробуйте снова.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isManual && (
                <button
                  type="button"
                  onClick={() => setShowAllAtEnd((v) => !v)}
                  className="min-h-[40px] px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  {showAllAtEnd ? 'Скрыть поле' : 'Показать ключ'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowAllAtEnd(false);
                  onNewGame();
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Новая партия
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slim Inline Game Action Controls (not a global nav bar) */}
      <div className="px-2 sm:px-4 pt-1 pb-safe">
        <div className="max-w-4xl mx-auto pb-1.5 flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setShowSpymaster(true)}
            className="flex-1 min-h-[42px] px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            Ключ / QR
          </button>

          {!isGameOver && (
            <button
              type="button"
              onClick={() => setShowClueModal(true)}
              className="min-h-[42px] px-3 rounded-xl bg-stone-800/90 hover:bg-stone-700 text-stone-100 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              title="Записать подсказку"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span className="hidden sm:inline">Подсказка</span>
            </button>
          )}

          {!isGameOver && (
            <button
              type="button"
              onClick={handleEndTurn}
              disabled={!isClassic && session.suddenDeath}
              className="flex-1 min-h-[42px] px-3 rounded-xl bg-stone-800/90 hover:bg-stone-700 disabled:opacity-40 text-stone-100 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowRightLeft className="w-4 h-4" />
              {isClassic ? 'Передать ход' : 'Завершить ход'}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenScanner}
            className="min-w-[42px] min-h-[42px] px-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            title="Сканировать реальную карточку ключа"
            aria-label="Сканировать ключ"
          >
            <Camera className="w-4 h-4" />
            <span className="hidden md:inline">Сканер</span>
          </button>
        </div>
      </div>

      {/* MANUAL HYBRID COLOR PICKER OVERLAY */}
      {selectedCardIdx !== null &&
        (isManual || (!isClassic && session.cards[selectedCardIdx].roleA === null)) && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setSelectedCardIdx(null)}
          >
            <div
              className="w-full max-w-sm bg-[#1B1815] border border-stone-800 rounded-t-3xl sm:rounded-3xl p-5 pb-safe space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-stone-400">
                    Закрыть слово карточкой
                  </div>
                  <h3 className="font-display text-2xl font-bold tracking-wide text-stone-50">
                    {session.cards[selectedCardIdx].word}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCardIdx(null)}
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-stone-800 text-stone-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isClassic ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleManualClassicAssign('R')}
                    className="min-h-[54px] rounded-xl word-tile-red text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>◆</span> Красный
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualClassicAssign('B')}
                    className="min-h-[54px] rounded-xl word-tile-blue text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>●</span> Синий
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualClassicAssign('N')}
                    className="min-h-[54px] rounded-xl word-tile-neutral text-[#1D1812] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Мирный
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualClassicAssign('X')}
                    className="min-h-[54px] rounded-xl word-tile-assassin text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <AssassinMark className="w-4 h-4" /> Убийца
                  </button>
                  {session.cards[selectedCardIdx].revealedRole !== null && (
                    <button
                      type="button"
                      onClick={() => handleManualClassicAssign('CLEAR')}
                      className="col-span-2 min-h-[44px] rounded-xl bg-stone-900 border border-stone-700 text-stone-300 text-xs font-medium cursor-pointer"
                    >
                      Снять карточку (вернуть слово)
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleManualDuetAssign('G')}
                    className="col-span-2 min-h-[54px] rounded-xl word-tile-green text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>★</span> Зелёный агент
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualDuetAssign('N_BY_A')}
                    className="min-h-[50px] rounded-xl word-tile-neutral text-[#1D1812] font-semibold text-xs flex items-center justify-center cursor-pointer"
                  >
                    Мирный (Игрок 1)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualDuetAssign('N_BY_B')}
                    className="min-h-[50px] rounded-xl word-tile-neutral text-[#1D1812] font-semibold text-xs flex items-center justify-center cursor-pointer"
                  >
                    Мирный (Игрок 2)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualDuetAssign('X')}
                    className="col-span-2 min-h-[50px] rounded-xl word-tile-assassin text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <AssassinMark className="w-4 h-4" /> Убийца
                  </button>
                  {(session.cards[selectedCardIdx].revealedAs !== null ||
                    session.cards[selectedCardIdx].bystanderByA ||
                    session.cards[selectedCardIdx].bystanderByB) && (
                    <button
                      type="button"
                      onClick={() => handleManualDuetAssign('CLEAR')}
                      className="col-span-2 min-h-[42px] rounded-xl bg-stone-900 border border-stone-700 text-stone-300 text-xs font-medium cursor-pointer"
                    >
                      Снять отметку
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

      {/* CLUE ENTRY MODAL */}
      {showClueModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowClueModal(false)}
        >
          <form
            onSubmit={handleSubmitClue}
            className="w-full max-w-sm bg-[#1B1815] border border-stone-800 rounded-t-3xl sm:rounded-3xl p-5 pb-safe space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-stone-100">
                Подсказка капитана
              </h3>
              <button
                type="button"
                onClick={() => setShowClueModal(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-stone-800 text-stone-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              value={clueWord}
              onChange={(e) => setClueWord(e.target.value)}
              placeholder="Одно слово-подсказка..."
              autoFocus
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-stone-900 border border-stone-700 text-sm text-stone-100 placeholder:text-stone-500"
            />

            <div className="space-y-1.5">
              <div className="text-xs text-stone-400">
                Количество слов (0 или ∞ — без лимита)
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 'unlimited'] as const).map(
                  (cnt) => (
                    <button
                      key={String(cnt)}
                      type="button"
                      onClick={() => setClueCount(cnt)}
                      className={`min-h-[40px] rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                        clueCount === cnt
                          ? 'bg-amber-600 text-stone-950'
                          : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
                      }`}
                    >
                      {cnt === 'unlimited' ? '∞' : cnt}
                    </button>
                  )
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={!clueWord.trim()}
              className="w-full min-h-[48px] rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Озвучить подсказку
            </button>
          </form>
        </div>
      )}

      {/* SPYMASTER KEY & SHARING MODAL */}
      {showSpymaster && (
        <SpymasterSheet
          session={session}
          showSymbols={settings.colorblindSymbols}
          onClose={() => setShowSpymaster(false)}
          onOpenScannerForGame={() => {
            setShowSpymaster(false);
            onOpenScanner();
          }}
        />
      )}

      {/* SAND TIMER MODAL */}
      {showTimer && (
        <SandTimerModal
          defaultSeconds={settings.timerSeconds}
          soundEnabled={settings.soundEnabled}
          onClose={() => setShowTimer(false)}
        />
      )}
    </div>
  );
};
