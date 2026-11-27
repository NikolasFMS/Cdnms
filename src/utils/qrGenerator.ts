/**
 * Minimal, zero-dependency QR Code generator (Byte mode, ECC Level L, Versions 1-14)
 * Produces an exact ISO/IEC 18004 boolean matrix scannable by iOS and Android cameras.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGalois() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    for (let j = 0; j < ecCount - 1; j++) {
      res[j] = res[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    res[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return res;
}

interface VersionSpec {
  version: number;
  totalDataBytes: number;
  ecPerBlock: number;
  blocks: Array<[number, number]>; // [count, dataBytesPerBlock]
  align: number[];
}

// ECC Level L specifications for versions 1 through 14 (up to ~458 bytes)
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, totalDataBytes: 19, ecPerBlock: 7, blocks: [[1, 19]], align: [] },
  { version: 2, totalDataBytes: 34, ecPerBlock: 10, blocks: [[1, 34]], align: [6, 18] },
  { version: 3, totalDataBytes: 55, ecPerBlock: 15, blocks: [[1, 55]], align: [6, 22] },
  { version: 4, totalDataBytes: 80, ecPerBlock: 20, blocks: [[1, 80]], align: [6, 26] },
  { version: 5, totalDataBytes: 108, ecPerBlock: 26, blocks: [[1, 108]], align: [6, 30] },
  { version: 6, totalDataBytes: 136, ecPerBlock: 18, blocks: [[2, 68]], align: [6, 34] },
  { version: 7, totalDataBytes: 156, ecPerBlock: 20, blocks: [[2, 78]], align: [6, 22, 38] },
  { version: 8, totalDataBytes: 194, ecPerBlock: 24, blocks: [[2, 97]], align: [6, 24, 42] },
  { version: 9, totalDataBytes: 232, ecPerBlock: 30, blocks: [[2, 116]], align: [6, 26, 46] },
  { version: 10, totalDataBytes: 274, ecPerBlock: 18, blocks: [[2, 68], [2, 69]], align: [6, 28, 50] },
  { version: 11, totalDataBytes: 324, ecPerBlock: 20, blocks: [[4, 81]], align: [6, 30, 54] },
  { version: 12, totalDataBytes: 370, ecPerBlock: 24, blocks: [[2, 92], [2, 93]], align: [6, 32, 58] },
  { version: 13, totalDataBytes: 428, ecPerBlock: 26, blocks: [[4, 107]], align: [6, 34, 62] },
  { version: 14, totalDataBytes: 461, ecPerBlock: 30, blocks: [[3, 115], [1, 116]], align: [6, 26, 46, 66] },
];

// Format info bits for ECC L (01) and masks 0..7
const FORMAT_BITS_L = [
  0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976,
];

// Version info bits for versions 7..14
const VERSION_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
  11: 0x0bbf6,
  12: 0x0c762,
  13: 0x0d847,
  14: 0x0e60d,
};

function encodeBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = encodeBytes(text);
  const spec = VERSION_SPECS.find((s) => {
    const headerBits = s.version >= 10 ? 20 : 12; // 4 mode + (16 or 8) count
    return Math.ceil((headerBits + bytes.length * 8) / 8) <= s.totalDataBytes;
  });

  if (!spec) {
    throw new Error('QR payload too long');
  }

  // Build bit buffer
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, spec.version >= 10 ? 16 : 8);
  for (const b of bytes) pushBits(b, 8);

  const totalDataBits = spec.totalDataBytes * 8;
  const terminatorLen = Math.min(4, totalDataBits - bits.length);
  pushBits(0, terminatorLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < totalDataBits) {
    pushBits(padBytes[padIdx % 2], 8);
    padIdx++;
  }

  const dataBytes = new Uint8Array(spec.totalDataBytes);
  for (let i = 0; i < spec.totalDataBytes; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) {
      val = (val << 1) | bits[i * 8 + b];
    }
    dataBytes[i] = val;
  }

  // Split into blocks and compute RS ECC
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const [count, len] of spec.blocks) {
    for (let i = 0; i < count; i++) {
      const slice = dataBytes.subarray(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEcc(slice, spec.ecPerBlock));
    }
  }

  // Interleave codewords
  const interleaved: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) interleaved.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const blk of ecBlocks) {
      interleaved.push(blk[i]);
    }
  }

  const size = spec.version * 4 + 17;
  const matrix: number[][] = Array.from({ length: size }, () => Array(size).fill(-1));
  const isFunc: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setFunc = (r: number, c: number, val: number) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      matrix[r][c] = val;
      isFunc[r][c] = true;
    }
  };

  // Finder patterns + separators
  const placeFinder = (row: number, col: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (isBorder || isInner) ? 1 : 0);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0 ? 1 : 0);
    setFunc(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Alignment patterns
  const align = spec.align;
  for (let i = 0; i < align.length; i++) {
    for (let j = 0; j < align.length; j++) {
      const r = align[i];
      const c = align[j];
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const isDark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(r + dr, c + dc, isDark ? 1 : 0);
        }
      }
    }
  }

  // Reserve format info areas + dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, 0);
      setFunc(i, 8, 0);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, 0);
    setFunc(size - 1 - i, 8, 0);
  }
  setFunc(size - 8, 8, 1);

  // Reserve version info for version >= 7
  if (spec.version >= 7) {
    const vBits = VERSION_BITS[spec.version];
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >>> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Place data bits in zig-zag columns
  let bitIndex = 0;
  const totalBits = interleaved.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const upward = ((right + 1) & 2) === 0;
      const r = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (!isFunc[r][c]) {
          let bit = 0;
          if (bitIndex < totalBits) {
            bit = (interleaved[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
            bitIndex++;
          }
          matrix[r][c] = bit;
        }
      }
    }
  }

  // Evaluate 8 masks and pick lowest penalty
  const maskFn = (m: number, r: number, c: number): boolean => {
    switch (m) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  const applyFormat = (grid: number[][], maskId: number) => {
    const fBits = FORMAT_BITS_L[maskId];
    for (let i = 0; i <= 5; i++) grid[8][i] = (fBits >>> (14 - i)) & 1;
    grid[8][7] = (fBits >>> 8) & 1;
    grid[8][8] = (fBits >>> 7) & 1;
    grid[7][8] = (fBits >>> 6) & 1;
    for (let i = 0; i <= 5; i++) grid[5 - i][8] = (fBits >>> (5 - i)) & 1;

    for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = (fBits >>> i) & 1;
    for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = (fBits >>> (14 - i)) & 1;
  };

  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid: number[][] = matrix;

  for (let m = 0; m < 8; m++) {
    const cand = matrix.map((row, r) =>
      row.map((val, c) => (isFunc[r][c] ? val : val ^ (maskFn(m, r, c) ? 1 : 0)))
    );
    applyFormat(cand, m);

    // Penalty calculation (runs + 2x2 blocks + balance)
    let score = 0;
    let darkCount = 0;
    for (let r = 0; r < size; r++) {
      let runRow = 1;
      let runCol = 1;
      for (let c = 0; c < size; c++) {
        if (cand[r][c] === 1) darkCount++;
        if (c > 0) {
          if (cand[r][c] === cand[r][c - 1]) {
            runRow++;
            if (runRow === 5) score += 3;
            else if (runRow > 5) score += 1;
          } else {
            runRow = 1;
          }
          if (cand[c][r] === cand[c - 1][r]) {
            runCol++;
            if (runCol === 5) score += 3;
            else if (runCol > 5) score += 1;
          } else {
            runCol = 1;
          }
        }
        if (r < size - 1 && c < size - 1) {
          const v = cand[r][c];
          if (v === cand[r][c + 1] && v === cand[r + 1][c] && v === cand[r + 1][c + 1]) {
            score += 3;
          }
        }
      }
    }
    const pct = (darkCount * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;

    if (score < bestScore) {
      bestScore = score;
      bestMask = m;
      bestGrid = cand;
    }
  }

  void bestMask;
  return bestGrid.map((row) => row.map((v) => v === 1));
}
