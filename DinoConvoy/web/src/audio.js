// All sound is synthesised, so the app ships no audio files.
let ac, out, music, noiseBuf, eng, timer, step = 0, next = 0, mood = null;
export const opts = { sound: true, music: true, haptics: true };
const T = () => ac.currentTime;
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  out = ac.createGain(); out.connect(comp); music = ac.createGain(); music.connect(comp);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = eng = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 46; f.type = 'lowpass'; f.frequency.value = 170; g.gain.value = 0; o.connect(f).connect(g).connect(out); o.start();
  const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 7; lg.gain.value = 5; l.connect(lg).connect(o.frequency); l.start();
  apply(); timer = setInterval(sched, 60);
}
export function apply() { if (!ac) return; out.gain.value = opts.sound ? .9 : 0; music.gain.value = opts.music ? .32 : 0; }
export function suspend(b) { if (ac) b ? ac.suspend() : ac.resume(); }
export function engine(on) { if (ac) eng.gain.setTargetAtTime(on ? .11 : 0, T(), .3); }
export function buzz(ms) { if (!opts.haptics) return; try { if (window.Android) window.Android.vibrate(ms); else navigator.vibrate?.(ms); } catch { } }
function tone(f0, f1, d, type = 'square', v = .2, dst = out, at = T()) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + d); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0008, at + d); o.connect(g).connect(dst); o.start(at); o.stop(at + d + .02); }
function hiss(d, f0, f1, v = .3, q = 1, type = 'bandpass', dst = out, at = T()) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + d); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0008, at + d); s.connect(f).connect(g).connect(dst); s.start(at, Math.random()); s.stop(at + d + .02); }
function growl(d, base, v) {
  const t = T(), g = ac.createGain(), f = ac.createBiquadFilter(), w = ac.createWaveShaper(), c = new Float32Array(256); for (let i = 0; i < 256; i++) c[i] = Math.tanh((i / 128 - 1) * 5); w.curve = c;
  f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(base * 4, t); f.frequency.linearRampToValueAtTime(base * 11, t + d * .3); f.frequency.linearRampToValueAtTime(base * 3, t + d);
  g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + d * .12); g.gain.setValueAtTime(v, t + d * .55); g.gain.exponentialRampToValueAtTime(.001, t + d);
  for (const k of [1, 1.51, 2.03]) { const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * k * .8, t); o.frequency.linearRampToValueAtTime(base * k * 1.5, t + d * .25); o.frequency.linearRampToValueAtTime(base * k * .6, t + d); l.frequency.value = 23 + k * 6; lg.gain.value = base * .35; l.connect(lg).connect(o.frequency); o.connect(w); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d); }
  w.connect(f).connect(g).connect(out); hiss(d * .9, base * 7, base * 3, v * .8, .7);
}
const S = {
  shot() { hiss(.09, 2600, 500, .22, .8); tone(720, 130, .08, 'square', .09); },
  hit() { tone(880, 1500, .06, 'triangle', .28); hiss(.05, 4200, 2500, .18); },
  lock() { tone(660, 1320, .1, 'square', .13); tone(990, 1980, .16, 'triangle', .2, out, T() + .06); },
  miss() { tone(170, 90, .1, 'triangle', .14); },
  hurt() { hiss(.4, 500, 70, .8, .5, 'lowpass'); tone(130, 34, .45, 'sawtooth', .35); },
  boom() { hiss(.8, 1300, 50, .9, .4, 'lowpass'); tone(110, 26, .7, 'sine', .7); },
  thud() { tone(75, 28, .28, 'sine', .55); hiss(.14, 260, 60, .4, .5, 'lowpass'); },
  raptor() { const p = .9 + Math.random() * .3; tone(520 * p, 1250 * p, .16, 'sawtooth', .1); tone(1250 * p, 380 * p, .32, 'sawtooth', .09, out, T() + .13); hiss(.35, 2100, 900, .16, 3); },
  trike() { growl(1.5, 74, .55); }, rex() { growl(2.3, 52, .85); },
  heal() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .18, 'triangle', .22, out, T() + i * .07)); },
  clang() { [310, 743, 1187].forEach(f => tone(f, f * .98, .9, 'square', .1)); S.boom(); },
  thunder() { hiss(2.2, 420, 40, .6, .4, 'lowpass'); }, ui() { tone(440, 700, .07, 'square', .09); },
  win() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, i === 4 ? .7 : .2, 'square', .13, out, T() + i * .13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * .97, .35, 'sawtooth', .12, out, T() + i * .22)); },
};
export function sfx(n) { if (ac && opts.sound && ac.state === 'running') try { S[n](); } catch { } }
export function setMusic(m) { mood = m; }
const BASS = { calm: [0, , , 0, , , 3, , 0, , , 0, , 5, 3,], chase: [0, , 0, 0, , 0, 3, , 0, , 0, 0, , 6, 5, 3], boss: [0, 0, 1, 0, 0, 0, 6, 0, 0, 0, 1, 0, 7, 6, 3, 1] };
function sched() {
  if (!ac || ac.state !== 'running' || !mood || !opts.music) { if (ac) next = T() + .05; return; }
  const bpm = { calm: 92, chase: 138, boss: 152 }[mood], d = 60 / bpm / 4; if (next < T() - .3) next = T();
  while (next < T() + .16) {
    const i = step++ % 16, bar = (step >> 4) % 4, n = BASS[mood][i], root = 41.2 * [1, 1, 1.19, .89][bar];
    if (n !== undefined) tone(root * 2 ** (n / 12), root * 2 ** (n / 12) * .98, d * 1.7, 'sawtooth', .34, music, next);
    if (mood !== 'calm' ? i % 4 === 0 : i % 8 === 0) tone(120, 34, .2, 'sine', .95, music, next);
    if ((mood === 'chase' && [3, 6, 11, 14].includes(i)) || (mood === 'boss' && [2, 3, 7, 10, 11, 14, 15].includes(i))) tone([210, 165, 140][i % 3], 80, .13, 'triangle', .6, music, next);
    if (i % 8 === 4 && mood !== 'calm') hiss(.13, 1900, 900, .5, .6, 'bandpass', music, next);
    if (i % 2 === 0) hiss(.03, 8000, 7000, .14, 1, 'highpass', music, next);
    if (mood === 'boss' && bar === 3 && i > 11) tone(root * 8 * 2 ** ([0, 1, 3, 6][i - 12] / 12), root * 8, d * 2, 'square', .13, music, next);
    next += d;
  }
}
