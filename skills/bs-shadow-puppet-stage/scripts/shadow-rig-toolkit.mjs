#!/usr/bin/env node
/**
 * Zero-dependency Shadow Puppet Rig Toolkit for bs-shadow-puppet-stage.
 * Node.js 20+ required, zero external packages.
 *
 * Commands:
 *   inspect            --in <file.png>
 *   clean-align        --master <master.png> --in <pass.png> --out <aligned.png> [--max-shift 48] [--no-align] [--no-scale]
 *   cut-line           --in <file.png> --out <out.png> --line x1,y1,x2,y2 [--width 8]
 *   subtract-duplicate --in <skirt.png> --in-bounds x,y --masks <m1.png:x,y>[,<m2.png:x,y>] --out <out.png> [--color-tol 62] [--pad 8]
 *   components         --in <aligned.png> --out-dir <dir> [--min-pixels 350] [--merge-dist 12] [--pad 8]
 *   solve-joints       --rig <rig.json> --parts-dir <dir> [--out <rig.json>]
 *   validate           --rig <rig.json> --parts-dir <dir>
 *   composite          --rig <rig.json> --parts-dir <dir> --out <qa.png> [--show-joints] [--bg silk|dark|checker]
 *   pose-sheet         --rig <rig.json> --parts-dir <dir> --out <qa-poses.png>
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
  compositeAffine,
  defringeAlpha,
  removeBorderMatte,
  alignLayerToMaster,
  extractMergedComponents,
  computeOverlapJoint,
  drawRectOutline,
  drawFilledCircle,
  drawBadgeNumber,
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

function makeBackdrop(w, h, style = 'silk') {
  const img = createImage(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (style === 'dark') {
        img.data[i] = 22; img.data[i + 1] = 18; img.data[i + 2] = 15; img.data[i + 3] = 255;
      } else if (style === 'checker') {
        const c = (((x >> 4) + (y >> 4)) & 1) ? 215 : 185;
        img.data[i] = c; img.data[i + 1] = c; img.data[i + 2] = c; img.data[i + 3] = 255;
      } else {
        // Warm backlit mulberry-paper silk gradient
        const nx = (x / w - 0.5) * 2;
        const ny = (y / h - 0.48) * 2;
        const r = Math.min(1, Math.sqrt(nx * nx + ny * ny));
        const glow = 1 - r * 0.22;
        img.data[i] = Math.round(240 * glow);
        img.data[i + 1] = Math.round(227 * glow);
        img.data[i + 2] = Math.round(196 * glow);
        img.data[i + 3] = 255;
      }
    }
  }
  return img;
}

function drawLine(img, x0, y0, x1, y1, rgba = [215, 70, 50, 255], thickness = 2) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const cx = x0 + (x1 - x0) * t;
    const cy = y0 + (y1 - y0) * t;
    drawFilledCircle(img, cx, cy, thickness * 0.65, rgba);
  }
}

function cmdInspect(opts) {
  const img = readPng(opts.in);
  const box = findAlphaBounds(img, 12);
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
      maxShift: Number(opts['max-shift'] ?? 48),
      allowScale: !opts['no-scale'],
    });
    layer = res.image;
    alignInfo = { dx: res.dx, dy: res.dy, scale: res.scale, score: res.score };
  }

  const rawBox = findAlphaBounds(layer, 12);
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

function cmdComponents(opts) {
  const img = defringeAlpha(removeBorderMatte(readPng(opts.in)));
  const minPixels = Number(opts['min-pixels'] ?? 350);
  const mergeDist = Number(opts['merge-dist'] ?? 12);
  const pad = Number(opts.pad ?? 8);
  const outDir = path.resolve(opts['out-dir']);
  fs.mkdirSync(outDir, { recursive: true });

  const comps = extractMergedComponents(img, { minPixels, mergeDist, pad });
  const preview = makeBackdrop(img.width, img.height, 'silk');
  compositeOver(preview, img, 0, 0, 1);

  const manifest = [];
  for (const c of comps) {
    const file = `comp_${String(c.index).padStart(2, '0')}.png`;
    writePng(path.join(outDir, file), c.image);
    drawRectOutline(preview, c.bounds.x, c.bounds.y, c.bounds.w, c.bounds.h, [195, 48, 36, 255], 3);
    drawBadgeNumber(preview, Math.max(4, c.bounds.x + 4), Math.max(4, c.bounds.y + 4), c.index, 4);
    manifest.push({
      index: c.index,
      file,
      pixels: c.pixels,
      bounds: c.bounds,
      centroid: c.centroid,
      normCenter: c.normCenter,
    });
  }

  const previewPath = path.join(outDir, 'labeled-preview.png');
  writePng(previewPath, preview);
  fs.writeFileSync(path.join(outDir, 'components.json'), JSON.stringify({
    source: path.resolve(opts.in),
    canvas: { width: img.width, height: img.height },
    count: manifest.length,
    components: manifest,
  }, null, 2));

  console.log(JSON.stringify({
    outDir,
    preview: previewPath,
    count: manifest.length,
    components: manifest,
  }, null, 2));
}

function cmdSolveJoints(opts) {
  const rigPath = path.resolve(opts.rig);
  const outPath = path.resolve(opts.out || opts.rig);
  const partsDir = path.resolve(opts['parts-dir']);
  const rig = JSON.parse(fs.readFileSync(rigPath, 'utf8'));

  const byId = new Map();
  const images = new Map();
  for (const layer of rig.layers) {
    byId.set(layer.id, layer);
    const filePath = path.join(partsDir, layer.file || `${layer.id}.png`);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing part file for layer "${layer.id}": ${filePath}`);
    }
    const img = readPng(filePath);
    images.set(layer.id, img);
    if (!layer.bounds) {
      layer.bounds = { x: 0, y: 0, w: img.width, h: img.height };
    }
  }

  const report = [];
  for (const layer of rig.layers) {
    if (!layer.parent) {
      // Root part (typically pelvis_skirt): default pivot near center-middle unless locked
      if (!layer.pivotLocked && !layer.pivot) {
        layer.pivot = [0.5, 0.5];
      }
      const p = layer.pivot || [0.5, 0.5];
      layer.jointCanvas = [
        Number((layer.bounds.x + p[0] * layer.bounds.w).toFixed(1)),
        Number((layer.bounds.y + p[1] * layer.bounds.h).toFixed(1)),
      ];
      report.push({ id: layer.id, parent: null, method: 'root', jointCanvas: layer.jointCanvas, pivot: p });
      continue;
    }

    const parent = byId.get(layer.parent);
    if (!parent) {
      throw new Error(`Layer "${layer.id}" references missing parent "${layer.parent}"`);
    }

    if (layer.pivotLocked && Array.isArray(layer.pivot)) {
      layer.jointCanvas = [
        Number((layer.bounds.x + layer.pivot[0] * layer.bounds.w).toFixed(1)),
        Number((layer.bounds.y + layer.pivot[1] * layer.bounds.h).toFixed(1)),
      ];
      report.push({ id: layer.id, parent: layer.parent, method: 'locked', jointCanvas: layer.jointCanvas, pivot: layer.pivot });
      continue;
    }

    const solved = computeOverlapJoint(
      images.get(parent.id),
      parent.bounds,
      images.get(layer.id),
      layer.bounds,
    );
    layer.pivot = solved.pivot;
    layer.jointCanvas = solved.jointCanvas;
    report.push({
      id: layer.id,
      parent: layer.parent,
      ...solved,
    });
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(rig, null, 2));
  console.log(JSON.stringify({
    ok: true,
    out: outPath,
    joints: report,
  }, null, 2));
}

function cmdValidate(opts) {
  const rig = JSON.parse(fs.readFileSync(path.resolve(opts.rig), 'utf8'));
  const partsDir = path.resolve(opts['parts-dir']);
  const errors = [];
  const warnings = [];

  if (rig.schema !== 'bs-shadow-puppet.v1') {
    warnings.push(`Unexpected schema "${rig.schema}" (expected "bs-shadow-puppet.v1")`);
  }
  if (!rig.canvas?.width || !rig.canvas?.height) {
    errors.push('Missing canvas.width / canvas.height');
  }
  if (!Array.isArray(rig.layers) || rig.layers.length < 4) {
    errors.push('rig.layers must contain at least 4 articulated layers');
  }

  const ids = new Set();
  const byId = new Map();
  for (const l of rig.layers || []) {
    if (!l.id) errors.push('Layer missing id');
    if (ids.has(l.id)) errors.push(`Duplicate layer id "${l.id}"`);
    ids.add(l.id);
    byId.set(l.id, l);
    const f = path.join(partsDir, l.file || `${l.id}.png`);
    if (!fs.existsSync(f)) {
      errors.push(`Missing part PNG: ${f}`);
    } else {
      const img = readPng(f);
      if (l.bounds && (img.width !== l.bounds.w || img.height !== l.bounds.h)) {
        warnings.push(`Layer "${l.id}" bounds (${l.bounds.w}x${l.bounds.h}) != PNG (${img.width}x${img.height})`);
      }
    }
    if (!Array.isArray(l.pivot) || l.pivot.length !== 2) {
      errors.push(`Layer "${l.id}" missing numeric pivot [px, py]`);
    } else if (l.pivot[0] < -0.5 || l.pivot[0] > 1.5 || l.pivot[1] < -0.5 || l.pivot[1] > 1.5) {
      warnings.push(`Layer "${l.id}" has extreme pivot [${l.pivot.join(', ')}]`);
    }
  }

  // Check parent references & cycle freedom
  let roots = 0;
  for (const l of rig.layers || []) {
    if (!l.parent) {
      roots++;
      continue;
    }
    if (!byId.has(l.parent)) {
      errors.push(`Layer "${l.id}" parent "${l.parent}" not found`);
      continue;
    }
    const seen = new Set([l.id]);
    let cur = l.parent;
    while (cur) {
      if (seen.has(cur)) {
        errors.push(`Cycle detected in skeleton involving "${l.id}"`);
        break;
      }
      seen.add(cur);
      cur = byId.get(cur)?.parent;
    }
  }
  if (roots !== 1) {
    warnings.push(`Expected 1 root layer (pelvis_skirt), found ${roots}`);
  }

  console.log(JSON.stringify({
    ok: errors.length === 0,
    layers: (rig.layers || []).length,
    errors,
    warnings,
  }, null, 2));
  if (errors.length > 0) process.exit(1);
}

// 2D affine matrix helpers matching ShadowStage WebGL2 engine 1:1
function matMul(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function matTranslate(tx, ty) {
  return [1, 0, 0, 1, tx, ty];
}

function matRotate(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c, s, -s, c, 0, 0];
}

function matScale(sx, sy) {
  return [sx, 0, 0, sy, 0, 0];
}

function applyPt(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/**
 * Evaluates hierarchical puppet pose matrices in canvas pixel coordinates.
 * Mirrors the exact slider-to-angle mapping in template/shadow-stage.html!
 */
function solvePuppetMatrices(rig, pose = {}) {
  const deg = (d) => (d * Math.PI) / 180;
  const roleAngle = (role) => {
    switch (role) {
      case 'pelvis_skirt': return deg((pose.torso || 0) * 0.25);
      case 'torso': return deg((pose.torso || 0) * 0.75);
      case 'head': return deg(pose.head || 0);
      case 'head_plume': return deg((pose.head || 0) * -0.45 + (pose.plume || 0));
      case 'back_prop': return deg((pose.torso || 0) * -0.35 + (pose.backProp || 0));
      case 'front_upper_arm': return deg(pose.frontUpperArm || 0);
      case 'front_forearm': return deg(pose.frontForearm || 0);
      case 'weapon': return deg(pose.weapon || 0);
      case 'back_upper_arm': return deg(pose.backArm || 0);
      case 'back_forearm': return deg((pose.backArm || 0) * 0.42 + (pose.backForearm || 0));
      case 'offhand_weapon': return deg(pose.offhandWeapon || 0);
      case 'front_thigh': return deg(-(pose.stride || 0));
      case 'front_shin': return deg((pose.knee || 0) + Math.max(0, (pose.stride || 0) * 0.25));
      case 'back_thigh': return deg((pose.stride || 0) * 0.92);
      case 'back_shin': return deg((pose.knee || 0) * 0.85 + Math.max(0, -(pose.stride || 0) * 0.2));
      default: return 0;
    }
  };

  const byId = new Map(rig.layers.map((l) => [l.id, l]));
  const worldMats = new Map();
  const jointWorld = new Map();

  function getWorld(id) {
    if (worldMats.has(id)) return worldMats.get(id);
    const l = byId.get(id);
    const jx = l.bounds.x + l.pivot[0] * l.bounds.w;
    const jy = l.bounds.y + l.pivot[1] * l.bounds.h;
    const ang = roleAngle(l.role || l.id);
    const localRotAboutJoint = matMul(
      matTranslate(jx, jy),
      matMul(matRotate(ang), matTranslate(-jx, -jy)),
    );
    const parentMat = l.parent ? getWorld(l.parent) : [1, 0, 0, 1, 0, 0];
    const wMat = matMul(parentMat, localRotAboutJoint);
    worldMats.set(id, wMat);
    jointWorld.set(id, applyPt(wMat, jx, jy));
    return wMat;
  }

  for (const l of rig.layers) getWorld(l.id);
  return { worldMats, jointWorld };
}

function renderPuppetPanel(rig, partsMap, panelW, panelH, pose = {}, { showJoints = false, bg = 'silk' } = {}) {
  const out = makeBackdrop(panelW, panelH, bg);
  const scale = Math.min((panelW * 0.88) / rig.canvas.width, (panelH * 0.88) / rig.canvas.height);
  const offX = (panelW - rig.canvas.width * scale) * 0.5;
  const offY = (panelH - rig.canvas.height * scale) * 0.5;
  const viewMat = matMul(matTranslate(offX, offY), matScale(scale, scale));

  const { worldMats, jointWorld } = solvePuppetMatrices(rig, pose);
  const sorted = [...rig.layers].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  for (const l of sorted) {
    if (l.visible === false) continue;
    const img = partsMap.get(l.id);
    const partToCanvas = matTranslate(l.bounds.x, l.bounds.y);
    const finalMat = matMul(viewMat, matMul(worldMats.get(l.id), partToCanvas));
    compositeAffine(out, img, finalMat, l.opacity ?? 1);
  }

  if (showJoints) {
    for (const l of sorted) {
      if (!l.parent) continue;
      const pPt = applyPt(viewMat, ...jointWorld.get(l.parent));
      const cPt = applyPt(viewMat, ...jointWorld.get(l.id));
      drawLine(out, pPt[0], pPt[1], cPt[0], cPt[1], [190, 52, 38, 220], 2);
    }
    for (const l of sorted) {
      const pt = applyPt(viewMat, ...jointWorld.get(l.id));
      drawFilledCircle(out, pt[0], pt[1], 7, [20, 15, 10, 240]);
      drawFilledCircle(out, pt[0], pt[1], 5, [245, 200, 82, 255]);
    }
  }

  return out;
}

function cmdComposite(opts) {
  const rig = JSON.parse(fs.readFileSync(path.resolve(opts.rig), 'utf8'));
  const partsDir = path.resolve(opts['parts-dir']);
  const partsMap = new Map();
  for (const l of rig.layers) {
    partsMap.set(l.id, readPng(path.join(partsDir, l.file || `${l.id}.png`)));
  }
  const out = renderPuppetPanel(rig, partsMap, rig.canvas.width, rig.canvas.height, {}, {
    showJoints: Boolean(opts['show-joints']),
    bg: opts.bg || 'silk',
  });
  writePng(path.resolve(opts.out), out);
  console.log(JSON.stringify({ ok: true, out: path.resolve(opts.out), width: out.width, height: out.height }, null, 2));
}

function cmdPoseSheet(opts) {
  const rig = JSON.parse(fs.readFileSync(path.resolve(opts.rig), 'utf8'));
  const partsDir = path.resolve(opts['parts-dir']);
  const partsMap = new Map();
  for (const l of rig.layers) {
    partsMap.set(l.id, readPng(path.join(partsDir, l.file || `${l.id}.png`)));
  }

  const panelW = 480;
  const panelH = 640;
  const gap = 16;
  const sheet = createImage(panelW * 4 + gap * 5, panelH + gap * 2, [18, 14, 11, 255]);

  const poses = [
    { pose: {}, showJoints: true },
    { pose: { frontUpperArm: -58, frontForearm: -22, weapon: -18, backArm: 42, torso: 12, stride: 24, knee: 28, head: -8 }, showJoints: false },
    { pose: { frontUpperArm: 26, frontForearm: -68, weapon: 22, backArm: -52, torso: -10, stride: -24, knee: 45, head: 10 }, showJoints: false },
    { pose: { frontUpperArm: -26, frontForearm: 20, weapon: 28, backArm: 54, torso: 20, stride: 36, knee: 48, head: -14 }, showJoints: false },
  ];

  for (let i = 0; i < poses.length; i++) {
    const panel = renderPuppetPanel(rig, partsMap, panelW, panelH, poses[i].pose, {
      showJoints: poses[i].showJoints,
      bg: 'silk',
    });
    compositeOver(sheet, panel, gap + i * (panelW + gap), gap, 1);
  }

  const outPath = path.resolve(opts.out);
  writePng(outPath, sheet);
  console.log(JSON.stringify({
    ok: true,
    out: outPath,
    width: sheet.width,
    height: sheet.height,
    panels: ['1: Neutral + Joint Pins', '2: High Strike', '3: Guard / Crane', '4: Deep Lunge'],
  }, null, 2));
}

function cmdCutLine(opts) {
  const img = readPng(opts.in);
  const parts = String(opts.line || '').split(',').map(Number);
  if (parts.length !== 4 || parts.some(Number.isNaN)) {
    throw new Error('cut-line requires --line x1,y1,x2,y2');
  }
  const [x1, y1, x2, y2] = parts;
  const radius = Number(opts.width ?? 8) * 0.5;
  const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 1.5));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const cx = x1 + (x2 - x1) * t;
    const cy = y1 + (y2 - y1) * t;
    const r2 = radius * radius;
    for (let py = Math.max(0, Math.floor(cy - radius)); py <= Math.min(img.height - 1, Math.ceil(cy + radius)); py++) {
      for (let px = Math.max(0, Math.floor(cx - radius)); px <= Math.min(img.width - 1, Math.ceil(cx + radius)); px++) {
        const dx = px - cx, dy = py - cy;
        if (dx * dx + dy * dy <= r2) {
          const i = (py * img.width + px) * 4;
          img.data[i] = 0; img.data[i + 1] = 0; img.data[i + 2] = 0; img.data[i + 3] = 0;
        }
      }
    }
  }
  writePng(path.resolve(opts.out), img);
  console.log(JSON.stringify({ ok: true, out: path.resolve(opts.out), line: [x1, y1, x2, y2], width: radius * 2 }, null, 2));
}

function cmdSubtractDuplicate(opts) {
  const baseImg = readPng(opts.in);
  const [bx, by] = String(opts['in-bounds'] || '0,0').split(',').map(Number);
  const colorTol = Number(opts['color-tol'] ?? 68);
  const pad = Number(opts.pad ?? 8);
  const masks = String(opts.masks || '').split(';').filter(Boolean).map((entry) => {
    const idx = entry.lastIndexOf(':');
    const file = entry.slice(0, idx);
    const [mx, my] = entry.slice(idx + 1).split(',').map(Number);
    return { img: readPng(file), x: mx, y: my };
  });

  const { width: w, height: h, data } = baseImg;
  const erase = new Uint8Array(w * h);
  let matched = 0;

  for (const m of masks) {
    for (let y = 0; y < h; y++) {
      const cy = by + y;
      const my = cy - m.y;
      if (my < 0 || my >= m.img.height) continue;
      for (let x = 0; x < w; x++) {
        const cx = bx + x;
        const mx = cx - m.x;
        if (mx < 0 || mx >= m.img.width) continue;
        const bi = (y * w + x) * 4;
        if (data[bi + 3] < 16) continue;
        const mi = (my * m.img.width + mx) * 4;
        if (m.img.data[mi + 3] < 45) continue;
        const dr = data[bi] - m.img.data[mi];
        const dg = data[bi + 1] - m.img.data[mi + 1];
        const db = data[bi + 2] - m.img.data[mi + 2];
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist <= colorTol) {
          erase[y * w + x] = 1;
          matched++;
        }
      }
    }
  }

  // Dilate erase mask by 4px ONLY inside overlapping mask pixels to cleanly clear outer ink borders of duplicate thigh panels
  const eraseDilated = new Uint8Array(erase);
  const R = 4;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!erase[y * w + x]) continue;
      for (let dy = -R; dy <= R; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -R; dx <= R; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          eraseDilated[ny * w + nx] = 1;
        }
      }
    }
  }

  for (let p = 0; p < w * h; p++) {
    if (!eraseDilated[p]) continue;
    const x = p % w;
    const y = (p - x) / w;
    // Only erase dilated border if inside any mask silhouette
    let inMask = false;
    for (const m of masks) {
      const mx = bx + x - m.x;
      const my = by + y - m.y;
      if (mx >= 0 && mx < m.img.width && my >= 0 && my < m.img.height && m.img.data[(my * m.img.width + mx) * 4 + 3] >= 20) {
        inMask = true;
        break;
      }
    }
    if (inMask || erase[p]) {
      const i = p * 4;
      data[i] = 0; data[i + 1] = 0; data[i + 2] = 0; data[i + 3] = 0;
    }
  }

  // Keep largest main skirt component (cleans any tiny detached thigh fringe crumbs!)
  const comps = extractMergedComponents(defringeAlpha(baseImg), { minPixels: 300, mergeDist: 10, pad });
  if (comps.length === 0) throw new Error('subtract-duplicate removed entire image; lower --color-tol');
  const main = comps[0];
  const outBounds = { x: bx + main.bounds.x, y: by + main.bounds.y, w: main.bounds.w, h: main.bounds.h };
  writePng(path.resolve(opts.out), main.image);
  console.log(JSON.stringify({
    ok: true,
    out: path.resolve(opts.out),
    erasedDuplicatePixels: matched,
    keptPixels: main.pixels,
    bounds: outBounds,
  }, null, 2));
}

const { cmd, opts } = parseArgs(process.argv);
switch (cmd) {
  case 'inspect': cmdInspect(opts); break;
  case 'clean-align': cmdCleanAlign(opts); break;
  case 'cut-line': cmdCutLine(opts); break;
  case 'subtract-duplicate': cmdSubtractDuplicate(opts); break;
  case 'components': cmdComponents(opts); break;
  case 'solve-joints': cmdSolveJoints(opts); break;
  case 'validate': cmdValidate(opts); break;
  case 'composite': cmdComposite(opts); break;
  case 'pose-sheet': cmdPoseSheet(opts); break;
  default:
    console.error('Unknown command. Available: inspect, clean-align, cut-line, subtract-duplicate, components, solve-joints, validate, composite, pose-sheet');
    process.exit(1);
}
