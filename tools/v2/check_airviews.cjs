const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/airviews.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/airviews.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    await p.waitForFunction(() => __v2.ctx.photo?.ready, {}, { timeout: 120000 });
    const step = (n) => p.evaluate((n) => __v2.step(0.05, n), n);
    const fly = async (keys, n) => {
      for (const key of keys) await p.keyboard.down(key);
      await step(n);
      for (const key of keys) await p.keyboard.up(key);
    };
    const start = await p.evaluate(() => {
      const v = __v2;
      v.setMode('walk');
      v.walk(976, 1074, 270, 0);
      v.ctx.avatar.setThird(false);
      v.ride.G.min = 720;
      v.setTod('day');
      v.ctx.weather?.set('sunny');
      v.step(0.04, 18);
      return [v.P.x, v.P.z, v.P.y];
    });
    const read = () =>
      p.evaluate(() => {
        const v = __v2,
          d = v.ctx.photo.drone;
        return {
          active: d?.active,
          xyz: d?.position.toArray(),
          p: [v.P.x, v.P.z, v.P.y],
          mode: v.ctx.getMode(),
          ret: d?.returning,
          txt: document.querySelector('#xph span:last-child')?.textContent,
        };
      });
    await p.keyboard.press('o');
    await step(36);
    console.log(start, await read());
    assert((await read()).active);
    await fly(['Shift', 'e', 'w'], 86);
    await step(9);
    const sky = await read();
    console.log(sky);
    assert(sky.xyz[1] > start[2] + 35);
    assert(Math.abs(sky.xyz[0] - start[0]) > 35);
    await fly(['ArrowDown'], 4);
    await p.waitForTimeout(750);
    await p.screenshot({ path: 'raw/qa1212/reno_aircraft.jpg' });
    await p.keyboard.press('v');
    await step(5);
    await p.keyboard.press('g');
    await p.keyboard.press('2');
    await p.keyboard.press('Space');
    await p.waitForFunction(async () => (await __v2.ctx.photo.count()) > 0, null, { timeout: 15000 });
    await p.screenshot({ path: 'raw/qa1212/reno_drone.jpg' });
    await p.keyboard.press('r');
    await step(10);
    assert((await read()).ret);
    await step(120);
    const at = await read();
    console.log(at);
    assert.equal(at.active, false);
    assert.equal(at.mode, 'walk');
    assert(Math.hypot(start[0] - at.p[0], start[1] - at.p[1]) < 0.2);
    await p.keyboard.press('k');
    await p.keyboard.press('o');
    await step(5);
    assert((await read()).active);
    await p.keyboard.press('Escape');
    await step(5);
    assert(!(await read()).active);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
