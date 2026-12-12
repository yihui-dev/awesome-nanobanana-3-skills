#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, quoteSteps, runImageStep } from './lib/nb3-client.mjs';

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log('Usage: node scripts/build-sticker-pack.mjs --image <mascot.png> [--step generate] --out <dir> [--quote-only] [--provider skillry|fal]');
  process.exit(0);
}
const outDir = path.resolve(args.out || './work');
const plan = [
  { label: 'sticker-sheet-4x2', resolution: '2K', prompt: '8-expression 4x2 transparent sticker sheet', falEndpoint: 'fal-ai/nano-banana-3/edit' },
  { label: 'bounce-frames-4x2', resolution: '2K', prompt: '8-frame transparent bounce animation sheet', falEndpoint: 'fal-ai/nano-banana-3/edit' },
];
if (args['quote-only']) {
  console.log(JSON.stringify(await quoteSteps(plan, args.provider), null, 2));
  process.exit(0);
}
if (!args.image) throw new Error('Pass --image <mascot.png>');
fs.mkdirSync(outDir, { recursive: true });
await Promise.all([
  runImageStep({ provider: args.provider, mode: 'edit', imageUrls: [args.image], aspectRatio: '16:9', resolution: '2K', background: 'transparent', prompt: 'Using this EXACT character mascot, generate a clean 4x2 grid of 8 isolated die-cut stickers on transparent background: (1) waving hello, (2) crying cute tears, (3) typing on laptop, (4) sparkling eyes, (5) shocked gasp, (6) sleepy nap, (7) thumbs up, (8) party confetti. Identical face, colors, and white sticker border. Zero text, zero grid lines.', outPath: path.join(outDir, 'sticker_sheet_4x2.png'), runId: args['run-id'], stepName: 'sticker-sheet-4x2' }),
  runImageStep({ provider: args.provider, mode: 'edit', imageUrls: [args.image], aspectRatio: '16:9', resolution: '2K', background: 'transparent', prompt: 'Using this EXACT character mascot, generate a clean 4x2 grid of 8 sequential animation frames of a joyful bouncing wave loop on transparent background. Identical character size and proportions in every frame. Zero text, zero grid lines.', outPath: path.join(outDir, 'bounce_frames_4x2.png'), runId: args['run-id'], stepName: 'bounce-frames-4x2' }),
]);
console.log(`Generated 8-sticker sheet and 8-frame bounce sheet into ${outDir}`);
