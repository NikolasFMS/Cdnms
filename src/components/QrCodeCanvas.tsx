import React, { useMemo } from 'react';
import { generateQrMatrix } from '../utils/qrGenerator';

interface QrCodeCanvasProps {
  value: string;
  size?: number;
}

export const QrCodeCanvas: React.FC<QrCodeCanvasProps> = ({ value, size = 216 }) => {
  const matrix = useMemo(() => {
    try {
      return generateQrMatrix(value);
    } catch {
      return null;
    }
  }, [value]);

  if (!matrix) {
    return (
      <div className="p-4 rounded-xl bg-stone-900 border border-stone-700 text-xs text-stone-400 text-center">
        Слишком длинная ссылка для QR-кода — отключите слова в ссылке.
      </div>
    );
  }

  const count = matrix.length;
  const quiet = 3;
  const total = count + quiet * 2;

  return (
    <div className="inline-flex flex-col items-center p-3 bg-white rounded-2xl shadow-lg">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${total} ${total}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label="QR-код карточки ведущего"
      >
        <rect width={total} height={total} fill="#FFFFFF" />
        {matrix.map((row, r) =>
          row.map((dark, c) =>
            dark ? (
              <rect
                key={`${r}-${c}`}
                x={c + quiet}
                y={r + quiet}
                width={1}
                height={1}
                fill="#111111"
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
};
