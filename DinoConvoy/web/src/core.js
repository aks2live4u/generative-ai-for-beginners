// Shared rendering helpers: curved-road shader, geometry builder, tube modeller.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The road is really a straight treadmill. Every material bends vertices by
// distance squared, which makes it look like a winding, hilly track.
export const bend = { value: new THREE.Vector2(0, 0) };

function bendShader(s) {
  s.uniforms.uBend = bend;
  s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace(
    '#include <project_vertex>',
    `#include <project_vertex>
     mvPosition.xy += uBend * mvPosition.z * mvPosition.z;
     gl_Position = projectionMatrix * mvPosition;`);
}
export function bendify(m) { m.onBeforeCompile = bendShader; return m; }

export const skin = () => bendify(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
export const glow = (o = {}) => bendify(new THREE.MeshBasicMaterial({ vertexColors: true, ...o }));
export const MAT = skin();       // everything opaque and lit shares this
export const MATGLOW = glow();   // eyes, lamps

const _v = new THREE.Vector3();
/** World position -> where the bent shader really draws it (world space). */
export function bentWorld(world, camera, out = new THREE.Vector3()) {
  out.copy(world).applyMatrix4(camera.matrixWorldInverse);
  const zz = out.z * out.z;
  out.x += bend.value.x * zz; out.y += bend.value.y * zz;
  return out.applyMatrix4(camera.matrixWorld);
}
/** World position -> screen pixels. z is view distance (negative = behind us). */
export function toScreen(world, camera, w, h) {
  _v.copy(world).applyMatrix4(camera.matrixWorldInverse);
  const zz = _v.z * _v.z, dist = -_v.z;
  _v.x += bend.value.x * zz; _v.y += bend.value.y * zz;
  _v.applyMatrix4(camera.projectionMatrix);
  return { x: (_v.x * .5 + .5) * w, y: (-_v.y * .5 + .5) * h, z: dist };
}

export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t);

const _c = new THREE.Color();
/** Collects coloured primitives and merges them into one flat-shaded mesh. */
export class Build {
  constructor() { this.parts = []; }
  add(geo, color, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(o.p || [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))),
      new THREE.Vector3(...(Array.isArray(o.s) ? o.s : [o.s || 1, o.s || 1, o.s || 1])));
    g.applyMatrix4(m);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), j = o.jitter ?? .08;
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      _c.set(typeof color === 'function' ? color(x, y, z) : color);
      const k = 1 + rnd(-j, j);
      for (let n = 0; n < 3; n++) col.set([_c.r * k, _c.g * k, _c.b * k], (i + n) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
    return this;
  }
  box(w, h, d, c, p, r, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, { p, r, ...o }); }
  cyl(a, b, h, n, c, p, r, o) { return this.add(new THREE.CylinderGeometry(a, b, h, n), c, { p, r, ...o }); }
  cone(a, h, c, p, r, o) { return this.add(new THREE.ConeGeometry(a, h, 5), c, { p, r, ...o }); }
  ball(rad, c, p, o) { return this.add(new THREE.IcosahedronGeometry(rad, o?.detail ?? 1), c, { p, ...o }); }
  geo() { const g = mergeGeometries(this.parts); g.computeVertexNormals(); return g; }
  mesh(m = MAT) { const o = new THREE.Mesh(this.geo(), m); o.frustumCulled = false; return o; }
}

/**
 * Body part as a tube through control points [x,y,z, radiusX, radiusY].
 * color(t, up, pos): t runs along the tube, up is -1 belly .. 1 back.
 */
export function tube(b, pts, color, { seg = 10, steps = 4, jitter = .07 } = {}) {
  const n = (pts.length - 1) * steps, rings = [];
  const at = (k, i) => pts[clamp(k, 0, pts.length - 1)][i];
  const cr = (i, k, t) => {
    const a = at(k - 1, i), p = at(k, i), q = at(k + 1, i), d = at(k + 2, i);
    return .5 * (2 * p + (q - a) * t + (2 * a - 5 * p + 4 * q - d) * t * t + (3 * p - a - 3 * q + d) * t * t * t);
  };
  for (let s = 0; s <= n; s++) {
    const k = Math.min(Math.floor(s / steps), pts.length - 2), t = s / steps - k;
    rings.push([0, 1, 2, 3, 4].map(i => cr(i, k, t)));
  }
  const V = rings.map((r, s) => {
    const A = rings[Math.max(0, s - 1)], B = rings[Math.min(n, s + 1)];
    const tan = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize();
    let right = new THREE.Vector3(1, 0, 0);
    if (Math.abs(tan.x) > .9) right.set(0, 0, 1);
    right.addScaledVector(tan, -right.dot(tan)).normalize();
    const up = new THREE.Vector3().crossVectors(tan, right).normalize();
    if (up.y < -.01) up.negate();
    return Array.from({ length: seg }, (_, i) => {
      const a = i / seg * Math.PI * 2 + Math.PI / seg;
      return new THREE.Vector3(r[0], r[1], r[2])
        .addScaledVector(right, Math.cos(a) * Math.max(.005, r[3]))
        .addScaledVector(up, Math.sin(a) * Math.max(.005, r[4]));
    });
  });
  const pos = [], col = [];
  const tri = (a, c, d, t, up) => {
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    _c.set(typeof color === 'function' ? color(t, up, a) : color);
    const k = 1 + rnd(-jitter, jitter);
    for (let i = 0; i < 3; i++) col.push(_c.r * k, _c.g * k, _c.b * k);
  };
  for (let s = 0; s < n; s++) for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg, up = Math.sin((i + .5) / seg * Math.PI * 2 + Math.PI / seg), t = (s + .5) / n;
    tri(V[s][i], V[s][j], V[s + 1][j], t, up); tri(V[s][i], V[s + 1][j], V[s + 1][i], t, up);
  }
  for (const [s, t] of [[0, 0], [n, 1]]) {
    const c = new THREE.Vector3(rings[s][0], rings[s][1], rings[s][2]);
    for (let i = 0; i < seg; i++) tri(c, V[s][i], V[s][(i + 1) % seg], t, 0);
  }
  // Orient every face outwards from the nearest ring centre, so lighting is right.
  for (let i = 0; i < pos.length; i += 9) {
    const a = new THREE.Vector3(...pos.slice(i, i + 3)), e = new THREE.Vector3(...pos.slice(i + 3, i + 6)), f = new THREE.Vector3(...pos.slice(i + 6, i + 9));
    const m = a.clone().add(e).add(f).divideScalar(3);
    let best = 1e9, c = null;
    for (const r of rings) { const d = (r[0] - m.x) ** 2 + (r[1] - m.y) ** 2 + (r[2] - m.z) ** 2; if (d < best) { best = d; c = r; } }
    const nrm = e.clone().sub(a).cross(f.clone().sub(a));
    if (nrm.dot(m.sub(new THREE.Vector3(c[0], c[1], c[2]))) < 0) for (let k = 0; k < 3; k++) { const q = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = q; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  b.parts.push(g);
  return b;
}
export const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };
export { THREE };
