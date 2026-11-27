import React, { useEffect, useState } from 'react';
import { Hourglass, Pause, Play, RotateCcw, X } from 'lucide-react';
import { soundFx } from '../utils/sound';

interface SandTimerModalProps {
  defaultSeconds: number;
  soundEnabled: boolean;
  onClose: () => void;
}

const PRESETS = [60, 90, 120, 180];

export const SandTimerModal: React.FC<SandTimerModalProps> = ({
  defaultSeconds,
  soundEnabled,
  onClose,
}) => {
  const [duration, setDuration] = useState(defaultSeconds);
  const [remaining, setRemaining] = useState(defaultSeconds);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running || remaining <= 0) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          soundFx.timerEnd(soundEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, remaining, soundEnabled]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const pct = duration > 0 ? (remaining / duration) * 100 : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#1B1815] border border-stone-800 rounded-t-3xl sm:rounded-3xl p-5 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Hourglass className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-display font-semibold tracking-wide text-stone-100">
              Песочные часы
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-stone-800 text-stone-300 flex items-center justify-center"
            aria-label="Закрыть таймер"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-center py-4">
          <div
            className={`font-mono text-5xl font-bold tabular-nums ${
              remaining === 0
                ? 'text-red-500'
                : remaining <= 15
                ? 'text-amber-400'
                : 'text-stone-100'
            }`}
          >
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
          <p className="text-xs text-stone-400 mt-1">
            {remaining === 0 ? 'Время вышло! Пора принять решение.' : 'По правилам любой игрок может перевернуть часы'}
          </p>
        </div>

        <div className="h-2 rounded-full bg-stone-800 overflow-hidden mb-5">
          <div
            className={`h-full transition-all duration-500 ${
              remaining <= 15 ? 'bg-red-500' : 'bg-amber-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5 mb-4">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setDuration(p);
                setRemaining(p);
                setRunning(true);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-mono font-medium transition-colors ${
                duration === p
                  ? 'bg-amber-600 text-stone-950 font-bold'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              {p}с
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setRunning((v) => !v)}
            disabled={remaining === 0}
            className="min-h-[46px] rounded-xl bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-100 font-medium text-sm flex items-center justify-center gap-2"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Пауза' : 'Старт'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRemaining(duration);
              setRunning(true);
            }}
            className="min-h-[46px] rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Перевернуть
          </button>
        </div>
      </div>
    </div>
  );
};
