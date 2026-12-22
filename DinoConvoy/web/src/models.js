// Every creature and vehicle, modelled in code. Dinosaurs face +z (at the camera).
import { THREE, Build, tube, grp, rnd, MAT, MATGLOW } from './core.js';

const TOOTH = '#efe6cc', MOUTH = '#8c1f2b', CLAW = '#2a2622';

let shadowMat;
export function blob(rx, rz) {
  if (!shadowMat) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    shadowMat = MATGLOW.clone(); shadowMat.onBeforeCompile = MATGLOW.onBeforeCompile;
    shadowMat.vertexColors = false; shadowMat.map = new THREE.CanvasTexture(c);
    shadowMat.transparent = true; shadowMat.depthWrite = false;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), shadowMat);
  m.rotation.x = -Math.PI / 2; m.position.y = .06; m.renderOrder = 1; m.frustumCulled = false;
  return m;
}

// ---------- two-legged hunters (raptor and T. rex share a skeleton) ----------
const LOOK = {
  raptor: { back: '#4a5a2c', side: '#8a7a3a', belly: '#d9c48e', stripe: '#222d1c', crest: '#e2571e', eye: '#ffe14a', bulk: 1, head: 1, arm: 1, neck: 1, size: 1.12 },
  night: { back: '#2f3f56', side: '#54708a', belly: '#b9c9cc', stripe: '#141c2b', crest: '#38d6c4', eye: '#7dffea', bulk: 1, head: 1, arm: 1, neck: 1, size: 1.12 },
  rex: { back: '#4b2f26', side: '#8d5638', belly: '#d8b186', stripe: '#251814', crest: '#8f2f1e', eye: '#ffb11f', bulk: 1.42, head: 1.95, arm: .5, neck: .8, size: 3.0 },
};
export function theropod(kind) {
  const L = LOOK[kind], B = L.bulk, H = L.head, rex = kind === 'rex';
  const hide = (freq, off = 0) => (t, up) => {
    if (up < -.45) return L.belly;
    if (up > .1 && Math.sin((t + off) * freq + up * 1.5) > .45) return L.stripe;
    return up > .45 ? L.back : L.side;
  };
  const root = grp(), hip = grp(root, 0, 1.28, 0), parts = {};
  const body = new Build();
  const nk = L.neck;
  tube(body, [[0, .02, -.75, .15 * B, .17 * B], [0, 0, -.3, .27 * B, .33 * B], [0, -.02, .15, .3 * B, .37 * B], [0, .02, .6, .25 * B, .32 * B], [0, .2, .95, .16 * B, .23 * B], [0, .2 + .32 * nk, 1.14, .13 * B, .18 * B], [0, .2 + .55 * nk, 1.27, .125 * B, .16 * B]], hide(26), { seg: 12, steps: 4 });
  for (let i = 0; i < 9; i++) { const z = -.6 + i * .19; body.cone(.035 * B, .13 * B, L.crest, [0, (z > .6 ? .1 + (z - .6) * .7 : .02) + (.36 - Math.abs(z - .1) * .12) * B, z], [-.5, 0, 0]); }
  hip.add(body.mesh());

  let tail = hip; parts.tail = [];
  const tr = [.16, .115, .075, .04, .008];
  for (let i = 0; i < 4; i++) {
    const g = grp(tail, 0, i ? 0 : .02, i ? -.52 : -.68), b = new Build();
    tube(b, [[0, 0, .06, tr[i] * B, tr[i] * 1.1 * B], [0, 0, -.26, (tr[i] + tr[i + 1]) / 2 * B, (tr[i] + tr[i + 1]) / 2 * 1.1 * B], [0, 0, -.56, tr[i + 1] * B, tr[i + 1] * 1.1 * B]], hide(8, i * .37), { seg: 9, steps: 2 });
    g.add(b.mesh()); parts.tail.push(g); tail = g;
  }

  const head = grp(hip, 0, .24 + .58 * nk, 1.25); head.scale.setScalar(H); parts.head = head;
  const sk = new Build(), hc = (t, up) => up < -.5 ? L.belly : (up > .55 ? L.back : (t > .3 && t < .45 ? L.stripe : L.side));
  tube(sk, [[0, 0, -.14, .09, .1], [0, .03, .02, .135, .13], [0, .045, .16, .125, .115], [0, .02, .36, .085, .075], [0, 0, .55, .062, .052], [0, -.01, .62, .035, .03]], hc, { seg: 10, steps: 3 });
  for (const s of [-1, 1]) {
    sk.box(.05, .035, .16, L.crest, [s * .1, .135, .13], [.15, s * .25, s * -.3]);     // angry brow
    sk.ball(.014, CLAW, [s * .035, .035, .585], { detail: 0 });
    for (let i = 0; i < 7; i++) sk.cone(.013, .055 + (i % 2) * .02, TOOTH, [s * (.1 - i * .008), -.055 + i * .002, .16 + i * .065], [Math.PI, 0, 0]);
  }
  sk.box(.13, .015, .44, MOUTH, [0, -.045, .3]);
  if (!rex) for (let i = 0; i < 5; i++) sk.cone(.03, .24 - i * .02, L.crest, [0, .17 - i * .02, .06 - i * .06], [-.7 - i * .2, 0, 0]);
  else for (let i = 0; i < 4; i++) for (const s of [-1, 1]) sk.cone(.022, .07, L.crest, [s * .055, .12 - i * .012, .2 + i * .07], [-.3, 0, 0]);
  head.add(sk.mesh());
  const ey = new Build(); for (const s of [-1, 1]) ey.ball(.032, L.eye, [s * .118, .085, .145], { detail: 1, jitter: 0 });
  for (const s of [-1, 1]) ey.box(.008, .05, .014, '#000', [s * .143, .085, .165], [0, s * .5, 0]);
  head.add(ey.mesh(MATGLOW));

  const jaw = grp(head, 0, -.055, .02); parts.jaw = jaw;
  const jb = new Build();
  tube(jb, [[0, 0, 0, .09, .05], [0, -.03, .2, .085, .045], [0, -.03, .42, .055, .032], [0, -.02, .54, .025, .02]], (t, up) => up > .3 ? MOUTH : L.belly, { seg: 8, steps: 2 });
  tube(jb, [[0, .02, .1, .04, .015], [0, .035, .28, .035, .014], [0, .03, .42, .015, .01]], '#d0505a', { seg: 6, steps: 2 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) jb.cone(.011, .05, TOOTH, [s * (.075 - i * .009), .02, .16 + i * .065]);
  jaw.add(jb.mesh());

  parts.arms = [-1, 1].map(s => {
    const a = grp(hip, s * .2 * B, -.08, .68), b = new Build(); a.scale.setScalar(L.arm);
    tube(b, [[0, 0, 0, .06, .075], [s * .03, -.18, .06, .045, .05], [s * .02, -.24, .24, .03, .032]], L.side, { seg: 6, steps: 2 });
    for (let i = -1; i < 2; i++) b.cone(.016, .12, CLAW, [s * .02 + i * .03, -.27, .3], [2.0, 0, 0]);
    a.add(b.mesh()); return a;
  });

  parts.legs = [-1, 1].map(s => {
    const th = grp(hip, s * .23 * B, -.02, -.05), k = rex ? 1.5 : 1.05, b1 = new Build(), b2 = new Build(), b3 = new Build();
    tube(b1, [[0, .1, 0, .1 * k, .19 * k], [0, -.2, .06, .1 * k, .17 * k], [0, -.52, .2, .06 * k, .08 * k]], hide(12), { seg: 9, steps: 2 });
    th.add(b1.mesh());
    const kn = grp(th, 0, -.5, .2);
    tube(b2, [[0, .02, .02, .062 * k, .08 * k], [0, -.18, -.12, .055 * k, .065 * k], [0, -.44, -.28, .035 * k, .04 * k]], (t, up) => t > .6 ? L.stripe : L.side, { seg: 7, steps: 2 });
    kn.add(b2.mesh());
    const an = grp(kn, 0, -.43, -.27);
    tube(b3, [[0, 0, 0, .038 * k, .045 * k], [0, -.28, .1, .042 * k, .04 * k]], L.stripe, { seg: 6, steps: 1 });
    for (let i = -1; i < 2; i++) { b3.box(.05 * k, .05, .22, L.side, [i * .06 * k, -.31, .2], [0, i * .3, 0]); b3.cone(.022 * k, .11, CLAW, [i * .1 * k, -.31, .35], [1.7, 0, 0]); }
    an.add(b3.mesh());
    return { th, kn, an };
  });

  root.scale.setScalar(L.size);
  const sh = blob(.75 * B, 1.7); root.add(sh); parts.shadow = sh;
  const anchor = (p, x, y, z) => grp(p, x, y, z);
  const A = { head: anchor(head, 0, .03, .3), eyeL: anchor(head, -.13, .1, .15), eyeR: anchor(head, .13, .1, .15), jaw: anchor(jaw, 0, -.02, .35), chest: anchor(hip, 0, -.05, .75), legL: anchor(parts.legs[0].kn, 0, 0, .08), legR: anchor(parts.legs[1].kn, 0, 0, .08) };
  return {
    root, parts, A, open: 0, lean: 0,
    animate(ph, amt = 1) {
      const p = parts;
      hip.position.y = 1.28 + Math.abs(Math.sin(ph)) * .11 * amt - .04;
      hip.rotation.x = .06 + Math.sin(ph * 2) * .035 * amt + this.lean;
      hip.rotation.z = Math.sin(ph) * .05 * amt;
      p.legs.forEach((l, i) => {
        const a = ph + i * Math.PI;
        l.th.rotation.x = Math.sin(a) * .72 * amt;
        l.kn.rotation.x = Math.max(0, Math.cos(a)) * -.95 * amt + .1;
        l.an.rotation.x = Math.max(0, Math.cos(a + .5)) * .8 * amt;
      });
      p.tail.forEach((t, i) => { t.rotation.y = Math.sin(ph - i * .7) * .16; t.rotation.x = Math.sin(ph * 2 - i * .5) * .05 + .03; });
      p.arms.forEach((a, i) => a.rotation.x = Math.sin(ph * 2 + i) * .2 - this.open * .6);
      p.head.rotation.x = .12 - Math.sin(ph * 2) * .05 * amt - this.open * .42 - this.lean;
      p.head.rotation.y = Math.sin(ph * .5) * .1 * amt;
      p.jaw.rotation.x = .06 + this.open * .85;
    },
  };
}

// ---------- Triceratops ----------
export function trike() {
  const C = { back: '#3f3440', side: '#6b5a5e', belly: '#b9a28c', mark: '#c9471d', dark: '#231c26' };
  const hide = (t, up, p) => up < -.5 ? C.belly : (up > 0 && Math.sin(p.z * 5.5 + p.x * 3) > .62 ? C.mark : (up > .4 ? C.back : C.side));
  const root = grp(), hip = grp(root, 0, 1.75, 0), parts = { tail: [], legs: [] };
  const b = new Build();
  tube(b, [[0, -.05, -2.0, .35, .4], [0, .1, -1.4, .82, .88], [0, .18, -.5, 1.08, 1.12], [0, .08, .5, 1.0, 1.04], [0, -.05, 1.15, .72, .8], [0, -.1, 1.6, .5, .55]], hide, { seg: 14, steps: 4 });
  for (let i = 0; i < 8; i++) b.cone(.1, .3, '#d8c7a4', [0, 1.02 + Math.sin(i / 7 * Math.PI) * .26, -1.5 + i * .36], [-.35, 0, 0]);
  hip.add(b.mesh());
  let tp = hip;
  [.36, .22, .1, .02].slice(0, 3).forEach((r, i) => {
    const n = [.36, .22, .1, .02][i + 1], g = grp(tp, 0, i ? -.04 : -.05, i ? -.72 : -1.92), q = new Build();
    tube(q, [[0, 0, .08, r, r * 1.1], [0, -.03, -.76, n, n * 1.1]], hide, { seg: 9, steps: 3 });
    g.add(q.mesh()); parts.tail.push(g); tp = g;
  });
  const head = grp(hip, 0, -.05, 1.55); parts.head = head;
  const h = new Build();
  tube(h, [[0, .1, -.15, .5, .5], [0, .08, .3, .47, .46], [0, -.08, .8, .32, .34], [0, -.22, 1.15, .18, .24], [0, -.38, 1.36, .05, .1]], (t, up) => t > .8 ? '#cbb489' : (up < -.4 ? C.belly : (up > .5 ? C.back : C.side)), { seg: 11, steps: 3 });
  // Frill: a fan with painted rays and bone studs around the rim.
  const N = 22, R = 1.42, fr = [], fc = [], col = new THREE.Color();
  const P = (i, r) => { const a = -.42 + (Math.PI + .84) * i / N; return [Math.cos(a) * r, .2 + Math.sin(a) * r * 1.02, -.02 - r * r * .2]; };
  const tri = (a, c, d, hex) => { fr.push(...a, ...c, ...d); col.set(hex); const k = rnd(.9, 1.1); for (let i = 0; i < 3; i++) fc.push(col.r * k, col.g * k, col.b * k); };
  for (let i = 0; i < N; i++) [[.3, .85], [.85, 1.25], [1.25, R]].forEach(([r0, r1], j) => {
    const hex = j === 2 ? '#d9c39a' : ((i >> 1) % 2 ? C.dark : (j ? '#e0561f' : '#a92a1c'));
    tri(P(i, r0), P(i, r1), P(i + 1, r1), hex); tri(P(i, r0), P(i + 1, r1), P(i + 1, r0), hex);
  });
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fr, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3));
  h.parts.push(fg);
  for (let i = 0; i <= N; i += 2) { const p = P(i, R + .06), a = -.42 + (Math.PI + .84) * i / N; h.cone(.085, .26, '#efe2c2', p, [0, 0, a - Math.PI / 2]); }
  const bone = t => t > .75 ? '#5b4a3a' : (t > .15 ? '#e9dcbc' : '#a58c6a');
  for (const s of [-1, 1]) {
    tube(h, [[s * .28, .38, .2, .15, .15], [s * .4, .72, .62, .12, .12], [s * .47, .92, 1.16, .075, .075], [s * .46, 1.12, 1.66, .01, .01]], bone, { seg: 7, steps: 3 });
    h.box(.1, .09, .3, C.dark, [s * .42, .26, .42], [.2, s * .3, 0]);
    h.cone(.07, .22, '#d9c39a', [s * .5, -.18, .2], [0, 0, -s * 2]);
  }
  tube(h, [[0, .16, .86, .11, .11], [0, .42, 1.02, .07, .07], [0, .62, 1.14, .01, .01]], bone, { seg: 7, steps: 2 });
  head.add(h.mesh());
  const e = new Build(); for (const s of [-1, 1]) e.ball(.065, '#ffd23c', [s * .445, .16, .44], { jitter: 0 }); head.add(e.mesh(MATGLOW));
  const jaw = grp(head, 0, -.25, .3); parts.jaw = jaw;
  const jb = new Build(); tube(jb, [[0, 0, 0, .3, .13], [0, -.06, .5, .2, .1], [0, -.08, .85, .06, .05]], (t, up) => up > .4 ? MOUTH : C.belly, { seg: 8, steps: 2 }); jaw.add(jb.mesh());

  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([s, f]) => {
    const th = grp(hip, s * .68, -.25, f > 0 ? .85 : -1.05), k = f > 0 ? .9 : 1.08, b1 = new Build(), b2 = new Build();
    tube(b1, [[0, .25, 0, .3 * k, .38 * k], [0, -.3, .04, .27 * k, .33 * k], [0, -.78, f * .08, .19 * k, .2 * k]], (t, up, p) => hide(t, .2, p), { seg: 9, steps: 2 }); th.add(b1.mesh());
    const kn = grp(th, 0, -.74, f * .08);
    tube(b2, [[0, .05, 0, .19 * k, .2 * k], [0, -.45, 0, .17 * k, .18 * k], [0, -.72, .04, .23 * k, .25 * k]], C.side, { seg: 9, steps: 2 });
    for (let i = -1; i < 2; i++) b2.ball(.075, '#e4d6b4', [i * .13, -.68, .25], { detail: 0 });
    kn.add(b2.mesh()); parts.legs.push({ th, kn });
  });
  root.add(blob(1.7, 3)); root.scale.setScalar(1.12);
  const A = { hornL: grp(head, -.45, .95, 1.2), hornR: grp(head, .45, .95, 1.2), nose: grp(head, 0, .1, 1.1), frill: grp(head, 0, 1.3, -.1), legL: grp(parts.legs[0].kn, 0, -.1, .2), legR: grp(parts.legs[1].kn, 0, -.1, .2), head: grp(head, 0, .25, .6), chest: grp(hip, 0, -.1, 1.2) };
  return {
    root, parts, A, open: 0, lean: 0, low: 0,
    animate(ph, amt = 1) {
      hip.position.y = 1.75 + Math.abs(Math.sin(ph)) * .16 * amt - .05;
      hip.rotation.x = Math.sin(ph) * .06 * amt + this.lean; hip.rotation.z = Math.sin(ph * .5) * .04 * amt;
      parts.legs.forEach((l, i) => {
        const a = ph + [0, .7, 3.3, 4][i];
        l.th.rotation.x = Math.sin(a) * .62 * amt; l.kn.rotation.x = Math.max(0, Math.cos(a)) * .85 * amt;
      });
      parts.tail.forEach((t, i) => t.rotation.y = Math.sin(ph * .5 - i * .6) * .2);
      head.rotation.x = .1 + Math.sin(ph) * .07 * amt - this.open * .4 + this.low * .32; head.rotation.y = Math.sin(ph * .5) * .1 * amt;
      jaw.rotation.x = .05 + this.open * .5;
    },
  };
}

// ---------- Pteranodon ----------
export function ptero() {
  const root = grp(), b = new Build(), T = '#7a4e63', D = '#3b2536', M = '#d98a5a';
  tube(b, [[0, 0, -.7, .03, .03], [0, 0, -.3, .16, .15], [0, .02, .2, .2, .19], [0, .1, .55, .09, .1], [0, .18, .75, .08, .09]], (t, up) => up < 0 ? '#e5c6a0' : T, { seg: 8, steps: 3 });
  root.add(b.mesh());
  const head = grp(root, 0, .2, .75), h = new Build();
  tube(h, [[0, 0, -.05, .09, .1], [0, 0, .15, .075, .075], [0, -.05, .75, .012, .015]], (t) => t > .4 ? '#e8b04a' : T, { seg: 7, steps: 3 });
  tube(h, [[0, .06, .05, .03, .06], [0, .26, -.35, .02, .05], [0, .36, -.62, .005, .01]], '#e2571e', { seg: 6, steps: 2 });
  head.add(h.mesh());
  const e = new Build(); for (const s of [-1, 1]) e.ball(.03, '#ffe14a', [s * .075, .03, .1], { jitter: 0 }); head.add(e.mesh(MATGLOW));
  const jaw = grp(head, 0, -.05, .05), jb = new Build(); tube(jb, [[0, 0, 0, .05, .03], [0, -.03, .6, .01, .01]], '#d79a3a', { seg: 6, steps: 2 }); jaw.add(jb.mesh());
  const quad = (pts, c1, c2) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); return new Build().add(g, (x) => Math.abs(x) % .5 < .25 ? c1 : c2).mesh(); };
  const wings = [-1, 1].map(s => {
    const a = grp(root, s * .14, .06, .2), i = [[0, 0, .12], [s * 1.1, 0, .3], [s * 1.1, 0, -.45], [0, 0, .12], [s * 1.1, 0, -.45], [0, 0, -.6]];
    a.add(quad(i, M, T));
    const o = grp(a, s * 1.1, 0, 0); o.add(quad([[0, 0, .3], [s * 1.5, 0, -.25], [0, 0, -.45]], T, D));
    const bn = new Build(); bn.box(1.12, .06, .07, D, [s * .55, .02, .22], [0, -s * .16, 0]); a.add(bn.mesh());
    return { a, o, s };
  });
  root.scale.setScalar(1.15);
  return { root, A: { chest: grp(root, 0, 0, .3), head: grp(head, 0, 0, .2) }, open: 0, animate(ph) { wings.forEach(w => { w.a.rotation.z = w.s * Math.sin(ph) * .6; w.o.rotation.z = w.s * Math.sin(ph - .9) * .55; }); jaw.rotation.x = .1 + this.open * .7; head.rotation.x = .1; } };
}

// ---------- vehicles ----------
export function jeep(body = '#c7863a', trim = '#2c2f2b') {
  const root = grp(), b = new Build(), G = new Build();
  b.box(1.7, .55, 3.3, body, [0, .85, 0]).box(1.55, .3, 1.1, body, [0, 1.2, 1.05], [.05, 0, 0]);
  b.box(1.8, .14, .3, trim, [0, .62, 1.75]).box(1.2, .34, .08, trim, [0, 1.0, 1.68]);
  for (let i = -3; i < 4; i++) b.box(.07, .3, .04, body, [i * .15, 1.0, 1.72]);
  for (const s of [-1, 1]) {
    b.box(.34, .12, .95, trim, [s * .92, 1.02, 1.12]).box(.34, .12, .95, trim, [s * .92, 1.02, -1.12]);
    b.box(.07, .8, .07, trim, [s * .75, 1.68, .5], [-.2, 0, 0]).box(.07, 1.0, .07, trim, [s * .75, 1.7, -.9]);
    G.cyl(.15, .15, .06, 10, '#fff3c4', [s * .6, 1.08, 1.7], [Math.PI / 2, 0, 0], { jitter: 0 });
    b.box(.4, .5, .3, '#5b6b4a', [s * .4, 1.42, -.05]).ball(.17, '#b57a55', [s * .4, 1.84, -.05]).cyl(.27, .27, .04, 9, '#c9b27c', [s * .4, 1.93, -.05]).cyl(.15, .17, .13, 8, '#c9b27c', [s * .4, 2.0, -.05]);
  }
  b.box(1.55, .07, .07, trim, [0, 2.06, .42]).box(1.55, .07, .07, trim, [0, 2.2, -.9]).box(1.5, .06, 1.35, trim, [0, 2.16, -.24], [.1, 0, 0]);
  b.box(.85, .12, .02, '#f2c230', [0, .62, 1.92]);
  root.add(b.mesh(), G.mesh(MATGLOW));
  const wheels = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => {
    const w = grp(root, s * .88, .48, f * 1.12), q = new Build(); q.cyl(.48, .48, .34, 12, '#1b1b1c', [0, 0, 0], [0, 0, Math.PI / 2]).cyl(.22, .22, .36, 6, '#a9a493', [0, 0, 0], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 8; i++) q.box(.36, .07, .1, '#0f0f10', [0, Math.cos(i * .785) * .48, Math.sin(i * .785) * .48], [i * .785, 0, 0]);
    w.add(q.mesh()); return w;
  });
  const sh = blob(1.35, 2.3); root.add(sh);
  return { root, sh, A: { mid: grp(root, 0, 1.1, 0) }, spin(d) { wheels.forEach(w => w.rotation.x += d); } };
}

/** Back of the player's own truck plus the swivelling dart cannon. */
export function rig() {
  const root = grp(), b = new Build(), Y = '#c7863a', D = '#2a2d2a';
  b.box(3.2, .16, .16, D, [0, .98, -1.95]).box(3.2, .5, .1, Y, [0, .66, -1.95]);
  for (let i = 0; i < 9; i++) b.box(.2, .13, .02, i % 2 ? '#15150f' : '#f2c230', [-.88 + i * .22, .66, -2.01], [0, 0, .5], { jitter: 0 });
  b.box(3, .08, 2, '#4a4438', [0, .42, -1]);
  for (const s of [-1, 1]) {
    b.box(.14, .62, 2.2, Y, [s * 1.05, .74, -1.0]).cyl(.055, .055, 2.2, 6, D, [s * 1.05, 1.1, -1.0], [Math.PI / 2, 0, 0]);
    b.cyl(.05, .05, 1.0, 6, D, [s * 1.05, .9, -1.95]);
    b.box(.34, .3, .46, '#6b7350', [s * .78, .62, -1.6]).box(.36, .05, .48, '#3e4433', [s * .78, .78, -1.6]);
  }
  b.cyl(.07, .12, .6, 8, D, [0, .8, -1.75]);
  root.add(b.mesh());
  const gun = grp(root, 0, 1.12, -1.75), g = new Build(); gun.scale.setScalar(.62);
  g.box(.2, .2, .55, '#3b4038', [0, 0, .05]).cyl(.05, .065, .95, 8, '#23262a', [0, .02, -.55], [Math.PI / 2, 0, 0]).cyl(.085, .085, .16, 8, '#f2c230', [0, .02, -.98], [Math.PI / 2, 0, 0]);
  g.cyl(.075, .075, .4, 8, '#2fb8a4', [.16, .06, .05], [Math.PI / 2, 0, 0]).cyl(.075, .075, .4, 8, '#2fb8a4', [-.16, .06, .05], [Math.PI / 2, 0, 0]);
  g.box(.05, .1, .05, '#f2c230', [0, .15, -.15]);
  gun.add(g.mesh()); const muzzle = grp(gun, 0, .02, -1.1);
  return { root, gun, muzzle };
}

export function heli() {
  const root = grp(), b = new Build(), C = '#d9d3c0', O = '#e2571e';
  tube(b, [[0, 0, 1.7, .25, .2], [0, .1, 1.1, .75, .72], [0, .15, 0, .85, .85], [0, .3, -1.2, .4, .42], [0, .4, -3.6, .12, .14]], (t, up) => t < .3 && up > -.2 ? '#27414d' : (t > .45 && t < .56 ? O : C), { seg: 10, steps: 3 });
  b.box(.08, 1.1, .6, O, [0, .8, -3.6]).cyl(.1, .1, .5, 6, '#333', [0, 1.1, 0]);
  for (const s of [-1, 1]) b.box(.08, .08, 2.6, '#333', [s * .7, -1.0, .1]).box(.06, .5, .06, '#333', [s * .65, -.75, .7]).box(.06, .5, .06, '#333', [s * .65, -.75, -.5]);
  root.add(b.mesh());
  const r = grp(root, 0, 1.35, 0), q = new Build(); for (let i = 0; i < 4; i++) q.box(.2, .03, 8, '#22262a', [0, 0, 0], [0, i * Math.PI / 4, 0]); r.add(q.mesh());
  return { root, spin(dt) { r.rotation.y += dt * 26; } };
}

export function cage() {
  const root = grp(), b = new Build(), W = 4.4, H = 4.3, D = 6.4, S = '#5d6b75';
  for (const y of [0, H]) { for (const z of [-D / 2, D / 2]) b.box(W, .2, .2, S, [0, y, z]); for (const x of [-W / 2, W / 2]) b.box(.2, .2, D, S, [x, y, 0]); }
  for (let i = 0; i <= 6; i++) for (const z of [-D / 2, D / 2]) b.box(.09, H, .09, S, [-W / 2 + i * W / 6, H / 2, z]);
  for (let i = 1; i < 9; i++) { for (const x of [-W / 2, W / 2]) b.box(.09, H, .09, S, [x, H / 2, -D / 2 + i * D / 9]); b.box(W, .09, .09, S, [0, H, -D / 2 + i * D / 9]); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(.03, .03, 4, 4, '#1c1c1c', [x * W / 4, H + 1.7, z * D / 4], [z * -.38, 0, x * .25]);
  root.add(b.mesh());
  const locks = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([x, y]) => { const g = grp(root, x * W / 2, y * H, D / 2), q = new Build(); q.box(.5, .5, .5, '#f2c230').box(.3, .3, .1, '#1d1d18', [0, 0, .26]); g.add(q.mesh()); return g; });
  return { root, locks, H };
}

export function wreck(kind) {
  const root = grp(), b = new Build();
  if (kind === 'car') { b.box(1.8, .6, 3.6, '#3f7fa0', [0, 0, 0]).box(1.5, .55, 1.8, '#22333d', [0, .55, -.1]).box(1.55, .08, 1.5, '#3f7fa0', [0, .85, -.1]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(.38, .38, .28, 10, '#18181a', [x * .85, -.3, z * 1.15], [0, 0, Math.PI / 2]); }
  else if (kind === 'crate') { b.box(1.5, 1.5, 1.5, '#a2703c'); for (const s of [-1, 1]) b.box(1.6, .18, 1.6, '#6e4a26', [0, s * .7, 0]).box(.18, 1.6, 1.6, '#6e4a26', [s * .7, 0, 0]); }
  else { b.cyl(.6, .6, 1.6, 12, '#c23a22').cyl(.63, .63, .1, 12, '#f0e6d0', [0, .3, 0]).cyl(.63, .63, .1, 12, '#f0e6d0', [0, -.3, 0]); }
  root.add(b.mesh()); return { root, A: { mid: grp(root) } };
}

export function medDrone() {
  const root = grp(), b = new Build();
  b.box(.8, .6, .6, '#f4efe0').box(.5, .16, .02, '#2fb8a4', [0, 0, .31], null, { jitter: 0 }).box(.16, .5, .02, '#2fb8a4', [0, 0, .31], null, { jitter: 0 }).box(1.7, .06, .1, '#333', [0, .45, 0]);
  root.add(b.mesh());
  const rot = [-1, 1].map(s => { const r = grp(root, s * .85, .55, 0), q = new Build(); q.box(.9, .02, .08, '#111'); r.add(q.mesh()); return r; });
  return { root, A: { mid: grp(root) }, spin(dt) { rot.forEach(r => r.rotation.y += dt * 40); } };
}
