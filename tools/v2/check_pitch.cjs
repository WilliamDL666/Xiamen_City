const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/pitch.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/pitch.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    await p.waitForFunction(
      () => __v2.ctx.sports?.tracks?.some((t) => t.id === 'tyzx_outer'),
      {},
      { timeout: 120000 },
    );
    const info = await p.evaluate(() => {
      let v = __v2,
        c = v.ctx;
      v.setMode('walk');
      v.ride.G.min = 720;
      v.setTod('day');
      c.avatar.setThird(false);
      const t = c.sports.tracks.find((t) => t.id === 'tyzx_outer'),
        [x, z] = t.line[0];
      v.walk(x, z, -74, -0.13);
      v.step(0.05, 10);
      if (!t._k) throw Error('track');
      let blocks = 0,
        high = -100;
      let length = t._k.P;
      console.log(length);
      for (let i = 0; i < 500; i++)
        for (let d of [0.5, 1.8, 3.1]) {
          const [x, z] = t._k.at((i * length) / 500, d);
          high = Math.max(high, c.ground(x, z) - t.y);
          if (c.blockers.some((b) => b(x, z, t.y))) blocks++;
        }
      return [blocks, high, t.y];
    });
    console.log(info);
    assert.equal(info[0], 0);
    assert.ok(info[1] < 0.06);
    await p.waitForTimeout(2400);
    const shot = async (n) => {
      const raw = await p.evaluate(() => {
        __v2.draw();
        return __v2.ctx.renderer.domElement.toDataURL('image/jpeg', 0.94).split(',')[1];
      });
      fs.writeFileSync('raw/qa1212/reno_' + n + '.jpg', Buffer.from(raw, 'base64'));
    };
    await shot('ring');
    await p.keyboard.press('f');
    await p.waitForTimeout(350);
    console.log(await p.evaluate(() => document.body.innerText.match(/外环[^\n]{0,60}/g)));
    await p.keyboard.press('Escape');
    await p.evaluate(() => {
      let v = __v2,
        t = v.ctx.sports.tracks.find((t) => t.id === 'tyzx_outer');
      v.setMode('fly');
      v.camera.position.set(1420, t.y + 267, -5002);
      v.controls.target.set(1380, t.y, -5083);
      v.controls.update();
      v.step(0.05, 12);
      v.draw();
    });
    await shot('above');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
