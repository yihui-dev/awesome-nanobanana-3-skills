/**
 * bs-live2d-stage - Standalone Embeddable Website Mascot Widget (Zero-Dependency, Shadow DOM)
 *
 * Drop 1 line into any website:
 *   <script src="./character-widget.js" data-side="right" data-greet="Welcome!"></script>
 *
 * Public JS API:
 *   window.Live2DMascot.say(text, ms)
 *   window.Live2DMascot.setExpression('neutral'|'cheerful'|'shy'|'spark'|'pout'|'wink')
 *   window.Live2DMascot.collapse() / expand() / destroy()
 */
(() => {
  'use strict';

  const BUNDLE = /*__WIDGET_BUNDLE_DATA__*/null;
  if (!BUNDLE || !BUNDLE.rig) {
    console.error('[Live2DMascot] Missing bundled rig payload.');
    return;
  }

  // Capture current <script> tag config before async callbacks
  const scriptEl = document.currentScript;
  const ds = scriptEl ? scriptEl.dataset : {};
  const CFG = {
    side: ds.side === 'left' ? 'left' : 'right',
    width: Math.max(180, Math.min(440, parseInt(ds.width || '270', 10) || 270)),
    offsetX: parseInt(ds.offsetX || '16', 10) || 16,
    offsetY: parseInt(ds.offsetY || '0', 10) || 0,
    zIndex: parseInt(ds.zIndex || '9990', 10) || 9990,
    mobile: ds.mobile || 'collapse', // collapse | show | hide
    greet: ds.greet || '',
    lines: ds.lines || '',
    theme: ds.theme || 'auto', // auto | dark | light
  };

  const RIG = BUNDLE.rig;
  const TEXTURES_B64 = BUNDLE.textures || {};
  const CANVAS_W = RIG.canvas.width;
  const CANVAS_H = RIG.canvas.height;
  const CHAR_NAME = RIG.character?.name || 'Mascot';
  const STORAGE_KEY = `bs-live2d-mascot-collapsed:${RIG.character?.id || 'default'}`;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* ------------------------------------------------------------------ *
   * 1. Expressions & Dialogue Lines
   * ------------------------------------------------------------------ */
  const DEFAULT_PARAMS = {
    headYaw: 0, headPitch: 0, headRoll: 0,
    bodyYaw: 0, bodyRoll: 0, breath: 0,
    eyeOpenL: 1, eyeOpenR: 1, eyeSmileL: 0, eyeSmileR: 0,
    gazeX: 0, gazeY: 0, browY: 0, browTilt: 0, browArch: 0,
    mouthOpen: 0, mouthForm: 0.3, mouthRound: 0, mouthX: 0,
    cheekPuff: 0, blush: 0.14, eyeFx: 0, sparkFx: 0, physicsGain: 1,
  };

  const EXPRESSIONS = (Array.isArray(RIG.expressions) && RIG.expressions.length) ? RIG.expressions : [
    { id: 'neutral',  params: { mouthForm: 0.35, eyeSmileL: 0.1, eyeSmileR: 0.1, blush: 0.14, eyeFx: 0, sparkFx: 0 } },
    { id: 'cheerful', params: { mouthOpen: 0.55, mouthForm: 0.88, eyeSmileL: 0.72, eyeSmileR: 0.72, browY: 0.35, blush: 0.32, eyeFx: 0.35, sparkFx: 0 } },
    { id: 'spark',    params: { mouthOpen: 0.48, mouthForm: 0.78, eyeOpenL: 1.12, eyeOpenR: 1.12, browY: 0.42, blush: 0.28, eyeFx: 1.0, sparkFx: 1.0 } },
    { id: 'shy',      params: { mouthForm: 0.12, mouthOpen: 0.12, mouthRound: 0.35, eyeOpenL: 0.84, eyeOpenR: 0.84, browY: -0.22, browTilt: 0.45, blush: 0.92, cheekPuff: 0.25 } },
    { id: 'pout',     params: { mouthOpen: 0.26, mouthForm: -0.4, mouthRound: 0.95, cheekPuff: 0.85, browY: -0.35, browTilt: -0.52, blush: 0.55 } },
    { id: 'wink',     params: { eyeOpenL: 0.0, eyeSmileL: 0.95, eyeOpenR: 1.06, eyeSmileR: 0.25, mouthOpen: 0.32, mouthForm: 0.85, mouthX: 0.3, browY: 0.22, blush: 0.38, eyeFx: 0.4, sparkFx: 0.25 } },
  ];

  let customLines = null;
  if (CFG.lines) {
    try { customLines = JSON.parse(CFG.lines); } catch { customLines = CFG.lines.split('|').map((s) => s.trim()).filter(Boolean); }
  }
  const DEFAULT_LINES = [
    `Hi there! I am ${CHAR_NAME}, welcome!`,
    'Try patting my head gently for a blushing reaction!',
    'Click the sparkle icon to cycle my expressions.',
    'Starlight charge ready! Let us build something great.',
    'Click the minus icon anytime to tuck me into the corner.',
  ];
  const getChatLines = () => (customLines?.length ? customLines : DEFAULT_LINES);

  /* ------------------------------------------------------------------ *
   * 2. Coupled Symplectic Spring Physics
   * ------------------------------------------------------------------ */
  class SpringChain {
    constructor(stages) {
      this.nodes = stages.map((s) => ({
        x: 0, v: 0, k: s.stiffness ?? 46, d: s.damping ?? 6.2,
        couple: s.coupling ?? 0.55, gain: s.gain ?? 1.0, limit: s.limit ?? 1.6,
      }));
    }
    step(dt, force) {
      let px = 0, pv = 0;
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        const target = i === 0 ? force * n.gain : px * n.couple + force * n.gain * 0.25;
        const rv = i === 0 ? n.v : (n.v - pv * 0.35);
        n.v += ((target - n.x) * n.k - rv * n.d) * dt;
        n.x = clamp(n.x + n.v * dt, -n.limit, n.limit);
        px = n.x; pv = n.v;
      }
    }
    get(i = 0) { return this.nodes[Math.min(i, this.nodes.length - 1)]?.x || 0; }
  }

  class PhysicsRack {
    constructor() {
      this.chains = {
        bangs:     new SpringChain([{ stiffness: 58, damping: 6.4, gain: 0.95 }, { stiffness: 42, damping: 5.2, coupling: 0.82 }]),
        sideHair:  new SpringChain([{ stiffness: 46, damping: 5.4, gain: 1.05 }, { stiffness: 32, damping: 4.3, coupling: 0.92 }]),
        backHair:  new SpringChain([{ stiffness: 36, damping: 4.8, gain: 1.0 },  { stiffness: 26, damping: 3.9, coupling: 0.95 }, { stiffness: 20, damping: 3.4, coupling: 0.95 }]),
        ahoge:     new SpringChain([{ stiffness: 74, damping: 3.3, gain: 1.45, limit: 2.0 }]),
        headAcc:   new SpringChain([{ stiffness: 92, damping: 5.2, gain: 0.95 }]),
        skirt:     new SpringChain([{ stiffness: 28, damping: 4.4, gain: 1.15 }, { stiffness: 22, damping: 3.7, coupling: 0.88 }]),
        prop:      new SpringChain([{ stiffness: 40, damping: 4.1, gain: 1.25 }, { stiffness: 30, damping: 3.4, coupling: 0.92 }]),
        eyeJellyX: new SpringChain([{ stiffness: 135, damping: 6.8, gain: 1.2, limit: 1.0 }]),
        eyeJellyY: new SpringChain([{ stiffness: 135, damping: 6.8, gain: 1.2, limit: 1.0 }]),
        lashBuzz:  new SpringChain([{ stiffness: 155, damping: 8.5, gain: 1.1, limit: 1.0 }]),
      };
      this.prev = { headYaw: 0, headPitch: 0, headRoll: 0, bodyRoll: 0, gazeX: 0, gazeY: 0, eyeOpen: 1 };
    }
    update(dtRaw, p) {
      const dt = clamp(dtRaw, 0.001, 0.04);
      const gain = p.physicsGain ?? 1;
      const dYaw   = (p.headYaw - this.prev.headYaw) / dt;
      const dPitch = (p.headPitch - this.prev.headPitch) / dt;
      const dRoll  = (p.headRoll - this.prev.headRoll) / dt;
      const dBody  = (p.bodyRoll - this.prev.bodyRoll) / dt;
      const dGazeX = (p.gazeX - this.prev.gazeX) / dt;
      const dGazeY = (p.gazeY - this.prev.gazeY) / dt;
      const avgEye = 0.5 * (p.eyeOpenL + p.eyeOpenR);
      const dBlink = (avgEye - this.prev.eyeOpen) / dt;
      this.prev = { headYaw: p.headYaw, headPitch: p.headPitch, headRoll: p.headRoll, bodyRoll: p.bodyRoll, gazeX: p.gazeX, gazeY: p.gazeY, eyeOpen: avgEye };

      const hfX = clamp((-dYaw * 0.020 - dRoll * 0.032 - p.headRoll * 0.048) * gain, -1.6, 1.6);
      const hfY = clamp((-dPitch * 0.018 - dYaw * 0.008 - p.headPitch * 0.018) * gain, -1.4, 1.4);
      const bfX = clamp((-dBody * 0.036 - p.bodyRoll * 0.075 - dYaw * 0.010) * gain, -1.6, 1.6);
      const jX  = clamp((dGazeX * 0.09 + dYaw * 0.006) * gain, -1.2, 1.2);
      const jY  = clamp((dGazeY * 0.09 + dPitch * 0.006 - dBlink * 0.05) * gain, -1.2, 1.2);
      const lf  = clamp((-dBlink * 0.11) * gain, -1.2, 1.2);

      const subDt = dt * 0.5;
      for (let s = 0; s < 2; s++) {
        this.chains.bangs.step(subDt, hfX);
        this.chains.sideHair.step(subDt, hfX);
        this.chains.backHair.step(subDt, hfX * 0.9 + bfX * 0.35);
        this.chains.ahoge.step(subDt, hfX * 1.1 + hfY * 0.5);
        this.chains.headAcc.step(subDt, hfX * 0.75 + hfY * 0.45);
        this.chains.skirt.step(subDt, bfX);
        this.chains.prop.step(subDt, hfX * 0.45 + bfX * 0.95);
        this.chains.eyeJellyX.step(subDt, jX);
        this.chains.eyeJellyY.step(subDt, jY);
        this.chains.lashBuzz.step(subDt, lf);
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * 3. Compact WebGL2 2.5D Puppet Engine (Same Spherical + Pendulum Math)
   * ------------------------------------------------------------------ */
  const VERT_SRC = `#version 300 es
    precision highp float;
    layout(location = 0) in vec2 a_pos;
    layout(location = 1) in vec2 a_uv;
    uniform vec2 u_canvasSize;
    uniform vec2 u_viewSize;
    out vec2 v_uv;
    void main() {
      float aspectCanvas = u_canvasSize.x / u_canvasSize.y;
      float aspectView = u_viewSize.x / max(u_viewSize.y, 1.0);
      float scaleY = min(0.98, (aspectView / aspectCanvas) * 0.98);
      float scaleX = scaleY * (aspectCanvas / aspectView);
      vec2 norm = (a_pos / u_canvasSize) * 2.0 - 1.0;
      norm.y = -norm.y;
      gl_Position = vec4(norm.x * scaleX, norm.y * scaleY - 0.02, 0.0, 1.0);
      v_uv = a_uv;
    }
  `;

  const FRAG_SRC = `#version 300 es
    precision highp float;
    in vec2 v_uv;
    uniform sampler2D u_tex;
    uniform float u_alpha;
    uniform int u_mode;
    uniform vec3 u_tint;
    uniform float u_blushStrength;
    out vec4 fragColor;
    void main() {
      vec4 tex = texture(u_tex, v_uv);
      if (u_mode == 1) {
        if (tex.a < 0.08) discard;
        fragColor = vec4(tex.rgb * u_alpha, tex.a * u_alpha);
        return;
      }
      if (u_mode == 2) {
        float a = tex.a * u_alpha;
        if (a < 0.01) discard;
        fragColor = vec4(u_tint * a, a);
        return;
      }
      if (u_mode == 3) {
        if (tex.a < 0.05) discard;
        float dL = length((v_uv - vec2(0.74, 0.63)) * vec2(1.0, 1.65));
        float dR = length((v_uv - vec2(0.26, 0.63)) * vec2(1.0, 1.65));
        float b = clamp((smoothstep(0.24, 0.02, dL) + smoothstep(0.24, 0.02, dR)) * u_blushStrength * 0.56, 0.0, 0.65);
        vec3 col = mix(tex.rgb, vec3(0.98, 0.42, 0.48) * tex.a, b);
        fragColor = vec4(col * u_alpha, tex.a * u_alpha);
        return;
      }
      if (u_mode == 4) {
        float a = tex.a * u_alpha;
        if (a < 0.01) discard;
        fragColor = vec4((tex.rgb + u_tint * a * 0.55) * u_alpha, a);
        return;
      }
      fragColor = vec4(tex.rgb * u_alpha, tex.a * u_alpha);
    }
  `;

  function compileProgram(gl, vsSrc, fsSrc) {
    const mk = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    return prog;
  }

  class MascotEngine {
    constructor(canvas, rig) {
      this.canvas = canvas;
      this.rig = rig;
      this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
      if (!this.gl) throw new Error('WebGL2 unavailable');
      const gl = this.gl;
      this.prog = compileProgram(gl, VERT_SRC, FRAG_SRC);
      this.u = {
        canvasSize: gl.getUniformLocation(this.prog, 'u_canvasSize'),
        viewSize: gl.getUniformLocation(this.prog, 'u_viewSize'),
        tex: gl.getUniformLocation(this.prog, 'u_tex'),
        alpha: gl.getUniformLocation(this.prog, 'u_alpha'),
        mode: gl.getUniformLocation(this.prog, 'u_mode'),
        tint: gl.getUniformLocation(this.prog, 'u_tint'),
        blushStrength: gl.getUniformLocation(this.prog, 'u_blushStrength'),
      };
      this.layers = [];
      this.stencilIdMap = new Map();
      this.ready = false;
    }

    async init(texturesB64) {
      const gl = this.gl;
      const sorted = [...this.rig.layers].sort((a, b) => a.order - b.order);
      let nextStencil = 1;
      const loadImg = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
      const imgs = await Promise.all(sorted.map((l) => loadImg(texturesB64[l.id])));

      sorted.forEach((def, i) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgs[i]);

        const cols = def.grid?.[0] || 8;
        const rows = def.grid?.[1] || 8;
        const vertCount = (cols + 1) * (rows + 1);
        const basePos = new Float32Array(vertCount * 2);
        const dynPos  = new Float32Array(vertCount * 2);
        const uvs     = new Float32Array(vertCount * 2);
        let ptr = 0;
        for (let r = 0; r <= rows; r++) {
          const v = r / rows;
          for (let c = 0; c <= cols; c++) {
            const u = c / cols;
            basePos[ptr] = def.bounds.x + u * def.bounds.w;
            basePos[ptr + 1] = def.bounds.y + v * def.bounds.h;
            uvs[ptr] = u; uvs[ptr + 1] = v;
            ptr += 2;
          }
        }
        dynPos.set(basePos);

        const idx = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i00 = r * (cols + 1) + c, i10 = i00 + 1, i01 = i00 + (cols + 1), i11 = i01 + 1;
            idx.push(i00, i10, i01, i10, i11, i01);
          }
        }

        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const posBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, dynPos, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        const uvBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
        gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

        const ibo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
        gl.bindVertexArray(null);

        const isMaskProvider = sorted.some((o) => o.clipMask === def.id || o.castShadowOn === def.id);
        const stencilRef = isMaskProvider ? nextStencil++ : 0;
        if (stencilRef) this.stencilIdMap.set(def.id, stencilRef);

        this.layers.push({ def, tex, vao, posBuf, ibo, triCount: idx.length, cols, rows, basePos, dynPos, stencilRef });
      });
      this.ready = true;
    }

    makeKinematics(p, phys) {
      const sk = this.rig.skeleton;
      const torsoPx = [sk.torsoAnchor[0] * CANVAS_W, sk.torsoAnchor[1] * CANVAS_H];
      const neckPx  = [sk.neckAnchor[0] * CANVAS_W, sk.neckAnchor[1] * CANVAS_H];
      const headPx  = [sk.headAnchor[0] * CANVAS_W, sk.headAnchor[1] * CANVAS_H];
      const bodyRollRad = (p.bodyRoll * Math.PI) / 180;
      const cosBR = Math.cos(bodyRollRad), sinBR = Math.sin(bodyRollRad);
      const breathLift = -p.breath * (CANVAS_H * 0.0042);
      const bodyShiftX = p.bodyYaw * (CANVAS_W * 0.0014);

      const evalBody = (x, y) => {
        const uw = smoothstep(torsoPx[1] + CANVAS_H * 0.12, neckPx[1] - CANVAS_H * 0.05, y);
        const dx = x - torsoPx[0], dy = y - torsoPx[1];
        return [
          lerp(x, torsoPx[0] + dx * cosBR - dy * sinBR, uw) + bodyShiftX * uw,
          lerp(y, torsoPx[1] + dx * sinBR + dy * cosBR, uw) + breathLift * uw,
        ];
      };
      const neckLive = evalBody(neckPx[0], neckPx[1]);
      const yawRad = (p.headYaw * Math.PI) / 180;
      const pitchRad = (p.headPitch * Math.PI) / 180;
      const rollRad = ((p.headRoll + p.bodyRoll * 0.55) * Math.PI) / 180;
      const cosHR = Math.cos(rollRad), sinHR = Math.sin(rollRad);

      const evalNeck = (bx, by) => {
        const t = smoothstep(neckLive[1] + CANVAS_H * 0.015, headPx[1], by);
        const rPart = rollRad * 0.45 * t;
        const cR = Math.cos(rPart), sR = Math.sin(rPart);
        const dx = bx - neckLive[0], dy = by - neckLive[1];
        return [
          neckLive[0] + dx * cR - dy * sR + Math.sin(yawRad) * CANVAS_W * 0.012 * t * t,
          neckLive[1] + dx * sR + dy * cR + Math.sin(pitchRad) * CANVAS_H * 0.006 * t,
        ];
      };
      const hb = evalBody(headPx[0], headPx[1]);
      const liveHead = evalNeck(hb[0], hb[1]);

      const evalHead = (x, y, parX = 0.5, parY = 0.5, depth = 0.5) => {
        const dx = x - headPx[0], dy = y - headPx[1];
        const px = dx * (1 - (1 - Math.cos(yawRad)) * 0.22 * depth) + Math.sin(yawRad) * CANVAS_W * 0.032 * parX;
        const py = dy * (1 - (1 - Math.cos(pitchRad)) * 0.16) + Math.sin(pitchRad) * CANVAS_H * 0.024 * parY;
        return [liveHead[0] + (px * cosHR - py * sinHR), liveHead[1] + (px * sinHR + py * cosHR)];
      };
      const rotAround = (x, y, px, py, ang) => {
        const c = Math.cos(ang), s = Math.sin(ang), dx = x - px, dy = y - py;
        return [px + dx * c - dy * s, py + dx * s + dy * c];
      };
      return { yawRad, pitchRad, bodyRollRad, evalBody, evalNeck, evalHead, rotAround, phys };
    }

    deformLayer(layer, p, k) {
      const { def, cols, rows, basePos, dynPos } = layer;
      const role = def.role || 'static';
      const amp = def.physics?.amplitude ?? 1.0;
      const pivX = def.pivot[0] * CANVAS_W, pivY = def.pivot[1] * CANVAS_H;
      const ch = k.phys.chains;
      const wB = def.bounds.w || 1, hB = def.bounds.h || 1;
      const isLeft = role.endsWith('_left');
      const eyeOpen = isLeft ? p.eyeOpenL : p.eyeOpenR;
      const eyeSmile = isLeft ? p.eyeSmileL : p.eyeSmileR;
      const jX = ch.eyeJellyX.get(0) * CANVAS_W * 0.006;
      const jY = ch.eyeJellyY.get(0) * CANVAS_H * 0.006;
      const liveShoulder = (role === 'arm_left' || role === 'arm_right') ? k.evalBody(pivX, pivY) : null;

      let ptr = 0;
      for (let r = 0; r <= rows; r++) {
        const v = r / rows;
        for (let c = 0; c <= cols; c++) {
          const u = c / cols;
          let x = basePos[ptr], y = basePos[ptr + 1];

          if (role === 'torso_neck' || role === 'neck_shadow') {
            const b = k.evalBody(x, y); const n = k.evalNeck(b[0], b[1]);
            x = n[0]; y = n[1];
            if (role === 'neck_shadow') { x += Math.sin(k.yawRad) * CANVAS_W * 0.010; y += Math.sin(k.pitchRad) * CANVAS_H * 0.009; }
          } else if (role === 'arm_left' || role === 'arm_right') {
            const side = role === 'arm_left' ? 1 : -1;
            const pt = k.rotAround(x, y, pivX, pivY, k.bodyRollRad * 0.72 + (p.breath * 0.026 * side + ch.prop.get(0) * 0.030) * amp);
            x = liveShoulder[0] + (pt[0] - pivX); y = liveShoulder[1] + (pt[1] - pivY);
          } else if (role === 'garment_outer') {
            const b = k.evalBody(x, y);
            x = pivX + (b[0] - pivX) * (1 + p.breath * 0.014) + Math.sin(k.yawRad) * CANVAS_W * 0.005; y = b[1];
          } else if (role === 'garment_skirt') {
            const ang = clamp((ch.skirt.get(0) * 0.55 + ch.skirt.get(1) * 0.45) * amp * 0.095 * v * v, -0.13, 0.13);
            const rp = k.rotAround(x, y, pivX, pivY, -ang);
            const b = k.evalBody(rp[0] + (u - 0.5) * Math.abs(ang) * wB * 0.18 * v, rp[1]);
            x = b[0]; y = b[1];
          } else if (role === 'dangling_prop' || role === 'rear_prop') {
            const ang = clamp((ch.prop.get(0) * 0.55 + ch.prop.get(1) * 0.45) * amp * 0.15 * v, -0.21, 0.21);
            const rp = k.rotAround(x, y, pivX, pivY, -ang);
            const b = k.evalBody(rp[0], rp[1]); x = b[0]; y = b[1];
          } else if (role === 'back_hair') {
            const ang = clamp((ch.backHair.get(0) * 0.45 + ch.backHair.get(1) * 0.35 + ch.backHair.get(2) * 0.2) * amp * 0.11 * v * v, -0.14, 0.14);
            const rp = k.rotAround(x, y, pivX, pivY, -ang);
            const pt = k.evalHead(rp[0], rp[1], -0.24, -0.18, 0.35); x = pt[0]; y = pt[1];
          } else if (role === 'side_hair_left' || role === 'side_hair_right') {
            const ang = clamp((ch.sideHair.get(0) * 0.55 + ch.sideHair.get(1) * 0.45) * amp * 0.095 * v * v, -0.12, 0.12);
            const rp = k.rotAround(x, y, pivX, pivY, -ang);
            const pt = k.evalHead(rp[0], rp[1], 0.14, 0.18, 0.45); x = pt[0]; y = pt[1];
          } else if (role === 'front_bangs') {
            const ang = clamp((ch.bangs.get(0) * 0.6 + ch.bangs.get(1) * 0.4) * amp * 0.068 * v * v, -0.09, 0.09);
            const rp = k.rotAround(x, y, pivX, pivY, -ang);
            const pt = k.evalHead(rp[0], rp[1], 0.32, 0.30, 0.55); x = pt[0]; y = pt[1];
          } else if (role === 'ahoge') {
            const flex = smoothstep(1.0, 0.08, v);
            const ang = clamp(ch.ahoge.get(0) * amp * 0.18 * (0.45 + 0.55 * flex), -0.24, 0.24);
            const rp = k.rotAround(x, y, pivX, pivY, ang);
            const pt = k.evalHead(rp[0], rp[1], 0.18, 0.15, 0.35); x = pt[0]; y = pt[1];
          } else if (role === 'head_accessory_left' || role === 'head_accessory_right') {
            const rp = k.rotAround(x, y, pivX, pivY, clamp(ch.headAcc.get(0) * amp * 0.08, -0.12, 0.12));
            const pt = k.evalHead(rp[0], rp[1], 0.26, 0.22, 0.5); x = pt[0]; y = pt[1];
          } else if (role === 'ear_left' || role === 'ear_right') {
            const pt = k.evalHead(x, y, -0.22, 0.08, 0.35); x = pt[0]; y = pt[1];
          } else if (role === 'face_skin') {
            const cz = smoothstep(0.45, 0.76, v) * smoothstep(0.95, 0.72, v);
            const se = (u - 0.5) * 2;
            x += Math.sign(se) * Math.pow(Math.abs(se), 1.4) * cz * p.cheekPuff * wB * 0.065;
            y += smoothstep(0.7, 1.0, v) * p.mouthOpen * hB * 0.018;
            const pt = k.evalHead(x, y, 0.10, 0.12, 0.42); x = pt[0]; y = pt[1];
          } else if (role === 'nose') {
            const pt = k.evalHead(x, y, 0.86, 0.62, 0.55); x = pt[0]; y = pt[1];
          } else if (role.startsWith('eye_sclera_')) {
            const oc = clamp(eyeOpen, 0.02, 1.18), lc = pivY + hB * 0.16;
            y = lc + (y - lc) * oc - eyeSmile * Math.sin(u * Math.PI) * hB * 0.18 * v;
            const pt = k.evalHead(x, y, 0.54, 0.48, 0.62); x = pt[0]; y = pt[1];
          } else if (role.startsWith('eye_iris_') || role.startsWith('eye_glint_') || role.startsWith('eye_fx_')) {
            const isG = role.startsWith('eye_glint_'), pulse = 1 + p.eyeFx * 0.05;
            x = pivX + (x - pivX) * pulse + p.gazeX * CANVAS_W * (isG ? 0.011 : 0.0095) + jX * (isG ? 1.35 : 0.55);
            y = pivY + (y - pivY) * pulse + p.gazeY * CANVAS_H * (isG ? 0.0075 : 0.0065) + jY * (isG ? 1.35 : 0.55);
            const pt = k.evalHead(x, y, 0.56, 0.48, 0.62); x = pt[0]; y = pt[1];
          } else if (role.startsWith('eye_lash_upper_')) {
            const ow = isLeft ? u : (1 - u);
            y += (1 - clamp(eyeOpen, 0.04, 1.18)) * hB * 0.92 - eyeSmile * Math.sin(u * Math.PI) * hB * 0.24 + ch.lashBuzz.get(0) * ow * ow * hB * 0.16;
            const pt = k.evalHead(x, y, 0.58, 0.50, 0.62); x = pt[0]; y = pt[1];
          } else if (role.startsWith('eye_lash_lower_')) {
            y -= eyeSmile * Math.sin(u * Math.PI) * hB * 0.55;
            const pt = k.evalHead(x, y, 0.55, 0.48, 0.62); x = pt[0]; y = pt[1];
          } else if (role.startsWith('eye_lid_crease_')) {
            y += (1 - clamp(eyeOpen, 0.1, 1.15)) * hB * 1.15 - eyeSmile * hB * 0.15;
            const pt = k.evalHead(x, y, 0.56, 0.50, 0.62); x = pt[0]; y = pt[1];
          } else if (role.startsWith('eye_closed_')) {
            y -= eyeSmile * Math.sin(u * Math.PI) * hB * 0.18;
            const pt = k.evalHead(x, y, 0.57, 0.48, 0.62); x = pt[0]; y = pt[1];
          } else if (role === 'mouth_interior' || role === 'mouth_open_rim' || role === 'mouth_tongue' || role === 'mouth_teeth') {
            const oa = clamp(p.mouthOpen, 0.02, 1.1);
            const ws = clamp(1 + p.mouthForm * 0.22 - p.mouthRound * 0.36, 0.58, 1.28);
            const hs = clamp(0.18 + oa * 1.05, 0.15, 1.28);
            const dx = (x - pivX) * ws + p.mouthX * wB * 0.14;
            let dy = (y - pivY) * (role === 'mouth_teeth' ? lerp(0.55, 0.85, oa) : hs) - p.mouthForm * Math.pow(Math.abs(u - 0.5) * 2, 1.6) * hB * 0.24;
            if (role === 'mouth_tongue') dy += (1 - oa) * hB * 0.18;
            const pt = k.evalHead(pivX + dx, pivY + dy, 0.64, 0.52, 0.58); x = pt[0]; y = pt[1];
          } else if (role === 'mouth_round_o') {
            const pt = k.evalHead(pivX + (x - pivX) * (0.85 + (1 - p.mouthRound) * 0.2) + p.mouthX * wB * 0.14, pivY + (y - pivY) * (0.65 + clamp(p.mouthOpen, 0, 1) * 0.45), 0.64, 0.52, 0.58);
            x = pt[0]; y = pt[1];
          } else if (role === 'mouth_closed') {
            const dx = (x - pivX) * clamp(1 + p.mouthForm * 0.14 - p.mouthRound * 0.22, 0.72, 1.18) + p.mouthX * wB * 0.12;
            const dy = (y - pivY) - p.mouthForm * Math.pow(Math.abs(u - 0.5) * 2, 1.5) * hB * 0.45;
            const pt = k.evalHead(pivX + dx, pivY + dy, 0.64, 0.52, 0.58); x = pt[0]; y = pt[1];
          } else if (role === 'brow_left' || role === 'brow_right') {
            const side = role === 'brow_left' ? 1 : -1;
            y += -p.browY * hB * 0.65 + ((u - 0.5) * 2) * side * p.browTilt * hB * 0.42 - Math.sin(u * Math.PI) * p.browArch * hB * 0.35;
            const pt = k.evalHead(x, y, 0.58, 0.54, 0.62); x = pt[0]; y = pt[1];
          } else {
            const pt = k.evalHead(x, y, 0.35, 0.35, 0.5); x = pt[0]; y = pt[1];
          }
          dynPos[ptr] = x; dynPos[ptr + 1] = y; ptr += 2;
        }
      }
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, layer.posBuf);
      this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, dynPos);
    }

    alphaFor(layer, p) {
      const role = layer.def.role || '';
      const base = layer.def.opacity ?? 1;
      const eyeOpen = role.endsWith('_left') ? p.eyeOpenL : p.eyeOpenR;
      if (role.startsWith('eye_closed_')) return base * smoothstep(0.26, 0.10, eyeOpen);
      if (role.startsWith('eye_sclera_') || role.startsWith('eye_iris_') || role.startsWith('eye_glint_') || role.startsWith('eye_lash_') || role.startsWith('eye_lid_crease_')) return base * smoothstep(0.08, 0.24, eyeOpen);
      if (role.startsWith('eye_fx_')) return base * smoothstep(0.12, 0.26, eyeOpen) * clamp(p.eyeFx, 0, 1);
      if (role === 'mouth_closed') return base * smoothstep(0.22, 0.05, p.mouthOpen) * (1 - p.mouthRound * 0.72);
      if (role === 'mouth_round_o') return base * smoothstep(0.28, 0.78, p.mouthRound) * smoothstep(0.05, 0.20, Math.max(p.mouthOpen, p.mouthRound * 0.5));
      if (role === 'mouth_interior' || role === 'mouth_open_rim' || role === 'mouth_tongue' || role === 'mouth_teeth') return base * smoothstep(0.08, 0.22, p.mouthOpen) * (1 - smoothstep(0.55, 0.92, p.mouthRound));
      return base;
    }

    draw(layer, alpha, mode = 0, tint = [0.22, 0.25, 0.42], blush = 0) {
      if (alpha <= 0.004) return;
      const gl = this.gl;
      gl.useProgram(this.prog);
      gl.uniform2f(this.u.canvasSize, CANVAS_W, CANVAS_H);
      gl.uniform2f(this.u.viewSize, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.u.alpha, alpha);
      gl.uniform1i(this.u.mode, mode);
      gl.uniform3f(this.u.tint, tint[0], tint[1], tint[2]);
      gl.uniform1f(this.u.blushStrength, blush);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, layer.tex);
      gl.uniform1i(this.u.tex, 0);
      gl.bindVertexArray(layer.vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, layer.ibo);
      gl.drawElements(gl.TRIANGLES, layer.triCount, gl.UNSIGNED_SHORT, 0);
    }

    render(p, phys) {
      if (!this.ready) return;
      const gl = this.gl;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const dw = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
      const dh = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
      if (this.canvas.width !== dw || this.canvas.height !== dh) { this.canvas.width = dw; this.canvas.height = dh; }
      gl.viewport(0, 0, dw, dh);
      gl.clearStencil(0); gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const k = this.makeKinematics(p, phys);
      for (const l of this.layers) this.deformLayer(l, p, k);
      const shadows = this.layers.filter((l) => l.def.castShadowOn);
      const overBangs = this.layers.filter((l) => l.def.overBangAlpha > 0);

      for (const layer of this.layers) {
        const alpha = this.alphaFor(layer, p);
        if (alpha <= 0.004) continue;
        const clipRef = layer.def.clipMask ? (this.stencilIdMap.get(layer.def.clipMask) || 0) : 0;

        if (layer.stencilRef > 0) {
          gl.enable(gl.STENCIL_TEST);
          gl.stencilMask(0xff); gl.stencilFunc(gl.ALWAYS, layer.stencilRef, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
          const isFace = layer.def.role === 'face_skin';
          this.draw(layer, alpha, isFace ? 3 : 1, [0, 0, 0], isFace ? p.blush : 0);
          gl.stencilMask(0x00); gl.disable(gl.STENCIL_TEST);

          if (isFace) {
            for (const c of shadows) {
              if (c.def.castShadowOn !== layer.def.id) continue;
              const orig = new Float32Array(c.dynPos);
              const sx = Math.sin(k.yawRad) * CANVAS_W * 0.008, sy = CANVAS_H * 0.0085 + Math.sin(k.pitchRad) * CANVAS_H * 0.006;
              for (let i = 0; i < c.dynPos.length; i += 2) { c.dynPos[i] += sx; c.dynPos[i + 1] += sy; }
              gl.bindBuffer(gl.ARRAY_BUFFER, c.posBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, c.dynPos);
              gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, layer.stencilRef, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
              this.draw(c, 0.22, 2, [0.22, 0.25, 0.42], 0);
              gl.disable(gl.STENCIL_TEST);
              c.dynPos.set(orig); gl.bindBuffer(gl.ARRAY_BUFFER, c.posBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, c.dynPos);
            }
          }
        } else if (clipRef > 0) {
          gl.enable(gl.STENCIL_TEST); gl.stencilMask(0x00); gl.stencilFunc(gl.EQUAL, clipRef, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
          const glow = layer.def.glowColor && p.eyeFx > 0.05;
          this.draw(layer, alpha, glow ? 4 : 0, layer.def.glowColor || [0.3, 0.85, 1.0], 0);
          gl.disable(gl.STENCIL_TEST);
        } else {
          const isFace = layer.def.role === 'face_skin';
          const glow = Boolean(layer.def.glowColor && p.sparkFx > 0.05);
          this.draw(layer, alpha, isFace ? 3 : glow ? 4 : 0, layer.def.glowColor || [0.25, 0.8, 1.0], isFace ? p.blush : 0);
        }

        if (layer.def.role === 'front_bangs') {
          for (const over of overBangs) {
            const oa = this.alphaFor(over, p) * over.def.overBangAlpha;
            if (oa > 0.01) this.draw(over, oa, 0);
          }
        }
      }
      gl.bindVertexArray(null);
    }
  }

  /* ------------------------------------------------------------------ *
   * 4. Shadow DOM Widget Host + Speech Bubble + Collapse Badge
   * ------------------------------------------------------------------ */
  function mountWidget() {
    if (CFG.mobile === 'hide' && window.innerWidth < 768) return;

    const host = document.createElement('div');
    host.id = 'bs-live2d-mascot-host';
    host.style.cssText = `position:fixed;${CFG.side}:${CFG.offsetX}px;bottom:${CFG.offsetY}px;z-index:${CFG.zIndex};pointer-events:none;`;
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: 'open' });
    const aspect = CANVAS_H / CANVAS_W;
    const hPx = Math.round(CFG.width * aspect);

    shadow.innerHTML = `
      <style>
        :host { all: initial; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", system-ui, sans-serif; }
        .wrap {
          position: relative; width: ${CFG.width}px; height: ${hPx}px;
          pointer-events: none; transition: transform 0.28s cubic-bezier(0.22,1,0.36,1), opacity 0.24s ease;
        }
        .wrap.collapsed { transform: translateY(24px) scale(0.7); opacity: 0; pointer-events: none; }
        canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; }
        .hitbox {
          position: absolute; left: 16%; top: 7%; width: 68%; height: 86%;
          pointer-events: auto; cursor: grab; border-radius: 38% 38% 12% 12%;
        }
        .hitbox:active { cursor: grabbing; }
        .bubble {
          position: absolute; bottom: calc(100% - 14px);
          ${CFG.side === 'right' ? 'right: 10px;' : 'left: 10px;'}
          max-width: 240px; min-width: 110px;
          padding: 9px 13px; border-radius: 14px;
          background: rgba(16, 21, 32, 0.88); color: #eef3fa;
          border: 1px solid rgba(255,255,255,0.14);
          box-shadow: 0 10px 28px rgba(0,0,0,0.34);
          backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
          font-size: 12.5px; line-height: 1.5;
          opacity: 0; transform: translateY(6px) scale(0.96);
          transition: opacity 0.2s ease, transform 0.2s ease;
          pointer-events: none;
        }
        .bubble.show { opacity: 1; transform: translateY(0) scale(1); }
        .bubble::after {
          content: ""; position: absolute; top: 100%;
          ${CFG.side === 'right' ? 'right: 34px;' : 'left: 34px;'}
          border: 6px solid transparent; border-top-color: rgba(16, 21, 32, 0.88);
        }
        .tools {
          position: absolute; top: 18px; ${CFG.side === 'right' ? 'right: 4px;' : 'left: 4px;'}
          display: flex; flex-direction: column; gap: 6px;
          opacity: 0; transform: translateX(${CFG.side === 'right' ? '6px' : '-6px'});
          transition: opacity 0.18s ease, transform 0.18s ease;
          pointer-events: auto;
        }
        .wrap:hover .tools, .tools:focus-within { opacity: 1; transform: translateX(0); }
        .tbtn {
          width: 28px; height: 28px; border-radius: 999px;
          border: 1px solid rgba(255,255,255,0.16);
          background: rgba(16, 21, 32, 0.78); color: #eef3fa;
          backdrop-filter: blur(10px); cursor: pointer;
          font-size: 12px; display: grid; place-items: center;
          transition: background 0.15s, border-color 0.15s, transform 0.12s;
        }
        .tbtn svg { width: 14px; height: 14px; stroke: currentColor; fill: none; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
        .tbtn:hover { background: rgba(56,189,248,0.28); border-color: #38bdf8; transform: scale(1.08); }
        .badge {
          position: fixed; ${CFG.side}: ${Math.max(14, CFG.offsetX)}px; bottom: ${Math.max(16, CFG.offsetY + 14)}px;
          width: 52px; height: 52px; border-radius: 999px;
          border: 2px solid rgba(56,189,248,0.6);
          background: rgba(16,21,32,0.92); color: #eef3fa;
          box-shadow: 0 10px 26px rgba(0,0,0,0.38);
          display: none; align-items: center; justify-content: center;
          cursor: pointer; pointer-events: auto; overflow: hidden;
          font-size: 12px; font-weight: 600;
          transition: transform 0.18s ease;
        }
        .badge:hover { transform: scale(1.08); }
        .badge.show { display: flex; }
        .badge img { width: 145%; height: 145%; object-fit: cover; object-position: center 8%; transform: translateY(10%); }
      </style>
      <div class="wrap" id="wrap">
        <div class="bubble" id="bubble"></div>
        <canvas id="gl"></canvas>
        <canvas id="fx"></canvas>
        <div class="hitbox" id="hitbox" title="${CHAR_NAME}"></div>
        <div class="tools">
          <button class="tbtn" id="btn-expr" title="Switch Expression" aria-label="Switch Expression"><svg viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg></button>
          <button class="tbtn" id="btn-chat" title="Chat" aria-label="Chat"><svg viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg></button>
          <button class="tbtn" id="btn-hide" title="Collapse Mascot" aria-label="Collapse Mascot"><svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/></svg></button>
        </div>
      </div>
      <button class="badge" id="badge" title="Expand ${CHAR_NAME}" aria-label="Expand ${CHAR_NAME}"></button>
    `;

    const wrapEl   = shadow.getElementById('wrap');
    const bubbleEl = shadow.getElementById('bubble');
    const glCanvas = shadow.getElementById('gl');
    const fxCanvas = shadow.getElementById('fx');
    const hitbox   = shadow.getElementById('hitbox');
    const badge    = shadow.getElementById('badge');
    const fxCtx    = fxCanvas.getContext('2d');

    // Populate collapsed badge with a crisp live portrait snapshot after first WebGL frame
    badge.textContent = CHAR_NAME.slice(0, 2);
    let badgeCaptured = false;
    function captureBadgeAvatar() {
      if (badgeCaptured || !engine.ready) return;
      try {
        engine.render(state.params, physics);
        const url = glCanvas.toDataURL('image/png');
        const im = document.createElement('img');
        im.src = url;
        badge.textContent = '';
        badge.appendChild(im);
        badgeCaptured = true;
      } catch {}
    }

    const engine = new MascotEngine(glCanvas, RIG);
    const physics = new PhysicsRack();

    const state = {
      params: { ...DEFAULT_PARAMS },
      targetExpr: { ...EXPRESSIONS[0].params },
      exprIdx: 0,
      lineIdx: 0,
      pointerNorm: [0, 0],
      petting: 0,
      pokeBoost: 0,
      talkUntil: 0,
      blinkTimer: 2.5,
      blinkPhase: 0,
      collapsed: false,
      destroyed: false,
      hearts: [],
      sparks: [],
    };

    let bubbleTimer = null;
    function say(text, ms = 4200) {
      if (!text) return;
      bubbleEl.textContent = text;
      bubbleEl.classList.add('show');
      state.talkUntil = performance.now() + Math.min(2400, Math.max(900, text.length * 85));
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubbleEl.classList.remove('show'), ms);
    }

    function setExpression(id) {
      const idx = EXPRESSIONS.findIndex((e) => e.id === id);
      if (idx < 0) return;
      state.exprIdx = idx;
      state.targetExpr = { ...DEFAULT_PARAMS, ...EXPRESSIONS[idx].params };
    }

    function setCollapsed(flag) {
      state.collapsed = Boolean(flag);
      wrapEl.classList.toggle('collapsed', state.collapsed);
      badge.classList.toggle('show', state.collapsed);
      try { localStorage.setItem(STORAGE_KEY, state.collapsed ? '1' : '0'); } catch {}
    }

    // Check initial collapsed state
    let initCollapsed = false;
    try { initCollapsed = localStorage.getItem(STORAGE_KEY) === '1'; } catch {}
    if (!initCollapsed && CFG.mobile === 'collapse' && window.innerWidth < 768) initCollapsed = true;
    setCollapsed(initCollapsed);

    // Full-page cursor tracking so mascot watches wherever the visitor reads!
    const onGlobalMove = (e) => {
      if (state.collapsed) return;
      const rect = glCanvas.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.32;
      const nx = clamp((e.clientX - cx) / Math.max(240, window.innerWidth * 0.45), -1, 1);
      const ny = clamp((e.clientY - cy) / Math.max(200, window.innerHeight * 0.45), -1, 1);
      state.pointerNorm = [nx, ny];
    };
    window.addEventListener('pointermove', onGlobalMove, { passive: true });

    // Head-pat & cheek-poke inside hitbox
    hitbox.addEventListener('pointermove', (e) => {
      const rect = hitbox.getBoundingClientRect();
      const ry = (e.clientY - rect.top) / rect.height;
      if (ry < 0.28 && Math.abs(e.movementX) > 1.5) {
        const wasLow = state.petting < 0.35;
        state.petting = clamp(state.petting + 0.09, 0, 1);
        physics.chains.ahoge.step(0.012, clamp(e.movementX * 0.07, -1.4, 1.4));
        if (Math.random() < 0.16) {
          state.hearts.push({ x: (e.clientX - rect.left) + rect.width * 0.16, y: (e.clientY - rect.top) + rect.height * 0.06, vy: -36, life: 1 });
        }
        if (wasLow && state.petting >= 0.35) say('Hehe, that feels nice!', 2600);
      }
    });

    hitbox.addEventListener('click', (e) => {
      const rect = hitbox.getBoundingClientRect();
      const ry = (e.clientY - rect.top) / rect.height;
      if (ry >= 0.18 && ry <= 0.42) {
        state.pokeBoost = 1.0;
        physics.chains.eyeJellyX.step(0.016, 1.3);
        say('Hey, why poke my cheek!', 2600);
      } else {
        const lines = getChatLines();
        say(lines[state.lineIdx++ % lines.length]);
      }
    });

    const btnExpr = shadow.getElementById('btn-expr');
    const btnChat = shadow.getElementById('btn-chat');
    const btnHide = shadow.getElementById('btn-hide');

    btnExpr.onclick = () => {
      state.exprIdx = (state.exprIdx + 1) % EXPRESSIONS.length;
      state.targetExpr = { ...DEFAULT_PARAMS, ...EXPRESSIONS[state.exprIdx].params };
    };
    btnChat.onclick = () => {
      const lines = getChatLines();
      say(lines[state.lineIdx++ % lines.length]);
    };
    btnHide.onclick = () => setCollapsed(true);
    badge.onclick = () => {
      setCollapsed(false);
      say('I am back!', 2400);
    };

    let lastT = performance.now();
    let rafId = 0;

    function tick(now) {
      if (state.destroyed) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden || state.collapsed) { lastT = now; return; }

      const dt = clamp((now - lastT) / 1000, 0.001, 0.05);
      lastT = now;
      const t = now * 0.001;
      const p = state.params;
      const ex = state.targetExpr;

      p.breath = 0.5 + 0.5 * Math.sin(t * 1.85);
      state.petting = Math.max(0, state.petting - dt * 0.32);
      state.pokeBoost = Math.max(0, state.pokeBoost - dt * 1.8);

      // Auto-blink
      let blinkMult = 1;
      state.blinkTimer -= dt;
      if (state.blinkTimer <= 0 && state.blinkPhase === 0) {
        state.blinkPhase = 0.001;
        state.blinkTimer = 2.4 + Math.random() * 2.8;
      }
      if (state.blinkPhase > 0) {
        state.blinkPhase += dt * 7.2;
        if (state.blinkPhase >= 1) state.blinkPhase = 0;
        else blinkMult = Math.abs(Math.cos(state.blinkPhase * Math.PI));
      }

      const [px, py] = state.pointerNorm;
      const s = 1 - Math.exp(-dt * 8.5);
      p.headYaw   = lerp(p.headYaw, px * 20 + Math.sin(t * 0.85) * 2.2, s);
      p.headPitch = lerp(p.headPitch, -py * 12 + Math.sin(t * 1.2) * 1.2, s);
      p.headRoll  = lerp(p.headRoll, px * -6 + Math.sin(t * 0.65) * 2.4 + state.petting * 7, s);
      p.bodyYaw   = lerp(p.bodyYaw, px * 5.5, s);
      p.bodyRoll  = lerp(p.bodyRoll, px * 3.8 + Math.sin(t * 0.6) * 1.6, s);
      p.gazeX     = lerp(p.gazeX, clamp(px * 0.9, -1, 1), s * 1.3);
      p.gazeY     = lerp(p.gazeY, clamp(py * 0.7, -1, 1), s * 1.3);

      const petSq = state.petting > 0.35 ? smoothstep(0.35, 0.85, state.petting) : 0;
      p.eyeOpenL  = lerp(p.eyeOpenL, (ex.eyeOpenL ?? 1) * (1 - petSq * 0.85) * blinkMult, 1 - Math.exp(-dt * 20));
      p.eyeOpenR  = lerp(p.eyeOpenR, (ex.eyeOpenR ?? 1) * (1 - petSq * 0.85) * blinkMult, 1 - Math.exp(-dt * 20));
      p.eyeSmileL = lerp(p.eyeSmileL, Math.max(ex.eyeSmileL ?? 0, petSq * 0.9), s);
      p.eyeSmileR = lerp(p.eyeSmileR, Math.max(ex.eyeSmileR ?? 0, petSq * 0.9), s);
      p.browY     = lerp(p.browY, ex.browY ?? 0, s);
      p.browTilt  = lerp(p.browTilt, ex.browTilt ?? 0, s);
      p.cheekPuff = lerp(p.cheekPuff, Math.max(ex.cheekPuff ?? 0, state.pokeBoost * 0.9), s * 1.4);
      p.blush     = lerp(p.blush, clamp((ex.blush ?? 0.14) + state.petting * 0.65 + state.pokeBoost * 0.3, 0, 1), s);
      p.eyeFx     = lerp(p.eyeFx, ex.eyeFx ?? 0, s);
      p.sparkFx   = lerp(p.sparkFx, ex.sparkFx ?? 0, s);

      // Speech bubble simulated AIUEO talking animation
      if (now < state.talkUntil) {
        const syll = 0.5 + 0.5 * Math.sin(t * 16.5) * Math.cos(t * 6.3);
        p.mouthOpen  = lerp(p.mouthOpen, 0.16 + syll * 0.62, 0.35);
        p.mouthForm  = lerp(p.mouthForm, 0.35 + 0.35 * Math.sin(t * 7.2), 0.25);
        p.mouthRound = lerp(p.mouthRound, Math.max(0, Math.sin(t * 5.1) - 0.55) * 1.6, 0.25);
      } else {
        p.mouthOpen  = lerp(p.mouthOpen, ex.mouthOpen ?? 0, s);
        p.mouthForm  = lerp(p.mouthForm, ex.mouthForm ?? 0.35, s);
        p.mouthRound = lerp(p.mouthRound, ex.mouthRound ?? 0, s);
        p.mouthX     = lerp(p.mouthX, ex.mouthX ?? 0, s);
      }

      physics.update(dt, p);
      engine.render(p, physics);

      // Lightweight hearts & sparks 2D overlay
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = fxCanvas.clientWidth || 1, ch = fxCanvas.clientHeight || 1;
      if (fxCanvas.width !== Math.round(cw * dpr) || fxCanvas.height !== Math.round(ch * dpr)) {
        fxCanvas.width = Math.round(cw * dpr); fxCanvas.height = Math.round(ch * dpr);
      }
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxCtx.clearRect(0, 0, cw, ch);

      if (p.sparkFx > 0.15 && Math.random() < 0.28) {
        state.sparks.push({ x: cw * (0.3 + Math.random() * 0.45), y: ch * (0.1 + Math.random() * 0.22), vx: (Math.random() - 0.5) * 38, vy: -18 - Math.random() * 25, life: 0.65, c: Math.random() < 0.6 ? '#38bdf8' : '#fbbf24' });
      }
      for (let i = state.sparks.length - 1; i >= 0; i--) {
        const sp = state.sparks[i]; sp.life -= dt;
        if (sp.life <= 0) { state.sparks.splice(i, 1); continue; }
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        fxCtx.save(); fxCtx.globalAlpha = clamp(sp.life * 1.5, 0, 1); fxCtx.fillStyle = sp.c;
        const r = 3.5 * sp.life + 1;
        fxCtx.beginPath(); fxCtx.arc(sp.x, sp.y, r, 0, Math.PI * 2); fxCtx.fill(); fxCtx.restore();
      }
      for (let i = state.hearts.length - 1; i >= 0; i--) {
        const ht = state.hearts[i]; ht.life -= dt * 0.9;
        if (ht.life <= 0) { state.hearts.splice(i, 1); continue; }
        ht.y += ht.vy * dt;
        fxCtx.save();
        fxCtx.globalAlpha = clamp(ht.life, 0, 1);
        fxCtx.fillStyle = '#fb7185';
        fxCtx.translate(ht.x, ht.y);
        fxCtx.scale(0.55, 0.55);
        fxCtx.beginPath();
        fxCtx.moveTo(0, 4);
        fxCtx.bezierCurveTo(0, 0, -8, -4, -8, -9);
        fxCtx.bezierCurveTo(-8, -14, -2, -15, 0, -10);
        fxCtx.bezierCurveTo(2, -15, 8, -14, 8, -9);
        fxCtx.bezierCurveTo(8, -4, 0, 0, 0, 4);
        fxCtx.fill();
        fxCtx.restore();
      }
    }

    // Public global API for host website integration
    window.Live2DMascot = {
      say,
      setExpression,
      collapse: () => setCollapsed(true),
      expand: () => setCollapsed(false),
      destroy: () => {
        state.destroyed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('pointermove', onGlobalMove);
        host.remove();
      },
      getMetrics: () => ({ ready: engine.ready, layers: engine.layers.length, collapsed: state.collapsed }),
    };

    engine.init(TEXTURES_B64).then(() => {
      captureBadgeAvatar();
      rafId = requestAnimationFrame(tick);
      if (!state.collapsed) {
        setTimeout(() => say(CFG.greet || getChatLines()[0], 4800), 600);
      }
    }).catch((err) => console.error('[Live2DMascot]', err));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountWidget);
  else mountWidget();
})();
