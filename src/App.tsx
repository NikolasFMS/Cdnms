/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Settings } from 'lucide-react';
import { SettingsModal } from './components/SettingsModal';
import { DUET_MISSIONS } from './data/missions';
import { WordPack } from './data/wordPacks';
import { GameBoardPage } from './pages/GameBoardPage';
import { HomePage } from './pages/HomePage';
import { MatchSetupPage } from './pages/MatchSetupPage';
import { RulesAndMissionsPage } from './pages/RulesAndMissionsPage';
import { ScannerPage } from './pages/ScannerPage';
import { SharedKeyPage } from './pages/SharedKeyPage';
import { WordPacksPage } from './pages/WordPacksPage';
import {
  AppPage,
  BaseRole,
  DuetCellRole,
  DuetMission,
  GameSession,
  GameSettings,
  GameVariant,
  SharedKeyPayload,
  TeamColor,
} from './types/game';
import {
  collectWordsFromPacks,
  createClassicGame,
  createDuetGame,
  parseSharedKeyHash,
} from './utils/gameEngine';
import { hapticFx } from './utils/sound';
import {
  loadCompletedMissions,
  loadCustomPacks,
  loadSession,
  loadSettings,
  saveCompletedMissions,
  saveCustomPacks,
  saveSession,
  saveSettings,
} from './utils/storage';

const HASH_TO_PAGE: Record<string, AppPage> = {
  '#home': 'home',
  '#setup': 'setup',
  '#play': 'play',
  '#packs': 'packs',
  '#scanner': 'scanner',
  '#rules': 'rules',
};

function resolveInitialRoute(hasSession: boolean): {
  page: AppPage;
  sharedKey: SharedKeyPayload | null;
} {
  const hash = window.location.hash || '';
  const shared = parseSharedKeyHash(hash);
  if (shared) {
    return { page: 'shared-key', sharedKey: shared };
  }
  const matched = HASH_TO_PAGE[hash];
  if (matched) {
    if (matched === 'play' && !hasSession) {
      return { page: 'home', sharedKey: null };
    }
    return { page: matched, sharedKey: null };
  }
  return { page: 'home', sharedKey: null };
}

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [customPacks, setCustomPacks] = useState<WordPack[]>(() => loadCustomPacks());
  const [completedMissions, setCompletedMissions] = useState<string[]>(() =>
    loadCompletedMissions()
  );
  const [session, setSession] = useState<GameSession | null>(() => loadSession());
  const [history, setHistory] = useState<GameSession[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  const initialRoute = resolveInitialRoute(session !== null);
  const [page, setPage] = useState<AppPage>(initialRoute.page);
  const [returnPage, setReturnPage] = useState<AppPage>('home');
  const [sharedKey, setSharedKey] = useState<SharedKeyPayload | null>(
    initialRoute.sharedKey
  );

  // Persist settings, session, custom packs, completed missions
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  useEffect(() => {
    saveCustomPacks(customPacks);
  }, [customPacks]);

  useEffect(() => {
    saveCompletedMissions(completedMissions);
  }, [completedMissions]);

  const navigate = useCallback(
    (target: AppPage, rememberCurrent = true) => {
      if (rememberCurrent && page !== target && page !== 'shared-key') {
        setReturnPage(page);
      }
      setPage(target);
      if (target !== 'shared-key') {
        setSharedKey(null);
        const nextHash = `#${target}`;
        if (window.location.hash !== nextHash) {
          window.history.replaceState(null, '', nextHash);
        }
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [page]
  );

  const handleHeaderBack = useCallback(() => {
    hapticFx.tap(settings.hapticsEnabled);
    if (page === 'setup') {
      navigate('home', false);
    } else if (page === 'packs') {
      navigate('setup', false);
    } else if (page === 'scanner' || page === 'rules') {
      if (returnPage === 'play' && session) {
        navigate('play', false);
      } else if (returnPage === 'setup') {
        navigate('setup', false);
      } else {
        navigate('home', false);
      }
    } else {
      navigate('home', false);
    }
  }, [page, returnPage, session, settings.hapticsEnabled, navigate]);

  // Listen to browser hashchange (e.g. pasted #key=... link)
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash || '';
      const shared = parseSharedKeyHash(hash);
      if (shared) {
        setSharedKey(shared);
        setPage('shared-key');
        return;
      }
      const mapped = HASH_TO_PAGE[hash];
      if (mapped) {
        if (mapped === 'play' && !session) {
          setPage('home');
        } else {
          setSharedKey(null);
          setPage(mapped);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [session]);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectVariant = useCallback(
    (variant: GameVariant) => {
      hapticFx.tap(settings.hapticsEnabled);
      setSettings((prev) => ({ ...prev, variant }));
      navigate('setup');
    },
    [settings.hapticsEnabled, navigate]
  );

  const handleDiscardSession = useCallback(() => {
    hapticFx.tap(settings.hapticsEnabled);
    setSession(null);
    setHistory([]);
  }, [settings.hapticsEnabled]);

  const handleStartGame = useCallback(
    (override?: Partial<GameSettings>) => {
      const cfg = override ? { ...settings, ...override } : settings;
      if (override) {
        setSettings(cfg);
      }

      if (cfg.keyMode === 'scanned' && !override) {
        navigate('scanner');
        return;
      }

      const words = collectWordsFromPacks(cfg.selectedPackIds, customPacks);
      const nextSession: GameSession =
        cfg.variant === 'classic'
          ? createClassicGame({
              words,
              keyMode: cfg.keyMode === 'scanned' ? 'auto' : cfg.keyMode,
              gridSize: cfg.gridSize,
              twoPlayerCoop: cfg.twoPlayerCoop,
            })
          : createDuetGame({
              words,
              keyMode: cfg.keyMode === 'scanned' ? 'auto' : cfg.keyMode,
              gridSize: cfg.gridSize,
              totalTokens: cfg.duetTokens,
              allowedMistakes: cfg.duetMistakes,
              missionId: cfg.duetMissionId,
              missionName:
                DUET_MISSIONS.find((m) => m.id === cfg.duetMissionId)?.name ??
                `Стандарт ${cfg.duetTokens}–${cfg.duetMistakes}`,
            });

      hapticFx.tap(cfg.hapticsEnabled);
      setHistory([]);
      setSession(nextSession);
      navigate('play');
    },
    [settings, customPacks, navigate]
  );

  const handleUpdateSession = useCallback(
    (next: GameSession, pushHistory = true) => {
      if (pushHistory && session) {
        setHistory((prev) => [...prev.slice(-29), session]);
      }
      setSession(next);
    },
    [session]
  );

  const handleUndo = useCallback(() => {
    hapticFx.tap(settings.hapticsEnabled);
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setSession(previous);
      return prev.slice(0, -1);
    });
  }, [settings.hapticsEnabled]);

  const handleApplyClassicKey = useCallback(
    (
      roles: BaseRole[],
      firstTurn: TeamColor,
      attachToCurrent: boolean,
      officialKeyId?: number | null
    ) => {
      if (
        attachToCurrent &&
        session &&
        session.variant === 'classic' &&
        session.cards.length === roles.length
      ) {
        const updated: GameSession = {
          ...session,
          keyMode: 'scanned',
          firstTurn,
          officialKeyId: officialKeyId ?? null,
          cards: session.cards.map((card, i) => ({
            ...card,
            secretRole: roles[i],
          })),
        };
        setHistory((prev) => [...prev.slice(-29), session]);
        setSession(updated);
        navigate('play');
        return;
      }

      const words = collectWordsFromPacks(settings.selectedPackIds, customPacks);
      const gridSize = roles.length === 16 ? 16 : 25;
      const fresh = createClassicGame({
        words,
        keyMode: 'scanned',
        gridSize,
        twoPlayerCoop: settings.twoPlayerCoop,
        scannedKey: {
          roles,
          firstTurn,
          officialKeyId: officialKeyId ?? null,
        },
      });
      setSettings((prev) => ({
        ...prev,
        variant: 'classic',
        gridSize,
      }));
      setHistory([]);
      setSession(fresh);
      navigate('play');
    },
    [session, settings, customPacks, navigate]
  );

  const handleApplyDuetKey = useCallback(
    (
      roleA: DuetCellRole[],
      roleB: Array<DuetCellRole | null>,
      attachToCurrent: boolean
    ) => {
      if (
        attachToCurrent &&
        session &&
        session.variant === 'duet' &&
        session.cards.length === roleA.length
      ) {
        const updated: GameSession = {
          ...session,
          keyMode: 'scanned',
          cards: session.cards.map((card, i) => ({
            ...card,
            roleA: roleA[i],
            roleB: roleB[i] ?? card.roleB,
          })),
        };
        setHistory((prev) => [...prev.slice(-29), session]);
        setSession(updated);
        navigate('play');
        return;
      }

      const words = collectWordsFromPacks(settings.selectedPackIds, customPacks);
      const gridSize = roleA.length === 16 ? 16 : 25;
      const fresh = createDuetGame({
        words,
        keyMode: 'scanned',
        gridSize,
        totalTokens: settings.duetTokens,
        allowedMistakes: settings.duetMistakes,
        missionId: settings.duetMissionId,
        missionName:
          DUET_MISSIONS.find((m) => m.id === settings.duetMissionId)?.name ??
          'Сканированный ключ',
        scannedDuet: { roleA, roleB },
      });
      setSettings((prev) => ({
        ...prev,
        variant: 'duet',
        gridSize,
      }));
      setHistory([]);
      setSession(fresh);
      navigate('play');
    },
    [session, settings, customPacks, navigate]
  );

  const handleAddCustomPack = useCallback((pack: WordPack) => {
    setCustomPacks((prev) => [pack, ...prev]);
    setSettings((prev) => ({
      ...prev,
      selectedPackIds: [...prev.selectedPackIds, pack.id],
    }));
  }, []);

  const handleDeleteCustomPack = useCallback((id: string) => {
    setCustomPacks((prev) => prev.filter((p) => p.id !== id));
    setSettings((prev) => {
      const remaining = prev.selectedPackIds.filter((pid) => pid !== id);
      return {
        ...prev,
        selectedPackIds: remaining.length > 0 ? remaining : ['gaga_base_ru'],
      };
    });
  }, []);

  const handleToggleMissionCompleted = useCallback((id: string) => {
    setCompletedMissions((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const handleMissionWon = useCallback((missionId: string) => {
    setCompletedMissions((prev) =>
      prev.includes(missionId) ? prev : [...prev, missionId]
    );
  }, []);

  const handleStartMission = useCallback(
    (mission: DuetMission) => {
      handleStartGame({
        variant: 'duet',
        duetTokens: mission.turns,
        duetMistakes: mission.mistakes,
        duetMissionId: mission.id,
        keyMode: settings.keyMode === 'scanned' ? 'auto' : settings.keyMode,
      });
    },
    [handleStartGame, settings.keyMode]
  );

  // Full-bleed Shared Key Viewer
  if (page === 'shared-key' && sharedKey) {
    return (
      <SharedKeyPage
        payload={sharedKey}
        onExit={() => navigate(session ? 'play' : 'home', false)}
      />
    );
  }

  // Full-bleed Game Board Screen (with integrated slim header & Settings icon)
  if (page === 'play' && session) {
    return (
      <>
        <GameBoardPage
          session={session}
          settings={settings}
          canUndo={history.length > 0}
          onUpdateSession={handleUpdateSession}
          onUndo={handleUndo}
          onNewGame={() =>
            handleStartGame({
              variant: session.variant,
              gridSize: session.gridSize,
              keyMode: session.keyMode === 'scanned' ? 'auto' : session.keyMode,
            })
          }
          onGoHome={() => navigate('home', false)}
          onOpenScanner={() => navigate('scanner')}
          onOpenSettings={() => setShowSettings(true)}
          onMissionWon={handleMissionWon}
        />

        {showSettings && (
          <SettingsModal
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onClose={() => setShowSettings(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-dvh tabletop-surface text-stone-100 flex flex-col">
      {/* Minimal Header: Game Title + Icon-only Settings Button (No Bottom Bar) */}
      <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 bg-[#141210]/92 backdrop-blur-md border-b border-stone-800/80">
        <div className="flex items-center gap-2 min-w-0">
          {page !== 'home' && (
            <button
              type="button"
              onClick={handleHeaderBack}
              aria-label="Назад"
              className="min-w-[40px] min-h-[40px] -ml-1.5 rounded-xl hover:bg-stone-800/80 text-stone-300 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('home', false)}
            className="font-display text-lg font-bold tracking-wider uppercase text-stone-100 whitespace-nowrap truncate cursor-pointer"
          >
            Кодовые имена
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticFx.tap(settings.hapticsEnabled);
            setShowSettings(true);
          }}
          aria-label="Настройки"
          title="Настройки"
          className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-stone-800/80 text-stone-300 hover:text-amber-400 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Active Page */}
      <main className="flex-1">
        {page === 'home' && (
          <HomePage
            activeSession={session}
            completedMissions={completedMissions}
            onSelectVariant={handleSelectVariant}
            onResumeGame={() => navigate('play')}
            onDiscardSession={handleDiscardSession}
            onNavigate={(p) => navigate(p)}
          />
        )}

        {page === 'setup' && (
          <MatchSetupPage
            settings={settings}
            customPacks={customPacks}
            completedMissions={completedMissions}
            onUpdateSettings={handleUpdateSettings}
            onStartGame={() => handleStartGame()}
            onNavigate={(p) => navigate(p)}
          />
        )}

        {page === 'packs' && (
          <WordPacksPage
            selectedPackIds={settings.selectedPackIds}
            customPacks={customPacks}
            onChangeSelected={(ids) =>
              handleUpdateSettings({ selectedPackIds: ids })
            }
            onAddCustomPack={handleAddCustomPack}
            onDeleteCustomPack={handleDeleteCustomPack}
            onDone={() => navigate('setup', false)}
          />
        )}

        {page === 'scanner' && (
          <ScannerPage
            defaultVariant={settings.variant}
            defaultGridSize={settings.gridSize}
            activeSession={session}
            onApplyClassicKey={handleApplyClassicKey}
            onApplyDuetKey={handleApplyDuetKey}
          />
        )}

        {page === 'rules' && (
          <RulesAndMissionsPage
            completedMissions={completedMissions}
            onToggleMissionCompleted={handleToggleMissionCompleted}
            onStartMission={handleStartMission}
          />
        )}
      </main>

      {/* Global Settings Modal (Sound, Haptics, Symbols, Card View) */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
