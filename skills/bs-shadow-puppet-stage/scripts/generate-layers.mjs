#!/usr/bin/env node
/**
 * Nano Banana 3 Chinese Shadow Puppet generator & 4-pass bipartite decomposer for bs-shadow-puppet-stage.
 * Defaults to Skillry Credits via scripts/lib/skillry-media.mjs, with optional direct FAL_KEY (--provider fal).
 *
 * Usage:
 *   # Quote all planned passes (free, zero charges):
 *   node scripts/generate-layers.mjs --quote-only [--photo ./portrait.jpg | --concept "Sun Wukong the Monkey King..."] [--tier pro|lite]
 *
 *   # Step 1: Generate canonical right-facing shadow puppet master only (after user confirms budget):
 *   node scripts/generate-layers.mjs --only master [--photo ./portrait.jpg | --concept "..."] --out ./work --run-id <uuid>
 *
 *   # Step 2: Run bipartite zero-overlap transparent decomposition from approved master:
 *   node scripts/generate-layers.mjs --only decompose --master ./work/raw/00_master.png --tier pro --out ./work --run-id <uuid>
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

function buildPhotoMasterPrompt(extraBrief = '') {
  return [
    'Transform the exact person or subject from the reference image into an authentic museum-grade traditional Chinese shadow puppet (Shaanxi/Tangshan hand-carved translucent donkey-hide shadow puppet), full-body articulated puppet standing in a crisp RIGHT-FACING side-profile open martial stance.',
    'IDENTITY PRESERVATION: retain the subject’s unmistakable facial profile likeness, hairstyle, glasses/hat/accessories, and signature outfit or held item, artfully reimagined in hand-carved translucent stained donkey-hide leather with intricate hollow filigree lattice cutouts, rich traditional mineral pigments (vermilion, antique gold, warm ochre, jade, indigo), crisp dark carved ink outlines, and visible circular leather joint tabs with tiny brass rivet pins at neck, shoulders, elbows, waist, hips, and knees.',
    extraBrief ? `Additional character notes: ${extraBrief}.` : '',
    'CRITICAL OPEN NON-OVERLAPPING POSE: facing RIGHT; front arm extended cleanly forward-right away from the chest (holding any prop/weapon upright in front with clear transparent space from torso and legs); back arm raised cleanly backward-left away from torso; front leg stepped forward-right and back leg stepped backward-left in a wide balanced martial stride with wide transparent air gap between legs.',
    'Full body head-to-boots centered inside the 3:4 canvas with 10% empty transparent margin on all sides. Flat even backlit studio lighting, ZERO drop shadows, ZERO floor, ZERO background, pure transparent alpha background.',
  ].filter(Boolean).join(' ');
}

function buildConceptMasterPrompt(concept) {
  return [
    `Authentic museum-grade traditional Chinese shadow puppet (Shaanxi/Tangshan hand-carved translucent donkey-hide shadow puppet) of ${concept}, full-body articulated shadow puppet standing in a crisp RIGHT-FACING side-profile open martial stance.`,
    'Craftsmanship: hand-carved translucent stained donkey-hide leather with intricate hollow filigree lattice cutouts, rich traditional mineral pigments (vermilion red, antique gold, ochre, jade green, royal indigo), crisp dark carved ink contours, and visible circular leather joint tabs with subtle dark brass rivet pins at neck, shoulders, elbows, waist, hips, and knees.',
    'CRITICAL OPEN NON-OVERLAPPING POSE: facing RIGHT; forward arm extended cleanly forward-right holding any signature weapon or prop cleanly upright in front with transparent space between weapon and body/legs; back arm raised cleanly backward-left away from torso; front leg stepped forward-right and back leg stepped backward-left in a wide classic opera martial stride with wide transparent air gap between thighs and boots.',
    'Entire puppet including headgear plumes and full weapon fits comfortably inside the 3:4 frame with 10% empty transparent margin on all four sides. Flat even backlit studio lighting, ZERO drop shadows, ZERO floor, ZERO background, pure transparent alpha background.',
  ].join(' ');
}

const PRO_PASSES = [
  {
    id: 'pass_a',
    label: 'shadow-pass-a-core-distal',
    prompt:
      'Keep the exact pixel position, exact scale, exact alignment, exact linework, and exact translucent carved donkey-hide colors of the reference shadow puppet. Isolate ONLY these widely separated disconnected puppet pieces in their exact original canvas coordinates, completely erasing every other part to pure transparency: (1) UPPER TORSO ONLY from neck collar down to waist edge with cleanly rounded circular leather joint tabs completed at neck, shoulders, and waist; (2) FRONT FOREARM & HAND ONLY from the rounded elbow joint tab to the forward hand (WITHOUT upper arm and WITHOUT held weapon); (3) BACK LOWER LEG & BOOT ONLY from the rounded knee joint tab down to the rear boot (WITHOUT rear thigh); (4) HEAD PLUMES / RIBBONS ONLY if the puppet has long sweeping headgear feathers or ribbons floating up-left (WITHOUT head or crown). Erase head, waist skirt, front upper arm, back arm, front leg, back thigh, and weapon completely. Every kept piece must float separated by wide empty transparent space. Pure transparent alpha background, exact 1:1 canvas registration.',
  },
  {
    id: 'pass_b',
    label: 'shadow-pass-b-head-skirt-arms',
    prompt:
      'Keep the exact pixel position, exact scale, exact alignment, exact linework, and exact translucent carved donkey-hide colors of the reference shadow puppet. Isolate ONLY these 4 widely separated disconnected puppet pieces in their exact original canvas coordinates, completely erasing every other part to pure transparency: (1) HEAD & HELMET/HAIR ONLY with a short rounded neck joint tab below the chin (WITHOUT long sweeping feathers/ribbons isolated in Pass A and WITHOUT torso); (2) CENTRAL PELVIS & WAIST SKIRT ONLY: ONLY the central waist belt, flowing waist ribbons, and central front loincloth/apron panel in the middle — CRITICAL: COMPLETELY ERASE BOTH left and right armored thigh panels, leg tassets, and knee hems so NO thigh armor remains attached to the skirt; (3) FRONT UPPER ARM ONLY between the rounded shoulder joint tab and rounded elbow joint tab (WITHOUT torso and WITHOUT forearm); (4) BACK FOREARM & HAND ONLY from the rounded rear elbow joint tab to the rear hand (WITHOUT rear upper arm). Erase torso, long plumes, front forearm, weapon, and both legs completely. Every kept piece must float separated by wide empty transparent space. Pure transparent alpha background, exact 1:1 canvas registration.',
  },
  {
    id: 'pass_c',
    label: 'shadow-pass-c-fthigh-barm-weapon',
    prompt:
      'Keep the exact pixel position, exact scale, exact alignment, exact linework, and exact translucent carved donkey-hide colors of the reference shadow puppet. Isolate ONLY these 3 widely separated disconnected puppet pieces in their exact original canvas coordinates, completely erasing every other part to pure transparency: (1) FRONT THIGH ONLY from a rounded hip joint tab tucked slightly upward under the waist down to the front knee guard (WITHOUT waist skirt and WITHOUT front boot); (2) BACK UPPER ARM ONLY between the rounded rear shoulder joint tab and rounded rear elbow joint tab (WITHOUT torso and WITHOUT rear forearm); (3) HELD WEAPON / PROP ONLY intact from top tip to bottom tip, seamlessly filling in the short shaft segment where the fingers gripped it (WITHOUT any hand or arm). Erase head, plumes, torso, waist skirt, front arm, back forearm, front boot, and back leg completely. Every kept piece must float separated by wide empty transparent space. Pure transparent alpha background, exact 1:1 canvas registration.',
  },
  {
    id: 'pass_d',
    label: 'shadow-pass-d-fshin-bthigh',
    prompt:
      'Keep the exact pixel position, exact scale, exact alignment, exact linework, and exact translucent carved donkey-hide colors of the reference shadow puppet. Isolate ONLY these 2 widely separated disconnected puppet pieces in their exact original canvas coordinates, completely erasing every other part to pure transparency: (1) FRONT LOWER LEG & BOOT ONLY with a rounded knee joint tab extending cleanly upward slightly behind the front knee (WITHOUT front thigh); (2) BACK THIGH ONLY with a rounded hip joint tab extending cleanly upward slightly under the waist down to the rear knee guard (WITHOUT waist skirt and WITHOUT rear boot). Erase head, plumes, torso, waist skirt, both arms, weapon, front thigh, and rear boot completely. The 2 kept pieces must float separated by wide empty transparent space. Pure transparent alpha background, exact 1:1 canvas registration.',
  },
];

const LITE_PASSES = [
  {
    id: 'lite_a',
    label: 'shadow-lite-a',
    prompt:
      'Keep the exact pixel position, scale, alignment, and carved donkey-hide shadow-puppet art of the reference puppet. Isolate ONLY 3 widely separated pieces: (1) TORSO & WAIST SKIRT combined (with rounded neck tab); (2) COMPLETE FRONT ARM + HELD WEAPON from rounded shoulder tab; (3) COMPLETE BACK LEG & BOOT from rounded hip tab. Erase head, back arm, and front leg completely. Pure transparent alpha background, exact 1:1 registration.',
  },
  {
    id: 'lite_b',
    label: 'shadow-lite-b',
    prompt:
      'Keep the exact pixel position, scale, alignment, and carved donkey-hide shadow-puppet art of the reference puppet. Isolate ONLY 3 widely separated pieces: (1) HEAD & HEADGEAR with rounded neck tab; (2) COMPLETE BACK ARM & HAND from rounded shoulder tab; (3) COMPLETE FRONT LEG & BOOT from rounded hip tab. Erase torso, waist skirt, front arm, weapon, and back leg completely. Pure transparent alpha background, exact 1:1 registration.',
  },
];

const opts = parseArgs(process.argv);
if (opts.help || (!opts.out && !opts['quote-only'])) {
  console.log(
    [
      'Usage:',
      '  node scripts/generate-layers.mjs --quote-only [--photo <img.png> | --concept "<brief>"] [--master <master.png>] [--tier pro|lite] [--provider auto|skillry|fal]',
      '  node scripts/generate-layers.mjs --only master [--photo <img.png> | --concept "<brief>"] --out <dir> --run-id <uuid>',
      '  node scripts/generate-layers.mjs --only decompose --master <master.png> [--tier pro|lite] --out <dir> --run-id <uuid>',
    ].join('\n')
  );
  process.exit(opts.help ? 0 : 1);
}

const provider = resolveProvider(opts.provider || 'auto', { preferSkillry: true });
const outDir = path.resolve(opts.out || './work');
const tier = String(opts.tier || 'pro').toLowerCase() === 'lite' ? 'lite' : 'pro';
const only = opts.only || (opts.master ? 'decompose' : 'all');
const includeMaster = only === 'master' || (only === 'all' && !opts.master);
const includeDecompose = only === 'decompose' || only === 'all';
const photoRef = opts.photo ? path.resolve(opts.photo) : null;
const concept = opts.concept || 'Sun Wukong the Monkey King in golden lattice armor, tiger-skin skirt, phoenix crown with twin pheasant plumes, holding the Ruyi Jingu Bang staff';

const plannedSteps = [];
if (includeMaster) {
  plannedSteps.push({
    id: '00_master',
    stepLabel: photoRef ? 'shadow-photo-master' : 'shadow-concept-master',
    resolution: '2K',
    aspectRatio: '3:4',
    background: 'transparent',
    outputFormat: 'png',
    prompt: photoRef ? buildPhotoMasterPrompt(opts.concept || '') : buildConceptMasterPrompt(concept),
    references: photoRef ? [photoRef] : [],
  });
}
if (includeDecompose) {
  const passes = tier === 'lite' ? LITE_PASSES : PRO_PASSES;
  for (const pass of passes) {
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
    console.log(JSON.stringify({
      provider: 'fal',
      tier,
      note: 'Direct FAL_KEY execution (billed directly to your FAL account; zero Skillry credits).',
      steps: plannedSteps.map((s) => ({
        id: s.id,
        resolution: s.resolution,
        endpoint: s.references.length ? 'google/nano-banana-3/edit' : 'google/nano-banana-3',
      })),
    }, null, 2));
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
      skillSlug: 'bs-shadow-puppet-stage',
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
  console.log(JSON.stringify({
    provider: 'skillry',
    model: 'nano-banana-3',
    tier,
    stepCount: quotes.length,
    totalPoints: Number(totalPoints.toFixed(7)),
    totalDisplay: anyUsageCap
      ? `up to ${Number(totalPoints.toFixed(4))} credits`
      : `estimated ${Number(totalPoints.toFixed(4))} credits`,
    steps: quotes,
  }, null, 2));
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
      thinking_level: 'medium',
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
    skillSlug: 'bs-shadow-puppet-stage',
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

console.log(JSON.stringify({ provider, tier, runId, rawDir, results }, null, 2));
