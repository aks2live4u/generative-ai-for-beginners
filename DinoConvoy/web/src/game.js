// Rules, enemies and the two stage scripts.
// Stage scripts are generators: `yield 1.5` waits seconds, `yield () => cond` waits for a condition.
import { THREE, toScreen, bentWorld, rnd, pick, clamp, lerp, ease } from './core.js';
import * as M from './models.js';
import { sfx, buzz, setMusic, engine } from './audio.js';

export const LEVELS = {
  easy: { label: 'Easy', time: 1.45, dmg: .55, pts: .7 },
  normal: { label: 'Normal', time: 1, dmg: 1, pts: 1 },
  hard: { label: 'Hard', time: .74, dmg: 1.35, pts: 1.5 },
};
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();

export class Game {
  constructor({ scene, camera, world, fx, ui }) {
    Object.assign(this, { scene, camera, world, fx, ui });
    this.w = 400; this.h = 800; this.state = 'title'; this.actors = []; this.targets = []; this.pops = [];
    this.rig = M.rig(); scene.add(this.rig.root);
    this.shake = 0; this.kick = 0; this.time = 0; this.ts = 1; this.slow = 0; this.aim = { x: 0, y: 0 }; this.camYaw = 0; this.camPitch = 0; this.focus = null;
    this.cache = {}; this.attract();
  }
  // Models are heavy to build, so finished ones are kept and reused.
  take(kind) { const l = this.cache[kind] ??= [], m = l.pop() || (kind === 'raptor' || kind === 'night' || kind === 'rex' ? M.theropod(kind) : kind === 'trike' ? M.trike() : kind === 'ptero' ? M.ptero() : kind === 'jeep' ? M.jeep() : kind === 'heli' ? M.heli() : kind === 'cage' ? M.cage() : kind === 'med' ? M.medDrone() : M.wreck(kind)); m.kind = kind; m.root.visible = true; m.root.rotation.set(0, 0, 0); m.root.position.set(0, 0, 0); m.open = m.lean = m.low = 0; this.scene.add(m.root); return m; }
  give(m) { this.scene.remove(m.root); (this.cache[m.kind] ??= []).push(m); }
  spawn(kind, update, o = {}) { const a = { m: this.take(kind), t: 0, ph: rnd(6), run: 11, update, ...o }; a.pos = a.m.root.position; a.rot = a.m.root.rotation; this.actors.push(a); return a; }
  kill(a) { if (a.dead) return; a.dead = true; this.give(a.m); this.targets = this.targets.filter(t => t.owner !== a); }
  clear() { [...this.actors].forEach(a => this.kill(a)); this.actors = []; this.targets = []; this.pops = []; this.script = null; this.boss = null; this.slow = 0; this.ts = 1; this.focus = null; this.ui.boss(null); }

  attract() {
    this.clear(); this.state = 'title'; this.world.set('jungle'); this.world.leaveRiver(); this.world.speed = 15; setMusic('calm'); engine(false);
    this.spawn('trike', (a) => { a.pos.set(1.5 + Math.sin(a.t * .4) * .5, 0, -11.5 + Math.sin(a.t * .3)); a.m.open = Math.max(0, Math.sin(a.t * .7)) * .5; }, { run: 9 });
    this.spawn('raptor', (a) => { a.pos.set(-2 + Math.sin(a.t * .6) * .4, 0, -7.6 + Math.sin(a.t * .5) * .8); a.m.open = Math.max(0, Math.sin(a.t * 1.3)) * .8; }, { run: 12 });
    this.spawn('raptor', (a) => { a.pos.set(-3.6 + Math.sin(a.t * .5) * .5, 0, -14); }, { run: 12 });
  }
  start(stage, level) {
    this.clear(); Object.assign(this, { stage, level, L: LEVELS[level], hp: 100, score: 0, combo: 0, best: 0, shots: 0, hits: 0, bossHp: 0, continues: 0, state: 'play', freeT: 0 });
    this.world.name = null; this.world.set(stage === 1 ? 'jungle' : 'station'); this.world.speed = 17; engine(true);
    this.convoy = null; this.script = (stage === 1 ? this.stage1() : this.stage2()); this.wait = 0; this.ui.hud(this);
  }
  resumeAfterContinue() { this.hp = 100; this.combo = 0; this.score = Math.floor(this.score / 2); this.continues++; for (const t of this.targets) t.t = 0; this.state = 'play'; engine(true); this.ui.hud(this); }

  // ---------- targets and shooting ----------
  target(owner, anchor, hits, T, o = {}) {
    const t = { owner, anchor, hits, max: hits, T: o.kind === 'bonus' || o.kind === 'heal' ? T : T * this.L.time, t: 0, r: o.r || .42, kind: 'hit', pulse: 0, ...o }; this.targets.push(t); return t;
  }
  place(t) { t.anchor.getWorldPosition(v1); const s = toScreen(v1, this.camera, this.w, this.h); t.x = clamp(s.x, 34, this.w - 34); t.y = clamp(s.y, 90, this.h - 120); t.vis = s.z > .5; t.px = clamp(t.r * this.h * .72 / Math.max(1, s.z), 25, 62) * (t.kind === 'bonus' ? 1.25 : 1); }
  /** Nudge overlapping rings apart so each one can be tapped. */
  spread() {
    for (let n = 0; n < 4; n++) for (let i = 0; i < this.targets.length; i++) for (let j = 0; j < i; j++) {
      const a = this.targets[i], b = this.targets[j]; if (!a.vis || !b.vis) continue;
      let dx = a.x - b.x, dy = a.y - b.y; const d = Math.hypot(dx, dy), m = a.px + b.px + 8; if (d >= m) continue;
      if (d < 1) { dx = 1; dy = 0; } const k = (m - d) / 2 / Math.max(1, d);
      for (const [t, s] of [[a, 1], [b, -1]]) { t.x = clamp(t.x + dx * k * s, 34, this.w - 34); t.y = clamp(t.y + dy * k * s, 90, this.h - 120); }
    }
  }
  tap(x, y) {
    if (this.state !== 'play') return;
    this.aim = { x: x / this.w * 2 - 1, y: 1 - y / this.h * 2 }; this.kick = 1; sfx('shot');
    let best = null, bd = 1e9;
    for (const t of this.targets) { if (t.done || !t.vis) continue; const d = Math.hypot(t.x - x, t.y - y); if (d < t.px + 20 && d < bd) { bd = d; best = t; } }
    if (this.targets.some(t => !t.done && t.vis)) this.shots++; 
    this.rig.muzzle.getWorldPosition(v1); const muzzle = v1.clone();
    if (!best) {
      this.camera.updateMatrixWorld(); const p = new THREE.Vector3(this.aim.x, this.aim.y, .5).unproject(this.camera).sub(this.camera.position).normalize().multiplyScalar(40).add(this.camera.position);
      this.fx.tracer(muzzle, p); this.fx.burst(muzzle, 3, { c: '#8ffff0', v: 1, s: .15, t: .2 });
      if (this.targets.some(t => !t.done && t.vis)) { if (this.combo > 4) this.pop(x, y, 'COMBO LOST', '#ff8a5c'); this.combo = 0; sfx('miss'); this.ui.hud(this); }
      return;
    }
    const t = best; t.anchor.getWorldPosition(v2); const at = v2.clone(); this.fx.tracer(muzzle, bentWorld(at, this.camera)); this.fx.hit(at);
    this.hits++; this.combo++; this.best = Math.max(this.best, this.combo); t.hits--; t.pulse = 1; buzz(12);
    const mult = 1 + Math.min(4, Math.floor(this.combo / 8)); this.add(10 * mult);
    if (t.owner?.flinch !== undefined) t.owner.flinch = 1;
    t.onHit?.(t);
    if (t.hits <= 0) { t.done = true; const q = 1 - t.t / t.T, pts = Math.round((t.kind === 'bonus' ? 400 : 100 + 150 * q) * mult / 10) * 10; this.add(pts); this.pop(t.x, t.y - 20, (q > .6 && t.kind === 'hit' ? 'QUICK! ' : '') + '+' + pts, q > .6 ? '#ffd23c' : '#fff'); sfx('lock'); t.onBreak?.(t); } else sfx('hit');
    this.ui.hud(this);
  }
  add(n) { this.score += Math.round(n * this.L.pts); }
  pop(x, y, s, c) { this.pops.push({ x, y, s, c, t: 0 }); }
  hurt(n) {
    if (this.state !== 'play') return; this.hp -= n * this.L.dmg; this.combo = 0; this.shake = 1; sfx('hurt'); buzz(160); this.ui.hurt(); this.ui.hud(this);
    if (this.hp <= 0) { this.hp = 0; this.ui.hud(this); this.state = 'continue'; engine(false); sfx('lose'); this.ui.askContinue(); }
  }
  bossHit(n) { if (!this.boss) return; this.boss.hp = Math.max(0, this.boss.hp - n); this.ui.boss(this.boss); }

  // ---------- enemies ----------
  raptor({ lane = 0, hits = 1, delay = 1, T = 2.6, from = 'road', kind = this.stage === 1 ? 'raptor' : 'night' } = {}) {
    const g = this, side = from === 'left' ? -1 : from === 'right' ? 1 : 0;
    const a = this.spawn(kind, (a, dt) => {
      if (a.mode === 'in') {
        const hold = -15; if (side) { const k = clamp(a.t / 1); a.pos.x = lerp(side * 11, lane, ease(k)); a.pos.y = Math.sin(k * Math.PI) * 1.9; a.rot.y = -side * (1 - k) * 1.1; a.pos.z = -14 - k; if (k >= 1) { a.mode = 'hold'; a.t = 0; } }
        else { a.pos.z += 24 * dt; a.pos.x = lane + Math.sin(a.t * 2 + a.ph0) * .5; if (a.pos.z >= hold) { a.mode = 'hold'; a.t = 0; } }
      } else if (a.mode === 'hold') { a.pos.x += (lane + Math.sin(a.t * 1.7 + a.ph0) * .7 - a.pos.x) * dt * 4; a.pos.y = 0; a.rot.y = 0; if (a.t > delay) { a.mode = 'attack'; a.t = 0; sfx('raptor'); a.z0 = a.pos.z; a.tg = g.target(a, rnd() < .6 ? a.m.A.chest : a.m.A.head, hits, T, { onBreak: () => down(a), onExpire: () => { a.mode = 'leap'; a.t = 0; a.from = a.pos.clone(); } }); } }
      else if (a.mode === 'attack') { const k = clamp(a.tg.t / a.tg.T); a.pos.z = lerp(a.z0, -6.2, k); a.pos.x += (lane * lerp(1, .55, k) + Math.sin(a.t * 3 + a.ph0) * .45 - a.pos.x) * dt * 5; a.m.open = .25 + k * .5; }
      else if (a.mode === 'leap') { const k = a.t / .42; a.pos.lerpVectors(a.from, v1.set(a.from.x * .25, .3, -2.4), Math.min(1, k)); a.pos.y = Math.sin(Math.min(1, k) * 2.2) * 1.0; a.m.open = 1; a.m.lean = -.3; if (k >= 1) { g.hurt(11); a.mode = 'down'; a.t = 0; a.vy = 5; a.vx = a.pos.x >= 0 ? 6 : -6; a.spin = 5; } }
      else { a.vy -= 17 * dt; a.pos.y += a.vy * dt; a.pos.x += a.vx * dt; a.pos.z -= g.world.speed * dt * .85; if (a.pos.y < 0) { a.pos.y = 0; a.vy *= -.35; a.vx *= .5; g.fx.dust(a.pos, 3); } if (a.t < .6) { a.rot.z += a.spin * dt * Math.sign(a.vx) * -.5; } a.m.open = .4; a.run = 3; if (a.pos.z < -80) g.kill(a); }
    }, { mode: 'in', ph0: rnd(6), flinch: 0, run: 14 });
    const down = a => { a.mode = 'down'; a.t = 0; a.vy = 6; a.vx = (a.pos.x >= 0 ? 1 : -1) * rnd(3, 5); a.spin = 6; a.gone = true; g.stars(a); sfx('raptor'); };
    a.pos.set(side ? side * 11 : lane, 0, side ? -14 : -70); a.rot.z = 0; a.m.lean = 0; return a;
  }
  stars(a) { a.m.root.getWorldPosition(v1); v1.y += 1.6; this.fx.burst(v1, 14, { c: ['#ffd23c', '#fff3c4', '#8ffff0'], v: 4, s: .24, t: .8, g: 3 }); }
  ptero({ x = 0, hits = 1, T = 2.6 } = {}) {
    const g = this, s = pick([-1, 1]); sfx('raptor');
    const a = this.spawn('ptero', (a, dt) => {
      if (a.mode === 'dive') { const k = clamp(a.tg.t / a.tg.T); a.pos.set(lerp(s * 9, x, ease(k)) + Math.sin(a.t * 2) * .5, lerp(8.5, 2.6, k * k), lerp(-34, -6, k)); a.rot.z = -s * (1 - k) * .5; a.m.open = k; a.ph += dt * 4; }
      else if (a.mode === 'hit') { a.pos.z += 18 * dt; a.pos.y -= 1.5 * dt; if (a.pos.z > -1.6) { g.hurt(9); g.kill(a); } }
      else { a.vy -= 16 * dt; a.pos.y = Math.max(.2, a.pos.y + a.vy * dt); a.pos.z -= 15 * dt; a.pos.x += s * 3 * dt; a.rot.z += dt * 7 * (a.pos.y > .3); if (a.pos.z < -80) g.kill(a); }
    }, { mode: 'dive', run: 9 });
    a.tg = this.target(a, a.m.A.chest, hits, T, { onBreak: () => { a.mode = 'fall'; a.gone = true; a.vy = 3; g.stars(a); }, onExpire: () => a.mode = 'hit' }); return a;
  }
  throwThing({ kind = 'crate', from, x = 0, hits = 2, T = 2.4, dmg = 14, slow = 0 }) {
    const g = this, p0 = from.clone(), sp = [rnd(-3, 3), rnd(-2, 2), rnd(-3, 3)], base = kind === 'jeep' ? 0 : .3;
    const a = this.spawn(kind, (a, dt) => {
      if (a.mode === 'fly') { const k = clamp(a.tg.t / a.tg.T); a.pos.set(lerp(p0.x, x, k), lerp(p0.y, 1.7, k) + Math.sin(k * Math.PI) * 3.4 - base, lerp(p0.z, -4.2, k)); a.rot.x += sp[0] * dt; a.rot.y += sp[1] * dt; a.rot.z += sp[2] * dt; }
      else if (a.mode === 'crash') { a.pos.z += 22 * dt; if (a.pos.z > -2.6) { g.fx.boom(a.pos); sfx('boom'); g.hurt(dmg); g.kill(a); } }
      else { a.vy -= 18 * dt; a.pos.y = Math.max(.6, a.pos.y + a.vy * dt); a.pos.x += a.vx * dt; a.pos.z -= 16 * dt; a.rot.x += 5 * dt; a.rot.z += 3 * dt; if (a.pos.z < -85) g.kill(a); }
    }, { mode: 'fly' });
    a.pos.copy(p0);
    a.tg = this.target(a, a.m.A.mid, hits, T, { r: .6, onBreak: () => { a.pos.y += 0; g.fx.boom(a.pos); sfx('boom'); g.shake = .5; a.gone = true; if (kind === 'jeep') { a.mode = 'off'; a.vy = 6; a.vx = 9; } else g.kill(a); }, onExpire: () => a.mode = 'crash' });
    if (slow) this.slowmo(slow, .5); return a;
  }
  medkit() {
    const g = this, s = pick([-1, 1]), a = this.spawn('med', (a, dt) => { a.m.spin(dt); a.pos.set(s * lerp(5.5, -5.5, a.t / 5), 4.3 + Math.sin(a.t * 3) * .4, -10); if (a.t > 5) g.kill(a); }, { sky: true });
    this.target(a, a.m.A.mid, 1, 5, { kind: 'heal', r: .6, onBreak: () => { g.hp = Math.min(100, g.hp + 25); sfx('heal'); g.fx.burst(a.pos, 20, { c: ['#2fb8a4', '#fff'], v: 4, s: .25, t: .7, g: 2 }); g.kill(a); g.ui.hud(g); } });
  }
  slowmo(sec, f = .35) { this.slow = sec; this.slowF = f; }
  *wave(list) { const as = []; for (const e of list) { yield e.after ?? .5; as.push(e.air ? this.ptero(e) : this.raptor(e)); } yield () => as.every(a => a.dead || a.gone || a.mode === 'down'); yield .5; }

  // ---------- bosses ----------
  makeBoss(kind, name, x) {
    const g = this, H = this.boss = { name, hp: 100, max: 100 };
    const a = H.a = this.spawn(kind, (a, dt) => {
      a.pos.x += (a.tx + Math.sin(a.t * .9) * a.sway - a.pos.x) * dt * a.k; a.pos.z += (a.tz - a.pos.z) * dt * a.k; a.pos.y += (a.ty - a.pos.y) * dt * 6;
      a.rot.y += (a.ry - a.rot.y) * dt * 4; a.rot.z += (a.rz - a.rot.z) * dt * 5; a.rot.x += (a.rx - a.rot.x) * dt * 5;
      a.m.open += (a.jaw - a.m.open) * dt * 7; a.m.low += (a.low - a.m.low) * dt * 5; a.m.lean += (a.lean - a.m.lean) * dt * 5;
      a.foot = Math.sin(a.ph) > 0; if (a.foot !== a.lf) { a.lf = a.foot; if (a.amt > .5) { const n = clamp(1 - (-a.pos.z - 6) / 30); g.shake = Math.max(g.shake, .28 * n); if (n > .2) sfx('thud'); g.ground(a.pos, 4); } }
    }, { tx: 0, tz: -20, ty: 0, ry: 0, rx: 0, rz: 0, jaw: 0, low: 0, lean: 0, sway: .8, k: 2.2, flinch: 0, amt: 1, run: kind === 'rex' ? 8.5 : 10 });
    a.pos.set(x, 0, -30); a.tx = 0; this.ui.boss(H); return a;
  }
  ground(p, n) { this.world.inRiver ? this.fx.splash(p, n) : this.fx.dust(p, n, this.stage === 2 ? '#8f98a8' : '#b79a70'); }
  roar(a, s) { a.jaw = 1; a.lean = -.2; sfx(s); this.shake = Math.max(this.shake, .7); buzz(250); }
  *calm(a, t) { yield t; a.jaw = 0; a.lean = 0; }
  /** Charge: break every target before it reaches the truck. */
  *charge(a, anchors, hits, T, { near = -7.2, snd = 'trike', dmg = 18 } = {}) {
    this.roar(a, snd); yield* this.calm(a, .9);
    let left = anchors.length, late = false; a.low = 1; a.sway = .3; const z0 = a.pos.z, ts = anchors.map((n, i) => this.target(a, a.m.A[n], hits, T + i * .25, { onHit: () => this.bossHit(.8), onBreak: () => { left--; this.bossHit(3); }, onExpire: () => late = true }));
    a.k = 5; yield () => { const k = clamp(ts[0].t / ts[0].T); if (!ts[0].done) a.tz = lerp(z0, near, k); a.jaw = k * .5; return left === 0 || late; };
    a.k = 2.2; a.low = 0;
    if (late) { this.targets = this.targets.filter(t => t.owner !== a); a.k = 9; a.tz = near + 3.4; a.jaw = 1; yield .28; this.hurt(dmg); this.fx.boom(v2.set(0, 1.4, -3), .5); a.jaw = 0; a.k = 1.6; a.tz = -20; a.sway = .8; yield 1.5; return false; }
    yield* this.stun(a); return true;
  }
  /** Stunned: free hits on a golden target. */
  *stun(a, s = 2.6) {
    sfx('boom'); this.slowmo(.5); this.shake = .8; this.ui.flash('STUNNED!'); a.amt = .12; a.rz = .26; a.ry = .5; a.tz = Math.min(a.pos.z - 2, -9.5); a.jaw = .8; a.sway = 0; this.ground(a.pos, 12); this.stars(a);
    const t = this.target(a, a.m.A.head, 14, s, { kind: 'bonus', r: .7, onHit: () => this.bossHit(1.1), onBreak: () => this.bossHit(5) });
    yield () => t.done; a.amt = 1; a.rz = 0; a.ry = 0; a.jaw = 0; a.sway = .8; a.tz = -20; yield 1.3;
  }
  *capture(a, scale, big) {
    this.boss = null; this.ui.boss(null); this.ui.banner('BRING IT IN', 'Shoot the four cage locks'); this.roar(a, big); yield* this.calm(a, 1);
    const g = this, heli = this.spawn('heli', (h, dt) => { h.m.spin(dt); const c = h.c; h.pos.set(c.x, c.y + 8.4 * scale + 1.3, c.z); }, { sky: true }), cg = this.spawn('cage', () => { }, { sky: true });
    cg.m.root.scale.setScalar(scale); heli.c = cg.pos; cg.pos.set(9, 16, -40); const Z = -12 - (scale - 1) * 7, Y = 5.4 * scale;
    let fall = false; cg.update = (c, dt) => { if (fall) return; c.pos.x += (a.pos.x - c.pos.x) * dt * 1.6; c.pos.y += (Y + Math.sin(c.t * 1.4) * .25 - c.pos.y) * dt * 1.6; c.pos.z += (Z - c.pos.z) * dt * 1.6; c.rot.z = Math.sin(c.t * 1.1) * .05; };
    a.tz = Z - .3; a.sway = .4; this.focus = { y: 2.6 * scale }; yield 2.4;
    for (; ;) {
      let left = 4, late = false; cg.m.locks.forEach((l, i) => { l.visible = true; g.target(cg, l, 3, 6.4 + i * .2, { r: .5, onBreak: () => { left--; l.visible = false; sfx('hit'); }, onExpire: () => late = true }); });
      yield () => left === 0 || late;
      if (left === 0) break;
      this.targets = []; a.k = 9; a.tz = -5.5 * scale; a.jaw = 1; sfx(big); yield .35; this.hurt(16); a.k = 2.2; a.jaw = 0; a.tz = Z - .3; yield 1.6; this.ui.flash('AGAIN!');
    }
    this.targets = []; fall = true; this.slowmo(1.0, .35); const y0 = cg.pos.y; let t = 0; a.sway = 0; a.tx = cg.pos.x; a.k = 8; a.tz = cg.pos.z; heli.c = cg.pos.clone();
    yield () => { t += this.dt; cg.rot.z = 0; cg.pos.y = Math.max(0, y0 - 14 * t * t * scale); return cg.pos.y <= 0; };
    sfx('clang'); this.shake = 1.3; buzz(300); for (let i = -2; i < 3; i++) this.ground(v2.set(cg.pos.x + i * scale, .2, cg.pos.z + 3 * scale), 8);
    a.amt = .15; a.jaw = .5; this.world.speed = 0; engine(false); this.ui.flash('CAPTURED!'); setMusic(null); sfx('win'); yield 2.6; a.jaw = 0; yield .6;
    this.add(2000 + Math.round(this.hp) * 20); this.finish();
  }
  finish() { this.state = 'done'; this.focus = null; this.ui.results(this); }

  *stage1() {
    const ui = this.ui; setMusic('chase'); this.convoy = this.spawn('jeep', (a, dt) => { a.m.spin(dt * 30); a.pos.set(3 + Math.sin(a.t * .8) * .25, Math.abs(Math.sin(a.t * 11)) * .05, -13 + Math.sin(a.t * .5) * 1.4); a.rot.y = -.06 + Math.sin(a.t * .8) * .05; if (rnd() < .2) this.ground(a.pos, 1); });
    this.convoy.pos.set(3, 0, -13);
    yield .6; ui.banner('STAGE 1', 'Jungle River'); yield 2.6; ui.hint('Tap the rings before they close'); yield .4;
    yield* this.wave([{ lane: -.8, delay: .4, T: 3.6 }]);
    yield* this.wave([{ lane: -2, T: 3.1 }, { lane: .8, T: 3.1, after: .8 }]);
    ui.hint('The number is how many hits it needs');
    yield* this.wave([{ lane: -2.2, from: 'left', hits: 2, T: 3 }, { lane: 0, hits: 2, T: 3.2, after: 1 }]);
    yield* this.wave([{ air: 1, x: -1, T: 3 }, { air: 1, x: 1.2, T: 3, after: .7 }, { lane: -1, hits: 2, after: .6 }]);
    this.medkit();
    yield* this.wave([{ lane: -2.6, from: 'left', T: 2.6 }, { lane: 1.6, from: 'right', T: 2.6, after: .5 }, { lane: -.6, hits: 3, after: .5, T: 3.1 }]);
    // The Triceratops smashes in and flips the convoy jeep at us.
    this.world.leaveRiver(); yield 1.2; ui.warn('SOMETHING BIG IS COMING'); this.shake = .4; sfx('thud'); yield .8; sfx('thud'); this.shake = .6; yield .7; setMusic('boss');
    const a = this.makeBoss('trike', 'TRICERATOPS', 14); a.k = 3; a.tx = 2.4; a.tz = -16.5; a.ry = 0; a.low = 1; this.roar(a, 'trike'); yield* this.calm(a, 1.2); a.low = 0;
    const from = this.convoy.pos.clone(); this.kill(this.convoy); this.convoy = null; sfx('boom'); this.fx.boom(from); this.shake = 1; ui.flash('JEEP!');
    const j = this.throwThing({ kind: 'jeep', from, x: .3, hits: 6, T: 2.7, dmg: 20, slow: 1.1 }); a.tx = 0; a.tz = -21; yield () => j.dead || j.gone; yield 1.2; ui.banner('TRICERATOPS', 'Break every ring to stop the charge');
    yield 1.8; let n = 0; const sets = [['hornL', 'hornR'], ['hornL', 'nose', 'hornR'], ['legL', 'legR', 'nose'], ['hornL', 'legR', 'hornR', 'legL']];
    while (this.boss.hp > 0) {
      yield* this.charge(a, sets[Math.min(n, 3)], n < 1 ? 2 : 3, [4.6, 4.8, 4.4][Math.min(n, 2)] + (n > 2 ? .4 : 0)); n++;
      if (this.boss.hp <= 0) break; if (n === 2 || this.hp < 40) this.medkit();
      yield* this.wave(n % 2 ? [{ air: 1, x: -1.4, T: 2.6 }, { air: 1, x: 1.4, T: 2.6, after: .5 }] : [{ lane: -2.4, from: 'left', T: 2.4 }, { lane: 2.4, from: 'right', T: 2.5, after: .4 }]);
    }
    yield* this.capture(a, 1.15, 'trike');
  }
  *stage2() {
    const ui = this.ui; setMusic('chase'); yield .6; ui.banner('STAGE 2', 'Ruined Station'); this.world.flash = 1; sfx('thunder'); yield 2.6;
    yield* this.wave([{ lane: -1.6, T: 2.8, hits: 2 }, { lane: 1.6, T: 2.8, hits: 2, after: .6 }]);
    yield* this.wave([{ air: 1, x: 0, T: 2.6 }, { lane: 2.2, from: 'right', T: 2.4, after: .4 }, { lane: -2.2, from: 'left', T: 2.4, after: .6 }]);
    ui.flash('LOOK OUT!'); for (const k of ['barrel', 'crate', 'barrel']) { this.throwThing({ kind: k, from: new THREE.Vector3(rnd(-4, 4), 1, -34), x: rnd(-1.4, 1.4), hits: 1, T: 2.4, dmg: 9 }); yield .75; }
    yield 1.8; this.medkit();
    yield* this.wave([{ lane: 0, hits: 3, T: 3 }, { lane: -2.4, hits: 2, after: .3, T: 2.8 }, { lane: 2.4, hits: 2, after: .5, T: 2.9 }, { air: 1, x: -.6, after: .7 }]);
    setMusic(null); ui.warn('IT IS RIGHT BEHIND YOU'); for (let i = 0; i < 4; i++) { sfx('thud'); this.shake = .25 + i * .2; yield .75 - i * .08; } this.world.flash = 1.2; sfx('thunder'); setMusic('boss');
    const a = this.makeBoss('rex', 'TYRANNOSAURUS', 16); a.k = 2.4; a.tz = -19; this.roar(a, 'rex'); yield* this.calm(a, 2); ui.banner('T. REX', 'It gets faster as it weakens'); yield 1.4;
    let n = 0; const sets = [['jaw', 'eyeL'], ['eyeL', 'eyeR', 'chest'], ['legL', 'legR', 'jaw'], ['eyeL', 'chest', 'eyeR', 'legL']], o = { near: -11, snd: 'rex', dmg: 21 };
    while (this.boss.hp > 0) {
      const rage = 1 - (1 - this.boss.hp / 100) * .25; a.run = 8.5 / rage;
      yield* this.charge(a, sets[n % 4], 3, (n % 4 === 3 ? 5.2 : 4.6) * rage, o); if (this.boss.hp <= 0) break;
      ui.flash('INCOMING!'); a.tz = -24; for (let i = 0; i < 3 + (n > 1); i++) { a.jaw = .4; a.lean = .25; this.throwThing({ kind: pick(['car', 'barrel', 'crate']), from: new THREE.Vector3(a.pos.x, 2, a.pos.z + 3), x: [-1.3, 1.2, 0, .8][i], hits: i % 2 ? 1 : 2, T: 2.7 * rage, dmg: 11 }); yield .4; a.lean = 0; a.jaw = 0; yield .55; }
      yield 2; if (n === 1 || this.hp < 40) this.medkit();
      if (n % 2) { // Jaws fill the screen.
        this.roar(a, 'rex'); ui.flash('SHOOT THE MOUTH!'); a.k = 3.4; a.tz = -9.6; a.sway = .2; a.lean = .2; yield .7; let r = null; const t = this.target(a, a.m.A.jaw, 12, 3.7, { r: .8, onHit: () => this.bossHit(.7), onBreak: () => r = 1, onExpire: () => r = 2 }); yield () => { a.jaw = .6 + Math.sin(this.time * 9) * .4; return r; };
        if (r === 1) yield* this.stun(a, 2.2); else { a.k = 9; a.tz = -7; yield .2; this.hurt(24); a.k = 2.2; a.tz = -20; a.jaw = 0; a.lean = 0; yield 1.2; } a.lean = 0;
      }
      n++;
    }
    yield* this.capture(a, 1.95, 'rex');
  }

  // ---------- frame ----------
  runScript(dt) {
    for (let guard = 0; this.script && this.state === 'play' && guard < 20; guard++) {
      if (typeof this.wait === 'number') { this.wait -= dt; dt = 0; if (this.wait > 0) return; } else if (!this.wait()) return;
      const r = this.script.next(); if (r.done) { this.script = null; return; } this.wait = r.value ?? 0;
    }
  }
  update(real) {
    if (this.state === 'continue' || this.state === 'paused') return;
    if (this.slow > 0) { this.slow -= real; this.ts += (this.slowF - this.ts) * Math.min(1, real * 14); } else this.ts += (1 - this.ts) * Math.min(1, real * 5);
    const dt = this.dt = real * this.ts; this.time += dt;
    this.world.update(dt); this.runScript(dt);
    for (const a of [...this.actors]) { if (a.dead) continue; a.t += dt; a.ph += dt * a.run * (a.amt ?? 1) * (this.world.speed || a.sky ? 1 : .4); a.update(a, dt); if (a.flinch > 0) { a.flinch = Math.max(0, a.flinch - dt * 6); } a.m.animate?.(a.ph, (a.amt ?? 1)); if (a.flinch > 0) a.m.root.position.z -= a.flinch * .05; if (a.mode === 'hold' || a.mode === 'attack') if (rnd() < dt * 9) this.ground(a.pos, 1); }
    this.actors = this.actors.filter(a => !a.dead);
    for (const t of [...this.targets]) { if (t.done) continue; t.t += dt; t.pulse = Math.max(0, t.pulse - real * 7); if (t.t >= t.T) { t.done = true; if (t.kind === 'hit') this.combo = 0; t.onExpire?.(t); if (this.state !== 'play') break; } }
    this.targets = this.targets.filter(t => !t.done);
    this.fx.update(dt, this.h); this.view(real);
    for (const t of this.targets) this.place(t);
    this.spread();
    this.pops = this.pops.filter(p => (p.t += real) < .9);
  }
  view(dt) {
    const c = this.camera, t = this.time, s = this.shake ** 2 * .35; this.shake = Math.max(0, this.shake - dt * 1.9); this.kick = Math.max(0, this.kick - dt * 8);
    const moving = this.world.speed ? 1 : 0, bx = Math.sin(t * 1.3) * .05 * moving, by = (Math.sin(t * 9) * .018 + Math.sin(t * 5.3) * .025) * moving; this.rig.root.visible = this.state !== 'title';
    this.rig.root.position.set(bx * .5, by, 0); this.rig.root.rotation.z = Math.sin(t * 1.1) * .012;
    this.camYaw += (this.aim.x * .05 - this.camYaw) * Math.min(1, dt * 5); this.camPitch += (this.aim.y * .025 + (this.focus ? this.focus.y * .055 : 0) - this.camPitch) * Math.min(1, dt * 3);
    if (this.state === 'title') { this.camYaw = Math.sin(t * .2) * .05; this.camPitch = .06; }
    c.position.set(bx + rnd(-s, s), 2.4 + by + rnd(-s, s), .2); c.rotation.set(-.075 + this.camPitch + rnd(-s, s) * .1 + this.kick * .004, -this.camYaw, Math.sin(t * .9) * .008 * moving + rnd(-s, s) * .12, 'YXZ'); c.updateMatrixWorld();
    const g = this.rig.gun; g.rotation.order = 'YXZ'; g.rotation.y += (-this.aim.x * .42 - g.rotation.y) * Math.min(1, dt * 26); g.rotation.x += (.14 + this.aim.y * .4 - g.rotation.x) * Math.min(1, dt * 26); g.position.z = -1.75 + this.kick * .1;
  }
}
