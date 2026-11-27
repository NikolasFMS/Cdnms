import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Grid,
  Image as ImageIcon,
  Pencil,
  RefreshCw,
  RotateCw,
  Sparkles,
  Square,
  VideoOff,
} from 'lucide-react';
import { OFFICIAL_BASE_KEYS } from '../data/officialKeys';
import {
  BaseRole,
  DuetCellRole,
  GameSession,
  GameVariant,
  GridSize,
  TeamColor,
} from '../types/game';
import { KeyCardVisual } from '../components/KeyCardVisual';
import { rotateFlatGrid } from '../utils/gameEngine';
import {
  scanKeyCardFromSource,
  validateClassicGrid,
  validateDuetGrid,
} from '../utils/keyScanner';

interface ScannerPageProps {
  defaultVariant: GameVariant;
  defaultGridSize: GridSize;
  activeSession: GameSession | null;
  onApplyClassicKey: (
    roles: BaseRole[],
    firstTurn: TeamColor,
    attachToCurrent: boolean,
    officialKeyId?: number | null
  ) => void;
  onApplyDuetKey: (
    roleA: DuetCellRole[],
    roleB: Array<DuetCellRole | null>,
    attachToCurrent: boolean
  ) => void;
}

export const ScannerPage: React.FC<ScannerPageProps> = ({
  defaultVariant,
  defaultGridSize,
  activeSession,
  onApplyClassicKey,
  onApplyDuetKey,
}) => {
  const [subTab, setSubTab] = useState<'camera' | 'official' | 'manual'>('camera');
  const [variant, setVariant] = useState<GameVariant>(activeSession?.variant ?? defaultVariant);
  const [gridSize] = useState<GridSize>(activeSession?.gridSize ?? defaultGridSize);

  // Camera & Image state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const uploadedImgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);

  // Calibration controls for physical card framing
  const [insetRatio, setInsetRatio] = useState(0.14);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);

  // Recognized / Editable Grids
  const [classicGrid, setClassicGrid] = useState<BaseRole[]>(() =>
    gridSize === 25 ? [...OFFICIAL_BASE_KEYS[0].grid] : Array<BaseRole>(16).fill('N')
  );
  const [firstTurn, setFirstTurn] = useState<TeamColor>('blue');
  const [selectedOfficialId, setSelectedOfficialId] = useState<number | null>(null);

  const [duetActiveSide, setDuetActiveSide] = useState<'A' | 'B'>('A');
  const [duetGridA, setDuetGridA] = useState<DuetCellRole[]>(() =>
    Array<DuetCellRole>(gridSize).fill('N')
  );
  const [duetGridB, setDuetGridB] = useState<DuetCellRole[]>(() =>
    Array<DuetCellRole>(gridSize).fill('N')
  );
  const [duetBScanned, setDuetBScanned] = useState(false);

  const [scanMessage, setScanMessage] = useState<string>(
    'Наведите камеру на реальную карточку ключа или загрузите её фото — игра распознает все клетки.'
  );

  // Stop camera on unmount
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    setCapturedPreviewUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1080 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError(
        'Не удалось открыть камеру. Разрешите доступ в браузере или загрузите фото карточки с устройства.'
      );
      setCameraActive(false);
    }
  };

  const applyScanFromElement = useCallback(
    (source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement) => {
      const res = scanKeyCardFromSource(source, {
        variant,
        gridSize,
        insetRatio,
        offsetX,
        offsetY,
        rotation,
      });

      if (variant === 'classic') {
        setClassicGrid(res.cells as BaseRole[]);
        setFirstTurn(res.firstTurn);
        setSelectedOfficialId(null);
      } else {
        if (duetActiveSide === 'A') {
          setDuetGridA(res.cells as DuetCellRole[]);
        } else {
          setDuetGridB(res.cells as DuetCellRole[]);
          setDuetBScanned(true);
        }
      }
      setScanMessage(res.confidenceNote);
    },
    [variant, gridSize, insetRatio, offsetX, offsetY, rotation, duetActiveSide]
  );

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    // Freeze current video frame into a reusable image so user can adjust sliders without holding phone steady!
    const snapCanvas = document.createElement('canvas');
    snapCanvas.width = video.videoWidth;
    snapCanvas.height = video.videoHeight;
    const ctx = snapCanvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0);
    const dataUrl = snapCanvas.toDataURL('image/jpeg', 0.92);

    const img = new Image();
    img.onload = () => {
      uploadedImgRef.current = img;
      setCapturedPreviewUrl(dataUrl);
      applyScanFromElement(img);
      stopCamera();
    };
    img.src = dataUrl;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        uploadedImgRef.current = img;
        setCapturedPreviewUrl(dataUrl);
        applyScanFromElement(img);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Re-analyze frozen/uploaded photo whenever alignment sliders change
  useEffect(() => {
    if (capturedPreviewUrl && uploadedImgRef.current) {
      applyScanFromElement(uploadedImgRef.current);
    }
  }, [insetRatio, offsetX, offsetY, rotation, capturedPreviewUrl, applyScanFromElement]);

  // Manual tap-to-cycle cell color
  const handleEditCell = (idx: number) => {
    if (variant === 'classic') {
      const order: BaseRole[] = ['R', 'B', 'N', 'X'];
      setClassicGrid((prev) => {
        const next = [...prev];
        next[idx] = order[(order.indexOf(next[idx]) + 1) % order.length];
        return next;
      });
      setSelectedOfficialId(null);
    } else {
      const order: DuetCellRole[] = ['G', 'N', 'X'];
      if (duetActiveSide === 'A') {
        setDuetGridA((prev) => {
          const next = [...prev];
          next[idx] = order[(order.indexOf(next[idx]) + 1) % order.length];
          return next;
        });
      } else {
        setDuetGridB((prev) => {
          const next = [...prev];
          next[idx] = order[(order.indexOf(next[idx]) + 1) % order.length];
          return next;
        });
        setDuetBScanned(true);
      }
    }
  };

  // Generate a mathematically valid Side B matching any valid Side A in Duet (exact p. 12 rules!)
  const handleAutoBuildSideB = () => {
    const greenIdx = duetGridA.map((v, i) => (v === 'G' ? i : -1)).filter((i) => i >= 0);
    const blackIdx = duetGridA.map((v, i) => (v === 'X' ? i : -1)).filter((i) => i >= 0);
    const neutIdx = duetGridA.map((v, i) => (v === 'N' ? i : -1)).filter((i) => i >= 0);

    const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
    const gShuf = shuffle(greenIdx);
    const xShuf = shuffle(blackIdx);
    const nShuf = shuffle(neutIdx);

    const sideB = Array<DuetCellRole>(gridSize).fill('N');
    const overlapGreen = 3;
    const blackOnGreen = gridSize === 25 ? 1 : 0;
    const greenOnBlack = gridSize === 25 ? 1 : 0;
    const blackOnBlack = 1;
    const extraGreenFromNeutral = gridSize === 25 ? 5 : 3;
    const extraBlackFromNeutral = 1;

    gShuf.slice(0, overlapGreen).forEach((i) => (sideB[i] = 'G'));
    gShuf.slice(overlapGreen, overlapGreen + blackOnGreen).forEach((i) => (sideB[i] = 'X'));
    xShuf.slice(0, blackOnBlack).forEach((i) => (sideB[i] = 'X'));
    xShuf.slice(blackOnBlack, blackOnBlack + greenOnBlack).forEach((i) => (sideB[i] = 'G'));
    nShuf.slice(0, extraGreenFromNeutral).forEach((i) => (sideB[i] = 'G'));
    nShuf
      .slice(extraGreenFromNeutral, extraGreenFromNeutral + extraBlackFromNeutral)
      .forEach((i) => (sideB[i] = 'X'));

    setDuetGridB(sideB);
    setDuetBScanned(true);
    setScanMessage('Совместимая сторона Игрока 2 сгенерирована по точным правилам Дуэта.');
  };

  const classicStats = validateClassicGrid(classicGrid, gridSize);
  const duetAStats = validateDuetGrid(duetGridA, gridSize);
  const duetBStats = validateDuetGrid(duetGridB, gridSize);
  const n = Math.round(Math.sqrt(gridSize));

  const canAttachToCurrent =
    activeSession !== null &&
    activeSession.variant === variant &&
    activeSession.gridSize === gridSize;

  const handleApply = (attachToCurrent: boolean) => {
    if (variant === 'classic') {
      const detectedFirst: TeamColor =
        classicStats.r > classicStats.b
          ? 'red'
          : classicStats.b > classicStats.r
          ? 'blue'
          : firstTurn;
      onApplyClassicKey(classicGrid, detectedFirst, attachToCurrent, selectedOfficialId);
    } else {
      const finalB: Array<DuetCellRole | null> = duetBScanned
        ? duetGridB
        : Array(gridSize).fill(null);
      onApplyDuetKey(duetGridA, finalB, attachToCurrent);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-wide text-stone-100">
            Сканер и выбор ключа
          </h1>
          <p className="text-xs text-stone-400 mt-0.5">
            Покажите реальную карточку ведущего камере, загрузите фото с другого телефона или выберите из 54 официальных карт
          </p>
        </div>

        {/* Classic vs Duet toggle */}
        <div className="flex items-center gap-1 p-1 bg-[#1B1815] border border-stone-800 rounded-xl self-start">
          {([
            { id: 'classic', label: 'Базовая' },
            { id: 'duet', label: 'Дуэт' },
          ] as const).map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVariant(v.id)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                variant === v.id
                  ? v.id === 'classic'
                    ? 'bg-red-700/80 text-white'
                    : 'bg-emerald-700/80 text-white'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-mode tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-[#1B1815] border border-stone-800 rounded-xl">
        <button
          type="button"
          onClick={() => setSubTab('camera')}
          className={`min-h-[42px] rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            subTab === 'camera' ? 'bg-stone-800 text-white' : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Camera className="w-4 h-4" />
          Камера / Фото
        </button>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            setSubTab('official');
            setVariant('classic');
          }}
          className={`min-h-[42px] rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            subTab === 'official' ? 'bg-stone-800 text-white' : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Grid className="w-4 h-4" />
          54 ключа
        </button>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            setSubTab('manual');
          }}
          className={`min-h-[42px] rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            subTab === 'manual' ? 'bg-stone-800 text-white' : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Pencil className="w-4 h-4" />
          Вручную
        </button>
      </div>

      {/* TAB 1: CAMERA & PHOTO SCANNER */}
      {subTab === 'camera' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Viewfinder / Photo with live 5x5 grid overlay */}
          <div className="lg:col-span-6 space-y-3">
            {variant === 'duet' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDuetActiveSide('A')}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                    duetActiveSide === 'A'
                      ? 'bg-emerald-700/30 border-emerald-500 text-emerald-200'
                      : 'bg-[#1B1815] border-stone-800 text-stone-400'
                  }`}
                >
                  Сканировать: Игрок 1 {duetAStats.valid ? '✓' : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setDuetActiveSide('B')}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                    duetActiveSide === 'B'
                      ? 'bg-emerald-700/30 border-emerald-500 text-emerald-200'
                      : 'bg-[#1B1815] border-stone-800 text-stone-400'
                  }`}
                >
                  Сканировать: Игрок 2 {duetBScanned && duetBStats.valid ? '✓' : ''}
                </button>
              </div>
            )}

            <div className="relative aspect-square w-full max-w-md mx-auto rounded-3xl overflow-hidden bg-[#161310] border border-stone-800 flex items-center justify-center">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              ) : capturedPreviewUrl ? (
                <img
                  src={capturedPreviewUrl}
                  alt="Фотография карточки ключа"
                  className="w-full h-full object-cover"
                  style={{
                    transform: `rotate(${rotation}deg) translate(${-offsetX * 100}%, ${-offsetY * 100}%)`,
                  }}
                />
              ) : (
                <div className="p-6 text-center space-y-3 max-w-xs">
                  <Camera className="w-10 h-10 text-amber-500/80 mx-auto" />
                  <p className="text-sm font-medium text-stone-200">
                    Покажите карточку ведущего
                  </p>
                  <p className="text-xs text-stone-400 leading-relaxed">
                    Совместите цветные квадраты карточки (или фото с экрана другого телефона) с рамкой сетки {n}×{n}.
                  </p>
                </div>
              )}

              {/* Precision N x N Calibration Grid Overlay */}
              {(cameraActive || capturedPreviewUrl) && (
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  style={{ padding: `${insetRatio * 100}%` }}
                >
                  <div
                    className="w-full h-full border-2 border-amber-400/90 rounded-lg grid shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                    style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}
                  >
                    {Array.from({ length: gridSize }).map((_, idx) => (
                      <div
                        key={idx}
                        className="border border-amber-300/45 flex items-center justify-center"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-300/70" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {cameraError && (
              <p className="text-xs text-red-400 text-center">{cameraError}</p>
            )}

            {/* Camera & Photo Action Buttons */}
            <div className="grid grid-cols-2 gap-2 max-w-md mx-auto">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="min-h-[46px] px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  Включить камеру
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCaptureFrame}
                  className="min-h-[46px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Square className="w-4 h-4 fill-current" />
                  Распознать кадр
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[46px] px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-medium text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <ImageIcon className="w-4 h-4" />
                Загрузить фото
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {cameraActive && (
              <button
                type="button"
                onClick={stopCamera}
                className="w-full max-w-md mx-auto min-h-[38px] rounded-xl bg-stone-900 border border-stone-800 text-stone-400 text-xs flex items-center justify-center gap-1.5"
              >
                <VideoOff className="w-3.5 h-3.5" />
                Остановить камеру
              </button>
            )}

            {/* Alignment calibration sliders */}
            {(cameraActive || capturedPreviewUrl) && (
              <div className="max-w-md mx-auto p-3.5 rounded-2xl bg-[#1B1815] border border-stone-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-stone-300">
                  <span>Подстройка рамки сетки</span>
                  <button
                    type="button"
                    onClick={() =>
                      setRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))
                    }
                    className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1 text-[11px]"
                  >
                    <RotateCw className="w-3 h-3" />
                    Поворот {rotation}°
                  </button>
                </div>

                <label className="flex items-center gap-3 text-[11px] text-stone-400">
                  <span className="w-16 shrink-0">Размер</span>
                  <input
                    type="range"
                    min={0.04}
                    max={0.32}
                    step={0.01}
                    value={insetRatio}
                    onChange={(e) => setInsetRatio(Number(e.target.value))}
                    className="flex-1 accent-amber-500"
                  />
                </label>
                <label className="flex items-center gap-3 text-[11px] text-stone-400">
                  <span className="w-16 shrink-0">Сдвиг X</span>
                  <input
                    type="range"
                    min={-0.14}
                    max={0.14}
                    step={0.01}
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="flex-1 accent-amber-500"
                  />
                </label>
                <label className="flex items-center gap-3 text-[11px] text-stone-400">
                  <span className="w-16 shrink-0">Сдвиг Y</span>
                  <input
                    type="range"
                    min={-0.14}
                    max={0.14}
                    step={0.01}
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="flex-1 accent-amber-500"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Right: Live Recognized Result + Manual Tap-to-Fix + Apply */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl bg-[#1B1815] border border-stone-800 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-stone-100">
                  Распознанная карта (нажмите на клетку для правки)
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    if (variant === 'classic') {
                      setClassicGrid((g) => rotateFlatGrid(g, 90));
                    } else if (duetActiveSide === 'A') {
                      setDuetGridA((g) => rotateFlatGrid(g, 90));
                    } else {
                      setDuetGridB((g) => rotateFlatGrid(g, 90));
                    }
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-300 text-xs flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  90°
                </button>
              </div>

              <KeyCardVisual
                variant={variant}
                gridSize={gridSize}
                grid={
                  variant === 'classic'
                    ? classicGrid
                    : duetActiveSide === 'A'
                    ? duetGridA
                    : duetGridB
                }
                firstTurn={
                  classicStats.r > classicStats.b
                    ? 'red'
                    : classicStats.b > classicStats.r
                    ? 'blue'
                    : firstTurn
                }
                onCellClick={handleEditCell}
                compact
              />

              {/* Validation summary */}
              {variant === 'classic' ? (
                <div className="text-xs text-center space-y-1 tabular-nums">
                  <div className="flex items-center justify-center gap-3">
                    <span className="text-red-400 font-semibold">◆ Кр: {classicStats.r}</span>
                    <span className="text-sky-400 font-semibold">● Син: {classicStats.b}</span>
                    <span className="text-stone-300">Мирн: {classicStats.n}</span>
                    <span className="text-stone-400">✕ Уб: {classicStats.x}</span>
                  </div>
                  <div className={classicStats.valid ? 'text-emerald-400' : 'text-amber-400'}>
                    {classicStats.valid
                      ? 'Состав карты корректен (9 / 8 / 7 / 1)'
                      : scanMessage}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-center space-y-2 tabular-nums">
                  <div className="flex items-center justify-center gap-3">
                    <span className="text-emerald-400 font-semibold">
                      ★ Агенты: {(duetActiveSide === 'A' ? duetAStats : duetBStats).g}
                    </span>
                    <span className="text-stone-300">
                      Мирн: {(duetActiveSide === 'A' ? duetAStats : duetBStats).n}
                    </span>
                    <span className="text-stone-400">
                      ✕ Уб: {(duetActiveSide === 'A' ? duetAStats : duetBStats).x}
                    </span>
                  </div>
                  {!duetBScanned && duetAStats.valid && (
                    <button
                      type="button"
                      onClick={handleAutoBuildSideB}
                      className="min-h-[38px] px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-emerald-300 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Создать совместимую сторону Игрока 2
                    </button>
                  )}
                </div>
              )}

              {/* Apply Actions */}
              <div className="space-y-2 pt-2 border-t border-stone-800">
                {canAttachToCurrent && (
                  <button
                    type="button"
                    onClick={() => handleApply(true)}
                    className="w-full min-h-[48px] rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Подключить ключ к текущему столу
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleApply(false)}
                  className={`w-full min-h-[48px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                    canAttachToCurrent
                      ? 'bg-stone-800 hover:bg-stone-700 text-stone-100'
                      : 'bg-amber-600 hover:bg-amber-500 text-stone-950'
                  }`}
                >
                  Начать новую партию с этим ключом
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 54 OFFICIAL KEYS */}
      {subTab === 'official' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-stone-400">
              Все 54 официальные карточки ключей из оригинальной коробки (доступны для сетки 5×5)
            </p>
            {selectedOfficialId && (
              <span className="text-xs font-mono text-amber-400 whitespace-nowrap">
                Выбрана #{selectedOfficialId}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {OFFICIAL_BASE_KEYS.map((keyItem) => {
              const active = selectedOfficialId === keyItem.id;
              return (
                <button
                  key={keyItem.id}
                  type="button"
                  onClick={() => {
                    setClassicGrid([...keyItem.grid]);
                    setFirstTurn(keyItem.firstTurn);
                    setSelectedOfficialId(keyItem.id);
                  }}
                  className={`p-2.5 rounded-2xl border text-left transition-all ${
                    active
                      ? 'bg-amber-600/20 border-amber-500'
                      : 'bg-[#1B1815] border-stone-800 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] mb-1.5 tabular-nums">
                    <span className="font-mono font-semibold text-stone-200">#{keyItem.id}</span>
                    <span
                      className={
                        keyItem.firstTurn === 'red' ? 'text-red-400' : 'text-sky-400'
                      }
                    >
                      {keyItem.firstTurn === 'red' ? 'Красные' : 'Синие'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-0.5 aspect-square p-1 rounded-lg bg-stone-900">
                    {keyItem.grid.map((c, idx) => (
                      <span
                        key={idx}
                        className={`rounded-[2px] ${
                          c === 'R'
                            ? 'bg-red-600'
                            : c === 'B'
                            ? 'bg-sky-500'
                            : c === 'X'
                            ? 'bg-zinc-950 border border-zinc-600'
                            : 'bg-[#D6C5A4]'
                        }`}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="sticky bottom-16 sm:bottom-4 z-20 p-3 rounded-2xl bg-[#1B1815]/95 backdrop-blur-md border border-stone-700 flex flex-wrap items-center justify-between gap-2 shadow-2xl">
            <div className="text-xs text-stone-300">
              {selectedOfficialId
                ? `Карточка #${selectedOfficialId} (${firstTurn === 'red' ? 'Красные первыми' : 'Синие первыми'})`
                : 'Нажмите на любую карточку выше'}
            </div>
            <div className="flex items-center gap-2">
              {canAttachToCurrent && (
                <button
                  type="button"
                  onClick={() => handleApply(true)}
                  className="min-h-[42px] px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-semibold"
                >
                  К текущей игре
                </button>
              )}
              <button
                type="button"
                onClick={() => handleApply(false)}
                className="min-h-[42px] px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold"
              >
                Играть с этим ключом
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MANUAL KEY DESIGNER */}
      {subTab === 'manual' && (
        <div className="max-w-md mx-auto rounded-2xl bg-[#1B1815] border border-stone-800 p-5 space-y-4">
          <div className="text-center space-y-1">
            <h2 className="font-display text-lg font-semibold text-stone-100">
              Ручной ввод карты ключа
            </h2>
            <p className="text-xs text-stone-400">
              Нажимайте на клетки, чтобы перенести реальную карточку с бумажного носителя за 15 секунд
            </p>
          </div>

          {variant === 'duet' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDuetActiveSide('A')}
                className={`min-h-[40px] rounded-xl text-xs font-semibold border ${
                  duetActiveSide === 'A'
                    ? 'bg-emerald-700/30 border-emerald-500 text-emerald-200'
                    : 'bg-stone-900 border-stone-800 text-stone-400'
                }`}
              >
                Игрок 1 ({duetAStats.g}/9)
              </button>
              <button
                type="button"
                onClick={() => setDuetActiveSide('B')}
                className={`min-h-[40px] rounded-xl text-xs font-semibold border ${
                  duetActiveSide === 'B'
                    ? 'bg-emerald-700/30 border-emerald-500 text-emerald-200'
                    : 'bg-stone-900 border-stone-800 text-stone-400'
                }`}
              >
                Игрок 2 ({duetBStats.g}/9)
              </button>
            </div>
          )}

          <KeyCardVisual
            variant={variant}
            gridSize={gridSize}
            grid={
              variant === 'classic'
                ? classicGrid
                : duetActiveSide === 'A'
                ? duetGridA
                : duetGridB
            }
            firstTurn={classicStats.r >= classicStats.b ? 'red' : 'blue'}
            onCellClick={handleEditCell}
          />

          <div className="text-xs text-center tabular-nums text-stone-300">
            {variant === 'classic'
              ? `◆ Красные: ${classicStats.r} · ● Синие: ${classicStats.b} · Мирные: ${classicStats.n} · ✕ Убийца: ${classicStats.x}`
              : `★ Агенты: ${(duetActiveSide === 'A' ? duetAStats : duetBStats).g} · Мирные: ${
                  (duetActiveSide === 'A' ? duetAStats : duetBStats).n
                } · ✕ Убийцы: ${(duetActiveSide === 'A' ? duetAStats : duetBStats).x}`}
          </div>

          <div className="space-y-2">
            {canAttachToCurrent && (
              <button
                type="button"
                onClick={() => handleApply(true)}
                className="w-full min-h-[46px] rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm"
              >
                Подключить к текущему столу
              </button>
            )}
            <button
              type="button"
              onClick={() => handleApply(false)}
              className={`w-full min-h-[46px] rounded-xl font-semibold text-sm ${
                canAttachToCurrent
                  ? 'bg-stone-800 text-stone-100'
                  : 'bg-amber-600 text-stone-950'
              }`}
            >
              Начать партию с этим ключом
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
