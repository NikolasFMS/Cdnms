import React from 'react';
import { Eye, Smartphone, Volume2, VolumeX, X } from 'lucide-react';
import { GameSettings } from '../types/game';
import { hapticFx, soundFx } from '../utils/sound';
import { CardDisplayPicker } from './CardDisplayPicker';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const toggleSound = () => {
    const next = !settings.soundEnabled;
    onUpdateSettings({ soundEnabled: next });
    if (next) {
      soundFx.flip(true, false);
    }
  };

  const toggleHaptics = () => {
    const next = !settings.hapticsEnabled;
    onUpdateSettings({ hapticsEnabled: next });
    if (next) {
      hapticFx.agentHit(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#1B1815] border border-stone-800 rounded-t-3xl sm:rounded-3xl p-5 pb-safe space-y-5 shadow-2xl max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wide text-stone-100">
              Настройки
            </h2>
            <p className="text-xs text-stone-400">
              Звук, вибрация и отображение карточек
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sound & Haptics */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={toggleSound}
            className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-stone-900/80 border border-stone-800 flex items-center justify-between gap-3 text-left transition-colors hover:border-stone-700 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  settings.soundEnabled
                    ? 'bg-amber-600/20 text-amber-400'
                    : 'bg-stone-800 text-stone-500'
                }`}
              >
                {settings.soundEnabled ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="text-sm font-semibold text-stone-100">Звуковые эффекты</div>
                <div className="text-xs text-stone-400">
                  Щелчки карточек, сигналы агентов и таймера
                </div>
              </div>
            </div>
            <span
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                settings.soundEnabled ? 'bg-amber-500 justify-end' : 'bg-stone-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
            </span>
          </button>

          <button
            type="button"
            onClick={toggleHaptics}
            className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-stone-900/80 border border-stone-800 flex items-center justify-between gap-3 text-left transition-colors hover:border-stone-700 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  settings.hapticsEnabled
                    ? 'bg-amber-600/20 text-amber-400'
                    : 'bg-stone-800 text-stone-500'
                }`}
              >
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-stone-100">Тактильная отдача</div>
                <div className="text-xs text-stone-400">
                  Вибрация при выборе слова и открытии ролей
                </div>
              </div>
            </div>
            <span
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                settings.hapticsEnabled ? 'bg-amber-500 justify-end' : 'bg-stone-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ colorblindSymbols: !settings.colorblindSymbols })
            }
            className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-stone-900/80 border border-stone-800 flex items-center justify-between gap-3 text-left transition-colors hover:border-stone-700 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  settings.colorblindSymbols
                    ? 'bg-amber-600/20 text-amber-400'
                    : 'bg-stone-800 text-stone-500'
                }`}
              >
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-stone-100">Символы на цветах</div>
                <div className="text-xs text-stone-400">
                  Значки ◆ ● ★ ✕ для удобного различения ролей
                </div>
              </div>
            </div>
            <span
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                settings.colorblindSymbols ? 'bg-amber-500 justify-end' : 'bg-stone-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
            </span>
          </button>
        </div>

        {/* Card Display Mode */}
        <div className="space-y-2.5 pt-2 border-t border-stone-800/80">
          <div>
            <div className="text-sm font-semibold text-stone-100">
              Вид карточек на поле
            </div>
            <div className="text-xs text-stone-400">
              Применяется сразу, даже во время текущей партии
            </div>
          </div>
          <CardDisplayPicker
            mode={settings.cardDisplayMode}
            bilingualMirrorTop={settings.bilingualMirrorTop}
            onChangeMode={(cardDisplayMode) => onUpdateSettings({ cardDisplayMode })}
            onToggleBilingualMirror={(bilingualMirrorTop) =>
              onUpdateSettings({ bilingualMirrorTop })
            }
            compact
          />
        </div>
      </div>
    </div>
  );
};
