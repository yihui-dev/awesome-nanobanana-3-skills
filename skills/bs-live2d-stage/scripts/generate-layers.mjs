#!/usr/bin/env node
/**
 * Nano Banana 3 transparent layer generator & decomposer for bs-live2d-stage.
 * Defaults to Skillry Credits via scripts/lib/skillry-media.mjs, with optional
 * direct FAL_KEY (--provider fal) support.
 *
 * Usage:
 *   # Quote all planned passes (free, zero charges):
 *   node scripts/generate-layers.mjs --quote-only --out ./work [--concept "..."] [--master ./master.png]
 *
 *   # Step 1: Generate master portrait only (after user confirms budget):
 *   node scripts/generate-layers.mjs --only master --concept "..." --out ./work --run-id <uuid>
 *
 *   # Step 2: Run 7-pass transparent layer decomposition from approved master:
 *   node scripts/generate-layers.mjs --only decompose --master ./work/00_master.png --out ./work --run-id <uuid>
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  formatQuoteDisplay,
  resolveProvider,
  skillryGenerate,
  skillryQuote,
} from './lib/skillry-media.mjs';

function parseArgs(argv) {
  const opts = {};
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) opts[key] = true;
      else {
        opts[key] = next;
        i += 1;
      }
    }
  }
  return opts;
}

function toDataUri(filePath) {
  const abs = path.resolve(filePath);
  const ext = path.extname(abs).toLowerCase();
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${fs.readFileSync(abs).toString('base64')}`;
}

async function callFal(endpoint, payload) {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error('FAL_KEY environment variable is required for --provider fal.');
  const res = await fetch(`https://fal.run/${endpoint}`, {
    method: 'POST',
    headers: {
      Authorization: `Key ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`FAL ${endpoint} HTTP ${res.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

function buildMasterPrompt(concept) {
  return [
    'Clean 2D Japanese anime character portrait on a completely transparent alpha background (zero background, zero floor shadow, zero props, zero text).',
    `Subject: ${concept}.`,
    'Composition: vertical 3:4 full-head to mid-thigh Live2D standing pose, strictly front-facing and symmetrical, centered horizontally, generous top margin above hair and ahoge, arms resting slightly away from torso in a gentle A-pose.',
    'Face: crisp open eyes looking forward, soft relaxed closed smile, balanced cel shading, clean anti-aliased lineart suitable for 2.5D puppet layer decomposition.',
  ].join(' ');
}

const DECOMPOSE_PASSES = [
  {
    id: '01_base_body',
    label: 'decompose-base-body',
    prompt:
      'Pixel-aligned Live2D layer extraction from the reference character on a completely transparent background. Keep ONLY the clean upper torso, inner shirt/collar, neck extending smoothly slightly upward inside where the jaw overlaps, and both arms/hands. Remove the head, face, hair, eyes, mouth, outer vest/jacket, skirt, ties, ribbons, and accessories completely. Preserve exact canvas scale, pose, and pixel coordinates.',
  },
  {
    id: '02_garment_accessories',
    label: 'decompose-garments',
    prompt:
      'Pixel-aligned Live2D layer extraction from the reference character on a completely transparent background. Keep ONLY the outer garments and dangling outfit accessories (vest/jacket, pleated skirt, bow tie, ribbons, straps, badges) at their exact original pixel positions. Remove the head, hair, face, neck, inner shirt skin, and bare arms completely. Preserve exact canvas scale and registration.',
  },
  {
    id: '03_face_clean',
    label: 'decompose-face-clean',
    prompt:
      'Pixel-aligned Live2D layer extraction from the reference character on a completely transparent background. Keep ONLY the clean featureless head skin silhouette (blank smooth face skin with subtle nose dot, NO eyes, NO eyebrows, NO eyelashes, NO mouth, NO blush lines, NO hair) and the left and right ears cleanly painted in their exact positions. Remove all hair, eyes, brows, mouth, neck, and clothing completely. Preserve exact canvas scale and registration.',
  },
  {
    id: '04_back_side_hair',
    label: 'decompose-back-side-hair',
    prompt:
      'Pixel-aligned Live2D layer extraction from the reference character on a completely transparent background. Keep ONLY the back hair mass behind the head/neck and the left and right face-framing side hair locks at their exact pixel coordinates. Remove front bangs over the forehead, ahoge, hairclips, face, ears, neck, and all clothing completely. Preserve exact canvas scale and registration.',
  },
  {
    id: '05_front_bangs_top',
    label: 'decompose-front-bangs',
    prompt:
      'Pixel-aligned Live2D layer extraction from the reference character on a completely transparent background. Keep ONLY the front forehead bangs, top hair accessories/hairclips, and top ahoge strand at their exact pixel positions. Remove back hair, side hair, face, eyes, eyebrows, mouth, neck, and all clothing completely. Preserve exact canvas scale and registration.',
  },
  {
    id: '06_eyes_kit',
    label: 'decompose-eyes-kit',
    prompt:
      'Pixel-aligned Live2D eye parts extraction matching the exact eye style, colors, and coordinates of the reference character on a completely transparent background. Keep ONLY the clean eyes (left and right sclera, colored irises, white highlights/glints, upper and lower eyelashes, eyelid creases, eyebrows) at their exact face positions, plus a small cleanly separated row below the chin showing closed happy curved eyelashes and sparkling starlight eye highlights in the same art style. Zero face skin, zero hair, zero clothing.',
  },
  {
    id: '07_mouth_kit',
    label: 'decompose-mouth-kit',
    prompt:
      'Pixel-aligned Live2D mouth expression kit matching the exact anime art style and mouth position of the reference character on a completely transparent background. Place the default relaxed closed smile line at its exact face coordinate, and place cleanly separated non-overlapping mouth parts stacked neatly below it with wide transparent margins: (1) open mouth interior cavity, (2) upper teeth strip, (3) pink tongue, (4) smiling open mouth rim, (5) small rounded O/U pout mouth. Zero face skin, zero nose, zero hair.',
  },
];

const opts = parseArgs(process.argv);
if (opts.help || (!opts.out && !opts['quote-only'])) {
  console.log(
    [
      'Usage:',
      '  node scripts/generate-layers.mjs --quote-only [--concept "<brief>"] [--master <master.png>] [--provider auto|skillry|fal]',
      '  node scripts/generate-layers.mjs --only master --concept "<brief>" --out <dir> --run-id <uuid> [--provider auto|skillry|fal]',
      '  node scripts/generate-layers.mjs --only decompose --master <master.png> --out <dir> --run-id <uuid> [--provider auto|skillry|fal]',
    ].join('\n')
  );
  process.exit(opts.help ? 0 : 1);
}

const provider = resolveProvider(opts.provider || 'auto', { preferSkillry: true });
const outDir = path.resolve(opts.out || './work');
const only = opts.only || (opts.master ? 'decompose' : 'all');
const includeMaster = only === 'master' || (only === 'all' && !opts.master);
const includeDecompose = only === 'decompose' || only === 'all';
const concept =
  opts.concept ||
  'original academy-style anime girl with warm chestnut bob hair, metallic geometric arc hairclip, amber-gold eyes, ivory knit vest, blue bow tie, and navy pleated skirt';

const plannedSteps = [];
if (includeMaster) {
  plannedSteps.push({
    id: '00_master',
    stepLabel: opts.step || 'master-portrait',
    resolution: '2K',
    aspectRatio: '3:4',
    background: 'transparent',
    outputFormat: 'png',
    prompt: buildMasterPrompt(concept),
    references: [],
  });
}
if (includeDecompose) {
  for (const pass of DECOMPOSE_PASSES) {
    plannedSteps.push({
      id: pass.id,
      stepLabel: pass.label,
      resolution: '1K',
      aspectRatio: '3:4',
      background: 'transparent',
      outputFormat: 'png',
      prompt: pass.prompt,
      references: opts.master ? [path.resolve(opts.master)] : [],
    });
  }
}

if (opts['quote-only']) {
  if (provider === 'fal') {
    console.log(
      JSON.stringify(
        {
          provider: 'fal',
          note: 'Direct FAL_KEY execution (billed directly to your FAL account; zero Skillry credits).',
          steps: plannedSteps.map((s) => ({
            id: s.id,
            resolution: s.resolution,
            endpoint: s.references.length ? 'google/nano-banana-3/edit' : 'google/nano-banana-3',
          })),
        },
        null,
        2
      )
    );
    process.exit(0);
  }

  const quotes = [];
  let totalPoints = 0;
  let anyUsageCap = false;
  for (const st of plannedSteps) {
    const q = await skillryQuote({
      model: 'nano-banana-3',
      prompt: st.prompt,
      resolution: st.resolution,
      aspectRatio: st.aspectRatio,
      background: st.background,
      outputFormat: st.outputFormat,
      references: st.references,
      skillSlug: 'bs-live2d-stage',
    });
    totalPoints += Number(q.points || 0);
    if (q.priceKind === 'usage_cap') anyUsageCap = true;
    quotes.push({
      id: st.id,
      resolution: st.resolution,
      points: q.points,
      priceKind: q.priceKind,
      display: formatQuoteDisplay({ points: q.points, price_kind: q.priceKind }),
    });
  }
  console.log(
    JSON.stringify(
      {
        provider: 'skillry',
        model: 'nano-banana-3',
        stepCount: quotes.length,
        totalPoints: Number(totalPoints.toFixed(7)),
        totalDisplay: anyUsageCap
          ? `up to ${Number(totalPoints.toFixed(4))} credits`
          : `estimated ${Number(totalPoints.toFixed(4))} credits`,
        steps: quotes,
      },
      null,
      2
    )
  );
  process.exit(0);
}

const rawDir = path.join(outDir, 'raw');
fs.mkdirSync(rawDir, { recursive: true });
const runId = opts['run-id'] || process.env.SKILLRY_RUN_ID || null;

async function runStep(st) {
  const destPath = path.join(rawDir, `${st.id}.png`);
  if (fs.existsSync(destPath) && !opts.force) {
    return { id: st.id, outputPath: destPath, skipped: true };
  }
  if (provider === 'fal') {
    const isEdit = st.references.length > 0;
    const endpoint = isEdit ? 'google/nano-banana-3/edit' : 'google/nano-banana-3';
    const payload = {
      prompt: st.prompt,
      aspect_ratio: st.aspectRatio,
      resolution: st.resolution,
      background: 'transparent',
      output_format: 'png',
      thinking_level: 'high',
      ...(isEdit ? { image_urls: st.references.map(toDataUri) } : {}),
    };
    const data = await callFal(endpoint, payload);
    const url = data.images?.[0]?.url;
    if (!url) throw new Error(`No image returned by ${endpoint} for ${st.id}`);
    const dl = await fetch(url);
    if (!dl.ok) throw new Error(`Download failed (${dl.status}) for ${st.id}`);
    fs.writeFileSync(destPath, Buffer.from(await dl.arrayBuffer()));
    return { id: st.id, outputPath: destPath, provider: 'fal' };
  }

  const res = await skillryGenerate({
    model: 'nano-banana-3',
    prompt: st.prompt,
    resolution: st.resolution,
    aspectRatio: st.aspectRatio,
    background: st.background,
    outputFormat: st.outputFormat,
    references: st.references,
    runId,
    stepLabel: st.stepLabel,
    skillSlug: 'bs-live2d-stage',
    outputPath: destPath,
  });
  return {
    id: st.id,
    outputPath: res.outputPath || destPath,
    jobId: res.jobId || null,
    charged: res.charged ?? res.points ?? null,
    settlementBasis: res.settlement_basis ?? null,
  };
}

const results = [];
let masterPath = opts.master ? path.resolve(opts.master) : null;
if (includeMaster) {
  const masterRes = await runStep(plannedSteps[0]);
  results.push(masterRes);
  masterPath = masterRes.outputPath;
}
if (includeDecompose) {
  if (!masterPath || !fs.existsSync(masterPath)) {
    throw new Error('Pass --master <approved_master.png> before running decomposition passes.');
  }
  const passSteps = plannedSteps.filter((s) => s.id !== '00_master').map((s) => ({
    ...s,
    references: [masterPath],
  }));
  for (const st of passSteps) {
    results.push(await runStep(st));
  }
}

console.log(JSON.stringify({ provider, runId, rawDir, results }, null, 2));
