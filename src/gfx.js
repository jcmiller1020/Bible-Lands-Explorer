// Surface detail, sky, lighting and post-processing for the street-level scenes.
import * as THREE from 'three';

const HAS_DOM = typeof document !== 'undefined';
export const HIGH = HAS_DOM && !/lowgfx/.test(location.search) && !matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) > 640;

// ---------- procedural detail textures (R: albedo, G: height, B: low-frequency tone) ----------
function prng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function valueNoise(N, cells, r) {
  const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r();
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = x / N * cells, fy = y / N * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = g[(y0 % cells) * cells + x0 % cells], b = g[(y0 % cells) * cells + (x0 + 1) % cells], c = g[((y0 + 1) % cells) * cells + x0 % cells], d = g[((y0 + 1) % cells) * cells + (x0 + 1) % cells];
    out[y * N + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  return out;
}
function fractal(N, r, oct = [4, 8, 16, 32, 64], amp = [0.4, 0.25, 0.16, 0.11, 0.08]) {
  const out = new Float32Array(N * N);
  oct.forEach((c, k) => { const n = valueNoise(N, c, r); for (let i = 0; i < out.length; i++) out[i] += n[i] * amp[k]; });
  let s = 0; for (const a of amp) s += a; for (let i = 0; i < out.length; i++) out[i] /= s;
  return out;
}
// Worley cells: returns nearest id, F1, F2
function worley(N, cells, r) {
  const pts = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + 0.15 + r() * 0.7) / cells, (j + 0.15 + r() * 0.7) / cells]);
  const id = new Int32Array(N * N), f1 = new Float32Array(N * N), f2 = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, ci = Math.floor(u * cells), cj = Math.floor(v * cells);
    let b1 = 9, b2 = 9, bi = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (ci + di + cells) % cells, jj = (cj + dj + cells) % cells, p = pts[jj * cells + ii];
      const px = p[0] + Math.floor((ci + di) / cells) * 1 + ((ci + di) < 0 ? 0 : 0), py = p[1];
      let dx = u - (p[0] + (ci + di - ii) / cells), dy = v - (p[1] + (cj + dj - jj) / cells);
      const d = Math.hypot(dx, dy) * cells;
      if (d < b1) { b2 = b1; b1 = d; bi = jj * cells + ii; } else if (d < b2) b2 = d;
    }
    id[y * N + x] = bi; f1[y * N + x] = b1; f2[y * N + x] = b2;
  }
  return { id, f1, f2 };
}
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const GEN = {
  // Herodian ashlars: long blocks in regular courses, drafted margins and a slightly raised boss
  ashlar(N, r) {
    const A = new Float32Array(N * N), H = new Float32Array(N * N);
    const fine = fractal(N, r, [16, 32, 64, 128], [0.3, 0.3, 0.25, 0.15]);
    const rows = 8, rh = N / rows, m = 5;
    for (let row = 0; row < rows; row++) {
      let x = Math.floor(r() * 80);
      const y0 = Math.round(row * rh), y1 = Math.round((row + 1) * rh);
      const starts = []; let xx = 0; while (xx < N) { const L = Math.round(N * (0.18 + r() * 0.3)); starts.push([xx, Math.min(N, xx + L), 0.86 + r() * 0.22]); xx += L; }
      for (const [a, b, tone] of starts) for (let yy = y0; yy < y1; yy++) for (let px = a; px < b; px++) {
        const X = (px + x) % N, i = yy * N + X;
        const e = Math.min(px - a, b - 1 - px, yy - y0, y1 - 1 - yy);
        const joint = e < 1.2; const margin = e < m;
        const n = fine[i];
        let h = joint ? 0 : margin ? 0.45 + n * 0.08 : 0.62 + n * 0.35;
        let al = joint ? 0.55 : margin ? tone * 1.04 + n * 0.05 : tone + (n - 0.5) * 0.22;
        A[i] = al; H[i] = h;
      }
    }
    return [A, H];
  },
  // rough fieldstones in mortar
  rubble(N, r) {
    const w = worley(N, 9, r), tones = Array.from({ length: 81 }, () => 0.78 + r() * 0.34), fine = fractal(N, r, [16, 32, 64], [0.4, 0.35, 0.25]);
    const A = new Float32Array(N * N), H = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) { const e = w.f2[i] - w.f1[i]; const st = ss(0.04, 0.22, e); H[i] = st * (0.55 + (1 - w.f1[i]) * 0.3) + fine[i] * 0.15; A[i] = lerp(0.72, tones[w.id[i]] + (fine[i] - 0.5) * 0.2, st); }
    return [A, H];
  },
  // mud bricks with mortar
  brick(N, r) {
    const A = new Float32Array(N * N), H = new Float32Array(N * N), fine = fractal(N, r, [16, 32, 64], [0.4, 0.35, 0.25]);
    const rows = 16, rh = N / rows, bw = N / 6;
    const tone = Array.from({ length: 200 }, () => 0.85 + r() * 0.25);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const row = Math.floor(y / rh), off = (row % 2) * bw / 2, X = (x + off) % N, col = Math.floor(X / bw);
      const e = Math.min(X % bw, bw - X % bw, y % rh, rh - y % rh), i = y * N + x;
      const m = ss(0.8, 2.2, e); H[i] = m * (0.6 + fine[i] * 0.25); A[i] = lerp(0.95, tone[(row * 7 + col) % 200] + (fine[i] - 0.5) * 0.18, m);
    }
    return [A, H];
  },
  plaster(N, r) {
    const big = fractal(N, r, [4, 8, 16], [0.5, 0.3, 0.2]), fine = fractal(N, r, [32, 64, 128], [0.4, 0.35, 0.25]);
    const A = new Float32Array(N * N), H = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) { A[i] = 0.9 + (big[i] - 0.5) * 0.25 + (fine[i] - 0.5) * 0.08; H[i] = big[i] * 0.4 + fine[i] * 0.6; }
    return [A, H];
  },
  marble(N, r) {
    const n = fractal(N, r, [4, 8, 16, 32], [0.45, 0.3, 0.15, 0.1]), fine = fractal(N, r, [64, 128], [0.5, 0.5]);
    const A = new Float32Array(N * N), H = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; const v = Math.abs(Math.sin((x / N * 6 + n[i] * 5) * Math.PI)); A[i] = 0.93 + ss(0.0, 0.08, v) * 0.07 - (1 - ss(0, 0.05, v)) * 0.08; H[i] = 0.5 + fine[i] * 0.1; }
    return [A, H];
  },
  wood(N, r) {
    const n = fractal(N, r, [4, 8, 16], [0.5, 0.3, 0.2]), fine = fractal(N, r, [32, 64, 128], [0.3, 0.3, 0.4]);
    const A = new Float32Array(N * N), H = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; const g = Math.sin((y / N * 40 + n[i] * 8) * Math.PI); A[i] = 0.82 + g * 0.1 + (fine[i] - 0.5) * 0.15; H[i] = 0.5 + g * 0.2 + fine[i] * 0.2; }
    return [A, H];
  },
  // rows of curved clay tiles
  tile(N, r) {
    const A = new Float32Array(N * N), H = new Float32Array(N * N), fine = fractal(N, r, [16, 32, 64], [0.4, 0.35, 0.25]);
    const cols = 10, rows = 8, tone = Array.from({ length: 80 }, () => 0.82 + r() * 0.3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, c = x / N * cols, rw = y / N * rows, fc = c - Math.floor(c), fr = rw - Math.floor(rw);
      const arch = Math.sin(fc * Math.PI); const lip = ss(0.82, 1, fr);
      H[i] = arch * 0.7 + fr * 0.2 - lip * 0.3 + fine[i] * 0.08; A[i] = tone[(Math.floor(rw) * cols + Math.floor(c)) % 80] * (0.7 + arch * 0.35) * (1 - lip * 0.25) + (fine[i] - 0.5) * 0.1;
    }
    return [A, H];
  },
  // dirt, gravel and pebbles
  ground(N, r) {
    const big = fractal(N, r, [4, 8, 16], [0.5, 0.3, 0.2]), fine = fractal(N, r, [32, 64, 128], [0.35, 0.35, 0.3]), w = worley(N, 24, r);
    const A = new Float32Array(N * N), H = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) { const peb = ss(0.55, 0.2, w.f1[i]) * (w.id[i] % 3 === 0 ? 1 : 0); A[i] = 0.86 + (big[i] - 0.5) * 0.3 + (fine[i] - 0.5) * 0.2 + peb * 0.12; H[i] = fine[i] * 0.5 + peb * 0.5; }
    return [A, H];
  },
  // large flagstone pavement
  paving(N, r) {
    const w = worley(N, 6, r), fine = fractal(N, r, [16, 32, 64, 128], [0.3, 0.3, 0.25, 0.15]), tones = Array.from({ length: 36 }, () => 0.84 + r() * 0.26);
    const A = new Float32Array(N * N), H = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) { const e = w.f2[i] - w.f1[i], st = ss(0.02, 0.08, e); H[i] = st * (0.6 + fine[i] * 0.2); A[i] = lerp(0.6, tones[w.id[i]] + (fine[i] - 0.5) * 0.15, st); }
    return [A, H];
  },
  cloth(N, r) {
    const A = new Float32Array(N * N), H = new Float32Array(N * N), big = fractal(N, r, [4, 8], [0.6, 0.4]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; const wv = (Math.sin(x / N * Math.PI * 128) * Math.sin(y / N * Math.PI * 128)); H[i] = 0.5 + wv * 0.25; A[i] = 0.92 + wv * 0.05 + (big[i] - 0.5) * 0.12; }
    return [A, H];
  },
  leaf(N, r) {
    const w = worley(N, 20, r), tones = Array.from({ length: 400 }, () => 0.7 + r() * 0.5);
    const A = new Float32Array(N * N), H = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) { const e = ss(0.0, 0.3, w.f2[i] - w.f1[i]); A[i] = tones[w.id[i]] * (0.75 + e * 0.3); H[i] = e * 0.8; }
    return [A, H];
  },
};
function lerp(a, b, t) { return a + (b - a) * t; }

// per-kind settings: texture, world scale (meters per tile), albedo strength, bump, roughness, metalness
export const KIND = {
  ashlar: { tex: 'ashlar', size: 9, str: 1, bump: 1.6, rough: 0.93 },
  rubble: { tex: 'rubble', size: 3.2, str: 1, bump: 2.2, rough: 0.96 },
  brick: { tex: 'brick', size: 3, str: 1, bump: 1.6, rough: 0.95 },
  plaster: { tex: 'plaster', size: 5, str: 0.8, bump: 0.6, rough: 0.9 },
  marble: { tex: 'marble', size: 6, str: 0.8, bump: 0.2, rough: 0.35 },
  wood: { tex: 'wood', size: 1.8, str: 1, bump: 0.8, rough: 0.8 },
  tile: { tex: 'tile', size: 3, str: 1, bump: 1.8, rough: 0.7 },
  ground: { tex: 'ground', size: 7, str: 1, bump: 1.1, rough: 0.97 },
  paving: { tex: 'paving', size: 4.2, str: 1, bump: 1.3, rough: 0.93 },
  cloth: { tex: 'cloth', size: 0.6, str: 0.6, bump: 0.4, rough: 0.95 },
  leaf: { tex: 'leaf', size: 2.2, str: 1, bump: 1.2, rough: 0.8 },
  metal: { tex: 'plaster', size: 3, str: 0.25, bump: 0.15, rough: 0.28, metal: 1 },
  plain: { rough: 0.85 },
};
const texCache = {};
export function detailTex(name) {
  if (!HAS_DOM) return null;
  if (texCache[name]) return texCache[name];
  const N = name === 'cloth' ? 256 : 512, r = prng(name.length * 977 + name.charCodeAt(0) * 31);
  const [A, H] = GEN[name](N, r); const low = fractal(N, r, [2, 4, 8], [0.5, 0.3, 0.2]);
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { data[i * 4] = clamp01(A[i] / 1.4) * 255; data[i * 4 + 1] = clamp01(H[i]) * 255; data[i * 4 + 2] = low[i] * 255; data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  texCache[name] = t; return t;
}

// ---------- materials with world-space (triplanar) detail ----------
export function makeMaterial(color, kind = 'plaster', opt = {}) {
  const k = KIND[kind] || KIND.plaster;
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: opt.rough ?? k.rough, metalness: opt.metal ?? (k.metal || 0), ...(opt.emissive ? { emissive: new THREE.Color(opt.emissive) } : {}), flatShading: !!opt.flat, vertexColors: !!opt.vertexColors, side: opt.side ?? THREE.FrontSide, transparent: !!opt.transparent, opacity: opt.opacity ?? 1, envMapIntensity: opt.env ?? 0.45 });
  const tex = k.tex && detailTex(k.tex);
  if (!tex) return m;
  const U = { dMap: { value: tex }, dScale: { value: 1 / (opt.size || k.size) }, dStr: { value: k.str }, dBump: { value: (opt.bump ?? k.bump) * (HIGH ? 1 : 0.8) } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 wpp = vec4(transformed, 1.0); vec3 wnn = objectNormal;
      #ifdef USE_INSTANCING
        wpp = instanceMatrix * wpp; wnn = mat3(instanceMatrix) * wnn;
      #endif
      vWP = ${opt.local ? 'wpp.xyz' : '(modelMatrix * wpp).xyz'}; vWN = normalize(mat3(modelMatrix) * wnn);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec3 vWN; uniform sampler2D dMap; uniform float dScale; uniform float dStr; uniform float dBump;
      vec4 triS(vec3 p, vec3 n, float s) { vec3 w = pow(abs(n), vec3(6.0)); w /= (w.x + w.y + w.z + 1e-5);
        return texture2D(dMap, p.zy * s) * w.x + texture2D(dMap, p.xz * s) * w.y + texture2D(dMap, p.xy * s) * w.z; }
      vec3 dPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection) {
        vec3 vSigmaX = normalize(dFdx(surf_pos.xyz)); vec3 vSigmaY = normalize(dFdy(surf_pos.xyz)); vec3 vN = surf_norm;
        vec3 R1 = cross(vSigmaY, vN); vec3 R2 = cross(vN, vSigmaX); float fDet = dot(vSigmaX, R1) * faceDirection;
        vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2); return normalize(abs(fDet) * surf_norm - vGrad); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 dN = normalize(vWN); vec4 dT = triS(vWP, dN, dScale); float dLow = triS(vWP, dN, dScale * 0.09).b;
        diffuseColor.rgb *= mix(1.0, dT.r * 1.4, dStr) * (0.86 + dLow * 0.28);
        diffuseColor.rgb *= mix(0.82, 1.0, smoothstep(-0.6, 0.3, dN.y) );`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (0.55 - dT.g) * 0.25, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float hh = dT.g; vec2 dHdxy = vec2(dFdx(hh), dFdy(hh)) * dBump; normal = dPerturb(-vViewPosition, normal, dHdxy, faceDirection); }`);
  };
  m.customProgramCacheKey = () => 'det' + kind + (opt.vertexColors ? 'v' : '') + (opt.flat ? 'f' : '') + (opt.local ? 'l' : '');
  return m;
}

// guess a surface kind from a color when a scene didn't name one
export function guessKind(hex) {
  const c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl);
  if (hsl.l < 0.16) return 'plain';
  if (hsl.h > 0.17 && hsl.h < 0.45 && hsl.s > 0.18) return 'leaf';
  if (hsl.h > 0.5 && hsl.h < 0.7 && hsl.s > 0.2) return 'cloth';
  if (hsl.l > 0.8) return 'plaster';
  if (hsl.h < 0.11 && hsl.s > 0.3 && hsl.l < 0.55) return 'cloth';
  if (hsl.l < 0.4) return 'wood';
  return 'rubble';
}

// ---------- sky dome with sun glow, haze and drifting clouds ----------
export function makeSky(top, bottom, sunDir, night) {
  const g = new THREE.SphereGeometry(4000, 48, 24);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(bottom) }, sun: { value: sunDir.clone().normalize() }, time: { value: 0 }, night: { value: Number(night) || 0 } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 a; uniform vec3 b; uniform vec3 sun; uniform float time; uniform float night; varying vec3 v;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fb(vec2 p){ float s=0., w=.5; for(int k=0;k<5;k++){ s+=n(p)*w; p*=2.03; w*=.5; } return s; }
      void main(){ vec3 d = normalize(v); float t = smoothstep(-0.02, 0.55, d.y);
        vec3 col = mix(b, a, pow(t, 0.8));
        float sd = max(dot(d, sun), 0.);
        col += mix(vec3(1.0,0.86,0.62), vec3(0.42,0.5,0.66), night) * (pow(sd, 8.) * 0.22 + pow(sd, 2.) * 0.06) * (1. - t * 0.6);
        if (night > 0.5) { // stars, and a full moon with faint grey seas
          vec3 q = d * 210.; vec3 c0 = floor(q); float s1 = h(c0.xy + c0.z * 17.3), s2 = h(c0.yz + c0.x * 9.1);
          float star = smoothstep(0.34, 0.0, length(fract(q) - 0.5)) * step(0.985, s1) * (0.35 + s2) * (0.8 + 0.2 * sin(time * 2. + s2 * 40.));
          col += vec3(0.85,0.9,1.0) * star * smoothstep(0.02, 0.3, d.y);
          col += vec3(0.5,0.58,0.75) * pow(sd, 260.) * 0.5;
          float disc = smoothstep(0.99962, 0.99972, sd); col = mix(col, vec3(1.0,0.98,0.92) * (1.25 - 0.45 * smoothstep(0.35, 0.7, fb(d.xy * 90.))), disc);
        } else col += vec3(1.0,0.97,0.9) * smoothstep(0.9993, 0.9998, sd) * 1.5;
        if (d.y > 0.0) { vec2 uv = d.xz / (d.y + 0.12) * 0.9 + vec2(time * 0.004, time * 0.0015);
          float c = fb(uv * 1.3); c = smoothstep(0.55, 0.85, c) * smoothstep(0.0, 0.25, d.y);
          vec3 cc = mix(vec3(0.86,0.85,0.84), vec3(1.0,0.97,0.92), smoothstep(0.5, 0.9, fb(uv*1.3+sun.xz*0.2)));
          cc = mix(cc, vec3(0.2,0.25,0.36) * (0.8 + 1.2 * pow(sd, 12.)), night); col = mix(col, cc * (0.9 + 0.2 * sd), c * mix(0.75, 0.45, night)); }
        col = mix(col, b, (1. - smoothstep(-0.02, 0.08, d.y)) * 0.6);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(g, m); s.renderOrder = -1; s.frustumCulled = false;
  return s;
}

// image-based light from the sky, so stone picks up blue from above and warm bounce from below
export function envFromSky(renderer, sky, groundColor) {
  // an equirectangular picture of this scene's sky and ground, turned into image-based light
  const u = sky.material.uniforms, top = u.a.value, bot = u.b.value, sun = u.sun.value, gnd = new THREE.Color(groundColor);
  const dim = u.night && u.night.value ? 0.06 + 0.5 * (u.night.value < 0.5) : 1, Wd = 128, Ht = 64, data = new Float32Array(Wd * Ht * 4), d = new THREE.Vector3(), c = new THREE.Color();
  for (let j = 0; j < Ht; j++) for (let i = 0; i < Wd; i++) {
    const phi = (i + 0.5) / Wd * Math.PI * 2, th = (j + 0.5) / Ht * Math.PI; d.set(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th));
    if (d.y >= 0) { const t = Math.min(1, d.y / 0.55); c.copy(bot).lerp(top, Math.pow(t, 0.8)); const sd = Math.max(0, d.dot(sun)); c.r += (Math.pow(sd, 8) * 0.5 + Math.pow(sd, 400) * 30) * dim; c.g += (Math.pow(sd, 8) * 0.42 + Math.pow(sd, 400) * 28) * dim; c.b += (Math.pow(sd, 8) * 0.3 + Math.pow(sd, 400) * 24) * dim; }
    else { c.copy(gnd).multiplyScalar(0.55 + 0.45 * Math.max(0, sun.y)); c.lerp(bot, Math.max(0, 1 + d.y * 6) * 0.5); }
    const k = (j * Wd + i) * 4; data[k] = c.r; data[k + 1] = c.g; data[k + 2] = c.b; data[k + 3] = 1;
  }
  const tex = new THREE.DataTexture(data, Wd, Ht, THREE.RGBAFormat, THREE.FloatType); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromEquirectangular(tex); pm.dispose(); tex.dispose();
  return rt.texture;
}

// ---------- post-processing ----------
let POST = null;
export async function makePost(renderer, scene, camera) {
  if (!HIGH) return null;
  const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }, { ShaderPass }] = await Promise.all([
    import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'), import('three/addons/postprocessing/GTAOPass.js'),
    import('three/addons/postprocessing/OutputPass.js'), import('three/addons/postprocessing/ShaderPass.js')]);
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(size.x, size.y) });
  const comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, size.x, size.y);
  ao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.2, samples: 12 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  ao.blendIntensity = 0.85;
  // Corner shading works from the depth of the picture just drawn, at half size. Left alone it would draw the whole town a second time.
  ao.setGBuffer(rt.depthTexture, undefined);
  const full = ao.render.bind(ao), sized = ao.setSize.bind(ao);
  ao.render = (r, out, pic, ...a) => { ao.gtaoMaterial.uniforms.tDepth.value = ao.pdMaterial.uniforms.tDepth.value = pic.depthTexture; full(r, out, pic, ...a); };
  ao.setSize = (w, h) => sized(Math.ceil(w / 2), Math.ceil(h / 2));
  comp.addPass(ao);
  comp.addPass(new OutputPass());
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb; float l = dot(col, vec3(0.299,0.587,0.114));
      col = mix(vec3(l), col, 1.06); col = col * vec3(1.02, 1.0, 0.96);
      vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.45;
      gl_FragColor = vec4(col, c.a); }` });
  comp.addPass(grade);
  return { comp, ao, setSize(w, h) { comp.setSize(w, h); }, setQuality(ratio, on) { ao.enabled = on; comp.setPixelRatio(ratio); }, dispose() { comp.dispose(); rt.dispose(); ao.dispose && ao.dispose(); } };
}
