#!/usr/bin/env node
/**
 * Zero-dependency WebGL2 visual QA harness for bs-live2d-stage (Node 22+ native WebSocket + system Chrome).
 * Opens the standalone single-file HTML via file:// (verifying double-click zero-server behavior),
 * checks for console/page errors, exercises window.__STAGE_API__ across poses/expressions/viewports,
 * and saves PNG screenshots for visual inspection.
 *
 * Usage:
 *   node qa-stage.mjs --html <character-live2d-stage.html> --out-dir <qa_dir>
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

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

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Could not locate Google Chrome/Chromium. Set CHROME_PATH.');
}

async function waitForPort(proc) {
  return new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error(`Chrome DevTools timeout. stderr:\n${stderr}`)), 15000);
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}). stderr:\n${stderr}`));
    });
  });
}

class SimpleCDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

const opts = parseArgs(process.argv);
if (!opts.html || !opts['out-dir']) {
  console.error('Usage: node qa-stage.mjs --html <file.html> --out-dir <dir>');
  process.exit(1);
}

const htmlPath = path.resolve(opts.html);
const outDir = path.resolve(opts['out-dir']);
fs.mkdirSync(outDir, { recursive: true });
const fileUrl = pathToFileURL(htmlPath).href;

const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-live2d-qa-'));
const chromeBin = findChrome();
const proc = spawn(chromeBin, [
  '--headless=new',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-background-networking',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--use-gl=angle',
  '--use-angle=metal',
  '--remote-debugging-port=0',
  `--user-data-dir=${tmpProfile}`,
  'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });

const consoleErrors = [];
const pageErrors = [];
const screenshots = [];

try {
  const browserWs = await waitForPort(proc);
  const port = new URL(browserWs).port;
  const targetsRes = await fetch(`http://127.0.0.1:${port}/json/list`);
  const targets = await targetsRes.json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  if (!pageTarget?.webSocketDebuggerUrl) throw new Error('No CDP page target found');

  const cdp = new SimpleCDP(pageTarget.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  cdp.on('Runtime.exceptionThrown', (ev) => {
    pageErrors.push(ev.exceptionDetails?.exception?.description || ev.exceptionDetails?.text || 'Unknown exception');
  });
  cdp.on('Runtime.consoleAPICalled', (ev) => {
    if (ev.type === 'error') {
      consoleErrors.push(ev.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
  });

  await cdp.send('Page.navigate', { url: fileUrl });

  // Wait for StageEngine ready
  let metrics = null;
  for (let i = 0; i < 40; i++) {
    await delay(150);
    const res = await cdp.send('Runtime.evaluate', {
      expression: 'window.__STAGE_API__ ? window.__STAGE_API__.getMetrics() : null',
      returnByValue: true,
    });
    if (res.result?.value?.ready) {
      metrics = res.result.value;
      break;
    }
  }
  if (!metrics) throw new Error('StageEngine did not become ready within 6s');

  const evalJs = (expr) => cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true });
  const snap = async (name) => {
    await delay(180);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const abs = path.join(outDir, name);
    fs.writeFileSync(abs, Buffer.from(data, 'base64'));
    screenshots.push(abs);
  };

  // 1. Neutral Dark Broadcast Stage
  await evalJs(`window.__STAGE_API__.setPose({ headYaw: 0, headPitch: 0, headRoll: 0, mouthForm: 0.35, blush: 0.16 })`);
  await snap('01-desktop-neutral-dark.png');

  // 2. Daylight Atelier Theme (verifies zero dark/white edge halos!)
  await evalJs(`window.__STAGE_API__.setTheme('light'); window.__STAGE_API__.setPose({ headYaw: 0, headPitch: 0, headRoll: 0, mouthForm: 0.35, blush: 0.18 })`);
  await snap('02-desktop-light.png');

  // 3. Extreme Head Turn + Body Tilt (checks neck cohesion + zero diagonal eye skew + reverse ear parallax!)
  await evalJs(`window.__STAGE_API__.setTheme('dark'); window.__STAGE_API__.setPose({ headYaw: 23, headPitch: 10, headRoll: 9, bodyYaw: 7, bodyRoll: 6, gazeX: 0.78, gazeY: 0.25, mouthForm: 0.45, blush: 0.22 })`);
  await snap('03-desktop-extreme-turn.png');

  // 4. Sparkle Electric Eyes + Wide Open A-Mouth + Spark FX!
  await evalJs(`window.__STAGE_API__.setPose({ headYaw: -8, headPitch: 4, headRoll: -5, eyeOpenL: 1.12, eyeOpenR: 1.12, eyeFx: 1.0, sparkFx: 1.0, mouthOpen: 0.85, mouthForm: 0.65, browY: 0.38, blush: 0.32 })`);
  await delay(250);
  await snap('04-desktop-spark-open.png');

  // 5. Shy + Pout Round O-Mouth + Dynamic Blush + translucent brows over bangs
  await evalJs(`window.__STAGE_API__.setPose({ headYaw: 10, headPitch: -5, headRoll: 7, eyeOpenL: 0.86, eyeOpenR: 0.86, mouthOpen: 0.35, mouthRound: 0.96, mouthForm: -0.35, cheekPuff: 0.85, browY: -0.35, browTilt: -0.5, blush: 0.92 })`);
  await snap('05-desktop-pout-blush.png');

  // 6. Wink + Wireframe + Live Pivot Editor Drawer Open
  await evalJs(`window.__STAGE_API__.setPose({ headYaw: -10, headPitch: 3, headRoll: -6, eyeOpenL: 0.0, eyeSmileL: 0.95, eyeOpenR: 1.06, eyeSmileR: 0.2, mouthOpen: 0.3, mouthForm: 0.85, blush: 0.38 }); window.__STAGE_API__.setWireframe(true); window.__STAGE_API__.openDrawer(true, 'pivot');`);
  await snap('06-desktop-wink-pivot-wireframe.png');

  // 7. Mobile 390x844 @ 2x
  await evalJs(`window.__STAGE_API__.setWireframe(false); window.__STAGE_API__.openDrawer(false); window.__STAGE_API__.setPose({ headYaw: 6, headPitch: 2, headRoll: -4, eyeFx: 0.8, sparkFx: 0.8, mouthOpen: 0.52, mouthForm: 0.78, blush: 0.28 })`);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await delay(250);
  await snap('07-mobile-390x844.png');

  cdp.close();
  console.log(JSON.stringify({
    ok: consoleErrors.length === 0 && pageErrors.length === 0,
    fileUrl,
    metrics,
    consoleErrors,
    pageErrors,
    screenshots,
  }, null, 2));
} finally {
  try { proc.kill('SIGKILL'); } catch {}
  try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
}
