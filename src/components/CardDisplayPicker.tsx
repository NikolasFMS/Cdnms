import React from 'react';
import { CardDisplayMode } from '../types/game';

interface CardDisplayPickerProps {
  mode: CardDisplayMode;
  bilingualMirrorTop: boolean;
  onChangeMode: (mode: CardDisplayMode) => void;
  onToggleBilingualMirror: (mirror: boolean) => void;
  compact?: boolean;
}

export const CardDisplayPicker: React.FC<CardDisplayPickerProps> = ({
  mode,
  bilingualMirrorTop,
  onChangeMode,
  onToggleBilingualMirror,
  compact = false,
}) => {
  const options: Array<{
    id: CardDisplayMode;
    label: string;
    hint: string;
    preview: React.ReactNode;
  }> = [
    {
      id: 'single',
      label: 'Одно слово',
      hint: 'Классический крупный текст',
      preview: (
        <div className="w-full aspect-[1.6/1] rounded-lg word-tile-unrevealed text-[#1D1812] flex items-center justify-center px-1.5">
          <span className="font-display font-bold uppercase tracking-wide text-[11px]">
            АГЕНТ
          </span>
        </div>
      ),
    },
    {
      id: 'mirrored',
      label: '2 зеркально',
      hint: 'Для игры напротив друг друга',
      preview: (
        <div className="w-full aspect-[1.6/1] rounded-lg word-tile-unrevealed text-[#1D1812] flex flex-col items-center justify-center px-1.5 py-0.5">
          <span className="font-display font-bold uppercase tracking-wide text-[8.5px] leading-none rotate-180 opacity-85">
            АГЕНТ
          </span>
          <span className="w-2/3 h-px bg-stone-500/30 my-1" />
          <span className="font-display font-bold uppercase tracking-wide text-[8.5px] leading-none">
            АГЕНТ
          </span>
        </div>
      ),
    },
    {
      id: 'bilingual',
      label: 'RU + EN',
      hint: 'На русском и английском',
      preview: (
        <div className="w-full aspect-[1.6/1] rounded-lg word-tile-unrevealed text-[#1D1812] flex flex-col items-center justify-center px-1.5 py-0.5">
          <span
            className={`font-display font-bold uppercase tracking-wide text-[8px] leading-none opacity-75 ${
              bilingualMirrorTop ? 'rotate-180' : ''
            }`}
          >
            AGENT
          </span>
          <span className="w-2/3 h-px bg-stone-500/30 my-1" />
          <span className="font-display font-bold uppercase tracking-wide text-[8.5px] leading-none">
            АГЕНТ
          </span>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-2">
        {options.map((opt) => {
          const active = mode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeMode(opt.id)}
              className={`text-left rounded-xl border p-2 transition-all flex flex-col gap-1.5 cursor-pointer ${
                active
                  ? 'bg-amber-600/15 border-amber-500/80 text-stone-100'
                  : 'bg-stone-900/80 border-stone-800 text-stone-300 hover:border-stone-700'
              }`}
            >
              {opt.preview}
              <div className="text-center">
                <div className="text-[11px] font-semibold leading-tight whitespace-nowrap truncate">
                  {opt.label}
                </div>
                {!compact && (
                  <div className="text-[10px] text-stone-400 leading-tight mt-0.5 line-clamp-2">
                    {opt.hint}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {mode === 'bilingual' && (
        <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-stone-900/70 border border-stone-800/80 cursor-pointer">
          <div>
            <div className="text-xs font-medium text-stone-200">
              Отзеркалить верхнее слово (180°)
            </div>
            <div className="text-[11px] text-stone-500">
              Удобно, когда игроки сидят по обе стороны телефона
            </div>
          </div>
          <input
            type="checkbox"
            checked={bilingualMirrorTop}
            onChange={(e) => onToggleBilingualMirror(e.target.checked)}
            className="w-4 h-4 accent-amber-500 shrink-0"
          />
        </label>
      )}
    </div>
  );
};
