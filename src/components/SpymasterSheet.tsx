import React, { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  QrCode,
  RotateCw,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { DuetPlayer, GameSession } from '../types/game';
import {
  buildSharedKeyUrl,
  getSessionKeyGrid,
  renderKeyCardToPng,
} from '../utils/gameEngine';
import { KeyCardVisual } from './KeyCardVisual';
import { QrCodeCanvas } from './QrCodeCanvas';

interface SpymasterSheetProps {
  session: GameSession;
  showSymbols: boolean;
  onClose: () => void;
  onOpenScannerForGame: () => void;
}

export const SpymasterSheet: React.FC<SpymasterSheetProps> = ({
  session,
  showSymbols,
  onClose,
  onOpenScannerForGame,
}) => {
  const [tab, setTab] = useState<'view' | 'share'>('view');
  const [revealed, setRevealed] = useState(false);
  const [duetSide, setDuetSide] = useState<DuetPlayer>('A');
  const [rotate180, setRotate180] = useState(false);
  const [showWordsOnKey, setShowWordsOnKey] = useState(false);
  const [includeWordsInLink, setIncludeWordsInLink] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const hasSecretKey =
    session.variant === 'classic'
      ? session.cards.some((c) => c.secretRole !== null)
      : session.cards.some((c) => (duetSide === 'A' ? c.roleA !== null : c.roleB !== null));

  const grid = useMemo(
    () => getSessionKeyGrid(session, duetSide),
    [session, duetSide]
  );

  const words = useMemo(() => session.cards.map((c) => c.word), [session]);

  const revealedMask = useMemo(
    () =>
      session.variant === 'classic'
        ? session.cards.map((c) => c.revealedRole !== null)
        : session.cards.map((c) => c.revealedAs !== null),
    [session]
  );

  const shareUrl = useMemo(() => {
    const side = session.variant === 'classic' ? session.firstTurn : duetSide;
    return buildSharedKeyUrl({
      v: 1,
      variant: session.variant,
      gridSize: session.gridSize,
      side,
      grid: grid.join(''),
      words: includeWordsInLink ? words : undefined,
    });
  }, [session, duetSide, grid, includeWordsInLink, words]);

  const qrUrl = useMemo(() => {
    // Always keep QR payload compact without words so any camera scans it in <0.5s
    const side = session.variant === 'classic' ? session.firstTurn : duetSide;
    return buildSharedKeyUrl({
      v: 1,
      variant: session.variant,
      gridSize: session.gridSize,
      side,
      grid: grid.join(''),
    });
  }, [session, duetSide, grid]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareNote('Скопируйте ссылку вручную из поля ниже.');
    }
  };

  const handleDownloadPng = () => {
    const dataUrl = renderKeyCardToPng({
      variant: session.variant,
      gridSize: session.gridSize,
      grid,
      firstTurn: session.variant === 'classic' ? session.firstTurn : undefined,
      duetSide: session.variant === 'duet' ? duetSide : undefined,
      rotate180,
      words: showWordsOnKey ? words : undefined,
    });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download =
      session.variant === 'classic'
        ? `codenames-key-${session.firstTurn}.png`
        : `codenames-duet-player-${duetSide === 'A' ? '1' : '2'}.png`;
    a.click();
  };

  const handleWebShare = async () => {
    setShareNote(null);
    const title =
      session.variant === 'classic'
        ? 'Кодовые имена — Карточка ведущего'
        : `Кодовые имена: Дуэт — Ключ Игрока ${duetSide === 'A' ? '1' : '2'}`;
    const text =
      session.variant === 'classic'
        ? `Секретный ключ ведущего (первый ход: ${session.firstTurn === 'red' ? 'Красные' : 'Синие'}):`
        : `Твоя сторона карточки ключа в Дуэте (Игрок ${duetSide === 'A' ? '1' : '2'}):`;

    if (navigator.share) {
      try {
        // Try sharing as PNG image + link if supported
        const dataUrl = renderKeyCardToPng({
          variant: session.variant,
          gridSize: session.gridSize,
          grid,
          firstTurn: session.variant === 'classic' ? session.firstTurn : undefined,
          duetSide: session.variant === 'duet' ? duetSide : undefined,
          rotate180,
          words: showWordsOnKey ? words : undefined,
        });
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], 'codenames-key.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, text, files: [file], url: shareUrl });
          return;
        }
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch {
        // User cancelled or fallback
      }
    }
    await handleCopyLink();
    setShareNote('Ссылка скопирована — вставьте её в Telegram или WhatsApp.');
  };

  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(
    session.variant === 'classic'
      ? 'Секретная карточка ведущего — Кодовые имена'
      : `Кодовые имена: Дуэт — Ключ Игрока ${duetSide === 'A' ? '1' : '2'}`
  )}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${
      session.variant === 'classic'
        ? 'Секретная карточка ведущего (Кодовые имена)'
        : `Ключ Игрока ${duetSide === 'A' ? '1' : '2'} (Кодовые имена: Дуэт)`
    }: ${shareUrl}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92dvh] overflow-y-auto bg-[#1B1815] border border-stone-800 rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle & Header */}
        <div className="w-10 h-1 bg-stone-700 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-display font-semibold tracking-wide text-stone-100">
              Карточка ведущего
            </h2>
            <p className="text-xs text-stone-400">
              {session.variant === 'classic'
                ? `Первый ход: ${session.firstTurn === 'red' ? 'Красные (9)' : 'Синие (9)'}`
                : 'Двухсторонний ключ · 15 зелёных агентов'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-stone-800/80 text-stone-300 hover:text-white flex items-center justify-center transition-colors"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-stone-900 rounded-xl mb-4">
          <button
            type="button"
            onClick={() => setTab('view')}
            className={`min-h-[40px] rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              tab === 'view' ? 'bg-stone-800 text-white' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Eye className="w-4 h-4" />
            На этом экране
          </button>
          <button
            type="button"
            onClick={() => setTab('share')}
            className={`min-h-[40px] rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              tab === 'share' ? 'bg-stone-800 text-white' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <QrCode className="w-4 h-4" />
            На другой телефон
          </button>
        </div>

        {/* Duet Side Switcher */}
        {session.variant === 'duet' && (
          <div className="grid grid-cols-2 gap-2 mb-4">
            <button
              type="button"
              onClick={() => {
                setDuetSide('A');
                setRevealed(false);
              }}
              className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                duetSide === 'A'
                  ? 'bg-emerald-700/30 border-emerald-500 text-emerald-200'
                  : 'bg-stone-900 border-stone-800 text-stone-400'
              }`}
            >
              Сторона Игрока 1
            </button>
            <button
              type="button"
              onClick={() => {
                setDuetSide('B');
                setRevealed(false);
              }}
              className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                duetSide === 'B'
                  ? 'bg-emerald-700/30 border-emerald-500 text-emerald-200'
                  : 'bg-stone-900 border-stone-800 text-stone-400'
              }`}
            >
              Сторона Игрока 2
            </button>
          </div>
        )}

        {!hasSecretKey ? (
          <div className="p-5 rounded-2xl bg-stone-900/90 border border-stone-800 text-center space-y-3">
            <p className="text-sm text-stone-300">
              Сейчас включён ручной режим (игра со своей физической карточкой ключа).
            </p>
            <p className="text-xs text-stone-400">
              Вы можете отсканировать реальную карточку на камеру — игра повторит её и будет сама определять цвета слов!
            </p>
            <button
              type="button"
              onClick={onOpenScannerForGame}
              className="w-full min-h-[46px] rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Camera className="w-4 h-4" />
              Сканировать реальный ключ
            </button>
          </div>
        ) : tab === 'view' ? (
          <div className="space-y-4">
            {!revealed ? (
              <div className="p-6 rounded-2xl bg-stone-900 border border-stone-800 text-center space-y-4">
                <EyeOff className="w-10 h-10 text-amber-500 mx-auto" />
                <div className="space-y-1">
                  <p className="text-base font-semibold text-stone-100">
                    Защита от подглядывания
                  </p>
                  <p className="text-xs text-stone-400 max-w-xs mx-auto">
                    {session.variant === 'classic'
                      ? 'Убедитесь, что обычные игроки не смотрят на экран.'
                      : `Откройте экран только для Игрока ${duetSide === 'A' ? '1' : '2'}.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="w-full min-h-[48px] rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm transition-colors"
                >
                  Показать ключ
                </button>
              </div>
            ) : (
              <>
                <KeyCardVisual
                  variant={session.variant}
                  gridSize={session.gridSize}
                  grid={grid}
                  firstTurn={session.variant === 'classic' ? session.firstTurn : undefined}
                  duetSide={session.variant === 'duet' ? duetSide : undefined}
                  rotate180={rotate180}
                  showSymbols={showSymbols}
                  words={showWordsOnKey ? words : undefined}
                  revealedMask={revealedMask}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setRotate180((v) => !v)}
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <RotateCw className="w-4 h-4" />
                    Повернуть 180°
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowWordsOnKey((v) => !v)}
                    className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      showWordsOnKey
                        ? 'bg-amber-600/25 border border-amber-500/60 text-amber-200'
                        : 'bg-stone-800 text-stone-200 hover:bg-stone-700'
                    }`}
                  >
                    Слова на ключе
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevealed(false)}
                    className="min-h-[42px] px-4 rounded-xl bg-stone-900 border border-stone-700 text-stone-300 text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <EyeOff className="w-4 h-4" />
                    Скрыть
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2 text-center">
              <QrCodeCanvas value={qrUrl} size={196} />
              <p className="text-xs text-stone-400 max-w-xs">
                Наведите камеру телефона капитана на QR-код — карточка ведущего откроется мгновенно, без интернета и регистрации.
              </p>
            </div>

            <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-800 cursor-pointer">
              <span className="text-xs text-stone-300">
                Добавить слова со стола в ссылку (для мессенджера)
              </span>
              <input
                type="checkbox"
                checked={includeWordsInLink}
                onChange={(e) => setIncludeWordsInLink(e.target.checked)}
                className="w-4 h-4 accent-amber-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleWebShare}
                className="min-h-[46px] px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                Поделиться
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="min-h-[46px] px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Картинка PNG
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <a
                href={telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5 text-sky-400" />
                Telegram
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5 text-emerald-400" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[42px] px-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Готово' : 'Ссылка'}
              </button>
            </div>

            {shareNote && <p className="text-xs text-amber-400 text-center">{shareNote}</p>}
          </div>
        )}

        {/* Quick link to override via camera scanner */}
        <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between gap-2">
          <span className="text-xs text-stone-500">
            Есть реальная карта ключа?
          </span>
          <button
            type="button"
            onClick={onOpenScannerForGame}
            className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-amber-400 hover:text-amber-300 hover:bg-stone-900 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5" />
            Считать с камеры
          </button>
        </div>
      </div>
    </div>
  );
};
