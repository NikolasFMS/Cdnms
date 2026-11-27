import { getBilingualPair } from '../data/bilingualMap';
import { OFFICIAL_BASE_KEYS } from '../data/officialKeys';
import { BUILTIN_WORD_PACKS, WordPack } from '../data/wordPacks';
import {
  BaseRole,
  ClassicCard,
  ClassicGameState,
  DuetCard,
  DuetCellRole,
  DuetGameState,
  DuetPlayer,
  GameSession,
  GridSize,
  KeyMode,
  SharedKeyPayload,
  TeamColor,
} from '../types/game';

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function rotateFlatGrid<T>(grid: T[], rotation: 0 | 90 | 180 | 270): T[] {
  const n = Math.round(Math.sqrt(grid.length));
  if (rotation === 0) return [...grid];
  const out = new Array<T>(grid.length);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let nr = r;
      let nc = c;
      if (rotation === 90) {
        nr = c;
        nc = n - 1 - r;
      } else if (rotation === 180) {
        nr = n - 1 - r;
        nc = n - 1 - c;
      } else if (rotation === 270) {
        nr = n - 1 - c;
        nc = r;
      }
      out[nr * n + nc] = grid[r * n + c];
    }
  }
  return out;
}

export function collectWordsFromPacks(
  selectedPackIds: string[],
  customPacks: WordPack[]
): string[] {
  const allPacks = [...BUILTIN_WORD_PACKS, ...customPacks];
  const chosen = allPacks.filter((p) => selectedPackIds.includes(p.id));
  const pool = chosen.length > 0 ? chosen : [BUILTIN_WORD_PACKS[0]];
  const unique = new Set<string>();
  for (const pack of pool) {
    for (const w of pack.words) {
      unique.add(w.trim().toUpperCase());
    }
  }
  return Array.from(unique);
}

/**
 * Generates a Classic Codenames key (5x5: 9/8/7/1 or 4x4: 6/5/4/1).
 * For 5x5, randomly picks from the 54 official keys with random 0/90/180/270 rotation
 * (216 authentic combinations) or generates a fresh shuffled key.
 */
export function generateClassicKey(
  gridSize: GridSize,
  specificOfficialId?: number | null,
  specificRotation?: 0 | 90 | 180 | 270
): {
  firstTurn: TeamColor;
  roles: BaseRole[];
  officialKeyId: number | null;
  rotation: 0 | 90 | 180 | 270;
} {
  if (gridSize === 25 && OFFICIAL_BASE_KEYS.length > 0) {
    const keyObj =
      specificOfficialId != null
        ? OFFICIAL_BASE_KEYS.find((k) => k.id === specificOfficialId) ??
          OFFICIAL_BASE_KEYS[Math.floor(Math.random() * OFFICIAL_BASE_KEYS.length)]
        : OFFICIAL_BASE_KEYS[Math.floor(Math.random() * OFFICIAL_BASE_KEYS.length)];

    const rotations: Array<0 | 90 | 180 | 270> = [0, 90, 180, 270];
    const rotation =
      specificRotation ?? rotations[Math.floor(Math.random() * rotations.length)];

    return {
      firstTurn: keyObj.firstTurn,
      roles: rotateFlatGrid(keyObj.grid, rotation),
      officialKeyId: keyObj.id,
      rotation,
    };
  }

  // 4x4 quick mode or fallback
  const firstTurn: TeamColor = Math.random() < 0.5 ? 'red' : 'blue';
  const firstCode: BaseRole = firstTurn === 'red' ? 'R' : 'B';
  const secondCode: BaseRole = firstTurn === 'red' ? 'B' : 'R';
  const roles: BaseRole[] =
    gridSize === 25
      ? [
          ...Array<BaseRole>(9).fill(firstCode),
          ...Array<BaseRole>(8).fill(secondCode),
          ...Array<BaseRole>(7).fill('N'),
          'X',
        ]
      : [
          ...Array<BaseRole>(6).fill(firstCode),
          ...Array<BaseRole>(5).fill(secondCode),
          ...Array<BaseRole>(4).fill('N'),
          'X',
        ];

  return {
    firstTurn,
    roles: shuffleArray(roles),
    officialKeyId: null,
    rotation: 0,
  };
}

/**
 * Exact Codenames Duet double-sided key distribution (from official rulebook p. 12 & codenames.py):
 * 5x5 (25):
 *   3 (G,G) | 5 (G,N) | 1 (G,X) | 5 (N,G) | 1 (X,G) | 1 (X,X) | 1 (X,N) | 1 (N,X) | 7 (N,N)
 *   => Side A: 9 Green, 3 Black, 13 Neutral
 *   => Side B: 9 Green, 3 Black, 13 Neutral
 *   => Total unique Green agents to find: 15
 * 4x4 (16):
 *   3 (G,G) | 3 (G,N) | 3 (N,G) | 1 (X,X) | 1 (X,N) | 1 (N,X) | 4 (N,N)
 *   => Side A: 6 Green, 2 Black, 8 Neutral; Total unique Green agents: 9
 */
export function generateDuetKey(gridSize: GridSize): Array<{ roleA: DuetCellRole; roleB: DuetCellRole }> {
  const pairs: Array<[DuetCellRole, DuetCellRole]> =
    gridSize === 25
      ? [
          ['G', 'G'], ['G', 'G'], ['G', 'G'],
          ['G', 'N'], ['G', 'N'], ['G', 'N'], ['G', 'N'], ['G', 'N'],
          ['G', 'X'],
          ['N', 'G'], ['N', 'G'], ['N', 'G'], ['N', 'G'], ['N', 'G'],
          ['X', 'G'],
          ['X', 'X'],
          ['X', 'N'],
          ['N', 'X'],
          ['N', 'N'], ['N', 'N'], ['N', 'N'], ['N', 'N'], ['N', 'N'], ['N', 'N'], ['N', 'N'],
        ]
      : [
          ['G', 'G'], ['G', 'G'], ['G', 'G'],
          ['G', 'N'], ['G', 'N'], ['G', 'N'],
          ['N', 'G'], ['N', 'G'], ['N', 'G'],
          ['X', 'X'],
          ['X', 'N'],
          ['N', 'X'],
          ['N', 'N'], ['N', 'N'], ['N', 'N'], ['N', 'N'],
        ];

  return shuffleArray(pairs).map(([roleA, roleB]) => ({ roleA, roleB }));
}

export function createClassicGame(params: {
  words: string[];
  keyMode: KeyMode;
  gridSize: GridSize;
  twoPlayerCoop?: boolean;
  scannedKey?: { roles: BaseRole[]; firstTurn: TeamColor; officialKeyId?: number | null };
}): ClassicGameState {
  const chosenWords = shuffleArray(params.words).slice(0, params.gridSize);

  let firstTurn: TeamColor = Math.random() < 0.5 ? 'red' : 'blue';
  let secretRoles: Array<BaseRole | null> = Array(params.gridSize).fill(null);
  let officialKeyId: number | null = null;
  let keyRotation: 0 | 90 | 180 | 270 = 0;

  if (params.scannedKey) {
    firstTurn = params.scannedKey.firstTurn;
    secretRoles = [...params.scannedKey.roles];
    officialKeyId = params.scannedKey.officialKeyId ?? null;
  } else if (params.keyMode === 'auto') {
    const generated = generateClassicKey(params.gridSize);
    firstTurn = generated.firstTurn;
    secretRoles = generated.roles;
    officialKeyId = generated.officialKeyId;
    keyRotation = generated.rotation;
  }

  const cards: ClassicCard[] = chosenWords.map((word, index) => ({
    index,
    word,
    secondaryWord: getBilingualPair(word).secondary,
    secretRole: secretRoles[index] ?? null,
    revealedRole: null,
  }));

  return {
    variant: 'classic',
    keyMode: params.scannedKey ? 'scanned' : params.keyMode,
    gridSize: params.gridSize,
    firstTurn,
    currentTurn: firstTurn,
    cards,
    officialKeyId,
    keyRotation,
    activeClue: null,
    clueHistory: [],
    winner: null,
    winReason: null,
    twoPlayerCoop: Boolean(params.twoPlayerCoop),
  };
}

export function createDuetGame(params: {
  words: string[];
  keyMode: KeyMode;
  gridSize: GridSize;
  totalTokens: number;
  allowedMistakes: number;
  missionId?: string | null;
  missionName?: string;
  scannedDuet?: { roleA: DuetCellRole[]; roleB: Array<DuetCellRole | null> };
}): DuetGameState {
  const chosenWords = shuffleArray(params.words).slice(0, params.gridSize);
  const clampedMistakes = Math.min(params.allowedMistakes, params.totalTokens);

  let pairs: Array<{ roleA: DuetCellRole | null; roleB: DuetCellRole | null }>;
  if (params.scannedDuet) {
    pairs = chosenWords.map((_, i) => ({
      roleA: params.scannedDuet!.roleA[i] ?? null,
      roleB: params.scannedDuet!.roleB[i] ?? null,
    }));
  } else if (params.keyMode === 'auto') {
    pairs = generateDuetKey(params.gridSize);
  } else {
    pairs = chosenWords.map(() => ({ roleA: null, roleB: null }));
  }

  const cards: DuetCard[] = chosenWords.map((word, index) => ({
    index,
    word,
    secondaryWord: getBilingualPair(word).secondary,
    roleA: pairs[index].roleA,
    roleB: pairs[index].roleB,
    revealedAs: null,
    foundBy: null,
    bystanderByA: false,
    bystanderByB: false,
  }));

  return {
    variant: 'duet',
    keyMode: params.scannedDuet ? 'scanned' : params.keyMode,
    gridSize: params.gridSize,
    clueGiver: 'A',
    cards,
    missionId: params.missionId ?? null,
    missionName: params.missionName ?? `Стандарт ${params.totalTokens}–${clampedMistakes}`,
    totalTokens: params.totalTokens,
    allowedMistakes: clampedMistakes,
    bystanderTokensLeft: clampedMistakes,
    checkmarkTokensLeft: Math.max(0, params.totalTokens - clampedMistakes),
    earnedCheckmarks: 0,
    suddenDeath: false,
    guessesThisTurn: 0,
    activeClue: null,
    clueHistory: [],
    status: 'playing',
    usedSuddenDeath: false,
    sideANotifiedDone: false,
    sideBNotifiedDone: false,
  };
}

export function getClassicCounts(state: ClassicGameState) {
  const targetRed = state.gridSize === 25 ? (state.firstTurn === 'red' ? 9 : 8) : (state.firstTurn === 'red' ? 6 : 5);
  const targetBlue = state.gridSize === 25 ? (state.firstTurn === 'blue' ? 9 : 8) : (state.firstTurn === 'blue' ? 6 : 5);

  const revealedRed = state.cards.filter((c) => c.revealedRole === 'R').length;
  const revealedBlue = state.cards.filter((c) => c.revealedRole === 'B').length;
  const revealedNeutral = state.cards.filter((c) => c.revealedRole === 'N').length;
  const revealedAssassin = state.cards.filter((c) => c.revealedRole === 'X').length;

  return {
    targetRed,
    targetBlue,
    revealedRed,
    revealedBlue,
    remainingRed: Math.max(0, targetRed - revealedRed),
    remainingBlue: Math.max(0, targetBlue - revealedBlue),
    revealedNeutral,
    revealedAssassin,
  };
}

export function revealClassicCard(
  state: ClassicGameState,
  cardIndex: number,
  manualRole?: BaseRole
): { nextState: ClassicGameState; outcome: 'own' | 'opponent' | 'neutral' | 'assassin' | 'none' } {
  if (state.winner) return { nextState: state, outcome: 'none' };
  const card = state.cards[cardIndex];
  if (!card) return { nextState: state, outcome: 'none' };

  // In manual mode allow re-assigning/clearing only when explicit role passed
  const chosenRole = manualRole ?? card.secretRole;
  if (!chosenRole) return { nextState: state, outcome: 'none' };
  if (card.revealedRole !== null && !manualRole) return { nextState: state, outcome: 'none' };

  const cards = state.cards.map((c, idx) =>
    idx === cardIndex ? { ...c, revealedRole: chosenRole } : c
  );

  let nextTurn = state.currentTurn;
  let winner: TeamColor | null = null;
  let winReason: 'agents' | 'assassin' | null = null;
  let activeClue = state.activeClue ? { ...state.activeClue } : null;
  let outcome: 'own' | 'opponent' | 'neutral' | 'assassin' = 'neutral';

  const myCode: BaseRole = state.currentTurn === 'red' ? 'R' : 'B';
  const oppTeam: TeamColor = state.currentTurn === 'red' ? 'blue' : 'red';

  if (chosenRole === 'X') {
    outcome = 'assassin';
    winner = oppTeam;
    winReason = 'assassin';
  } else if (chosenRole === myCode) {
    outcome = 'own';
    if (activeClue) {
      activeClue.guessesMade += 1;
      if (
        typeof activeClue.count === 'number' &&
        activeClue.count > 0 &&
        activeClue.guessesMade >= activeClue.count + 1
      ) {
        // Max N+1 guesses reached -> turn switches
        nextTurn = oppTeam;
        activeClue = null;
      }
    }
  } else if (chosenRole === 'N') {
    outcome = 'neutral';
    nextTurn = oppTeam;
    activeClue = null;
  } else {
    outcome = 'opponent';
    nextTurn = oppTeam;
    activeClue = null;
  }

  const nextBase: ClassicGameState = {
    ...state,
    cards,
    currentTurn: nextTurn,
    activeClue,
    winner,
    winReason,
  };

  if (!winner) {
    const counts = getClassicCounts(nextBase);
    if (counts.remainingRed === 0) {
      nextBase.winner = 'red';
      nextBase.winReason = 'agents';
    } else if (counts.remainingBlue === 0) {
      nextBase.winner = 'blue';
      nextBase.winReason = 'agents';
    }
  }

  return { nextState: nextBase, outcome };
}

export function getDuetCounts(state: DuetGameState) {
  const targetAgents = state.gridSize === 25 ? 15 : 9;
  const foundAgents = state.cards.filter((c) => c.revealedAs === 'G').length;
  const remainingAgents = Math.max(0, targetAgents - foundAgents);
  const tokensLeft = state.bystanderTokensLeft + state.checkmarkTokensLeft;

  const sideAGreenTotal = state.cards.filter((c) => c.roleA === 'G').length;
  const sideAGreenFound = state.cards.filter((c) => c.roleA === 'G' && c.revealedAs === 'G').length;
  const sideBGreenTotal = state.cards.filter((c) => c.roleB === 'G').length;
  const sideBGreenFound = state.cards.filter((c) => c.roleB === 'G' && c.revealedAs === 'G').length;

  const sideADone = sideAGreenTotal > 0 && sideAGreenFound >= sideAGreenTotal;
  const sideBDone = sideBGreenTotal > 0 && sideBGreenFound >= sideBGreenTotal;

  return {
    targetAgents,
    foundAgents,
    remainingAgents,
    tokensLeft,
    sideAGreenTotal,
    sideAGreenFound,
    sideBGreenTotal,
    sideBGreenFound,
    sideADone,
    sideBDone,
  };
}

/**
 * Calculate official Codenames Duet victory score (Rulebook p. 7)
 * +3 per unused time token (note: final winning turn still spends 1 token)
 * +1 per earned checkmark token
 * -1 if Sudden Death was used
 */
export function calculateDuetScore(state: DuetGameState): number {
  const unused = state.bystanderTokensLeft + state.checkmarkTokensLeft;
  return unused * 3 + state.earnedCheckmarks - (state.usedSuddenDeath ? 1 : 0);
}

export function revealDuetCard(
  state: DuetGameState,
  cardIndex: number,
  manualOutcome?: 'G' | 'N_BY_A' | 'N_BY_B' | 'X'
): { nextState: DuetGameState; outcome: 'agent' | 'neutral' | 'assassin' | 'none' } {
  if (state.status !== 'playing') return { nextState: state, outcome: 'none' };
  const card = state.cards[cardIndex];
  if (!card || card.revealedAs !== null) return { nextState: state, outcome: 'none' };

  // In Duet: clueGiver gives the clue, guesser is the opposite player.
  // The card's true color for this guess is on clueGiver's side of the key!
  const guesser: DuetPlayer = state.clueGiver === 'A' ? 'B' : 'A';
  let resolvedRole: DuetCellRole | null = null;
  let forcedGuesser: DuetPlayer = guesser;

  if (manualOutcome) {
    if (manualOutcome === 'G') resolvedRole = 'G';
    else if (manualOutcome === 'X') resolvedRole = 'X';
    else if (manualOutcome === 'N_BY_A') {
      resolvedRole = 'N';
      forcedGuesser = 'A';
    } else if (manualOutcome === 'N_BY_B') {
      resolvedRole = 'N';
      forcedGuesser = 'B';
    }
  } else {
    resolvedRole = state.clueGiver === 'A' ? card.roleA : card.roleB;
  }

  if (!resolvedRole) return { nextState: state, outcome: 'none' };

  // Prevent clicking a card already marked neutral for the SAME guesser
  if (!manualOutcome) {
    if (forcedGuesser === 'A' && card.bystanderByA) return { nextState: state, outcome: 'none' };
    if (forcedGuesser === 'B' && card.bystanderByB) return { nextState: state, outcome: 'none' };
  }

  const nextCards = state.cards.map((c, idx) => {
    if (idx !== cardIndex) return c;
    if (resolvedRole === 'G') {
      return { ...c, revealedAs: 'G' as const, foundBy: forcedGuesser };
    }
    if (resolvedRole === 'X') {
      return { ...c, revealedAs: 'X' as const };
    }
    return {
      ...c,
      bystanderByA: forcedGuesser === 'A' ? true : c.bystanderByA,
      bystanderByB: forcedGuesser === 'B' ? true : c.bystanderByB,
    };
  });

  const next: DuetGameState = {
    ...state,
    cards: nextCards,
    guessesThisTurn: state.guessesThisTurn + 1,
    activeClue: state.activeClue
      ? { ...state.activeClue, guessesMade: state.activeClue.guessesMade + 1 }
      : null,
  };

  if (resolvedRole === 'X') {
    next.status = 'lost_assassin';
    return { nextState: next, outcome: 'assassin' };
  }

  if (resolvedRole === 'G') {
    const counts = getDuetCounts(next);
    if (counts.sideADone && !next.sideANotifiedDone) next.sideANotifiedDone = true;
    if (counts.sideBDone && !next.sideBNotifiedDone) next.sideBNotifiedDone = true;

    if (counts.remainingAgents === 0) {
      // Winning turn consumes 1 token if not in sudden death
      if (!next.suddenDeath) {
        if (next.checkmarkTokensLeft > 0) {
          next.checkmarkTokensLeft -= 1;
          next.earnedCheckmarks += 1;
        } else if (next.bystanderTokensLeft > 0) {
          next.bystanderTokensLeft -= 1;
          next.earnedCheckmarks += 1;
        }
      }
      next.status = 'won';
    }
    return { nextState: next, outcome: 'agent' };
  }

  // Neutral bystander hit!
  if (next.suddenDeath) {
    // Any mistake in Sudden Death loses immediately
    next.status = 'lost_time';
    return { nextState: next, outcome: 'neutral' };
  }

  // Official Duet mission mistake penalty rule (p. 8):
  // If bystander tokens remain -> spend 1 bystander token.
  // If 0 bystander tokens remain -> must spend 2 checkmark tokens (instant loss if < 2!).
  if (next.bystanderTokensLeft > 0) {
    next.bystanderTokensLeft -= 1;
  } else if (next.checkmarkTokensLeft >= 2) {
    next.checkmarkTokensLeft -= 2;
  } else {
    next.checkmarkTokensLeft = 0;
    next.status = 'lost_time';
    return { nextState: next, outcome: 'neutral' };
  }

  // Turn ends; check if 0 tokens left -> Sudden Death
  next.guessesThisTurn = 0;
  next.activeClue = null;

  const remainingTokens = next.bystanderTokensLeft + next.checkmarkTokensLeft;
  const counts = getDuetCounts(next);
  if (remainingTokens === 0 && counts.remainingAgents > 0) {
    next.suddenDeath = true;
    next.usedSuddenDeath = true;
  } else {
    // Switch clue giver unless the other player has already completed all 9 of their side
    const other: DuetPlayer = next.clueGiver === 'A' ? 'B' : 'A';
    const otherDone = other === 'A' ? counts.sideADone : counts.sideBDone;
    if (!otherDone) {
      next.clueGiver = other;
    }
  }

  return { nextState: next, outcome: 'neutral' };
}

export function endDuetTurn(state: DuetGameState): DuetGameState {
  if (state.status !== 'playing' || state.suddenDeath) return state;

  const next = { ...state };
  if (next.checkmarkTokensLeft > 0) {
    next.checkmarkTokensLeft -= 1;
    next.earnedCheckmarks += 1;
  } else if (next.bystanderTokensLeft > 0) {
    next.bystanderTokensLeft -= 1;
    next.earnedCheckmarks += 1;
  }

  next.guessesThisTurn = 0;
  next.activeClue = null;

  const counts = getDuetCounts(next);
  const remainingTokens = next.bystanderTokensLeft + next.checkmarkTokensLeft;
  if (remainingTokens === 0 && counts.remainingAgents > 0) {
    next.suddenDeath = true;
    next.usedSuddenDeath = true;
  } else {
    const other: DuetPlayer = next.clueGiver === 'A' ? 'B' : 'A';
    const otherDone = other === 'A' ? counts.sideADone : counts.sideBDone;
    if (!otherDone) {
      next.clueGiver = other;
    }
  }

  return next;
}

/**
 * Compact URL-safe hash encoder/decoder for sharing spymaster key cards via QR or messengers.
 * Works 100% statically on GitHub Pages without any backend!
 */
export function buildSharedKeyUrl(payload: SharedKeyPayload): string {
  // Compact format: v1|c|25|r|RBNNX...  (tiny so QR codes stay Version 2-4 and ultra-fast to scan!)
  const vChar = payload.variant === 'classic' ? 'c' : 'd';
  const sChar =
    payload.side === 'red'
      ? 'r'
      : payload.side === 'blue'
      ? 'b'
      : payload.side === 'A'
      ? 'a'
      : '2';
  let raw = `1.${vChar}.${payload.gridSize}.${sChar}.${payload.grid}`;
  if (payload.words && payload.words.length > 0) {
    // Only include words when sharing as link (not QR if too long)
    const encodedWords = encodeURIComponent(payload.words.join(','));
    raw += `.${encodedWords}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#key=${raw}`;
}

export function parseSharedKeyHash(hash: string): SharedKeyPayload | null {
  const match = hash.match(/key=([^&]+)/);
  if (!match) return null;
  const parts = match[1].split('.');
  if (parts.length < 5 || parts[0] !== '1') return null;

  const variant = parts[1] === 'c' ? 'classic' : parts[1] === 'd' ? 'duet' : null;
  const gridSize = Number(parts[2]) === 16 ? 16 : 25;
  const sideMap: Record<string, TeamColor | DuetPlayer> = {
    r: 'red',
    b: 'blue',
    a: 'A',
    '2': 'B',
  };
  const side = sideMap[parts[3]];
  const grid = parts[4];
  if (!variant || !side || grid.length !== gridSize) return null;

  let words: string[] | undefined;
  if (parts[5]) {
    try {
      words = decodeURIComponent(parts.slice(5).join('.')).split(',');
    } catch {
      words = undefined;
    }
  }

  return {
    v: 1,
    variant,
    gridSize,
    side,
    grid,
    words,
  };
}

/**
 * Renders an authentic physical-style Codenames or Duet key card to a high-res PNG Data URL
 * so captains can send it directly in Telegram/WhatsApp or view it on another phone.
 */
export function renderKeyCardToPng(options: {
  variant: 'classic' | 'duet';
  gridSize: GridSize;
  grid: string[];
  firstTurn?: TeamColor;
  duetSide?: DuetPlayer;
  rotate180?: boolean;
  words?: string[];
  title?: string;
}): string {
  const n = Math.round(Math.sqrt(options.gridSize));
  const canvas = document.createElement('canvas');
  const size = 900;
  canvas.width = size;
  canvas.height = size + 90;
  const ctx = canvas.getContext('2d')!;

  // Outer dark card body
  ctx.fillStyle = '#181512';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header label
  ctx.fillStyle = '#E7DFD3';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const headerText =
    options.title ??
    (options.variant === 'classic'
      ? `КЛЮЧ ВЕДУЩЕГО · ПЕРВЫЙ ХОД: ${options.firstTurn === 'red' ? 'КРАСНЫЕ (9)' : 'СИНИЕ (9)'}`
      : `ДУЭТ · КАРТА ИГРОКА ${options.duetSide === 'A' ? '1' : '2'}`);
  ctx.fillText(headerText, size / 2, 46);

  // Inner metallic bezel matching physical Codenames key card
  const framePad = 56;
  const frameTop = 90 + 26;
  const frameSize = size - framePad * 2;
  ctx.fillStyle = '#2B2520';
  roundRect(ctx, framePad, frameTop, frameSize, frameSize, 36);
  ctx.fill();
  ctx.strokeStyle = '#4B4138';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Four colored edge indicators for Classic first turn (just like real card!)
  if (options.variant === 'classic' && options.firstTurn) {
    const indColor = options.firstTurn === 'red' ? '#EF4444' : '#0EA5E9';
    ctx.fillStyle = indColor;
    const barW = 140;
    const barH = 16;
    const cx = framePad + frameSize / 2;
    const cy = frameTop + frameSize / 2;
    // Top, Bottom, Left, Right indicators
    roundRect(ctx, cx - barW / 2, frameTop + 14, barW, barH, 8);
    ctx.fill();
    roundRect(ctx, cx - barW / 2, frameTop + frameSize - 30, barW, barH, 8);
    ctx.fill();
    roundRect(ctx, framePad + 14, cy - barW / 2, barH, barW, 8);
    ctx.fill();
    roundRect(ctx, framePad + frameSize - 30, cy - barW / 2, barH, barW, 8);
    ctx.fill();
  } else if (options.variant === 'duet') {
    const indColor = '#22C55E';
    ctx.fillStyle = indColor;
    const barW = 140;
    const barH = 14;
    const cx = framePad + frameSize / 2;
    roundRect(ctx, cx - barW / 2, frameTop + 14, barW, barH, 7);
    ctx.fill();
    roundRect(ctx, cx - barW / 2, frameTop + frameSize - 28, barW, barH, 7);
    ctx.fill();
  }

  // Draw N x N cells
  const innerPad = 54;
  const gridArea = frameSize - innerPad * 2;
  const gap = 14;
  const cellSize = (gridArea - gap * (n - 1)) / n;

  const displayGrid = options.rotate180 ? [...options.grid].reverse() : options.grid;
  const displayWords = options.words
    ? options.rotate180
      ? [...options.words].reverse()
      : options.words
    : undefined;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const idx = r * n + c;
      const code = displayGrid[idx];
      const x = framePad + innerPad + c * (cellSize + gap);
      const y = frameTop + innerPad + r * (cellSize + gap);

      let fill = '#D8C7A8';
      let stroke = '#B5A180';
      let symbol = '';
      let textColor = '#262018';

      if (code === 'R') {
        fill = '#DC2626';
        stroke = '#F87171';
        symbol = '◆';
        textColor = '#FFFFFF';
      } else if (code === 'B') {
        fill = '#0284C7';
        stroke = '#38BDF8';
        symbol = '●';
        textColor = '#FFFFFF';
      } else if (code === 'G') {
        fill = '#16A34A';
        stroke = '#4ADE80';
        symbol = '★';
        textColor = '#FFFFFF';
      } else if (code === 'X') {
        fill = '#111113';
        stroke = '#52525B';
        symbol = '✕';
        textColor = '#FFFFFF';
      }

      ctx.fillStyle = fill;
      roundRect(ctx, x, y, cellSize, cellSize, 16);
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 4;
      ctx.stroke();

      if (displayWords && displayWords[idx]) {
        ctx.fillStyle = textColor;
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = displayWords[idx].slice(0, 12);
        ctx.fillText(label, x + cellSize / 2, y + cellSize / 2 + 12);
        if (symbol) {
          ctx.font = 'bold 26px sans-serif';
          ctx.fillText(symbol, x + cellSize / 2, y + cellSize / 2 - 22);
        }
      } else if (symbol) {
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = 'bold 46px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(symbol, x + cellSize / 2, y + cellSize / 2 + 2);
      }
    }
  }

  return canvas.toDataURL('image/png');
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function getSessionKeyGrid(
  session: GameSession,
  duetSide: DuetPlayer = 'A'
): string[] {
  if (session.variant === 'classic') {
    return session.cards.map((c) => c.secretRole ?? c.revealedRole ?? 'N');
  }
  return session.cards.map((c) => {
    const role = duetSide === 'A' ? c.roleA : c.roleB;
    return role ?? 'N';
  });
}
