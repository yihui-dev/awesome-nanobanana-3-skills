#!/usr/bin/env node
/**
 * Single-file standalone HTML bundler for bs-live2d-stage.
 * Inlines rig.json + all PNG layer textures into references/templates/stage-shell.html
 * so the resulting .html opens directly via file:// double-click with zero server.
 *
 * Usage:
 *   node scripts/bundle-html.mjs --rig rig.json --parts-dir parts --out character-live2d-stage.html [--no-widget-link]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_TEMPLATE = path.resolve(__dirname, '../references/templates/stage-shell.html');

function parseArgs(argv) {
  const opts = {};
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      const v = argv[i + 1];
      if (!v || v.startsWith('--')) opts[k] = true;
      else {
        opts[k] = v;
        i += 1;
      }
    }
  }
  return opts;
}

const opts = parseArgs(process.argv);
if (!opts.rig || !opts['parts-dir'] || !opts.out) {
  console.error(
    'Usage: node scripts/bundle-html.mjs --rig <rig.json> --parts-dir <dir> --out <output.html> [--template <tpl.html>] [--widget-demo <demo.html> | --no-widget-link]'
  );
  process.exit(1);
}

const rigPath = path.resolve(opts.rig);
const partsDir = path.resolve(opts['parts-dir']);
const outPath = path.resolve(opts.out);
const tplPath = path.resolve(opts.template || DEFAULT_TEMPLATE);

const rig = JSON.parse(fs.readFileSync(rigPath, 'utf8'));
const template = fs.readFileSync(tplPath, 'utf8');

if (!template.includes('/*__STAGE_BUNDLE_DATA__*/')) {
  throw new Error(`Template ${tplPath} missing /*__STAGE_BUNDLE_DATA__*/ placeholder`);
}

const textures = {};
let totalAssetBytes = 0;

for (const layer of rig.layers) {
  const fileName = layer.file || `${layer.id}.png`;
  const abs = path.join(partsDir, fileName);
  if (!fs.existsSync(abs)) {
    throw new Error(`Missing layer image: ${abs}`);
  }
  const buf = fs.readFileSync(abs);
  totalAssetBytes += buf.length;
  const ext = path.extname(fileName).toLowerCase();
  const mime = ext === '.webp' ? 'image/webp' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
  textures[layer.id] = `data:${mime};base64,${buf.toString('base64')}`;
}

let widgetDemoUrl = null;
if (!opts['no-widget-link']) {
  if (opts['widget-demo']) {
    widgetDemoUrl =
      './' + path.relative(path.dirname(outPath), path.resolve(opts['widget-demo'])).split(path.sep).join('/');
  } else {
    const outDir = path.dirname(outPath);
    if (fs.existsSync(outDir)) {
      const found = fs.readdirSync(outDir).find((f) => f.endsWith('-widget-demo.html'));
      if (found) widgetDemoUrl = `./${found}`;
    }
  }
}

const payload = {
  schema: 'bs-live2d-stage.v1',
  builtAt: new Date().toISOString(),
  widgetDemoUrl,
  rig,
  textures,
};

const serialized = JSON.stringify(payload).replace(/<\/script/gi, '<\\/script');
const titleText = `${rig.character?.name || 'Character'} - Live2D Stage`;

let html = template.replace('/*__STAGE_BUNDLE_DATA__*/', `window.__STAGE_BUNDLE__ = ${serialized};`);
html = html.replace(/<title>[^<]*<\/title>/, `<title>${titleText}</title>`);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');

const finalBytes = fs.statSync(outPath).size;
console.log(
  JSON.stringify(
    {
      out: outPath,
      character: rig.character?.name || 'Unnamed',
      layers: rig.layers.length,
      widgetDemoUrl,
      rawPngKB: Number((totalAssetBytes / 1024).toFixed(1)),
      htmlSizeMB: Number((finalBytes / (1024 * 1024)).toFixed(2)),
    },
    null,
    2
  )
);
