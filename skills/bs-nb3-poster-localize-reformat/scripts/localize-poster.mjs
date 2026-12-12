#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, quoteSteps, runImageStep } from './lib/nb3-client.mjs';

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log('Usage: node scripts/localize-poster.mjs --image <poster.png> [--step decompose|localize|reformat|all] [--locales ja,zh-TW] [--ratios 16:9,9:16] --out <dir> [--quote-only] [--provider skillry|fal]');
  process.exit(0);
}
const outDir = path.resolve(args.out || './work');
const step = args.step || 'all';
const locales = String(args.locales || 'ja,zh-TW').split(',').map((s) => s.trim()).filter(Boolean);
const ratios = String(args.ratios || '16:9').split(',').map((s) => s.trim()).filter(Boolean);
const plan = [
  ...(step === 'all' || step === 'decompose' ? [{ label: 'decompose-4-layers', resolution: '2K', prompt: 'Decompose poster into 4 transparent layers', falEndpoint: 'fal-ai/nano-banana-3/layer-decomposition' }] : []),
  ...(step === 'all' || step === 'localize' ? locales.map((l) => ({ label: `localize-${l}`, resolution: '2K', prompt: `Localize poster to ${l}`, falEndpoint: 'fal-ai/nano-banana-3/edit' })) : []),
  ...(step === 'all' || step === 'reformat' ? ratios.map((r) => ({ label: `reformat-${r}`, resolution: '2K', prompt: `Reflow layout to ${r}`, falEndpoint: 'fal-ai/nano-banana-3/edit' })) : []),
];
if (args['quote-only']) {
  console.log(JSON.stringify(await quoteSteps(plan, args.provider), null, 2));
  process.exit(0);
}
if (!args.image) throw new Error('Pass --image <poster.png>');
fs.mkdirSync(path.join(outDir, 'layers'), { recursive: true });
if (step === 'all' || step === 'decompose') {
  await runImageStep({ provider: args.provider, mode: 'decompose', imageUrls: [args.image], numLayers: 4, outPath: path.join(outDir, 'layers'), runId: args['run-id'], stepName: 'decompose' });
}
if (step === 'all' || step === 'localize') {
  for (const loc of locales) {
    await runImageStep({
      provider: args.provider, mode: 'edit', imageUrls: [args.image], aspectRatio: '3:4', resolution: '2K',
      prompt: `Localize all poster headlines, venue text, and price badges into idiomatic ${loc} while preserving exact typography material textures, lighting, and hero imagery pixel-for-pixel.`,
      outPath: path.join(outDir, `poster_${loc.toLowerCase()}.png`), runId: args['run-id'], stepName: `localize-${loc}`,
    });
  }
}
if (step === 'all' || step === 'reformat') {
  for (const ratio of ratios) {
    await runImageStep({
      provider: args.provider, mode: 'edit', imageUrls: [args.image], aspectRatio: ratio, resolution: '2K',
      prompt: `Reflow this exact campaign poster cleanly into a ${ratio} banner layout, extending the background seamlessly and repositioning typography without cropping the hero subject.`,
      outPath: path.join(outDir, `poster_${ratio.replace(':', 'x')}.png`), runId: args['run-id'], stepName: `reformat-${ratio}`,
    });
  }
}
console.log(`Completed poster localization/reformat step="${step}" into ${outDir}`);
