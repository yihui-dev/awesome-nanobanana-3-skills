#!/usr/bin/env node
/**
 * General-purpose Live2D rig asset toolkit for bs-live2d-stage.
 * Zero external dependencies (Node 20+).
 *
 * Commands:
 *   inspect     --in <file.png>
 *   clean-align --master <master.png> --in <layer.png> --out <out.png> [--crop] [--pad 8] [--no-align] [--no-scale] [--max-shift 36]
 *   split-lr    --in <layer.png> --left <left.png> --right <right.png> [--split-x <px>] [--pad 8] [--crop]
 *   components  --in <layer.png> --out-dir <dir> [--min-pixels 300] [--pad 8]
 *   validate    --rig <rig.json> --parts-dir <dir>
 *   composite   --rig <rig.json> --parts-dir <dir> --out <qa.png> [--bg dark|light|checker]
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  decodePng,
  encodePng,
  createImage,
  resizeBilinear,
  findAlphaBounds,
  cropWithPad,
  compositeOver,
  defringeAlpha,
  removeBorderMatte,
  alignLayerToMaster,
} from './lib/png-codec.mjs';

function parseArgs(argv) {
  const cmd = argv[2];
  const opts = {};
  for (let i = 3; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        opts[key] = true;
      } else {
        opts[key] = next;
        i++;
      }
    }
  }
  return { cmd, opts };
}

function readPng(filePath) {
  return decodePng(fs.readFileSync(filePath));
}

function writePng(filePath, img) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, encodePng(img));
}

function cmdInspect(opts) {
  const img = readPng(opts.in);
  const box = findAlphaBounds(img, 10);
  const total = img.width * img.height;
  let borderOpaque = 0;
  let borderTotal = 0;
  for (let x = 0; x < img.width; x += Math.max(1, Math.floor(img.width / 50))) {
    for (const y of [0, img.height - 1]) {
      borderTotal++;
      if (img.data[(y * img.width + x) * 4 + 3] > 200) borderOpaque++;
    }
  }
  console.log(JSON.stringify({
    file: path.resolve(opts.in),
    width: img.width,
    height: img.height,
    opaqueRatio: Number((box.pixels / total).toFixed(4)),
    borderOpaqueRatio: Number((borderOpaque / Math.max(1, borderTotal)).toFixed(3)),
    isTransparentBg: borderOpaque / Math.max(1, borderTotal) < 0.25,
    bounds: box,
  }, null, 2));
}

function cmdCleanAlign(opts) {
  const master = readPng(opts.master);
  let layer = readPng(opts.in);
  layer = removeBorderMatte(layer, Number(opts.tolerance ?? 28));
  layer = defringeAlpha(layer);

  let alignInfo = { dx: 0, dy: 0, scale: 1, score: 100 };
  if (opts['no-align']) {
    layer = resizeBilinear(layer, master.width, master.height);
  } else {
    const res = alignLayerToMaster(layer, master, {
      maxShift: Number(opts['max-shift'] ?? 36),
      allowScale: !opts['no-scale'],
    });
    layer = res.image;
    alignInfo = { dx: res.dx, dy: res.dy, scale: res.scale, score: res.score };
  }

  const rawBox = findAlphaBounds(layer, 10);
  const pad = Number(opts.pad ?? 8);
  let savedBounds = { x: 0, y: 0, w: layer.width, h: layer.height };

  if (opts.crop) {
    const cropped = cropWithPad(layer, rawBox, pad);
    writePng(opts.out, cropped.image);
    savedBounds = cropped.bounds;
  } else {
    writePng(opts.out, layer);
  }

  console.log(JSON.stringify({
    out: path.resolve(opts.out),
    canvas: { width: master.width, height: master.height },
    align: alignInfo,
    rawBox,
    bounds: savedBounds,
  }, null, 2));
}

function cmdSplitLR(opts) {
  const img = defringeAlpha(removeBorderMatte(readPng(opts.in)));
  const splitX = opts['split-x'] ? Number(opts['split-x']) : Math.round(img.width / 2);
  const pad = Number(opts.pad ?? 8);
  const rightImg = createImage(img.width, img.height); // viewer-left = character right (R)
  const leftImg = createImage(img.width, img.height);  // viewer-right = character left (L)

  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4;
      if (img.data[i + 3] === 0) continue;
      const target = x < splitX ? rightImg : leftImg;
      target.data[i] = img.data[i];
      target.data[i + 1] = img.data[i + 1];
      target.data[i + 2] = img.data[i + 2];
      target.data[i + 3] = img.data[i + 3];
    }
  }

  const rBox = findAlphaBounds(rightImg, 10);
  const lBox = findAlphaBounds(leftImg, 10);

  let rSaved = { x: 0, y: 0, w: img.width, h: img.height };
  let lSaved = { x: 0, y: 0, w: img.width, h: img.height };

  if (opts.crop) {
    const rc = cropWithPad(rightImg, rBox, pad);
    const lc = cropWithPad(leftImg, lBox, pad);
    writePng(opts.right, rc.image);
    writePng(opts.left, lc.image);
    rSaved = rc.bounds;
    lSaved = lc.bounds;
  } else {
    writePng(opts.right, rightImg);
    writePng(opts.left, leftImg);
  }

  console.log(JSON.stringify({
    splitX,
    viewerLeft_charRight: { file: path.resolve(opts.right), rawBox: rBox, bounds: rSaved },
    viewerRight_charLeft: { file: path.resolve(opts.left), rawBox: lBox, bounds: lSaved },
  }, null, 2));
}

function cmdComponents(opts) {
  const img = defringeAlpha(removeBorderMatte(readPng(opts.in)));
  const minPixels = Number(opts['min-pixels'] ?? 300);
  const pad = Number(opts.pad ?? 8);
  const { width: w, height: h, data } = img;
  const labels = new Int32Array(w * h);
  const queue = new Int32Array(w * h);
  let nextLabel = 0;
  const components = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (labels[start] !== 0 || data[start * 4 + 3] < 16) continue;
      nextLabel++;
      let head = 0, tail = 0;
      labels[start] = nextLabel;
      queue[tail++] = start;

      let minX = x, maxX = x, minY = y, maxY = y, count = 0;
      let sumX = 0, sumY = 0;

      while (head < tail) {
        const p = queue[head++];
        const px = p % w;
        const py = (p - px) / w;
        count++;
        sumX += px; sumY += py;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;

        const neighbors = [
          px > 0 ? p - 1 : -1,
          px < w - 1 ? p + 1 : -1,
          py > 0 ? p - w : -1,
          py < h - 1 ? p + w : -1,
        ];
        for (const np of neighbors) {
          if (np >= 0 && labels[np] === 0 && data[np * 4 + 3] >= 16) {
            labels[np] = nextLabel;
            queue[tail++] = np;
          }
        }
      }

      if (count >= minPixels) {
        components.push({
          label: nextLabel,
          pixels: count,
          box: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
          centroid: [Math.round(sumX / count), Math.round(sumY / count)],
        });
      }
    }
  }

  components.sort((a, b) => a.centroid[0] - b.centroid[0] || a.centroid[1] - b.centroid[1]);
  fs.mkdirSync(opts['out-dir'], { recursive: true });
  const results = [];

  components.forEach((comp, idx) => {
    const isolated = createImage(w, h);
    for (let y = comp.box.y; y < comp.box.y + comp.box.h; y++) {
      for (let x = comp.box.x; x < comp.box.x + comp.box.w; x++) {
        const p = y * w + x;
        if (labels[p] === comp.label) {
          const i = p * 4;
          isolated.data[i] = data[i];
          isolated.data[i + 1] = data[i + 1];
          isolated.data[i + 2] = data[i + 2];
          isolated.data[i + 3] = data[i + 3];
        }
      }
    }
    const cropped = cropWithPad(isolated, comp.box, pad);
    const outPath = path.join(opts['out-dir'], `comp_${String(idx + 1).padStart(2, '0')}.png`);
    writePng(outPath, cropped.image);
    results.push({
      index: idx + 1,
      file: path.resolve(outPath),
      pixels: comp.pixels,
      centroid: comp.centroid,
      bounds: cropped.bounds,
    });
  });

  console.log(JSON.stringify({ total: results.length, components: results }, null, 2));
}

function cmdValidate(opts) {
  const rig = JSON.parse(fs.readFileSync(opts.rig, 'utf8'));
  const partsDir = path.resolve(opts['parts-dir']);
  const errors = [];
  const warnings = [];
  const seenIds = new Set();
  const orderMap = new Map();
  let totalBytes = 0;

  if (!rig.canvas?.width || !rig.canvas?.height) errors.push('Missing canvas.width / canvas.height');
  if (!rig.skeleton?.headAnchor || !rig.skeleton?.neckAnchor) errors.push('Missing skeleton headAnchor / neckAnchor');
  if (!Array.isArray(rig.layers) || rig.layers.length < 8) errors.push('layers[] must contain at least 8 parts');

  const sorted = [...(rig.layers || [])].sort((a, b) => a.order - b.order);
  for (const layer of sorted) {
    if (!layer.id) errors.push('Layer missing id');
    if (seenIds.has(layer.id)) errors.push(`Duplicate layer id: ${layer.id}`);
    seenIds.add(layer.id);
    orderMap.set(layer.id, layer.order);

    const filePath = path.join(partsDir, layer.file || `${layer.id}.png`);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing part PNG for ${layer.id}: ${filePath}`);
    } else {
      const stat = fs.statSync(filePath);
      totalBytes += stat.size;
      const png = readPng(filePath);
      if (layer.bounds && (png.width !== layer.bounds.w || png.height !== layer.bounds.h)) {
        warnings.push(`${layer.id}: PNG size (${png.width}x${png.height}) differs from bounds (${layer.bounds.w}x${layer.bounds.h})`);
      }
    }

    if (!Array.isArray(layer.pivot) || layer.pivot.length !== 2) {
      errors.push(`Layer ${layer.id} missing [nx, ny] pivot`);
    } else if (layer.pivot[0] < -0.1 || layer.pivot[0] > 1.1 || layer.pivot[1] < -0.1 || layer.pivot[1] > 1.1) {
      warnings.push(`Layer ${layer.id} pivot out of normalized [0..1] range: ${JSON.stringify(layer.pivot)}`);
    }

    if (layer.clipMask) {
      if (!orderMap.has(layer.clipMask)) {
        errors.push(`Layer ${layer.id} clipMask "${layer.clipMask}" must appear at a lower z-order`);
      }
    }
  }

  const roles = new Set(sorted.map((l) => l.role));
  for (const essential of ['torso_neck', 'face_skin']) {
    if (!roles.has(essential)) errors.push(`Missing essential role: ${essential}`);
  }

  const report = {
    valid: errors.length === 0,
    layerCount: sorted.length,
    totalPngKB: Number((totalBytes / 1024).toFixed(1)),
    estimatedHtmlMB: Number(((totalBytes * 1.35 + 140000) / (1024 * 1024)).toFixed(2)),
    errors,
    warnings,
  };
  console.log(JSON.stringify(report, null, 2));
  if (!report.valid) process.exit(1);
}

function cmdComposite(opts) {
  const rig = JSON.parse(fs.readFileSync(opts.rig, 'utf8'));
  const partsDir = path.resolve(opts['parts-dir']);
  const W = rig.canvas.width;
  const H = rig.canvas.height;
  const out = createImage(W * 2, H);

  // Fill studio slate background
  const bg = opts.bg || 'dark';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W * 2; x++) {
      const i = (y * W * 2 + x) * 4;
      if (bg === 'checker') {
        const c = (((x >> 4) + (y >> 4)) & 1) ? 230 : 196;
        out.data[i] = c; out.data[i + 1] = c; out.data[i + 2] = c; out.data[i + 3] = 255;
      } else if (bg === 'light') {
        out.data[i] = 244; out.data[i + 1] = 241; out.data[i + 2] = 234; out.data[i + 3] = 255;
      } else {
        out.data[i] = 18; out.data[i + 1] = 22; out.data[i + 2] = 30; out.data[i + 3] = 255;
      }
    }
  }

  const sorted = [...rig.layers].sort((a, b) => a.order - b.order);
  const altHiddenRoles = new Set(['eye_sclera_left', 'eye_sclera_right', 'eye_iris_left', 'eye_iris_right', 'eye_glint_left', 'eye_glint_right', 'eye_lash_upper_left', 'eye_lash_upper_right', 'eye_lash_lower_left', 'eye_lash_lower_right', 'eye_lid_crease_left', 'eye_lid_crease_right', 'mouth_closed']);

  // Left: Neutral default assembly
  for (const layer of sorted) {
    if (layer.defaultVisible === false) continue;
    const png = readPng(path.join(partsDir, layer.file || `${layer.id}.png`));
    compositeOver(out, png, layer.bounds.x, layer.bounds.y, layer.opacity ?? 1);
  }

  // Right: Alternate expression (closed happy eyes + round O-pout mouth) + slight motion displacement QA check
  for (const layer of sorted) {
    const isAltOnly = layer.role?.startsWith('eye_closed_') || layer.role === 'mouth_round_o';
    if (!isAltOnly && altHiddenRoles.has(layer.role)) continue;
    if (layer.defaultVisible === false && !isAltOnly) continue;
    const png = readPng(path.join(partsDir, layer.file || `${layer.id}.png`));
    let ox = 0;
    if (layer.role === 'side_hair_left' || layer.role === 'dangling_prop') ox = 7;
    if (layer.role === 'side_hair_right') ox = -7;
    if (layer.role === 'ahoge') ox = 9;
    compositeOver(out, png, W + layer.bounds.x + ox, layer.bounds.y, layer.opacity ?? 1);
  }

  writePng(opts.out, out);
  console.log(JSON.stringify({ out: path.resolve(opts.out), width: W * 2, height: H, layers: sorted.length }));
}

const { cmd, opts } = parseArgs(process.argv);
switch (cmd) {
  case 'inspect': cmdInspect(opts); break;
  case 'clean-align': cmdCleanAlign(opts); break;
  case 'split-lr': cmdSplitLR(opts); break;
  case 'components': cmdComponents(opts); break;
  case 'validate': cmdValidate(opts); break;
  case 'composite': cmdComposite(opts); break;
  default:
    console.error('Usage: node rig-toolkit.mjs <inspect|clean-align|split-lr|components|validate|composite> [options]');
    process.exit(1);
}
