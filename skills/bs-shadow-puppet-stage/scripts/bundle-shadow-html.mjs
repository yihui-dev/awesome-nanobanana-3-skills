#!/usr/bin/env node
/**
 * Single-file standalone HTML bundler for bs-shadow-puppet-stage.
 * Inlines 1 or more articulated shadow puppets (rig.json + transparent RGBA parts)
 * plus the built-in carved scenic stage backdrops into template/shadow-stage.html
 * so the resulting .html opens directly via file:// double-click with zero server.
 *
 * Also supports exporting portable `.puppet.json` character packs for cross-stage VS battles!
 *
 * Usage:
 *   node bundle-shadow-html.mjs \
 *     --rig p1/rig.json --parts-dir p1/parts \
 *     [--rig2 p2/rig.json --parts-dir2 p2/parts] \
 *     [--export-puppet p1.puppet.json] [--export-puppet2 p2.puppet.json] \
 *     [--mode 1p|vs] [--backdrop nantianmen|lantern|pine|silk] \
 *     [--lang auto|zh|en] [--prompt "<user request text>"] \
 *     --out shadow-puppet-stage.html
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_ROOT = fs.existsSync(path.resolve(__dirname, '../references/templates/shadow-stage.html'))
  ? path.resolve(__dirname, '../references/templates')
  : path.resolve(__dirname, '../template');
const DEFAULT_TEMPLATE = path.join(TEMPLATE_ROOT, 'shadow-stage.html');
const DEFAULT_BACKDROPS = path.join(TEMPLATE_ROOT, 'backdrops');
const DEFAULT_AUDIO = path.join(TEMPLATE_ROOT, 'audio');

function parseArgs(argv) {
  const opts = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      const v = argv[i + 1];
      if (!v || v.startsWith('--')) opts[k] = true;
      else { opts[k] = v; i++; }
    }
  }
  return opts;
}

function hasCwebp() {
  try {
    execFileSync('cwebp', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function fileToDataUrl(absPath, { useWebp = false, quality = 90 } = {}) {
  const ext = path.extname(absPath).toLowerCase();
  if (ext === '.webp') {
    const buf = fs.readFileSync(absPath);
    return { url: `data:image/webp;base64,${buf.toString('base64')}`, bytes: buf.length };
  }
  if (useWebp && ext === '.png') {
    const tmpOut = path.join(os.tmpdir(), `sp_${process.pid}_${Math.random().toString(36).slice(2)}.webp`);
    try {
      execFileSync('cwebp', ['-q', String(quality), '-alpha_q', '100', '-m', '5', '-quiet', absPath, '-o', tmpOut]);
      const buf = fs.readFileSync(tmpOut);
      return { url: `data:image/webp;base64,${buf.toString('base64')}`, bytes: buf.length };
    } catch {
      // Fall back to original PNG seamlessly
    } finally {
      try { fs.rmSync(tmpOut, { force: true }); } catch {}
    }
  }
  const buf = fs.readFileSync(absPath);
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
  return { url: `data:${mime};base64,${buf.toString('base64')}`, bytes: buf.length };
}

function loadPuppetPack(rigPath, partsDir, { useWebp = false } = {}) {
  const absRig = path.resolve(rigPath);
  const absParts = path.resolve(partsDir);
  const rig = JSON.parse(fs.readFileSync(absRig, 'utf8'));
  const textures = {};
  let assetBytes = 0;

  for (const layer of rig.layers) {
    const fileName = layer.file || `${layer.id}.png`;
    const absFile = path.join(absParts, fileName);
    if (!fs.existsSync(absFile)) {
      throw new Error(`Missing layer image "${layer.id}": ${absFile}`);
    }
    const { url, bytes } = fileToDataUrl(absFile, { useWebp, quality: 92 });
    textures[layer.id] = url;
    assetBytes += bytes;
  }

  // Optional portrait thumbnail: prefer head layer or explicit thumbnail file
  let avatar = null;
  if (rig.character?.thumbnail) {
    const thumbAbs = path.resolve(path.dirname(absRig), rig.character.thumbnail);
    if (fs.existsSync(thumbAbs)) {
      avatar = fileToDataUrl(thumbAbs, { useWebp, quality: 86 }).url;
    }
  }
  if (!avatar) {
    const headLayer = rig.layers.find((l) => (l.role || l.id) === 'head') || rig.layers[0];
    avatar = textures[headLayer.id];
  }

  return {
    pack: {
      schema: 'bs-shadow-puppet-pack.v1',
      rig,
      avatar,
      textures,
    },
    assetBytes,
  };
}

function loadBackdrops(backdropsDir, { useWebp = false } = {}) {
  const dir = path.resolve(backdropsDir);
  const defs = [
    { id: 'nantianmen', nameZh: '\u5357\u5929\u95e8', nameEn: 'Heavenly Gate', shortEn: 'Gate' },
    { id: 'lantern', nameZh: '\u82b1\u706f\u591c', nameEn: 'Lantern Night', shortEn: 'Lantern' },
    { id: 'pine', nameZh: '\u677e\u7af9\u4ead', nameEn: 'Pine Pavilion', shortEn: 'Pine' },
    { id: 'silk', nameZh: '\u7d20\u7ee2\u5e55', nameEn: 'Plain Silk', shortEn: 'Silk' },
  ];

  const out = [];
  let backdropBytes = 0;

  for (const d of defs) {
    let image = null;
    if (d.id !== 'silk' && fs.existsSync(dir)) {
      for (const ext of ['.webp', '.png']) {
        const candidate = path.join(dir, `${d.id}${ext}`);
        if (fs.existsSync(candidate)) {
          const encoded = fileToDataUrl(candidate, { useWebp, quality: 88 });
          image = encoded.url;
          backdropBytes += encoded.bytes;
          break;
        }
      }
    }
    out.push({ ...d, image });
  }
  return { backdrops: out, backdropBytes };
}

function loadAudioSfx(audioDir) {
  const dir = path.resolve(audioDir);
  const cues = ['step', 'liangxiang', 'flourish', 'clash', 'parry', 'kick', 'flip', 'jijifeng', 'finale'];
  const sfx = {};
  let audioBytes = 0;
  if (!fs.existsSync(dir)) return { sfx, audioBytes };
  for (const cue of cues) {
    for (const [ext, mime] of [['.mp3', 'audio/mpeg'], ['.ogg', 'audio/ogg'], ['.wav', 'audio/wav']]) {
      const candidate = path.join(dir, `${cue}${ext}`);
      if (fs.existsSync(candidate)) {
        const buf = fs.readFileSync(candidate);
        sfx[cue] = `data:${mime};base64,${buf.toString('base64')}`;
        audioBytes += buf.length;
        break;
      }
    }
  }
  return { sfx, audioBytes };
}

const opts = parseArgs(process.argv);
if (!opts.rig || !opts['parts-dir'] || !opts.out) {
  console.error('Usage: node bundle-shadow-html.mjs --rig <rig.json> --parts-dir <dir> [--rig2 <rig2.json> --parts-dir2 <dir2>] --out <stage.html>');
  process.exit(1);
}

const useWebp = opts['no-webp'] ? false : hasCwebp();
const fighters = [];
let totalAssetBytes = 0;

const p1 = loadPuppetPack(opts.rig, opts['parts-dir'], { useWebp });
fighters.push(p1.pack);
totalAssetBytes += p1.assetBytes;

if (opts['export-puppet']) {
  const expPath = path.resolve(opts['export-puppet']);
  fs.mkdirSync(path.dirname(expPath), { recursive: true });
  fs.writeFileSync(expPath, JSON.stringify(p1.pack), 'utf8');
}

if (opts.rig2 && opts['parts-dir2']) {
  const p2 = loadPuppetPack(opts.rig2, opts['parts-dir2'], { useWebp });
  fighters.push(p2.pack);
  totalAssetBytes += p2.assetBytes;

  if (opts['export-puppet2']) {
    const expPath2 = path.resolve(opts['export-puppet2']);
    fs.mkdirSync(path.dirname(expPath2), { recursive: true });
    fs.writeFileSync(expPath2, JSON.stringify(p2.pack), 'utf8');
  }
}

const { backdrops, backdropBytes } = loadBackdrops(opts['backdrops-dir'] || DEFAULT_BACKDROPS, { useWebp });
totalAssetBytes += backdropBytes;

const { sfx, audioBytes } = opts['no-audio']
  ? { sfx: {}, audioBytes: 0 }
  : loadAudioSfx(opts['audio-dir'] || DEFAULT_AUDIO);
totalAssetBytes += audioBytes;

const tplPath = path.resolve(opts.template || DEFAULT_TEMPLATE);
const template = fs.readFileSync(tplPath, 'utf8');
if (!template.includes('/*__SHADOW_STAGE_BUNDLE__*/')) {
  throw new Error(`Template ${tplPath} missing /*__SHADOW_STAGE_BUNDLE__*/ placeholder`);
}

const defaultFightMode = opts.mode || (fighters.length >= 2 ? 'vs' : '1p');
const defaultBackdrop = opts.backdrop || (backdrops.find((b) => b.image)?.id || 'silk');

function resolveDefaultLang(langOpt, promptText, fighterList) {
  const norm = String(langOpt || 'auto').toLowerCase();
  if (norm === 'zh' || norm === 'zh-cn' || norm === 'zh-tw') return 'zh';
  if (norm === 'en' || norm === 'en-us') return 'en';
  const isChineseText = (s) => {
    const str = String(s || '');
    if (/[\u3040-\u30ff\uac00-\ud7af]/.test(str)) return false; // Japanese kana or Korean Hangul -> EN
    return /[\u3400-\u9fff\uf900-\ufaff]/.test(str);
  };
  if (promptText && typeof promptText === 'string') {
    return isChineseText(promptText) ? 'zh' : 'en';
  }
  const primary = fighterList[0]?.rig?.character;
  if (primary?.defaultLang === 'zh' || primary?.defaultLang === 'en') return primary.defaultLang;
  if (primary?.name && isChineseText(primary.name)) return 'zh';
  if (primary?.nameZh && !primary?.name) return 'zh';
  return 'en';
}
const defaultLang = resolveDefaultLang(opts.lang, opts.prompt, fighters);

const payload = {
  schema: 'bs-shadow-puppet-stage.v1',
  builtAt: new Date().toISOString(),
  defaultLang,
  defaultFightMode,
  defaultBackdrop,
  fighters,
  backdrops,
  sfx,
};

const serialized = JSON.stringify(payload).replace(/<\/script/gi, '<\\/script');
const titleNames = fighters
  .map((f) => (defaultLang === 'en'
    ? (f.rig.character?.name || f.rig.character?.nameZh || 'Shadow Puppet')
    : (f.rig.character?.nameZh || f.rig.character?.name || '\u76ae\u5f71')))
  .join(' VS ');
const titleText = defaultLang === 'en'
  ? `${titleNames} · Shadow Puppet Workshop`
  : `${titleNames} · \u76ae\u5f71\u5de5\u574a`;

let html = template.replace('/*__SHADOW_STAGE_BUNDLE__*/', `window.__SHADOW_STAGE_BUNDLE__ = ${serialized};`);
html = html.replace(/<html lang="[^"]*">/, `<html lang="${defaultLang === 'en' ? 'en' : 'zh-CN'}">`);
html = html.replace(/<title>[^<]*<\/title>/, `<title>${titleText}</title>`);

const outPath = path.resolve(opts.out);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');

const finalBytes = fs.statSync(outPath).size;
console.log(JSON.stringify({
  out: outPath,
  defaultLang,
  fighters: fighters.map((f) => ({
    id: f.rig.character?.id,
    name: defaultLang === 'en' ? (f.rig.character?.name || f.rig.character?.nameZh) : (f.rig.character?.nameZh || f.rig.character?.name),
    layers: f.rig.layers.length,
  })),
  backdropsEmbedded: backdrops.filter((b) => b.image).map((b) => b.id),
  sfxEmbedded: Object.keys(sfx),
  defaultFightMode,
  usedWebpCompression: useWebp,
  embeddedAssetsKB: Number((totalAssetBytes / 1024).toFixed(1)),
  htmlSizeMB: Number((finalBytes / (1024 * 1024)).toFixed(2)),
}, null, 2));
