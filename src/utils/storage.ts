import { WordPack } from '../data/wordPacks';
import { GameSession, GameSettings } from '../types/game';

const KEYS = {
  SETTINGS: 'cn_mobile_settings_v1',
  SESSION: 'cn_mobile_session_v1',
  HISTORY: 'cn_mobile_history_v1',
  CUSTOM_PACKS: 'cn_mobile_custom_packs_v1',
  COMPLETED_MISSIONS: 'cn_mobile_completed_missions_v1',
};

export const DEFAULT_SETTINGS: GameSettings = {
  selectedPackIds: ['gaga_base_ru'],
  variant: 'classic',
  keyMode: 'auto',
  gridSize: 25,
  duetTokens: 9,
  duetMistakes: 9,
  duetMissionId: 'prague',
  timerEnabled: false,
  timerSeconds: 90,
  soundEnabled: true,
  hapticsEnabled: true,
  cardDisplayMode: 'single',
  bilingualMirrorTop: false,
  colorblindSymbols: true,
  twoPlayerCoop: false,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings) {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSession(): GameSession | null {
  try {
    const raw = localStorage.getItem(KEYS.SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as GameSession;
  } catch {
    return null;
  }
}

export function saveSession(session: GameSession | null) {
  try {
    if (!session) localStorage.removeItem(KEYS.SESSION);
    else localStorage.setItem(KEYS.SESSION, JSON.stringify(session));
  } catch {
    // Ignore
  }
}

export function loadCustomPacks(): WordPack[] {
  try {
    const raw = localStorage.getItem(KEYS.CUSTOM_PACKS);
    if (!raw) return [];
    return JSON.parse(raw) as WordPack[];
  } catch {
    return [];
  }
}

export function saveCustomPacks(packs: WordPack[]) {
  try {
    localStorage.setItem(KEYS.CUSTOM_PACKS, JSON.stringify(packs));
  } catch {
    // Ignore
  }
}

export function loadCompletedMissions(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.COMPLETED_MISSIONS);
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export function saveCompletedMissions(ids: string[]) {
  try {
    localStorage.setItem(KEYS.COMPLETED_MISSIONS, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}
