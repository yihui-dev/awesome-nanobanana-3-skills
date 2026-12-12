/**
 * Zero-dependency RGBA PNG codec & pixel alignment library for bs-live2d-stage.
 * Pure Node.js (uses built-in node:zlib only).
 */

import zlib from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// Precomputed CRC32 lookup table
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Decode PNG Buffer (8-bit RGB, RGBA, Grayscale, Grayscale+Alpha, Palette) -> { width, height, data: Uint8Array }
 */
export function decodePng(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Invalid PNG signature');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) break;

    if (type === 'IHDR') {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
      interlace = buf[dataStart + 12];
      if (bitDepth !== 8 && bitDepth !== 16) {
        throw new Error(`Unsupported PNG bit depth: ${bitDepth}`);
      }
      if (interlace !== 0) {
        throw new Error('Interlaced Adam7 PNG is not supported');
      }
    } else if (type === 'PLTE') {
      palette = buf.subarray(dataStart, dataEnd);
    } else if (type === 'tRNS') {
      trns = buf.subarray(dataStart, dataEnd);
    } else if (type === 'IDAT') {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (!width || !height || idatChunks.length === 0) {
    throw new Error('Incomplete PNG stream');
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const channelsByType = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const channels = channelsByType[colorType];
  if (!channels) throw new Error(`Unsupported PNG colorType: ${colorType}`);

  const bytesPerSample = bitDepth === 16 ? 2 : 1;
  const bpp = channels * bytesPerSample;
  const stride = width * bpp;
  const unfilt = new Uint8Array(height * stride);

  let inPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[inPos++];
    const rowOff = y * stride;
    const prevOff = (y - 1) * stride;
    for (let x = 0; x < stride; x++) {
      const xVal = raw[inPos++];
      const a = x >= bpp ? unfilt[rowOff + x - bpp] : 0;
      const b = y > 0 ? unfilt[prevOff + x] : 0;
      const c = (x >= bpp && y > 0) ? unfilt[prevOff + x - bpp] : 0;
      let recon = xVal;
      if (filter === 1) recon = (xVal + a) & 0xff;
      else if (filter === 2) recon = (xVal + b) & 0xff;
      else if (filter === 3) recon = (xVal + ((a + b) >>> 1)) & 0xff;
      else if (filter === 4) recon = (xVal + paethPredictor(a, b, c)) & 0xff;
      unfilt[rowOff + x] = recon;
    }
  }

  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const si = y * stride + x * bpp;
      const di = (y * width + x) * 4;
      if (colorType === 6) {
        out[di] = unfilt[si];
        out[di + 1] = unfilt[si + bytesPerSample];
        out[di + 2] = unfilt[si + bytesPerSample * 2];
        out[di + 3] = unfilt[si + bytesPerSample * 3];
      } else if (colorType === 2) {
        const r = unfilt[si];
        const g = unfilt[si + bytesPerSample];
        const b = unfilt[si + bytesPerSample * 2];
        let a = 255;
        if (trns && trns.length >= 6) {
          const tr = trns.readUInt16BE(0) >> (bitDepth === 16 ? 8 : 0);
          const tg = trns.readUInt16BE(2) >> (bitDepth === 16 ? 8 : 0);
          const tb = trns.readUInt16BE(4) >> (bitDepth === 16 ? 8 : 0);
          if (r === tr && g === tg && b === tb) a = 0;
        }
        out[di] = r; out[di + 1] = g; out[di + 2] = b; out[di + 3] = a;
      } else if (colorType === 4) {
        const v = unfilt[si];
        const a = unfilt[si + bytesPerSample];
        out[di] = v; out[di + 1] = v; out[di + 2] = v; out[di + 3] = a;
      } else if (colorType === 0) {
        const v = unfilt[si];
        let a = 255;
        if (trns && trns.length >= 2) {
          const tv = trns.readUInt16BE(0) >> (bitDepth === 16 ? 8 : 0);
          if (v === tv) a = 0;
        }
        out[di] = v; out[di + 1] = v; out[di + 2] = v; out[di + 3] = a;
      } else if (colorType === 3) {
        const idx = unfilt[si];
        out[di] = palette ? palette[idx * 3] : 0;
        out[di + 1] = palette ? palette[idx * 3 + 1] : 0;
        out[di + 2] = palette ? palette[idx * 3 + 2] : 0;
        out[di + 3] = trns && idx < trns.length ? trns[idx] : 255;
      }
    }
  }

  return { width, height, data: out };
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Encode RGBA image { width, height, data } -> compact PNG Buffer.
 * Uses adaptive per-row filter selection (None / Sub / Up / Paeth) for small file size.
 */
export function encodePng(img, compressionLevel = 9) {
  const { width, height, data } = img;
  const stride = width * 4;
  const filtered = Buffer.alloc(height * (stride + 1));

  // Clear RGB on fully transparent pixels to maximize deflate compression
  const clean = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) {
      clean[i] = 0; clean[i + 1] = 0; clean[i + 2] = 0; clean[i + 3] = 0;
    } else {
      clean[i] = data[i]; clean[i + 1] = data[i + 1]; clean[i + 2] = data[i + 2]; clean[i + 3] = data[i + 3];
    }
  }

  const cand = [
    new Uint8Array(stride),
    new Uint8Array(stride),
    new Uint8Array(stride),
    new Uint8Array(stride),
  ];

  for (let y = 0; y < height; y++) {
    const rowOff = y * stride;
    const prevOff = (y - 1) * stride;
    let s0 = 0, s1 = 0, s2 = 0, s4 = 0;

    for (let x = 0; x < stride; x++) {
      const v = clean[rowOff + x];
      const a = x >= 4 ? clean[rowOff + x - 4] : 0;
      const b = y > 0 ? clean[prevOff + x] : 0;
      const c = (x >= 4 && y > 0) ? clean[prevOff + x - 4] : 0;

      const f0 = v;
      const f1 = (v - a) & 0xff;
      const f2 = (v - b) & 0xff;
      const f4 = (v - paethPredictor(a, b, c)) & 0xff;

      cand[0][x] = f0;
      cand[1][x] = f1;
      cand[2][x] = f2;
      cand[3][x] = f4;

      s0 += f0 < 128 ? f0 : 256 - f0;
      s1 += f1 < 128 ? f1 : 256 - f1;
      s2 += f2 < 128 ? f2 : 256 - f2;
      s4 += f4 < 128 ? f4 : 256 - f4;
    }

    let bestFilter = 0;
    let bestBuf = cand[0];
    let bestScore = s0;
    if (s1 < bestScore) { bestScore = s1; bestFilter = 1; bestBuf = cand[1]; }
    if (s2 < bestScore) { bestScore = s2; bestFilter = 2; bestBuf = cand[2]; }
    if (s4 < bestScore) { bestScore = s4; bestFilter = 4; bestBuf = cand[3]; }

    const outRow = y * (stride + 1);
    filtered[outRow] = bestFilter;
    filtered.set(bestBuf, outRow + 1);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(filtered, { level: compressionLevel });
  return Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function createImage(width, height) {
  return { width, height, data: new Uint8Array(width * height * 4) };
}

export function cloneImage(img) {
  return { width: img.width, height: img.height, data: new Uint8Array(img.data) };
}

export function resizeBilinear(src, dstW, dstH) {
  if (src.width === dstW && src.height === dstH) return cloneImage(src);
  const dst = createImage(dstW, dstH);
  const scaleX = src.width / dstW;
  const scaleY = src.height / dstH;

  for (let y = 0; y < dstH; y++) {
    const gy = (y + 0.5) * scaleY - 0.5;
    const y0 = Math.max(0, Math.min(src.height - 1, Math.floor(gy)));
    const y1 = Math.max(0, Math.min(src.height - 1, y0 + 1));
    const fy = Math.max(0, Math.min(1, gy - y0));

    for (let x = 0; x < dstW; x++) {
      const gx = (x + 0.5) * scaleX - 0.5;
      const x0 = Math.max(0, Math.min(src.width - 1, Math.floor(gx)));
      const x1 = Math.max(0, Math.min(src.width - 1, x0 + 1));
      const fx = Math.max(0, Math.min(1, gx - x0));

      const i00 = (y0 * src.width + x0) * 4;
      const i10 = (y0 * src.width + x1) * 4;
      const i01 = (y1 * src.width + x0) * 4;
      const i11 = (y1 * src.width + x1) * 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      // Premultiplied interpolation avoids dark halos
      const a00 = src.data[i00 + 3] / 255;
      const a10 = src.data[i10 + 3] / 255;
      const a01 = src.data[i01 + 3] / 255;
      const a11 = src.data[i11 + 3] / 255;

      const a = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
      const di = (y * dstW + x) * 4;
      if (a <= 1e-4) {
        dst.data[di + 3] = 0;
        continue;
      }
      const r = (src.data[i00] * a00 * w00 + src.data[i10] * a10 * w10 + src.data[i01] * a01 * w01 + src.data[i11] * a11 * w11) / a;
      const g = (src.data[i00 + 1] * a00 * w00 + src.data[i10 + 1] * a10 * w10 + src.data[i01 + 1] * a01 * w01 + src.data[i11 + 1] * a11 * w11) / a;
      const b = (src.data[i00 + 2] * a00 * w00 + src.data[i10 + 2] * a10 * w10 + src.data[i01 + 2] * a01 * w01 + src.data[i11 + 2] * a11 * w11) / a;

      dst.data[di] = Math.max(0, Math.min(255, Math.round(r)));
      dst.data[di + 1] = Math.max(0, Math.min(255, Math.round(g)));
      dst.data[di + 2] = Math.max(0, Math.min(255, Math.round(b)));
      dst.data[di + 3] = Math.max(0, Math.min(255, Math.round(a * 255)));
    }
  }
  return dst;
}

export function findAlphaBounds(img, alphaMin = 10) {
  let minX = img.width, minY = img.height, maxX = -1, maxY = -1;
  let count = 0;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] >= alphaMin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        count++;
      }
    }
  }
  if (count === 0) return { x: 0, y: 0, w: 0, h: 0, pixels: 0 };
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, pixels: count };
}

export function cropWithPad(img, box, pad = 8) {
  if (!box || box.w <= 0 || box.h <= 0) {
    return { image: createImage(2, 2), bounds: { x: 0, y: 0, w: 2, h: 2 } };
  }
  const x0 = Math.max(0, box.x - pad);
  const y0 = Math.max(0, box.y - pad);
  const x1 = Math.min(img.width - 1, box.x + box.w - 1 + pad);
  const y1 = Math.min(img.height - 1, box.y + box.h - 1 + pad);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const out = createImage(w, h);
  for (let y = 0; y < h; y++) {
    const srcStart = ((y0 + y) * img.width + x0) * 4;
    const dstStart = y * w * 4;
    out.data.set(img.data.subarray(srcStart, srcStart + w * 4), dstStart);
  }
  return { image: out, bounds: { x: x0, y: y0, w, h } };
}

export function compositeOver(dst, src, dx = 0, dy = 0, opacity = 1) {
  const ox = Math.round(dx);
  const oy = Math.round(dy);
  for (let y = 0; y < src.height; y++) {
    const ty = oy + y;
    if (ty < 0 || ty >= dst.height) continue;
    for (let x = 0; x < src.width; x++) {
      const tx = ox + x;
      if (tx < 0 || tx >= dst.width) continue;
      const si = (y * src.width + x) * 4;
      const sa = (src.data[si + 3] / 255) * opacity;
      if (sa <= 0) continue;
      const di = (ty * dst.width + tx) * 4;
      const da = dst.data[di + 3] / 255;
      const outA = sa + da * (1 - sa);
      if (outA <= 0) continue;
      dst.data[di] = Math.round((src.data[si] * sa + dst.data[di] * da * (1 - sa)) / outA);
      dst.data[di + 1] = Math.round((src.data[si + 1] * sa + dst.data[di + 1] * da * (1 - sa)) / outA);
      dst.data[di + 2] = Math.round((src.data[si + 2] * sa + dst.data[di + 2] * da * (1 - sa)) / outA);
      dst.data[di + 3] = Math.round(outA * 255);
    }
  }
}

/**
 * Clean wispy semi-transparent noise & pull RGB inward from solid neighbors
 * to eliminate white/grey matting halos on transparent PNGs.
 */
export function defringeAlpha(img, { lowCut = 12, highPass = 235 } = {}) {
  const out = cloneImage(img);
  const { width: w, height: h, data } = out;

  // 1. Cut stray ultra-low alpha haze
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < lowCut) {
      data[i] = 0; data[i + 1] = 0; data[i + 2] = 0; data[i + 3] = 0;
    }
  }

  // 2. Replace color of soft edge pixels using nearest opaque neighbor average
  const srcCopy = new Uint8Array(data);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      const a = srcCopy[idx + 3];
      if (a === 0 || a >= highPass) continue;

      let sr = 0, sg = 0, sb = 0, weight = 0;
      for (let ky = -2; ky <= 2; ky++) {
        const ny = y + ky;
        if (ny < 0 || ny >= h) continue;
        for (let kx = -2; kx <= 2; kx++) {
          const nx = x + kx;
          if (nx < 0 || nx >= w) continue;
          const ni = (ny * w + nx) * 4;
          const na = srcCopy[ni + 3];
          if (na >= highPass) {
            const distW = 1 / (1 + kx * kx + ky * ky);
            sr += srcCopy[ni] * distW;
            sg += srcCopy[ni + 1] * distW;
            sb += srcCopy[ni + 2] * distW;
            weight += distW;
          }
        }
      }
      if (weight > 0) {
        const blend = 1 - a / highPass;
        data[idx] = Math.round(srcCopy[idx] * (1 - blend) + (sr / weight) * blend);
        data[idx + 1] = Math.round(srcCopy[idx + 1] * (1 - blend) + (sg / weight) * blend);
        data[idx + 2] = Math.round(srcCopy[idx + 2] * (1 - blend) + (sb / weight) * blend);
      }
    }
  }
  return out;
}

/**
 * Fallback background flood-fill removal for images that came back with solid/checker matte.
 * Only touches pixels connected to image borders whose RGB is within tolerance of corner color.
 */
export function removeBorderMatte(img, tolerance = 28) {
  const { width: w, height: h, data } = img;
  // Detect if already mostly transparent around borders
  let borderOpaque = 0;
  const samples = [];
  for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 40))) {
    for (const y of [0, h - 1]) {
      const i = (y * w + x) * 4;
      if (data[i + 3] > 200) {
        borderOpaque++;
        samples.push([data[i], data[i + 1], data[i + 2]]);
      }
    }
  }
  if (borderOpaque < 20) return img; // Already transparent background!

  // Median corner/border color
  samples.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  const [br, bg, bb] = samples[Math.floor(samples.length / 2)];

  const out = cloneImage(img);
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  const isBg = (idx4) => {
    const dr = out.data[idx4] - br;
    const dg = out.data[idx4 + 1] - bg;
    const db = out.data[idx4 + 2] - bb;
    return Math.sqrt(dr * dr + dg * dg + db * db) <= tolerance;
  };

  const enqueue = (p) => {
    if (!visited[p] && isBg(p * 4)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const p = queue[head++];
    out.data[p * 4 + 3] = 0;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) enqueue(p - 1);
    if (x < w - 1) enqueue(p + 1);
    if (y > 0) enqueue(p - w);
    if (y < h - 1) enqueue(p + w);
  }

  return defringeAlpha(out);
}

/**
 * Coarse-to-fine pixel shift & mild uniform scale alignment of a generated transparent layer
 * onto the canonical master canvas using alpha-masked RGB similarity.
 */
export function alignLayerToMaster(layer, master, { maxShift = 36, allowScale = true } = {}) {
  const W = master.width;
  const H = master.height;
  const resized = (layer.width === W && layer.height === H) ? layer : resizeBilinear(layer, W, H);

  // Downsample 4x for fast coarse search
  const sW = Math.max(64, Math.round(W / 4));
  const sH = Math.max(64, Math.round(H / 4));
  const mSmall = resizeBilinear(master, sW, sH);
  const lSmall = resizeBilinear(resized, sW, sH);

  // Collect opaque pixels in lSmall
  const pts = [];
  for (let y = 0; y < sH; y++) {
    for (let x = 0; x < sW; x++) {
      const i = (y * sW + x) * 4;
      if (lSmall.data[i + 3] > 140) {
        pts.push(x, y, lSmall.data[i], lSmall.data[i + 1], lSmall.data[i + 2]);
      }
    }
  }
  if (pts.length < 150) {
    return { image: resized, dx: 0, dy: 0, scale: 1, score: 0 };
  }

  const maxStep = Math.ceil(maxShift / 4);
  const scales = allowScale ? [0.97, 0.985, 1.0, 1.015, 1.03] : [1.0];
  let best = { dx: 0, dy: 0, scale: 1, loss: Infinity };

  const cx = sW * 0.5;
  const cy = sH * 0.5;

  for (const sc of scales) {
    for (let dy = -maxStep; dy <= maxStep; dy++) {
      for (let dx = -maxStep; dx <= maxStep; dx++) {
        let err = 0;
        let overlap = 0;
        for (let k = 0; k < pts.length; k += 5) {
          const tx = Math.round((pts[k] - cx) * sc + cx + dx);
          const ty = Math.round((pts[k + 1] - cy) * sc + cy + dy);
          if (tx < 0 || tx >= sW || ty < 0 || ty >= sH) {
            err += 220;
            continue;
          }
          const mi = (ty * sW + tx) * 4;
          if (mSmall.data[mi + 3] < 40) {
            err += 180;
          } else {
            const dr = Math.abs(pts[k + 2] - mSmall.data[mi]);
            const dg = Math.abs(pts[k + 3] - mSmall.data[mi + 1]);
            const db = Math.abs(pts[k + 4] - mSmall.data[mi + 2]);
            err += (dr + dg + db) / 3;
            overlap++;
          }
        }
        if (overlap < pts.length / 25) continue;
        const avgLoss = err / (pts.length / 5);
        if (avgLoss < best.loss) {
          best = { dx, dy, scale: sc, loss: avgLoss };
        }
      }
    }
  }

  // Refine at 1:1 resolution around best coarse shift (+/- 4px)
  const finePts = [];
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const i = (y * W + x) * 4;
      if (resized.data[i + 3] > 160) {
        finePts.push(x, y, resized.data[i], resized.data[i + 1], resized.data[i + 2]);
      }
    }
  }

  const baseDx = best.dx * 4;
  const baseDy = best.dy * 4;
  const sc = best.scale;
  const fcx = W * 0.5;
  const fcy = H * 0.5;
  let fineBest = { dx: baseDx, dy: baseDy, loss: Infinity };

  for (let dy = baseDy - 4; dy <= baseDy + 4; dy++) {
    for (let dx = baseDx - 4; dx <= baseDx + 4; dx++) {
      let err = 0;
      let count = 0;
      for (let k = 0; k < finePts.length; k += 5) {
        const tx = Math.round((finePts[k] - fcx) * sc + fcx + dx);
        const ty = Math.round((finePts[k + 1] - fcy) * sc + fcy + dy);
        if (tx < 0 || tx >= W || ty < 0 || ty >= H) {
          err += 200;
          count++;
          continue;
        }
        const mi = (ty * W + tx) * 4;
        if (master.data[mi + 3] < 40) {
          err += 160;
        } else {
          err += (
            Math.abs(finePts[k + 2] - master.data[mi]) +
            Math.abs(finePts[k + 3] - master.data[mi + 1]) +
            Math.abs(finePts[k + 4] - master.data[mi + 2])
          ) / 3;
        }
        count++;
      }
      const avg = count ? err / count : Infinity;
      if (avg < fineBest.loss) fineBest = { dx, dy, loss: avg };
    }
  }

  // Apply transform cleanly
  const shifted = createImage(W, H);
  for (let y = 0; y < H; y++) {
    const sy = (y - fineBest.dy - fcy) / sc + fcy;
    const y0 = Math.floor(sy);
    const fy = sy - y0;
    if (y0 < 0 || y0 >= H - 1) continue;
    for (let x = 0; x < W; x++) {
      const sx = (x - fineBest.dx - fcx) / sc + fcx;
      const x0 = Math.floor(sx);
      const fx = sx - x0;
      if (x0 < 0 || x0 >= W - 1) continue;

      const i00 = (y0 * W + x0) * 4;
      const i10 = (y0 * W + x0 + 1) * 4;
      const i01 = ((y0 + 1) * W + x0) * 4;
      const i11 = ((y0 + 1) * W + x0 + 1) * 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const a00 = resized.data[i00 + 3] / 255;
      const a10 = resized.data[i10 + 3] / 255;
      const a01 = resized.data[i01 + 3] / 255;
      const a11 = resized.data[i11 + 3] / 255;
      const a = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
      if (a <= 1e-4) continue;

      const di = (y * W + x) * 4;
      shifted.data[di] = Math.round((resized.data[i00] * a00 * w00 + resized.data[i10] * a10 * w10 + resized.data[i01] * a01 * w01 + resized.data[i11] * a11 * w11) / a);
      shifted.data[di + 1] = Math.round((resized.data[i00 + 1] * a00 * w00 + resized.data[i10 + 1] * a10 * w10 + resized.data[i01 + 1] * a01 * w01 + resized.data[i11 + 1] * a11 * w11) / a);
      shifted.data[di + 2] = Math.round((resized.data[i00 + 2] * a00 * w00 + resized.data[i10 + 2] * a10 * w10 + resized.data[i01 + 2] * a01 * w01 + resized.data[i11 + 2] * a11 * w11) / a);
      shifted.data[di + 3] = Math.round(a * 255);
    }
  }

  return {
    image: shifted,
    dx: fineBest.dx,
    dy: fineBest.dy,
    scale: sc,
    score: Number((100 - Math.min(100, fineBest.loss)).toFixed(2)),
  };
}
