import { THREE } from './core.js';
import { World } from './world.js';
import { FX } from './fx.js';
import { Game, LEVELS } from './game.js';
import * as A from './audio.js';

const $ = s => document.querySelector(s), body = document.body;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('dc.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('dc.' + k, JSON.stringify(v)); } catch { } } };
Object.assign(A.opts, store.get('opts', {}));
let level = store.get('level', 'normal'), unlocked = store.get('unlocked', 1), stage = 1, timer = 0;

const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, .1, 600), hud = $('#rings'), cx = hud.getContext('2d');
let W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), q = Math.min(dpr, 1.75);

const show = id => { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); body.dataset.screen = id || 'play'; };
const flashEl = (el, cls, txt, sub) => { el.classList.remove(cls); if (txt !== undefined) el.firstElementChild ? (el.children[0].textContent = txt, el.children[1].textContent = sub || '') : el.textContent = txt; void el.offsetWidth; el.classList.add(cls); };
const best = s => store.get('best' + s, 0), fmt = n => n.toLocaleString('en-IN');
const ui = {
  hud(g) { $('#score').textContent = fmt(g.score); $('#hp i').style.transform = `scaleX(${g.hp / 100})`; $('#hp').classList.toggle('low', g.hp <= 30); const m = 1 + Math.min(4, Math.floor(g.combo / 8)); $('#combo').textContent = g.combo > 1 ? `${g.combo} hits${m > 1 ? `  x${m}` : ''}` : ''; },
  boss(b) { $('#boss').classList.toggle('on', !!b); if (b) { $('#boss span').textContent = b.name; $('#boss i').style.transform = `scaleX(${b.hp / b.max})`; } },
  msg(id, a, b) { for (const o of ['banner', 'flash', 'warn']) $('#' + o).classList.remove('go'); flashEl($('#' + id), 'go', a, b); }, banner(a, b) { $('#banner').style.setProperty('--fs', Math.min(15, 128 / a.length) + 'vw'); ui.msg('banner', a, b); }, flash(s) { ui.msg('flash', s); }, warn(s) { ui.msg('warn', s); }, hint(s) { flashEl($('#hint'), 'go', s); }, hurt() { flashEl($('#hurt'), 'go'); },
  askContinue() { show('cont'); let n = 9; $('#count').textContent = n; clearInterval(timer); timer = setInterval(() => { if (document.hidden) return; n--; $('#count').textContent = n; if (n <= 0) { clearInterval(timer); ui.results(game, true); } }, 1000); },
  results(g, lost) {
    clearInterval(timer); g.state = 'done'; A.setMusic(null); A.engine(false); const acc = g.shots ? Math.round(g.hits / g.shots * 100) : 0, nb = g.score > best(g.stage); if (nb) store.set('best' + g.stage, g.score);
    if (!lost && g.stage === 1 && unlocked < 2) store.set('unlocked', unlocked = 2);
    const rank = lost ? '–' : (g.continues ? 'C' : g.hp > 75 && acc > 85 ? 'S' : g.hp > 40 && acc > 70 ? 'A' : 'B');
    $('#rtitle').textContent = lost ? 'Convoy lost' : (g.stage === 1 ? 'Triceratops captured' : 'T. rex captured'); $('#rank').textContent = rank; $('#rscore').textContent = fmt(g.score); $('#rnew').textContent = nb ? 'New best' : 'Best ' + fmt(best(g.stage));
    $('#racc').textContent = acc + '%'; $('#rcombo').textContent = g.best; $('#rhp').textContent = Math.round(g.hp) + '%'; $('#next').hidden = lost || g.stage === 2; $('#again').className = $('#next').hidden ? 'btn main mid' : 'btn mid'; show('done');
  },
};
const world = new World(scene), fx = new FX(scene, camera), game = new Game({ scene, camera, world, fx, ui });

function resize() {
  W = innerWidth; H = innerHeight; renderer.setPixelRatio(q); renderer.setSize(W, H, false); hud.width = W * dpr; hud.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  camera.aspect = W / H; camera.fov = Math.min(76, Math.max(50, 2 * Math.atan(Math.tan(.36) / camera.aspect) * 180 / Math.PI)); camera.updateProjectionMatrix(); game.w = W; game.h = H;
}
addEventListener('resize', resize); resize();

function drawRings() {
  cx.clearRect(0, 0, W, H); if (game.state !== 'play' && game.state !== 'paused') return;
  cx.textAlign = 'center'; cx.textBaseline = 'middle';
  for (const t of game.targets) {
    if (!t.vis) continue; const k = t.t / t.T, r = t.px * (1 + t.pulse * .16), col = t.kind === 'bonus' ? '#ffd23c' : t.kind === 'heal' ? '#6ff0c0' : k < .5 ? '#7dffe6' : k < .78 ? '#ffb52e' : '#ff4a36';
    cx.globalAlpha = .5; cx.fillStyle = '#0c1410'; cx.beginPath(); cx.arc(t.x, t.y, r * .62, 0, 7); cx.fill(); cx.globalAlpha = 1;
    cx.lineWidth = 7; cx.strokeStyle = 'rgba(8,14,11,.55)'; cx.beginPath(); cx.arc(t.x, t.y, r, 0, 7); cx.stroke();
    cx.lineWidth = 4.5; cx.strokeStyle = col; cx.beginPath(); cx.arc(t.x, t.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); cx.stroke();
    if (t.kind === 'hit') { cx.lineWidth = 2; cx.globalAlpha = .75; cx.beginPath(); cx.arc(t.x, t.y, r + 26 * (1 - k), 0, 7); cx.stroke(); cx.globalAlpha = 1; }
    cx.fillStyle = t.pulse > .5 ? '#fff' : col; cx.font = `900 ${Math.round(r * .8)}px "Roboto Condensed","sans-serif-condensed","Arial Narrow",sans-serif`; cx.fillText(t.kind === 'heal' ? '+' : t.hits, t.x, t.y + 1);
  }
  for (const p of game.pops) { cx.globalAlpha = 1 - Math.max(0, p.t - .5) / .4; cx.font = '900 19px "Roboto Condensed","sans-serif-condensed","Arial Narrow",sans-serif'; const y = p.y - 14 - p.t * 48, x = Math.min(W - 60, Math.max(60, p.x)); cx.lineWidth = 4; cx.strokeStyle = 'rgba(0,0,0,.6)'; cx.strokeText(p.s, x, y); cx.fillStyle = p.c; cx.fillText(p.s, x, y); } cx.globalAlpha = 1;
}

let last = 0, slowFrames = 0, frames = 0, manual = false;
function frame(t) {
  if (manual) return; requestAnimationFrame(frame); const raw = (t - last) / 1000 || 0; last = t; if (document.hidden) return;
  game.update(Math.min(.05, raw)); renderer.render(scene, camera); drawRings();
  // Drop resolution on phones that cannot hold about 45 fps.
  if (raw < .2) { frames++; if (raw > .0225) slowFrames++; if (frames >= 90) { if (slowFrames > 45 && q > .7) { q = Math.max(.7, q * .82); resize(); } frames = slowFrames = 0; } }
}
requestAnimationFrame(frame);

// ---------- input ----------
let hold = null;
const fire = e => { game.tap(e.clientX, e.clientY); };
const stopHold = () => { clearInterval(hold?.i); hold = null; };
$('#rings').addEventListener('pointerdown', e => { A.unlock(); fire(e); stopHold(); hold = { id: e.pointerId, e }; hold.i = setInterval(() => game.state === 'play' ? fire(hold.e) : stopHold(), 190); });
addEventListener('pointermove', e => { if (hold && e.pointerId === hold.id) hold.e = e; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (hold && e.pointerId === hold.id) stopHold(); });
addEventListener('contextmenu', e => e.preventDefault());

function title() { stopHold(); clearInterval(timer); game.attract(); refresh(); show('title'); }
function refresh() {
  $('#levels').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === level));
  for (const s of [1, 2]) { const b = $('#s' + s), ok = s <= unlocked; b.disabled = !ok; b.querySelector('small').textContent = !ok ? 'Clear stage 1 first' : best(s) ? 'Best ' + fmt(best(s)) : 'Not played yet'; }
  document.querySelectorAll('[data-opt]').forEach(b => { b.setAttribute('aria-pressed', A.opts[b.dataset.opt]); });
}
function play(s) { stage = s; document.querySelectorAll('.msg').forEach(m => m.classList.remove('go')); show(null); game.start(s, level); }
function pause() { if (game.state !== 'play') return; stopHold(); game.state = 'paused'; A.engine(false); A.suspend(true); show('pause'); }
function resume() { game.state = 'play'; A.suspend(false); A.engine(true); show(null); }
body.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; A.unlock(); const d = b.dataset; if (b.id !== 'pausebtn') A.sfx('ui');
  if (d.l) { level = d.l; store.set('level', level); refresh(); } else if (d.opt) { A.opts[d.opt] = !A.opts[d.opt]; store.set('opts', A.opts); A.apply(); refresh(); if (d.opt === 'haptics') A.buzz(60); }
  else ({ s1: () => play(1), s2: () => play(2), pausebtn: pause, resume, restart: () => { A.suspend(false); play(stage); }, quit: () => { A.suspend(false); title(); }, yes: () => { clearInterval(timer); show(null); game.resumeAfterContinue(); }, no: () => ui.results(game, true), next: () => play(2), again: () => play(stage), home: title })[b.id]?.();
});
// Called by the Android shell.
window.onAppPause = () => { pause(); A.suspend(true); };
window.onAppResume = () => { if (game.state !== 'paused') A.suspend(false); };
window.onBack = () => { const s = body.dataset.screen; if (s === 'play') pause(); else if (s === 'pause') resume(); else if (s === 'title') window.Android?.exit(); else title(); };
document.addEventListener('visibilitychange', () => document.hidden ? window.onAppPause() : window.onAppResume());
refresh(); show('title');

// Test hook: lets the automated playthrough step time by hand.
window.__dc = { game, ui, play, manual() { manual = true; }, draw() { renderer.render(scene, camera); drawRings(); }, info: () => renderer.info.render, LEVELS };
