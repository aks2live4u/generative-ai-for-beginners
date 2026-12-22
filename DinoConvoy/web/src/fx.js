import { THREE, bendify, bentWorld, bend, rnd } from './core.js';
const N = 520;
export class FX {
  constructor(scene, camera) {
    this.camera = camera; this.i = 0; this.P = Array.from({ length: N }, () => ({ life: 0 }));
    const g = this.g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['tint', 4], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * n), n));
    this.u = { uBend: bend, uH: { value: 800 } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'uniform vec2 uBend;uniform float uH;attribute vec4 tint;attribute float size;varying vec4 c;void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=uBend*p.z*p.z;gl_Position=projectionMatrix*p;gl_PointSize=min(size*uH/max(.6,-p.z),220.);}',
      fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.35,d)*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb,a);}' }));
    m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    this.tr = Array.from({ length: 6 }, () => { const o = new THREE.Mesh(new THREE.CylinderGeometry(.018, .03, 1, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8ffff0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.visible = false; o.life = 0; scene.add(o); return o; }); this.ti = 0;
  }
  burst(p, n, o = {}) {
    const c = new THREE.Color();
    for (let k = 0; k < n; k++) { const q = this.P[this.i = (this.i + 1) % N], v = o.v ?? 4; c.set(Array.isArray(o.c) ? o.c[k % o.c.length] : o.c || '#fff'); c.convertLinearToSRGB();
      Object.assign(q, { x: p.x + rnd(-1, 1) * (o.w || .1), y: p.y + rnd(-.5, .5) * (o.w || .1), z: p.z + rnd(-1, 1) * (o.w || .1), vx: rnd(-v, v) + (o.vx || 0), vy: rnd(-v * .3, v) + (o.vy || 0), vz: rnd(-v, v) + (o.vz || 0), g: o.g ?? 9, life: 1, d: 1 / rnd(o.t * .6 || .35, o.t || .7), s: rnd(.5, 1.2) * (o.s || .16), grow: o.grow || 0, r: c.r, gg: c.g, b: c.b, a: o.a ?? 1 }); }
  }
  hit(p) { this.burst(p, 9, { c: ['#8ffff0', '#fff', '#ffd23c'], v: 5, s: .13, t: .4 }); }
  boom(p, k = 1) { this.burst(p, 26 * k, { c: ['#ffd23c', '#e2571e', '#fff3c4', '#6b5a48'], v: 8, s: .34, t: .8 }); this.burst(p, 10, { c: '#5a524a', v: 2, s: 1.1, t: 1.3, g: -1, a: .5, grow: 1.5 }); }
  dust(p, n = 2, c = '#b79a70') { this.burst(p, n, { c, v: 1.3, s: .75, t: .9, g: -.6, vz: -7, a: .38, grow: 1.6, w: .4 }); }
  splash(p, n = 4) { this.burst(p, n, { c: ['#e8fbf4', '#b9dfd3'], v: 2.2, vy: 3.2, vz: -5, s: .2, t: .6, w: .5, a: .85 }); }
  tracer(from, to) { const o = this.tr[this.ti++ % 6]; o.position.copy(from).lerp(to, .5); o.scale.set(1, 1, from.distanceTo(to)); o.lookAt(to); o.life = 1; o.visible = true; }
  update(dt, h) {
    this.u.uH.value = h * .9; const [p, t, s] = ['position', 'tint', 'size'].map(k => this.g.attributes[k]);
    this.P.forEach((q, i) => { if (q.life <= 0) { s.array[i] = 0; t.array[i * 4 + 3] = 0; return; } q.life -= dt * q.d; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .05 && q.g > 0) { q.y = .05; q.vy *= -.3; } q.s += q.grow * dt; p.setXYZ(i, q.x, q.y, q.z); t.setXYZW(i, q.r, q.gg, q.b, Math.max(0, q.life) * q.a); s.array[i] = q.s; });
    p.needsUpdate = t.needsUpdate = s.needsUpdate = true;
    for (const o of this.tr) if (o.visible) { o.life -= dt * 9; o.material.opacity = Math.max(0, o.life); if (o.life <= 0) o.visible = false; }
  }
}
