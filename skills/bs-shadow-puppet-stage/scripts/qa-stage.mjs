#!/usr/bin/env node
/**
 * Optional end-user automated visual QA script for bs-shadow-puppet-stage (Node 22+ native WebSocket + Chrome).
 * Opens the standalone single-file HTML via file://, verifies zero console/page errors,
 * exercises window.__SHADOW_STAGE__ across Stage (1P/VS/Lights/Backdrops) and 3D Layers views,
 * and saves PNG screenshots for inspection.
 *
 * Usage:
 *   node qa-stage.mjs --html <shadow-puppet-stage.html> --out-dir <qa_dir>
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
  throw new Error('Could not locate Chrome/Chromium. Set CHROME_PATH.');
}

async function waitForPort(proc) {
  return new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error(`Chrome DevTools timeout.\n${stderr}`)), 15000);
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('exit', (code) => { clearTimeout(timer); reject(new Error(`Chrome exited (${code}).\n${stderr}`)); });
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
  close() { try { this.ws.close(); } catch {} }
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const opts = parseArgs(process.argv);
if (!opts.html || !opts['out-dir']) {
  console.error('Usage: node qa-stage.mjs --html <stage.html> --out-dir <dir>');
  process.exit(1);
}

const htmlPath = path.resolve(opts.html);
const outDir = path.resolve(opts['out-dir']);
fs.mkdirSync(outDir, { recursive: true });
const fileUrl = pathToFileURL(htmlPath).href;
const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-shadow-qa-'));
const proc = spawn(findChrome(), [
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--enable-webgl', '--ignore-gpu-blocklist',
  '--remote-debugging-port=0', `--user-data-dir=${tmpProfile}`, 'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });

const consoleErrors = [];
const pageErrors = [];
const screenshots = [];

try {
  const browserWs = await waitForPort(proc);
  const port = new URL(browserWs).port;
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  const cdp = new SimpleCDP(pageTarget.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  cdp.on('Runtime.exceptionThrown', (ev) => pageErrors.push(ev.exceptionDetails?.exception?.description || 'Unknown exception'));
  cdp.on('Runtime.consoleAPICalled', (ev) => {
    if (ev.type === 'error') consoleErrors.push(ev.args.map((a) => a.value ?? a.description ?? '').join(' '));
  });

  await cdp.send('Page.navigate', { url: fileUrl });
  let metrics = null;
  for (let i = 0; i < 40; i++) {
    await delay(150);
    const res = await cdp.send('Runtime.evaluate', { expression: 'window.__SHADOW_STAGE__?.getMetrics() ?? null', returnByValue: true });
    if (res.result?.value?.ready) { metrics = res.result.value; break; }
  }
  if (!metrics) throw new Error('Shadow Stage did not become ready within 6s');

  const evalJs = (expr) => cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true });
  const snap = async (name) => {
    await delay(260);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const abs = path.join(outDir, name);
    fs.writeFileSync(abs, Buffer.from(data, 'base64'));
    screenshots.push(abs);
  };

  await snap('01-stage-default.png');
  await evalJs(`window.__SHADOW_STAGE__.setBackdrop('lantern'); window.__SHADOW_STAGE__.setLightPreset('fire'); window.__SHADOW_STAGE__.triggerPose('p1', 0); window.__SHADOW_STAGE__.triggerPose('p2', 3);`);
  await snap('02-stage-lantern-fire-poses.png');
  await evalJs(`window.__SHADOW_STAGE__.setBackdrop('pine'); window.__SHADOW_STAGE__.setLightPreset('moon'); window.__SHADOW_STAGE__.setLightParams({ gap: 0.34, glow: 0.95 });`);
  await snap('03-stage-pine-moon-gapblur.png');
  await evalJs(`window.__SHADOW_STAGE__.setView('layers'); window.__SHADOW_STAGE__.setLayerSpread(0.92); window.__SHADOW_STAGE__.setLayerOrbit(8, -38, 1.0);`);
  await snap('04-layers-3d-exploded.png');

  cdp.close();
  console.log(JSON.stringify({ ok: consoleErrors.length === 0 && pageErrors.length === 0, metrics, consoleErrors, pageErrors, screenshots }, null, 2));
} finally {
  try { proc.kill('SIGKILL'); } catch {}
  try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
}
