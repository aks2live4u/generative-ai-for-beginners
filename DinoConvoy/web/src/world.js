// Endless scenery for both stages. We look backwards out of the truck, so
// props appear beside us and slide away into the fog.
import { THREE, Build, tube, rnd, pick, bendify, bend, MATGLOW, grp, lerp } from './core.js';

const FAR = 125, NEAR = 7;

function leafBlob(b, r, p, c1, c2) {
  const g = new THREE.IcosahedronGeometry(r, 1), a = g.attributes.position, seen = {};
  for (let i = 0; i < a.count; i++) {
    const k = [a.getX(i), a.getY(i), a.getZ(i)].map(v => v.toFixed(2)).join(), s = seen[k] ??= rnd(.72, 1.18);
    a.setXYZ(i, a.getX(i) * s, a.getY(i) * s * .72, a.getZ(i) * s);
  }
  b.add(g, (x, y) => y > p[1] + r * .12 ? c1 : c2, { p, jitter: .22 });
}
const frond = (b, n, len, y, c1, c2, droop = .5, w = .3) => {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rnd(.4), L = len * rnd(.8, 1.15), g = new THREE.BufferGeometry(), v = [];
    const P = (t, s) => { const r = L * t, h = y + Math.sin(t * 2.2) * L * .42 - t * t * L * droop, k = s * w * L * Math.sin(Math.min(1, t * 1.25 + .12) * Math.PI) * .5; return [Math.cos(a) * r - Math.sin(a) * k, h - Math.abs(s) * .06 * L, Math.sin(a) * r + Math.cos(a) * k]; };
    for (let q = 0; q < 4; q++) for (const s of [-1, 1]) { const t0 = q / 4, t1 = (q + 1) / 4; v.push(...P(t0, 0), ...P(t1, 0), ...P(t1, s), ...P(t0, 0), ...P(t1, s), ...P(t0, s)); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    b.add(g, i % 2 ? c1 : c2, { jitter: .18 });
  }
};
const JUNGLE = {
  tree() {
    const b = new Build(), h = rnd(8, 12), l = rnd(-1, 1);
    tube(b, [[0, -.5, 0, .75, .75], [l * .3, h * .3, 0, .42, .42], [l, h * .7, 0, .32, .32], [l * 1.2, h, 0, .2, .2]], (t, u) => u > .3 ? '#6a5238' : '#3f2f22', { seg: 7, steps: 2 });
    for (let i = 0; i < 6; i++) { const a = i * 1.05; leafBlob(b, rnd(1.7, 2.7), [l + Math.cos(a) * 2.1, h * rnd(.72, 1.08), Math.sin(a) * 2.1], pick(['#5d9a35', '#74ab3c', '#4b8a38']), '#1f4a28'); }
    for (let i = 0; i < 3; i++) b.cyl(.03, .03, rnd(3, 5), 3, '#4d7a30', [l + rnd(-2.5, 2.5), h * .58, rnd(-1.5, 1.5)], [rnd(-.1, .1), 0, rnd(-.1, .1)]);
    return b;
  },
  palm() {
    const b = new Build(), h = rnd(5, 8), l = rnd(-1.2, 1.2);
    tube(b, [[0, -.3, 0, .3, .3], [l * .4, h * .5, 0, .19, .19], [l, h, 0, .14, .14]], (t) => Math.floor(t * 14) % 2 ? '#8a6c47' : '#6b5135', { seg: 6, steps: 5 });
    const c = new Build(); frond(c, 9, 3.2, 0, '#7bb33c', '#4c8d3a', .75, .28);
    for (const g of c.parts) { g.translate(l, h, 0); b.parts.push(g); } return b;
  },
  fern() { const b = new Build(); frond(b, 9, rnd(1.5, 2.4), 0, '#63a53a', '#377a35', .55, .34); return b; },
  bigleaf() { const b = new Build(); frond(b, 6, rnd(2, 3), 0, '#8cbf4a', '#4f9444', .3, .62); if (rnd() < .5) for (let i = 0; i < 3; i++) b.cone(.18, .6, '#e2571e', [rnd(-.5, .5), 1.5, rnd(-.5, .5)]); return b; },
  bush() { const b = new Build(); for (let i = 0; i < 4; i++) leafBlob(b, rnd(.7, 1.3), [rnd(-1, 1), rnd(.3, .9), rnd(-1, 1)], '#5c9438', '#23522b'); return b; },
  rock() { const b = new Build(); for (let i = 0; i < 3; i++) b.ball(rnd(.5, 1.2), (x, y) => y > .6 ? '#6f8a4c' : '#6d6a62', [rnd(-1, 1), .2, rnd(-1, 1)], { detail: 0, s: [1, .8, 1.1], jitter: .15 }); return b; },
  arch() {
    const b = new Build();
    tube(b, [[-9, 4, 0, .9, .9], [-5, 7.6, 0, .6, .6], [0, 8.8, .4, .5, .5], [5, 8, 0, .5, .5], [10, 5, 0, .8, .8]], (t, u) => u > .35 ? '#5d7a38' : '#4a3626', { seg: 8, steps: 4 });
    for (let i = 0; i < 9; i++) b.cyl(.035, .02, rnd(1, 3.2), 3, '#4d7a30', [rnd(-6, 6), 7.2, rnd(-.4, .4)]);
    for (let i = 0; i < 5; i++) leafBlob(b, rnd(1, 1.8), [-7 + i * 3.5, 8.6, rnd(-.6, .6)], '#6aa53a', '#234f29');
    return b;
  },
};
const STATION = {
  pillar() { const b = new Build(), h = rnd(4, 8); b.box(1.3, h, 1.3, '#7d8088', [0, h / 2, 0]).box(1.7, .5, 1.7, '#5a5d66', [0, .25, 0]); for (let i = 0; i < 4; i++) b.cyl(.04, .04, 1.2, 4, '#8a4a2a', [rnd(-.4, .4), h + .5, rnd(-.4, .4)], [rnd(-.4, .4), 0, rnd(-.4, .4)]); b.box(1.32, .5, 1.32, '#c99a2e', [0, 1.6, 0]); return b; },
  container() { const b = new Build(), c = pick(['#a8412c', '#2f6f7d', '#b98a2c', '#4d6b48']); b.box(2.6, 2.7, 6.5, c, [0, 1.35, 0]); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) b.box(.08, 2.4, .2, c, [s * 1.32, 1.35, -2.9 + i * .53], null, { jitter: .25 }); if (rnd() < .5) b.box(2.6, 2.7, 6.5, '#6b6f75', [.3, 4.1, .2], [0, .12, 0]); return b; },
  train() { const b = new Build(); b.box(2.8, 2.9, 9, '#c9cdd0', [0, 2, 0]).box(2.84, .4, 9.02, '#e2571e', [0, 1.1, 0]).box(2.4, .3, 8.6, '#8b9096', [0, 3.6, 0]); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box(.06, .95, .95, i % 3 ? '#1c2a38' : '#ffd98a', [s * 1.42, 2.5, -3.6 + i * 1.45], null, { jitter: .3 }); return b; },
  barrier() { const b = new Build(); for (let i = 0; i < 3; i++) b.box(.6, .95, 1.9, i % 2 ? '#a9a9a4' : '#d9702a', [rnd(-.1, .1), .45, -2 + i * 2], [0, rnd(-.12, .12), 0]); return b; },
  rubble() { const b = new Build(); for (let i = 0; i < 8; i++) b.box(rnd(.4, 1.4), rnd(.3, .9), rnd(.4, 1.3), pick(['#6d7077', '#575a62', '#84868b']), [rnd(-1.4, 1.4), rnd(.1, .7), rnd(-1.4, 1.4)], [rnd(3), rnd(3), rnd(3)]); return b; },
  weeds() { const b = new Build(); frond(b, 8, rnd(1.2, 2), 0, '#4f8a4c', '#2c5a40', .5, .3); return b; },
  arch() {
    const b = new Build(); for (const s of [-1, 1]) b.box(.5, 8, .5, '#5b6470', [s * 6.2, 4, 0]);
    b.box(13, .35, .35, '#5b6470', [0, 8, 0]).box(13, .25, .25, '#5b6470', [0, 6.9, 0]);
    for (let i = 0; i < 9; i++) b.box(.14, 1.5, .14, '#48505a', [-5.6 + i * 1.4, 7.45, 0], [0, 0, i % 2 ? .75 : -.75]);
    b.box(4.6, 1.2, .15, '#1f5e53', [-1.4, 6.0, .1]).box(3.4, .16, .05, '#e9e6d8', [-1.6, 6.2, .2]).box(2.2, .16, .05, '#e9e6d8', [-2.2, 5.8, .2]); return b;
  },
};
const PLAN = {
  jungle: [['tree', 5, 8, 14, 24], ['tree', 3, 15, 30, 16], ['palm', 4, 6.5, 13, 12], ['fern', 4, 4.6, 8, 22], ['bigleaf', 4, 5, 9, 16], ['bush', 3, 5.6, 10, 16], ['rock', 3, 5, 9, 8]],
  station: [['pillar', 4, 7, 10, 14], ['container', 4, 8, 14, 12], ['train', 2, 10, 15, 7], ['barrier', 2, 5, 6, 12], ['rubble', 4, 5.5, 10, 16], ['weeds', 3, 4.8, 9, 16]],
};

function noiseTex(size, paint) {
  const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const wrapDots = (x, S, n, rmin, rmax, col) => { for (let i = 0; i < n; i++) { const a = rnd(S), b = rnd(S), r = rnd(rmin, rmax), e = rnd(.5, 1.6); x.fillStyle = col(); for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { x.beginPath(); x.ellipse(a + dx, b + dy, r * e, r, 0, 0, 7); x.fill(); } } };

export class World {
  constructor(scene) {
    this.scene = scene; this.sets = {}; this.speed = 17; this.t = 0; this.flash = 0; this.name = null;
    this.hemi = new THREE.HemisphereLight('#fff', '#444', 2); this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.position.set(-5, 9, 7);
    this.lamp = new THREE.PointLight('#ffe2b0', 0, 46, 1.1); this.lamp.position.set(0, 6.5, -1.5);
    scene.add(this.hemi, this.sun, this.lamp); scene.fog = new THREE.Fog('#fff', 20, 110);
    this.tex = noiseTex(512, (x, S) => { x.fillStyle = '#d2d2d2'; x.fillRect(0, 0, S, S); wrapDots(x, S, 260, 6, 34, () => `rgba(${pick(['90,90,90', '255,255,255', '140,130,120'])},.10)`); wrapDots(x, S, 700, 1, 3.2, () => `rgba(${pick(['40,35,30', '255,250,240'])},.3)`); });
    this.water = noiseTex(256, (x, S) => { x.fillStyle = '#3f6d62'; x.fillRect(0, 0, S, S); wrapDots(x, S, 60, 5, 20, () => 'rgba(20,50,48,.25)'); x.lineCap = 'round'; for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(214,240,226,${rnd(.12, .6)})`; x.lineWidth = rnd(.6, 2.4); const a = rnd(S), b = rnd(10, S - 10), l = rnd(8, 44); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l / 2, b + rnd(-5, 5), a + l, b); x.stroke(); } });
    this.rainOn = 0; this.makeRain();
  }
  set(name) {
    if (this.name === name) return; this.name = name;
    for (const k in this.sets) this.sets[k].root.visible = false;
    const S = this.sets[name] ??= this.make(name); S.root.visible = true; this.S = S;
    const j = name === 'jungle';
    this.scene.fog.color.set(j ? '#9fc0ab' : '#25324a'); this.scene.fog.near = j ? 22 : 14; this.scene.fog.far = j ? 118 : 98;
    this.scene.background = this.scene.fog.color;
    this.base = j ? 2.3 : 1.9; this.hemi.color.set(j ? '#e6f5e4' : '#7f9cd0'); this.hemi.groundColor.set(j ? '#5b4c33' : '#2b2a38'); this.hemi.intensity = this.base;
    this.sun.color.set(j ? '#ffe9bd' : '#9fb9ff'); this.sun.intensity = j ? 3.2 : 2; this.lamp.intensity = j ? 0 : 66; this.rainOn = j ? 0 : 1; this.rain.visible = !j;
    this.riverZ = 14; this.riverGone = false; if (S.river) S.river.visible = true;
  }
  make(name) {
    const root = grp(this.scene), props = [], j = name === 'jungle', K = j ? JUNGLE : STATION;
    const xs = [-70, -34, -18, -11, -7.5, -5.6, -4.6, -3.2, -2.2, -1.2, 0, 1.2, 2.2, 3.2, 4.6, 5.6, 7.5, 11, 18, 34, 70], rows = 46;
    const hy = x => { const a = Math.abs(x); return a < 5 ? (j ? -.12 * Math.exp(-((a - 1.7) ** 2) * 3) : 0) : Math.min(5, (a - 5) * (j ? .24 : .05)); };
    const hue = x => { const a = Math.abs(x); return j ? (a < 1 ? '#a5835a' : a < 2.3 ? '#86643f' : a < 4 ? '#a07b4f' : a < 5.2 ? '#6d6b38' : a < 9 ? '#4a6d30' : '#345a2c') : (a < 4 ? '#5a616e' : a < 5 ? '#7d7b74' : a < 9 ? '#4b5058' : '#363c46'); };
    const pos = [], uv = [], col = [], idx = [], c = new THREE.Color();
    for (let r = 0; r <= rows; r++) { const z = 10 - 145 * Math.pow(r / rows, 1.25); xs.forEach(x => { pos.push(x, hy(x), z); uv.push(x / 9, -z / 9); c.set(hue(x)); col.push(c.r, c.g, c.b); }); }
    for (let r = 0; r < rows; r++) for (let i = 0; i < xs.length - 1; i++) { const a = r * xs.length + i, b = a + xs.length; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const gm = new THREE.Mesh(g, bendify(new THREE.MeshLambertMaterial({ vertexColors: true, map: this.tex, side: THREE.DoubleSide }))); gm.frustumCulled = false; root.add(gm);
    const out = { root, props };
    for (const [k, variants, x0, x1, n] of PLAN[name]) {
      const geos = Array.from({ length: variants }, () => K[k]().geo());
      for (let i = 0; i < n; i++) props.push(this.prop(root, geos, x0, x1, NEAR - (i + rnd()) * (FAR + NEAR) / n, hy, ['container', 'train', 'pillar', 'barrier'].includes(k)));
    }
    const ag = [K.arch().geo(), K.arch().geo()];
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(ag[i % 2], this.mat ??= bendify(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.frustumCulled = false; m.position.z = -i * 44 - 12; root.add(m); props.push({ m, arch: true }); }
    if (j) {
      const rg = new THREE.PlaneGeometry(10.4, 150, 8, 40); rg.rotateX(-Math.PI / 2); rg.translate(0, .05, -75); const ua = rg.attributes.uv, pa = rg.attributes.position; for (let i = 0; i < ua.count; i++) ua.setXY(i, pa.getX(i) / 6, -pa.getZ(i) / 6);
      out.river = new THREE.Mesh(rg, bendify(new THREE.MeshLambertMaterial({ map: this.water, transparent: true, opacity: .9 }))); out.river.frustumCulled = false; root.add(out.river);
    } else {
      out.marks = []; const mg = new Build(); mg.box(.22, .02, 2.6, '#d8c36a', [0, .03, 0]); const q = mg.geo();
      for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(q, this.mat); m.frustumCulled = false; m.position.z = 8 - i * 8.2; root.add(m); props.push({ m, mark: true }); }
      const lp = new Build(); lp.cyl(.09, .14, 7, 6, '#3d434d', [0, 3.5, 0]).box(1.8, .1, .12, '#3d434d', [.8, 7, 0]); const lg = lp.geo(), hd = new Build(); hd.box(.8, .12, .3, '#ffe0a0', [1.5, 6.9, 0], null, { jitter: 0 }); const hg = hd.geo();
      const cm = bendify(new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: .1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })), cg = new THREE.ConeGeometry(2.6, 6.8, 12, 1, true); cg.translate(1.5, 3.5, 0);
      for (let i = 0; i < 12; i++) { const m = grp(root), s = i % 2 ? 1 : -1; for (const [a, b] of [[lg, this.mat], [hg, MATGLOW], [cg, cm]]) { const w = new THREE.Mesh(a, b); w.frustumCulled = false; m.add(w); } m.position.set(s * 6, 0, 6 - i * 11); m.rotation.y = s > 0 ? Math.PI : 0; props.push({ m, mark: true }); }
    }
    this.sky(root, j); return out;
  }
  prop(root, geos, x0, x1, z, hy, square) {
    const m = new THREE.Mesh(geos[0], this.mat ??= bendify(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.frustumCulled = false; root.add(m);
    const p = { m, reset(zz) { const s = rnd() < .5 ? -1 : 1, x = rnd(x0, x1); m.geometry = pick(geos); m.position.set(s * x, hy(x) - .1, zz); m.rotation.y = square ? rnd(-.12, .12) : rnd(6.28); m.scale.setScalar(square ? 1 : rnd(.8, 1.25)); } };
    p.reset(z); return p;
  }
  sky(root, j) {
    const g = new THREE.SphereGeometry(300, 16, 24), p = g.attributes.position, c = new THREE.Color(), a = [], hz = new THREE.Color(j ? '#b9d3bb' : '#2d3b57'), top = new THREE.Color(j ? '#3f8fb0' : '#0a1020');
    for (let i = 0; i < p.count; i++) { c.copy(hz).lerp(top, Math.min(1, Math.max(0, p.getY(i) / 170))); a.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3));
    root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
    const b = new Build(), far = new THREE.Color(j ? '#7fa79b' : '#1b2740'), near = new THREE.Color(j ? '#5f8f7c' : '#141d31');
    for (let L = 0; L < 2; L++) for (let i = 0; i < 26; i++) {
      const x = -190 + i * 15 + rnd(-5, 5), z = -240 + L * 40, col = '#' + (L ? near : far).getHexString();
      if (j) b.cone(rnd(11, 22), rnd(38, 88) * (L ? .6 : 1), col, [x, L ? 6 : 18, z], [0, rnd(3), 0], { jitter: .06 });
      else { const h = rnd(24, 90) * (L ? .6 : 1); b.box(rnd(8, 14), h, 6, col, [x, h / 2 - 6, z], [0, 0, rnd(-.03, .03)], { jitter: .04 }); for (let q = 0; q < 5; q++) if (rnd() < .4) b.box(1.2, 1.6, .2, '#d9a552', [x + rnd(-3, 3), rnd(2, h * .7), z + 3.4]); }
    }
    if (j) { for (const s of [-1, 1]) b.cone(17, 92, '#6f9a8b', [6 + s * 17, 24, -198], [0, 1, 0]); b.box(20, 62, 4, '#6f9a8b', [6, 22, -201]); for (let i = 0; i < 9; i++) { const h = rnd(50, 60); b.box(rnd(.7, 2), h, 1, pick(['#cfe3da', '#e2efe8', '#b9d3c8']), [1 + i * 1.25, 53 - h / 2, -197 + rnd(1)], null, { jitter: .03 }); } for (let i = 0; i < 9; i++) b.ball(rnd(5, 9), '#d9ebe2', [6 + rnd(-13, 13), rnd(-3, 5), -190]); }
    const m = new THREE.Mesh(b.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.frustumCulled = false; root.add(m); this.hills ??= []; this.hills.push(m);
  }
  makeRain() {
    const N = 420, p = new Float32Array(N * 6); this.drops = Array.from({ length: N }, () => [rnd(-9, 9), rnd(0, 13), rnd(-26, -1.5)]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#a9c4ea', transparent: true, opacity: .34, fog: false })); this.rain.frustumCulled = false; this.scene.add(this.rain);
  }
  leaveRiver() { this.riverGone = true; }
  get inRiver() { return this.name === 'jungle' && this.riverZ > -8; }
  update(dt) {
    this.t += dt; const d = this.speed * dt, t = this.t;
    bend.value.set(Math.sin(t * .21) * .0011 + Math.sin(t * .083 + 1) * .0008, Math.sin(t * .17 + 2) * .00055 - .0002);
    this.tex.offset.y -= d / 9; this.water.offset.y -= d / 6 * 1.05;
    for (const p of this.S.props) { const m = p.m; m.position.z -= d; if (p.arch) { if (m.position.z < -FAR) m.position.z += 132; } else if (p.mark) { if (m.position.z < -FAR) m.position.z += 132; } else if (m.position.z < -FAR) p.reset(NEAR + rnd(4)); }
    if (this.S.river) { if (this.riverGone) this.riverZ -= d; this.S.river.position.z = this.riverZ; this.S.river.visible = this.riverZ > -120; }
    for (const h of this.hills) { h.position.x = -bend.value.x * 9000; h.position.y = bend.value.y * 9000; }
    if (this.rainOn) {
      const a = this.rain.geometry.attributes.position, A = a.array;
      this.drops.forEach((q, i) => { q[1] -= dt * 26; q[2] -= d * .5; if (q[1] < 0) { q[1] = 13; q[0] = rnd(-9, 9); q[2] = rnd(-24, 0); } const k = i * 6; A[k] = q[0]; A[k + 1] = q[1]; A[k + 2] = q[2]; A[k + 3] = q[0] + .03; A[k + 4] = q[1] + .55; A[k + 5] = q[2] + .2; }); a.needsUpdate = true;
    }
    this.flash = Math.max(0, this.flash - dt * 2.6); this.hemi.intensity = this.base + this.flash * 5;
  }
}
