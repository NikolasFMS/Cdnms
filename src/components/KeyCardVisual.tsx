import React from 'react';
import { DuetPlayer, GridSize, TeamColor } from '../types/game';

interface KeyCardVisualProps {
  variant: 'classic' | 'duet';
  gridSize: GridSize;
  grid: string[]; // 'R'|'B'|'N'|'X' or 'G'|'N'|'X'
  firstTurn?: TeamColor;
  duetSide?: DuetPlayer;
  rotate180?: boolean;
  showSymbols?: boolean;
  words?: string[];
  revealedMask?: boolean[];
  onCellClick?: (originalIndex: number) => void;
  compact?: boolean;
}

const CELL_STYLES: Record<string, { bg: string; border: string; text: string; symbol: string; label: string }> = {
  R: { bg: 'bg-[#DC2626]', border: 'border-[#F87171]', text: 'text-white', symbol: '◆', label: 'Красный' },
  B: { bg: 'bg-[#0284C7]', border: 'border-[#38BDF8]', text: 'text-white', symbol: '●', label: 'Синий' },
  G: { bg: 'bg-[#16A34A]', border: 'border-[#4ADE80]', text: 'text-white', symbol: '★', label: 'Агент' },
  N: { bg: 'bg-[#D6C5A4]', border: 'border-[#B6A17E]', text: 'text-[#2C241B]', symbol: '', label: 'Мирный' },
  X: { bg: 'bg-[#111113]', border: 'border-[#52525B]', text: 'text-white', symbol: '✕', label: 'Убийца' },
};

export const KeyCardVisual: React.FC<KeyCardVisualProps> = ({
  variant,
  gridSize,
  grid,
  firstTurn,
  rotate180 = false,
  showSymbols = true,
  words,
  revealedMask,
  onCellClick,
  compact = false,
}) => {
  const n = Math.round(Math.sqrt(gridSize));
  const indices = Array.from({ length: gridSize }, (_, i) => (rotate180 ? gridSize - 1 - i : i));

  const borderBarColor =
    variant === 'classic'
      ? firstTurn === 'red'
        ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.65)]'
        : 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.65)]'
      : 'bg-emerald-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]';

  return (
    <div
      className={`relative mx-auto w-full ${
        compact ? 'max-w-[260px] p-3.5 rounded-2xl' : 'max-w-[360px] p-5 rounded-3xl'
      } bg-[#241F1B] border-2 border-[#463D34] shadow-xl select-none`}
    >
      {/* 4 edge team indicators matching physical Codenames key card */}
      <div
        className={`absolute top-1.5 left-1/2 -translate-x-1/2 h-1.5 w-14 rounded-full ${borderBarColor}`}
        aria-hidden="true"
      />
      <div
        className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-14 rounded-full ${borderBarColor}`}
        aria-hidden="true"
      />
      {variant === 'classic' && (
        <>
          <div
            className={`absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-14 rounded-full ${borderBarColor}`}
            aria-hidden="true"
          />
          <div
            className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-1.5 h-14 rounded-full ${borderBarColor}`}
            aria-hidden="true"
          />
        </>
      )}

      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      >
        {indices.map((origIdx) => {
          const code = grid[origIdx] ?? 'N';
          const style = CELL_STYLES[code] ?? CELL_STYLES.N;
          const isRevealed = revealedMask ? revealedMask[origIdx] : false;
          const word = words?.[origIdx];

          const Tag = onCellClick ? 'button' : 'div';
          return (
            <Tag
              key={origIdx}
              type={onCellClick ? 'button' : undefined}
              onClick={onCellClick ? () => onCellClick(origIdx) : undefined}
              title={word ? `${word} — ${style.label}` : style.label}
              className={`relative aspect-square rounded-lg border ${style.bg} ${style.border} ${style.text} flex flex-col items-center justify-center transition-transform duration-150 ${
                onCellClick ? 'cursor-pointer active:scale-95 hover:brightness-110' : ''
              } ${isRevealed ? 'opacity-35 ring-1 ring-white/30' : ''}`}
            >
              {showSymbols && style.symbol && (
                <span className={`font-bold leading-none ${word ? 'text-xs' : compact ? 'text-sm' : 'text-lg'}`}>
                  {style.symbol}
                </span>
              )}
              {word && (
                <span className="mt-0.5 px-0.5 text-[8px] font-semibold leading-tight text-center truncate w-full">
                  {word}
                </span>
              )}
              {isRevealed && (
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white/90">
                  ✓
                </span>
              )}
            </Tag>
          );
        })}
      </div>
    </div>
  );
};
