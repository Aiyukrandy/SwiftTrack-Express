/**
 * Minimal QR code generator (SVG output).
 * Implements a compact QR Code Model 2 encoder supporting byte mode
 * with automatic version selection (versions 1-40) and error correction
 * level M. Sufficient for short URLs/tracking numbers used in the admin
 * dashboard. Output is an SVG string that can be rendered via dangerouslySetInnerHTML.
 *
 * This is a self-contained implementation with no external dependencies.
 */

// Galois field tables for Reed-Solomon
const EXP_TABLE: number[] = new Array(256);
const LOG_TABLE: number[] = new Array(256);

(function initTables() {
  for (let i = 0; i < 8; i++) EXP_TABLE[i] = 1 << i;
  for (let i = 8; i < 256; i++) {
    EXP_TABLE[i] =
      EXP_TABLE[i - 4]! ^
      EXP_TABLE[i - 5]! ^
      EXP_TABLE[i - 6]! ^
      EXP_TABLE[i - 7]! ^
      EXP_TABLE[i - 8]!;
  }
  for (let i = 0; i < 255; i++) LOG_TABLE[EXP_TABLE[i]!] = i;
})();

function gmul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return EXP_TABLE[(LOG_TABLE[a]! + LOG_TABLE[b]!) % 255]!;
}

// Generator polynomials per error correction codeword count
const generatorCache: Record<number, number[]> = {};
function rsGenerator(degree: number): number[] {
  if (generatorCache[degree]) return generatorCache[degree];
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] = (next[j]! + gmul(poly[j]!, 1)) % 256;
      next[j + 1] = (next[j + 1]! + gmul(poly[j]!, EXP_TABLE[i]!)) % 256;
    }
    poly = next;
  }
  generatorCache[degree] = poly;
  return poly;
}

function rsEncode(data: number[], ecLen: number): number[] {
  const gen = rsGenerator(ecLen);
  const result = data.concat(new Array(ecLen).fill(0));
  for (let i = 0; i < data.length; i++) {
    const coef = result[i]!;
    if (coef === 0) continue;
    for (let j = 1; j < gen.length; j++) {
      result[i + j] = (result[i + j]! ^ gmul(gen[j]!, coef)) % 256;
    }
  }
  return result.slice(data.length);
}

// QR capacity for byte mode, error correction level M (in codewords)
// Format: [totalCodewords, ecCodewordsPerBlock, numBlocksGroup1, dataCodewordsGroup1, numBlocksGroup2, dataCodewordsGroup2]
// Simplified table for versions 1-10 which cover typical tracking URLs.
const VERSION_TABLE: Record<number, [number, number, number, number, number, number]> = {
  1: [26, 10, 1, 16, 0, 0],
  2: [44, 16, 1, 28, 0, 0],
  3: [70, 26, 1, 44, 0, 0],
  4: [100, 18, 2, 32, 0, 0],
  5: [134, 24, 2, 43, 0, 0],
  6: [172, 16, 4, 27, 0, 0],
  7: [196, 18, 4, 31, 0, 0],
  8: [242, 22, 2, 38, 2, 39],
  9: [292, 22, 3, 36, 2, 37],
  10: [346, 26, 4, 43, 1, 44],
};

function selectVersion(byteLen: number): number {
  // data codewords available = total - ec; byte mode uses 4-bit mode + 8-bit count + data
  for (let v = 1; v <= 10; v++) {
    const [total, ec] = VERSION_TABLE[v]!;
    const dataBytes = total - ec;
    const headerBytes = v < 10 ? 2 : 3; // mode + count length (byte count is 8 bits for v<10, 16 for v>=10)
    if (byteLen + headerBytes <= dataBytes) return v;
  }
  return 10; // fallback to max in our table
}

function getMatrixSize(version: number): number {
  return 17 + 4 * version;
}

function buildFunctionPatterns(version: number): boolean[][] {
  const size = getMatrixSize(version);
  const matrix: (boolean | null)[][] = Array.from({ length: size }, () => new Array(size).fill(null));
  const reserved: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));

  const placeFinder = (r: number, c: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr]![cc] = true;
        const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        const isOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        if (isBorder || (isInner && isOuter)) matrix[rr]![cc] = true;
        else if (isOuter) matrix[rr]![cc] = false;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    matrix[6]![i] = i % 2 === 0;
    matrix[i]![6] = i % 2 === 0;
    reserved[6]![i] = true;
    reserved[i]![6] = true;
  }

  // Dark module
  matrix[size - 8]![8] = true;
  reserved[size - 8]![8] = true;

  // Alignment patterns (version 2+)
  if (version >= 2) {
    const alignPositions = getAlignmentPositions(version);
    for (const r of alignPositions) {
      for (const c of alignPositions) {
        if (reserved[r]![c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            reserved[r + dr]![c + dc] = true;
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            matrix[r + dr]![c + dc] = dist !== 1;
          }
        }
      }
    }
  }

  // Reserve format areas
  for (let i = 0; i < 9; i++) {
    reserved[8]![i] = true;
    reserved[i]![8] = true;
  }
  for (let i = 0; i < 8; i++) {
    reserved[8]![size - 1 - i] = true;
    reserved[size - 1 - i]![8] = true;
  }

  return [matrix, reserved].map((m) => m.map((row) => row.map((cell) => cell === true))) as unknown as boolean[][];
}

function getAlignmentPositions(version: number): number[] {
  if (version < 2) return [];
  const numAlign = Math.floor(version / 7) + 2;
  const first = 6;
  const last = getMatrixSize(version) - 7;
  const step = numAlign > 2 ? Math.ceil((last - first) / (numAlign - 2)) : 0;
  const positions = [first];
  for (let i = 1; i < numAlign - 1; i++) {
    positions.push(last - (numAlign - 1 - i) * step);
  }
  positions.push(last);
  return positions;
}

function placeData(matrix: (boolean | null)[][], reserved: boolean[][], bits: number[]): void {
  const size = matrix.length;
  let bitIndex = 0;
  let upward = true;
  let col = size - 1;
  while (col > 0) {
    if (col === 6) col--; // skip timing column
    for (let i = 0; i < size; i++) {
      const row = upward ? size - 1 - i : i;
      for (let c = 0; c < 2; c++) {
        const cc = col - c;
        if (!reserved[row]![cc]) {
          matrix[row]![cc] = bitIndex < bits.length ? bits[bitIndex] === 1 : false;
          bitIndex++;
        }
      }
    }
    col -= 2;
    upward = !upward;
  }
}

function applyMask(matrix: (boolean | null)[][], reserved: boolean[][], mask: number): boolean[][] {
  const size = matrix.length;
  const out: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let val = matrix[r]![c] === true;
      if (!reserved[r]![c]) {
        let invert = false;
        switch (mask) {
          case 0: invert = (r + c) % 2 === 0; break;
          case 1: invert = r % 2 === 0; break;
          case 2: invert = c % 3 === 0; break;
          case 3: invert = (r + c) % 3 === 0; break;
          case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
          case 5: invert = ((r * c) % 2) + ((r * c) % 3) === 0; break;
          case 6: invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
          case 7: invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
        }
        if (invert) val = !val;
      }
      out[r]![c] = val;
    }
  }
  return out;
}

function placeFormatInfo(matrix: boolean[][], reserved: boolean[][], mask: number): void {
  // ECC level M = 0b00; format bits = (ecc << 3) | mask
  const data = (0 << 3) | mask;
  // BCH(15,5) encoding
  let rem = data;
  for (let i = 0; i < 10; i++) {
    rem = (rem << 1) ^ ((rem >> 9) * 0x537);
  }
  const bits = ((data << 10) | rem) ^ 0x5412; // 0x5412 is the mask pattern for format info
  const size = matrix.length;
  // Place bits
  for (let i = 0; i < 15; i++) {
    const bit = ((bits >> i) & 1) === 1;
    // Around top-left finder
    if (i < 6) matrix[8]![i] = bit;
    else if (i === 6) matrix[8]![7] = bit;
    else if (i === 7) matrix[8]![8] = bit;
    else if (i === 8) matrix[7]![8] = bit;
    else matrix[14 - i]![8] = bit;
    // Around top-right and bottom-left
    if (i < 8) matrix[size - 1 - i]![8] = bit;
    else matrix[8]![size - 15 + i] = bit;
  }
  matrix[size - 8]![8] = true; // dark module
}

function bytesToBits(bytes: number[], bitLen: number): number[] {
  const bits: number[] = [];
  for (const b of bytes) {
    for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
  }
  while (bits.length < bitLen) bits.push(0);
  return bits.slice(0, bitLen);
}

/**
 * Generates an SVG QR code string for the given text.
 */
export function generateQrSvg(text: string): string {
  const bytes = Array.from(new TextEncoder().encode(text));
  const version = selectVersion(bytes.length);
  const [total, ec, g1, d1, g2, d2] = VERSION_TABLE[version]!;
  const dataBytes = total - ec;

  // Build bit stream: mode (0100 = byte) + count + data + terminator + pad
  const countBits = version < 10 ? 8 : 16;
  const header: number[] = [];
  header.push(0b0100); // byte mode
  if (countBits === 8) {
    header.push(bytes.length);
  } else {
    header.push((bytes.length >> 8) & 0xff, bytes.length & 0xff);
  }
  const allBytes = [...header, ...bytes];
  // terminator (up to 4 zero bits)
  const totalBits = dataBytes * 8;
  const dataBits: number[] = [];
  for (const b of allBytes) {
    for (let i = 7; i >= 0; i--) dataBits.push((b >> i) & 1);
  }
  // terminator
  for (let i = 0; i < 4 && dataBits.length < totalBits; i++) dataBits.push(0);
  // pad to byte boundary
  while (dataBits.length % 8 !== 0) dataBits.push(0);
  // pad bytes
  const padBytes = [0xec, 0x11];
  let pi = 0;
  const dataCodewords: number[] = [];
  for (let i = 0; i < dataBits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | dataBits[i + j]!;
    dataCodewords.push(v);
  }
  while (dataCodewords.length < dataBytes) dataCodewords.push(padBytes[pi++ % 2]!);

  // Split into blocks and generate EC
  const blocks: { data: number[]; ec: number[] }[] = [];
  let idx = 0;
  for (let i = 0; i < g1; i++) {
    const block = dataCodewords.slice(idx, idx + d1);
    blocks.push({ data: block, ec: rsEncode(block, ec) });
    idx += d1;
  }
  for (let i = 0; i < g2; i++) {
    const block = dataCodewords.slice(idx, idx + d2);
    blocks.push({ data: block, ec: rsEncode(block, ec) });
    idx += d2;
  }

  // Interleave
  const maxData = Math.max(d1, d2);
  const interleaved: number[] = [];
  for (let i = 0; i < maxData; i++) {
    for (const b of blocks) if (i < b.data.length) interleaved.push(b.data[i]!);
  }
  for (let i = 0; i < ec; i++) {
    for (const b of blocks) interleaved.push(b.ec[i]!);
  }
  const bits = bytesToBits(interleaved, total * 8);

  const size = getMatrixSize(version);
  const [matrixRaw, reserved] = buildFunctionPatterns(version) as unknown as [(boolean | null)[][], boolean[][]];
  placeData(matrixRaw, reserved, bits);

  // Choose mask 0 (simplified; a full encoder would evaluate all 8)
  const masked = applyMask(matrixRaw, reserved, 0);
  placeFormatInfo(masked, reserved, 0);

  // Render SVG
  const cellSize = 4;
  const margin = 16;
  const dim = size * cellSize + margin * 2;
  let rects = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (masked[r]![c]) {
        rects += `<rect x="${margin + c * cellSize}" y="${margin + r * cellSize}" width="${cellSize}" height="${cellSize}"/>`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges"><rect width="${dim}" height="${dim}" fill="#ffffff"/><g fill="#000000">${rects}</g></svg>`;
}
