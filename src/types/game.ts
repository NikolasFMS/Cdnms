export type GameVariant = 'classic' | 'duet';
export type KeyMode = 'auto' | 'manual' | 'scanned';
export type GridSize = 25 | 16;
export type CardDisplayMode = 'single' | 'mirrored' | 'bilingual';

export type BaseRole = 'R' | 'B' | 'N' | 'X';
export type DuetCellRole = 'G' | 'N' | 'X';
export type TeamColor = 'red' | 'blue';
export type DuetPlayer = 'A' | 'B';

export interface ClassicCard {
  index: number;
  word: string;
  /** Optional translated word (EN for RU word, RU for EN word) for bilingual display */
  secondaryWord?: string | null;
  /** Secret role from key card (null in manual mode until picked) */
  secretRole: BaseRole | null;
  /** Revealed role on the board */
  revealedRole: BaseRole | null;
}

export interface DuetCard {
  index: number;
  word: string;
  /** Optional translated word (EN for RU word, RU for EN word) for bilingual display */
  secondaryWord?: string | null;
  /** Secret role on Side A (what Player A sees for Player B to guess) */
  roleA: DuetCellRole | null;
  /** Secret role on Side B (what Player B sees for Player A to guess) */
  roleB: DuetCellRole | null;
  /** Once revealed as Green agent or Black assassin */
  revealedAs: 'G' | 'X' | null;
  /** Which player found this green agent */
  foundBy: DuetPlayer | null;
  /** Player A guessed this word on Player B's clue and hit neutral */
  bystanderByA: boolean;
  /** Player B guessed this word on Player A's clue and hit neutral */
  bystanderByB: boolean;
}

export interface ClueEntry {
  word: string;
  count: number | 'unlimited';
  by: TeamColor | DuetPlayer;
  guessesMade: number;
}

export interface DuetMission {
  id: string;
  name: string;
  turns: number;
  mistakes: number;
  x: number; // percentage 0..100 for interactive map
  y: number;
  connectsTo: string[];
  starter?: boolean;
}

export interface ClassicGameState {
  variant: 'classic';
  keyMode: KeyMode;
  gridSize: GridSize;
  firstTurn: TeamColor;
  currentTurn: TeamColor;
  cards: ClassicCard[];
  officialKeyId: number | null;
  keyRotation: 0 | 90 | 180 | 270;
  activeClue: ClueEntry | null;
  clueHistory: ClueEntry[];
  winner: TeamColor | null;
  winReason: 'agents' | 'assassin' | null;
  twoPlayerCoop: boolean;
}

export interface DuetGameState {
  variant: 'duet';
  keyMode: KeyMode;
  gridSize: GridSize;
  /** Player currently giving a clue (partner guesses) */
  clueGiver: DuetPlayer;
  cards: DuetCard[];
  missionId: string | null;
  missionName: string;
  totalTokens: number;
  allowedMistakes: number;
  /** Remaining normal time tokens (bystander side up) */
  bystanderTokensLeft: number;
  /** Remaining checkmark-only tokens (for harder missions) */
  checkmarkTokensLeft: number;
  /** Checkmark tokens earned by ending a turn voluntarily */
  earnedCheckmarks: number;
  /** True when 0 tokens left and agents remain -> Sudden Death */
  suddenDeath: boolean;
  guessesThisTurn: number;
  activeClue: ClueEntry | null;
  clueHistory: ClueEntry[];
  status: 'playing' | 'won' | 'lost_assassin' | 'lost_time';
  usedSuddenDeath: boolean;
  sideANotifiedDone: boolean;
  sideBNotifiedDone: boolean;
}

export type GameSession = ClassicGameState | DuetGameState;

export type AppPage = 'home' | 'setup' | 'play' | 'packs' | 'scanner' | 'rules' | 'shared-key';

export interface SharedKeyPayload {
  v: 1;
  variant: GameVariant;
  gridSize: GridSize;
  /** For classic: 'red'|'blue'. For duet: 'A'|'B' */
  side: TeamColor | DuetPlayer;
  /** Flat string of roles e.g. 'RBNNX...' or 'GNNXG...' */
  grid: string;
  /** Optional words if shared along with key */
  words?: string[];
  label?: string;
}

export interface GameSettings {
  selectedPackIds: string[];
  variant: GameVariant;
  keyMode: KeyMode;
  gridSize: GridSize;
  duetTokens: number;
  duetMistakes: number;
  duetMissionId: string | null;
  timerEnabled: boolean;
  timerSeconds: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  cardDisplayMode: CardDisplayMode;
  bilingualMirrorTop: boolean;
  colorblindSymbols: boolean;
  twoPlayerCoop: boolean;
}
