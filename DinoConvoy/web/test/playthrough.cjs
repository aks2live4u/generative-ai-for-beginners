// Plays both stages with a bot by stepping time by hand, then checks the losing path.
// Usage: node test/playthrough.cjs [screenshotDir]
const path = require('path'), { chromium } = require('playwright');
const shots = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (name, { stage, level, skill, unlocked = 2, at = [] }) => {
    const p = await b.newPage({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 1 }), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.addInitScript(u => localStorage.setItem('dc.unlocked', u), unlocked);
    await p.goto('file://' + path.resolve(__dirname, '../../app/src/main/assets/index.html'));
    await p.evaluate(({ stage, level, skill }) => {
      const d = window.__dc, g = d.game; d.manual(); d.play(stage); g.L = d.LEVELS[level];
      window.T = 0; let cd = 0;
      window.go = sec => { // skill = taps per second, 0 = never shoots
        const end = T + sec; while (T < end) { T += 1 / 60; g.update(1 / 60); cd -= 1 / 60; if (g.state === 'done' || g.state === 'continue') break;
          if (skill && cd <= 0) { const t = g.targets.filter(t => t.vis && t.t > .3).sort((a, b) => (a.kind !== 'hit') - (b.kind !== 'hit') || (a.T - a.t) - (b.T - b.t))[0]; if (t) { g.tap(t.x, t.y); cd = 1 / skill; } } }
        return { T: Math.round(T), state: g.state, hp: Math.round(g.hp), score: g.score, boss: g.boss?.hp?.toFixed(0), actors: g.actors.length };
      };
    }, { stage, level, skill });
    let r, i = 0;
    for (; i < 60; i++) { r = await p.evaluate(() => go(5)); if (shots && at.includes(i)) { await p.evaluate(() => { document.getAnimations().forEach(a => a.finish()); __dc.draw(); }); await p.screenshot({ path: `${shots}/${name}-${String(i * 5 + 5).padStart(3, '0')}.png` }); } if (r.state !== 'play') break; }
    const screen = await p.evaluate(() => document.body.dataset.screen); if (shots) { await p.evaluate(() => __dc.draw()); await p.screenshot({ path: `${shots}/${name}-end.png` }); }
    console.log(name, JSON.stringify(r), 'screen=' + screen, 'errors=' + JSON.stringify(errs.slice(0, 3))); await p.close(); return { ...r, screen, errs };
  };
  const all = [...Array(60).keys()], res = await Promise.all([
    run('stage1', { stage: 1, level: 'normal', skill: 5, at: all }), run('stage2', { stage: 2, level: 'normal', skill: 5, at: all }), run('idle', { stage: 1, level: 'normal', skill: 0 }),
    run('casual-easy', { stage: 1, level: 'easy', skill: 2.5 }), run('average', { stage: 2, level: 'normal', skill: 3.3 }), run('hard', { stage: 2, level: 'hard', skill: 5 })]);
  await b.close(); const ok = res[0].state === 'done' && res[1].state === 'done' && res[2].state === 'continue' && res.every(r => !r.errs.length);
  console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
})();
