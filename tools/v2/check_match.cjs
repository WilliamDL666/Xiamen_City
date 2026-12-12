const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/match.html', html);
(async () => {
  let browser = await chromium.launch({
    channel: 'msedge',
    args: ['--mute-audio', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1240, height: 760 } });
    let errors = [];
    p.on('pageerror', (e) => {
      if (errors.length < 3) console.error(e.stack);
      errors.push(e.message);
    });
    p.on('console', (m) => {
      if (
        (m.type() === 'error' || /合并失败|THREE.WebGL/.test(m.text())) &&
        !m.text().includes('Failed to load resource')
      )
        console.log(m.text().slice(0, 185));
    });
    const old = {
      av: 1,
      top: 'tee',
      bottom: 'pants',
      hairStyle: 'bob',
      hairColor: '#633a26',
      face: 'oval',
      topColor: '#20a584',
      bottomColor: '#f6e6ce',
      bag: 'backpack',
      bagColor: '#3668a0',
      w: 0.93,
      k: 1,
    };
    const { SLOTS, TYPES } = await import(
      'data:text/javascript;base64,' + fs.readFileSync('v2/decor_data.js').toString('base64')
    );
    const decor = Object.fromEntries(
      Object.keys(SLOTS).map((k, i) => [
        k,
        Object.fromEntries(
          SLOTS[k]
            .filter((s) => TYPES[s[2]].kind !== 'app')
            .map((s) => [s[0], ['luxe', 'chinese', 'modern', 'wood'][i]]),
        ),
      ]),
    );
    await p.addInitScript(
      ({ old, decor }) => {
        localStorage.setItem(
          'xm.homes',
          JSON.stringify({
            owned: ['jinshang', 'hupan', 'taiwan', 'shangcheng', 'lianban', 'dijing', 'conrad', 'bnb'],
            cur: 'jinshang',
          }),
        );
        localStorage.setItem('xm.jinshang', JSON.stringify({ pick: 'A', decor }));
        localStorage.setItem('xm.avatar', JSON.stringify(old));
        localStorage.setItem('xm.tut', JSON.stringify({ done: true, tips: { garage: true } }));
        localStorage.setItem('xm.sfx', '0');
        localStorage.setItem('xm.clock', '1160');
      },
      { old, decor },
    );
    await p.goto('http://qa1.localhost:8765/raw/qa1212/match.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    await p.waitForFunction(() => __v2.ctx.sports?.tracks?.some((t) => t.id === 'tyzx'), {}, { timeout: 100000 });
    await p.evaluate(() => {
      const v = __v2,
        t = v.ctx.sports.tracks.find((t) => t.id === 'tyzx');
      v.setMode('walk');
      v.ride.G.min = 720;
      v.setTod('day');
      v.walk(t.cx, t.cz, 0, 0);
      v.step(0.05, 15);
    });
    await p.waitForTimeout(1600);
    await p.keyboard.press('f');
    await p.waitForSelector('#xm-match', { timeout: 10000 });
    await p.waitForTimeout(700);
    await p.screenshot({ path: 'raw/qa1212/reno_ball.jpg' });
    const state = () =>
      p.evaluate(() => {
        let m = __v2.ctx.sports.match;
        return [m.players.length, m.time, m.selected.no, m.owner?.team, m.shots, m.half, m.end];
      });
    console.log(await state());
    assert.equal((await state())[0], 22);
    await p.keyboard.press('z');
    assert.equal(await p.evaluate(() => __v2.ctx.sports.match.subCount), 1);
    await p.keyboard.down('d');
    await p.keyboard.press('j');
    await p.waitForTimeout(1300);
    await p.keyboard.up('d');
    await p.evaluate(() => {
      const m = __v2.ctx.sports.match;
      m.place('点球', 0, 41.5, 0);
    });
    await p.keyboard.down('k');
    await p.waitForTimeout(350);
    await p.keyboard.up('k');
    await p.waitForTimeout(500);
    console.log(await state());
    assert.ok((await state())[4][0]);
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForTimeout(650);
    await p.screenshot({ path: 'raw/qa1212/reno_touch.jpg' });
    await p.evaluate(() => {
      __v2.ctx.sports.match.time = 149.99;
    });
    await p.waitForTimeout(420);
    assert.equal((await state())[5], 2);
    await p.evaluate(() => {
      __v2.ctx.sports.match.time = 299.99;
    });
    await p.waitForTimeout(420);
    assert.ok((await state())[6]);
    await p.keyboard.press('Escape');
    assert.ok(
      await p.evaluate(
        () => !__v2.ctx.cutscene && !__v2.ctx.sports.match && !document.body.classList.contains('xsport'),
      ),
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
