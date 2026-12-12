/**
 * Zero-dependency RGBA PNG codec, pixel alignment, filigree-safe component extraction,
 * mathematical overlap joint solver, and affine QA renderer for bs-shadow-puppet-stage.
 * Pure Node.js 20+ (uses built-in node:zlib only).
 */

import zlib from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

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

export function encodePng(img, compressionLevel = 9) {
  const { width, height, data } = img;
  const stride = width * 4;
  const filtered = Buffer.alloc(height * (stride + 1));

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
  ihdr[8] = 8;
  ihdr[9] = 6;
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

export function createImage(width, height, fillRgba = null) {
  const data = new Uint8Array(width * height * 4);
  if (fillRgba) {
    const [r, g, b, a] = fillRgba;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a;
    }
  }
  return { width, height, data };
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
 * Composite src onto dst using 2D forward affine matrix [a, b, c, d, tx, ty]
 * where dstX = a*srcX + c*srcY + tx, dstY = b*srcX + d*srcY + ty.
 * Uses inverse bilinear premultiplied sampling for crisp rotated puppet parts!
 */
export function compositeAffine(dst, src, m, opacity = 1) {
  const [a, b, c, d, tx, ty] = m;
  const det = a * d - b * c;
  if (Math.abs(det) < 1e-8) return;
  const ia = d / det;
  const ib = -b / det;
  const ic = -c / det;
  const id = a / det;

  const corners = [
    [0, 0],
    [src.width, 0],
    [0, src.height],
    [src.width, src.height],
  ];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [cx, cy] of corners) {
    const px = a * cx + c * cy + tx;
    const py = b * cx + d * cy + ty;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }

  const x0 = Math.max(0, Math.floor(minX));
  const x1 = Math.min(dst.width - 1, Math.ceil(maxX));
  const y0 = Math.max(0, Math.floor(minY));
  const y1 = Math.min(dst.height - 1, Math.ceil(maxY));

  for (let y = y0; y <= y1; y++) {
    const ry = y - ty;
    for (let x = x0; x <= x1; x++) {
      const rx = x - tx;
      const sx = ia * rx + ic * ry;
      const sy = ib * rx + id * ry;
      if (sx < 0 || sy < 0 || sx >= src.width - 1 || sy >= src.height - 1) continue;

      const ix = Math.floor(sx);
      const iy = Math.floor(sy);
      const fx = sx - ix;
      const fy = sy - iy;

      const i00 = (iy * src.width + ix) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + src.width * 4;
      const i11 = i01 + 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const a00 = src.data[i00 + 3] / 255;
      const a10 = src.data[i10 + 3] / 255;
      const a01 = src.data[i01 + 3] / 255;
      const a11 = src.data[i11 + 3] / 255;
      const saRaw = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
      if (saRaw <= 1e-4) continue;

      const r = (src.data[i00] * a00 * w00 + src.data[i10] * a10 * w10 + src.data[i01] * a01 * w01 + src.data[i11] * a11 * w11) / saRaw;
      const g = (src.data[i00 + 1] * a00 * w00 + src.data[i10 + 1] * a10 * w10 + src.data[i01 + 1] * a01 * w01 + src.data[i11 + 1] * a11 * w11) / saRaw;
      const bl = (src.data[i00 + 2] * a00 * w00 + src.data[i10 + 2] * a10 * w10 + src.data[i01 + 2] * a01 * w01 + src.data[i11 + 2] * a11 * w11) / saRaw;

      const sa = saRaw * opacity;
      const di = (y * dst.width + x) * 4;
      const da = dst.data[di + 3] / 255;
      const outA = sa + da * (1 - sa);
      if (outA <= 0) continue;

      dst.data[di] = Math.round((r * sa + dst.data[di] * da * (1 - sa)) / outA);
      dst.data[di + 1] = Math.round((g * sa + dst.data[di + 1] * da * (1 - sa)) / outA);
      dst.data[di + 2] = Math.round((bl * sa + dst.data[di + 2] * da * (1 - sa)) / outA);
      dst.data[di + 3] = Math.round(outA * 255);
    }
  }
}

export function defringeAlpha(img, { lowCut = 14, highPass = 232 } = {}) {
  const out = cloneImage(img);
  const { width: w, height: h, data } = out;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < lowCut) {
      data[i] = 0; data[i + 1] = 0; data[i + 2] = 0; data[i + 3] = 0;
    }
  }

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

export function removeBorderMatte(img, tolerance = 28) {
  const { width: w, height: h, data } = img;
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
  if (borderOpaque < 20) return img;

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

export function alignLayerToMaster(layer, master, { maxShift = 44, allowScale = true } = {}) {
  const W = master.width;
  const H = master.height;
  const resized = (layer.width === W && layer.height === H) ? layer : resizeBilinear(layer, W, H);

  const sW = Math.max(64, Math.round(W / 4));
  const sH = Math.max(64, Math.round(H / 4));
  const mSmall = resizeBilinear(master, sW, sH);
  const lSmall = resizeBilinear(resized, sW, sH);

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
  const scales = allowScale ? [0.96, 0.98, 1.0, 1.02, 1.04] : [1.0];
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
            err += 165;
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
          err += 150;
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

/**
 * Filigree-safe connected component extraction:
 * 1. Dilates alpha mask by `mergeDist` pixels (on a 2x downsampled mask for speed) so tiny hanging beads/tassels
 *    and hollow shadow-puppet filigree cutouts remain united with their parent limb/piece!
 * 2. Labels connected components in the bridged mask, then extracts exact original un-dilated pixels per cluster.
 */
export function extractMergedComponents(img, { minPixels = 350, mergeDist = 10, pad = 8, alphaMin = 20 } = {}) {
  const { width: w, height: h, data } = img;
  const ds = mergeDist > 0 ? 2 : 1;
  const dw = Math.ceil(w / ds);
  const dh = Math.ceil(h / ds);
  const mask = new Uint8Array(dw * dh);

  for (let y = 0; y < h; y++) {
    const dy = (y / ds) | 0;
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] >= alphaMin) {
        mask[dy * dw + ((x / ds) | 0)] = 1;
      }
    }
  }

  // Separable dilation in downsampled space by r = Math.ceil(mergeDist / (2 * ds))
  const r = Math.max(0, Math.round(mergeDist / (2 * ds)));
  let bridged = mask;
  if (r > 0) {
    const horiz = new Uint8Array(dw * dh);
    for (let y = 0; y < dh; y++) {
      const row = y * dw;
      let run = 0;
      for (let x = 0; x < dw; x++) {
        if (mask[row + x]) run = r + 1;
        else if (run > 0) run--;
        if (run > 0) horiz[row + x] = 1;
      }
      run = 0;
      for (let x = dw - 1; x >= 0; x--) {
        if (mask[row + x]) run = r + 1;
        else if (run > 0) run--;
        if (run > 0) horiz[row + x] = 1;
      }
    }
    bridged = new Uint8Array(dw * dh);
    for (let x = 0; x < dw; x++) {
      let run = 0;
      for (let y = 0; y < dh; y++) {
        if (horiz[y * dw + x]) run = r + 1;
        else if (run > 0) run--;
        if (run > 0) bridged[y * dw + x] = 1;
      }
      run = 0;
      for (let y = dh - 1; y >= 0; y--) {
        if (horiz[y * dw + x]) run = r + 1;
        else if (run > 0) run--;
        if (run > 0) bridged[y * dw + x] = 1;
      }
    }
  }

  const labels = new Int32Array(dw * dh);
  const queue = new Int32Array(dw * dh);
  let nextLabel = 0;

  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const start = y * dw + x;
      if (!bridged[start] || labels[start] !== 0) continue;
      nextLabel++;
      let qh = 0, qt = 0;
      labels[start] = nextLabel;
      queue[qt++] = start;
      while (qh < qt) {
        const p = queue[qh++];
        const px = p % dw;
        const py = (p - px) / dw;
        if (px > 0 && bridged[p - 1] && !labels[p - 1]) { labels[p - 1] = nextLabel; queue[qt++] = p - 1; }
        if (px < dw - 1 && bridged[p + 1] && !labels[p + 1]) { labels[p + 1] = nextLabel; queue[qt++] = p + 1; }
        if (py > 0 && bridged[p - dw] && !labels[p - dw]) { labels[p - dw] = nextLabel; queue[qt++] = p - dw; }
        if (py < dh - 1 && bridged[p + dw] && !labels[p + dw]) { labels[p + dw] = nextLabel; queue[qt++] = p + dw; }
      }
    }
  }

  // Gather stats per label using original full-res opaque pixels
  const stats = new Map();
  for (let y = 0; y < h; y++) {
    const dy = (y / ds) | 0;
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a < alphaMin) continue;
      const lbl = labels[dy * dw + ((x / ds) | 0)];
      if (!lbl) continue;
      let st = stats.get(lbl);
      if (!st) {
        st = { label: lbl, minX: x, maxX: x, minY: y, maxY: y, pixels: 0, sumX: 0, sumY: 0 };
        stats.set(lbl, st);
      }
      st.pixels++;
      st.sumX += x;
      st.sumY += y;
      if (x < st.minX) st.minX = x;
      if (x > st.maxX) st.maxX = x;
      if (y < st.minY) st.minY = y;
      if (y > st.maxY) st.maxY = y;
    }
  }

  const kept = [...stats.values()]
    .filter((s) => s.pixels >= minPixels)
    .sort((a, b) => b.pixels - a.pixels);

  const results = [];
  for (let i = 0; i < kept.length; i++) {
    const st = kept[i];
    const x0 = Math.max(0, st.minX - pad);
    const y0 = Math.max(0, st.minY - pad);
    const x1 = Math.min(w - 1, st.maxX + pad);
    const y1 = Math.min(h - 1, st.maxY + pad);
    const cw = x1 - x0 + 1;
    const ch = y1 - y0 + 1;
    const out = createImage(cw, ch);

    for (let y = y0; y <= y1; y++) {
      const dy = (y / ds) | 0;
      for (let x = x0; x <= x1; x++) {
        if (labels[dy * dw + ((x / ds) | 0)] !== st.label) continue;
        const si = (y * w + x) * 4;
        const di = ((y - y0) * cw + (x - x0)) * 4;
        out.data[di] = data[si];
        out.data[di + 1] = data[si + 1];
        out.data[di + 2] = data[si + 2];
        out.data[di + 3] = data[si + 3];
      }
    }

    const cx = st.sumX / st.pixels;
    const cy = st.sumY / st.pixels;
    results.push({
      index: i + 1,
      pixels: st.pixels,
      bounds: { x: x0, y: y0, w: cw, h: ch },
      centroid: [Math.round(cx), Math.round(cy)],
      normCenter: [Number((cx / w).toFixed(3)), Number((cy / h).toFixed(3))],
      image: out,
    });
  }
  return results;
}

/**
 * Mathematical Joint Solver:
 * Computes the exact canvas joint pivot [jx, jy] between a parent part and a child part.
 * 1. If their opaque leather tabs overlap (weighted alpha product >= 15), returns the weighted overlap centroid!
 * 2. Otherwise falls back to the midpoint of the K closest boundary pixel pairs (biased slightly into child so joints stay tight).
 */
export function computeOverlapJoint(parentImg, parentBounds, childImg, childBounds) {
  const ox0 = Math.max(parentBounds.x, childBounds.x);
  const oy0 = Math.max(parentBounds.y, childBounds.y);
  const ox1 = Math.min(parentBounds.x + parentBounds.w - 1, childBounds.x + childBounds.w - 1);
  const oy1 = Math.min(parentBounds.y + parentBounds.h - 1, childBounds.y + childBounds.h - 1);

  let sumW = 0;
  let sumX = 0;
  let sumY = 0;

  if (ox1 >= ox0 && oy1 >= oy0) {
    for (let y = oy0; y <= oy1; y++) {
      const py = y - parentBounds.y;
      const cy = y - childBounds.y;
      for (let x = ox0; x <= ox1; x++) {
        const px = x - parentBounds.x;
        const cx = x - childBounds.x;
        const pa = parentImg.data[(py * parentImg.width + px) * 4 + 3] / 255;
        const ca = childImg.data[(cy * childImg.width + cx) * 4 + 3] / 255;
        const w = pa * ca;
        if (w > 0.08) {
          sumW += w;
          sumX += x * w;
          sumY += y * w;
        }
      }
    }
  }

  if (sumW >= 15) {
    const jx = sumX / sumW;
    const jy = sumY / sumW;
    return {
      method: 'overlap-centroid',
      overlapWeight: Number(sumW.toFixed(1)),
      gapPx: 0,
      jointCanvas: [Number(jx.toFixed(1)), Number(jy.toFixed(1))],
      pivot: [
        Number(((jx - childBounds.x) / childBounds.w).toFixed(4)),
        Number(((jy - childBounds.y) / childBounds.h).toFixed(4)),
      ],
    };
  }

  // Fallback: collect sampled boundary points of parent & child
  const collectEdge = (img, b) => {
    const pts = [];
    const step = Math.max(1, Math.floor(Math.max(img.width, img.height) / 140));
    for (let y = 0; y < img.height; y += step) {
      for (let x = 0; x < img.width; x += step) {
        if (img.data[(y * img.width + x) * 4 + 3] < 80) continue;
        // Boundary test
        const left = x > 0 ? img.data[(y * img.width + x - 1) * 4 + 3] : 0;
        const right = x < img.width - 1 ? img.data[(y * img.width + x + 1) * 4 + 3] : 0;
        const up = y > 0 ? img.data[((y - 1) * img.width + x) * 4 + 3] : 0;
        const down = y < img.height - 1 ? img.data[((y + 1) * img.width + x) * 4 + 3] : 0;
        if (left < 80 || right < 80 || up < 80 || down < 80) {
          pts.push(b.x + x, b.y + y);
        }
      }
    }
    return pts;
  };

  const pPts = collectEdge(parentImg, parentBounds);
  const cPts = collectEdge(childImg, childBounds);
  if (pPts.length === 0 || cPts.length === 0) {
    const jx = childBounds.x + childBounds.w * 0.5;
    const jy = childBounds.y + childBounds.h * 0.5;
    return {
      method: 'fallback-center',
      overlapWeight: 0,
      gapPx: 999,
      jointCanvas: [Number(jx.toFixed(1)), Number(jy.toFixed(1))],
      pivot: [0.5, 0.5],
    };
  }

  let bestDist2 = Infinity;
  let bestPair = [0, 0, 0, 0];
  for (let i = 0; i < cPts.length; i += 2) {
    const cx = cPts[i], cy = cPts[i + 1];
    for (let j = 0; j < pPts.length; j += 2) {
      const dx = cx - pPts[j];
      const dy = cy - pPts[j + 1];
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist2) {
        bestDist2 = d2;
        bestPair = [pPts[j], pPts[j + 1], cx, cy];
      }
    }
  }

  const gap = Math.sqrt(bestDist2);
  // Average all close pairs within bestDist + 6px for stability
  const thresh2 = (gap + 6) * (gap + 6);
  let sx = 0, sy = 0, cnt = 0;
  for (let i = 0; i < cPts.length; i += 2) {
    const cx = cPts[i], cy = cPts[i + 1];
    for (let j = 0; j < pPts.length; j += 2) {
      const dx = cx - pPts[j];
      const dy = cy - pPts[j + 1];
      if (dx * dx + dy * dy <= thresh2) {
        sx += pPts[j] * 0.45 + cx * 0.55;
        sy += pPts[j + 1] * 0.45 + cy * 0.55;
        cnt++;
      }
    }
  }
  const jx = cnt ? sx / cnt : (bestPair[0] + bestPair[2]) * 0.5;
  const jy = cnt ? sy / cnt : (bestPair[1] + bestPair[3]) * 0.5;

  return {
    method: 'nearest-boundary',
    overlapWeight: Number(sumW.toFixed(1)),
    gapPx: Number(gap.toFixed(1)),
    jointCanvas: [Number(jx.toFixed(1)), Number(jy.toFixed(1))],
    pivot: [
      Number(((jx - childBounds.x) / childBounds.w).toFixed(4)),
      Number(((jy - childBounds.y) / childBounds.h).toFixed(4)),
    ],
  };
}

// Simple QA drawing primitives (for labeled component maps & joint pin inspection!)
export function drawRectOutline(img, x, y, w, h, rgba = [235, 95, 65, 255], thickness = 2) {
  const [r, g, b, a] = rgba;
  const plot = (px, py) => {
    if (px < 0 || py < 0 || px >= img.width || py >= img.height) return;
    const i = (py * img.width + px) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = a;
  };
  for (let t = 0; t < thickness; t++) {
    for (let px = x + t; px < x + w - t; px++) {
      plot(px, y + t);
      plot(px, y + h - 1 - t);
    }
    for (let py = y + t; py < y + h - t; py++) {
      plot(x + t, py);
      plot(x + w - 1 - t, py);
    }
  }
}

export function drawFilledCircle(img, cx, cy, radius, rgba = [255, 210, 80, 255]) {
  const [r, g, b, a] = rgba;
  const r2 = radius * radius;
  const ix0 = Math.max(0, Math.floor(cx - radius));
  const ix1 = Math.min(img.width - 1, Math.ceil(cx + radius));
  const iy0 = Math.max(0, Math.floor(cy - radius));
  const iy1 = Math.min(img.height - 1, Math.ceil(cy + radius));
  for (let py = iy0; py <= iy1; py++) {
    for (let px = ix0; px <= ix1; px++) {
      const dx = px - cx;
      const dy = py - cy;
      if (dx * dx + dy * dy <= r2) {
        const i = (py * img.width + px) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = a;
      }
    }
  }
}

const FONT_3X5 = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '#': ['101', '111', '101', '111', '101'],
};

export function drawBadgeNumber(img, x, y, num, scale = 4) {
  const str = String(num);
  const bw = str.length * 4 * scale + scale * 2;
  const bh = 5 * scale + scale * 2;
  for (let py = y; py < y + bh; py++) {
    for (let px = x; px < x + bw; px++) {
      if (px < 0 || py < 0 || px >= img.width || py >= img.height) continue;
      const i = (py * img.width + px) * 4;
      img.data[i] = 185; img.data[i + 1] = 45; img.data[i + 2] = 35; img.data[i + 3] = 240;
    }
  }
  let ox = x + scale;
  const oy = y + scale;
  for (const ch of str) {
    const g = FONT_3X5[ch];
    if (g) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (g[r][c] === '1') {
            for (let sy = 0; sy < scale; sy++) {
              for (let sx = 0; sx < scale; sx++) {
                const px = ox + c * scale + sx;
                const py = oy + r * scale + sy;
                if (px < 0 || py < 0 || px >= img.width || py >= img.height) continue;
                const i = (py * img.width + px) * 4;
                img.data[i] = 255; img.data[i + 1] = 246; img.data[i + 2] = 215; img.data[i + 3] = 255;
              }
            }
          }
        }
      }
    }
    ox += 4 * scale;
  }
}
