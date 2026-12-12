#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, quoteSteps, runImageStep } from './lib/nb3-client.mjs';

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log('Usage: node scripts/generate-game-assets.mjs --theme "<hero and world>" --out <dir> [--quote-only] [--provider skillry|fal]');
  process.exit(0);
}
const outDir = path.resolve(args.out || './work');
const theme = args.theme || 'clockwork fox explorer in a floating sky harbor';
const plan = [
  { label: 'hero-sprite-sheet', resolution: '2K', prompt: theme, falEndpoint: 'fal-ai/nano-banana-3' },
  { label: 'props-sheet', resolution: '1K', prompt: 'Collectibles and hazard sprites', falEndpoint: 'fal-ai/nano-banana-3' },
  { label: 'world-backdrop', resolution: '2K', prompt: theme, falEndpoint: 'fal-ai/nano-banana-3' },
  { label: 'backdrop-decompose', resolution: '2K', prompt: '4 parallax planes', falEndpoint: 'fal-ai/nano-banana-3/layer-decomposition' },
];
if (args['quote-only']) {
  console.log(JSON.stringify(await quoteSteps(plan, args.provider), null, 2));
  process.exit(0);
}
fs.mkdirSync(path.join(outDir, 'bg_layers'), { recursive: true });
await Promise.all([
  runImageStep({ provider: args.provider, mode: 'generate', aspectRatio: '16:9', resolution: '2K', background: 'transparent', prompt: `2D indie side-scroller character sprite sheet on transparent background: 4 evenly spaced horizontal running cycle poses facing right of ${theme}. Crisp silhouettes, identical scale and baseline across all 4 frames, zero grid lines, zero text.`, outPath: path.join(outDir, 'hero_sheet.png'), runId: args['run-id'], stepName: 'hero-sprite-sheet' }),
  runImageStep({ provider: args.provider, mode: 'generate', aspectRatio: '16:9', resolution: '1K', background: 'transparent', prompt: `2D indie game prop sprite sheet on transparent background: 3 isolated centered icons left-to-right matching ${theme}: (1) golden collectible coin, (2) glowing blue energy crystal, (3) mechanical enemy drone. Crisp silhouettes, zero text.`, outPath: path.join(outDir, 'props_sheet.png'), runId: args['run-id'], stepName: 'props-sheet' }),
  runImageStep({ provider: args.provider, mode: 'generate', aspectRatio: '16:9', resolution: '2K', prompt: `Painterly 2D side-scrolling platformer level backdrop of ${theme} with golden clouds, distant architecture, mid-ground scenery, and a continuous bottom boardwalk platform. Zero characters, zero text.`, outPath: path.join(outDir, 'bg_full.png'), runId: args['run-id'], stepName: 'world-backdrop' }),
]);
await runImageStep({ provider: args.provider, mode: 'decompose', imageUrls: [path.join(outDir, 'bg_full.png')], numLayers: 4, outPath: path.join(outDir, 'bg_layers'), runId: args['run-id'], stepName: 'backdrop-decompose' });
console.log(`Generated sprites and 4-layer parallax world into ${outDir}`);
