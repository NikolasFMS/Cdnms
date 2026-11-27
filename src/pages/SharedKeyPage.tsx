import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, RotateCw } from 'lucide-react';
import { DuetPlayer, SharedKeyPayload, TeamColor } from '../types/game';
import { KeyCardVisual } from '../components/KeyCardVisual';

interface SharedKeyPageProps {
  payload: SharedKeyPayload;
  onExit: () => void;
}

export const SharedKeyPage: React.FC<SharedKeyPageProps> = ({ payload, onExit }) => {
  const [hidden, setHidden] = useState(false);
  const [rotate180, setRotate180] = useState(false);
  const [showSymbols, setShowSymbols] = useState(true);
  const [showWords, setShowWords] = useState(Boolean(payload.words?.length));

  const gridArr = payload.grid.split('');
  const isClassic = payload.variant === 'classic';

  const countR = gridArr.filter((c) => c === 'R').length;
  const countB = gridArr.filter((c) => c === 'B').length;
  const countG = gridArr.filter((c) => c === 'G').length;
  const countX = gridArr.filter((c) => c === 'X').length;

  return (
    <div className="min-h-dvh tabletop-surface flex flex-col justify-between px-4 py-5 pb-safe">
      <header className="max-w-md w-full mx-auto flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="min-h-[42px] px-3 rounded-xl bg-stone-900/90 border border-stone-800 text-stone-300 text-xs font-medium flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          К игре
        </button>
        <div className="text-right">
          <div className="font-display text-base font-semibold tracking-wide text-stone-100">
            Карточка ведущего
          </div>
          <div className="text-[11px] text-stone-400">
            {isClassic
              ? `Первый ход: ${payload.side === 'red' ? 'Красные' : 'Синие'}`
              : `Дуэт · Игрок ${payload.side === 'A' ? '1' : '2'}`}
          </div>
        </div>
      </header>

      <main className="max-w-md w-full mx-auto my-6 space-y-5">
        {hidden ? (
          <div className="p-8 rounded-3xl bg-[#1B1815] border border-stone-800 text-center space-y-4">
            <EyeOff className="w-12 h-12 text-amber-500 mx-auto" />
            <p className="text-sm text-stone-300">Экран ключа скрыт от посторонних глаз.</p>
            <button
              type="button"
              onClick={() => setHidden(false)}
              className="w-full min-h-[48px] rounded-xl bg-amber-600 text-stone-950 font-semibold text-sm"
            >
              Показать ключ
            </button>
          </div>
        ) : (
          <KeyCardVisual
            variant={payload.variant}
            gridSize={payload.gridSize}
            grid={gridArr}
            firstTurn={isClassic ? (payload.side as TeamColor) : undefined}
            duetSide={!isClassic ? (payload.side as DuetPlayer) : undefined}
            rotate180={rotate180}
            showSymbols={showSymbols}
            words={showWords ? payload.words : undefined}
          />
        )}

        {/* Legend counts */}
        <div className="flex items-center justify-center gap-4 text-xs text-stone-300 tabular-nums">
          {isClassic ? (
            <>
              <span className="text-red-400 font-semibold">◆ Красные: {countR}</span>
              <span className="text-sky-400 font-semibold">● Синие: {countB}</span>
              <span className="text-stone-400">✕ Убийца: {countX}</span>
            </>
          ) : (
            <>
              <span className="text-emerald-400 font-semibold">★ Агенты: {countG}</span>
              <span className="text-stone-400">✕ Убийцы: {countX}</span>
            </>
          )}
        </div>

        {/* Quick captain controls */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setRotate180((v) => !v)}
            className="min-h-[44px] rounded-xl bg-stone-900 border border-stone-800 text-stone-200 text-xs font-medium flex items-center justify-center gap-1.5"
          >
            <RotateCw className="w-4 h-4" />
            Повернуть 180°
          </button>
          <button
            type="button"
            onClick={() => setHidden((v) => !v)}
            className="min-h-[44px] rounded-xl bg-stone-900 border border-stone-800 text-stone-200 text-xs font-medium flex items-center justify-center gap-1.5"
          >
            {hidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {hidden ? 'Показать' : 'Скрыть экран'}
          </button>
        </div>

        <div className="flex items-center justify-center gap-4 text-xs text-stone-400">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showSymbols}
              onChange={(e) => setShowSymbols(e.target.checked)}
              className="accent-amber-500"
            />
            Символы
          </label>
          {payload.words && payload.words.length > 0 && (
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showWords}
                onChange={(e) => setShowWords(e.target.checked)}
                className="accent-amber-500"
              />
              Слова со стола
            </label>
          )}
        </div>
      </main>

      <footer className="max-w-md w-full mx-auto text-center text-[11px] text-stone-500">
        Только для ведущего. Не показывайте этот экран игрокам.
      </footer>
    </div>
  );
};
