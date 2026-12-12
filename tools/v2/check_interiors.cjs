const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/interiors.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/interiors.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    await p.waitForFunction(
      () => __v2.ctx.homeHupan && __v2.ctx.penthouse && __v2.ctx.towerA && __v2.ctx.homeTaiwan,
      {},
      { timeout: 150000 },
    );
    const oldFlat = process.argv[3] === 'oldinteriors';
    await p.evaluate(() => {
      const v = __v2;
      v.setMode('walk');
      v.ctx.avatar.setThird(false);
      v.ride.G.min = 950;
      v.setTod('day');
      window.at = (conv, y, a, b, x, z, tilt = -0.16) => {
        const [X, Z] = conv(a, b),
          [X1, Z1] = conv(x, z);
        v.walk(X, Z, (Math.atan2(X1 - X, Z1 - Z) * 180) / Math.PI, tilt);
        Object.assign(v.P, { x: X, z: Z, y, vy: 0, air: false, pitch: tilt });
        v.step(0.04, 10);
        v.draw();
      };
    });
    const tests = {
      cook: [1, 4.96, 10.67, 7.42, 12.54, -0.18],
      food: [1, 4.1, 8.91, 2, 11.3, -0.19],
      wash: [1, 9.15, 11.02, 10.73, 13.45, -0.29],
      tv: [1, 2.8, 3.8, 7.6, 4.65, -0.08],
      room: [2, 3.36, 8.96, 0.35, 12.6, -0.22],
      bath: [2, 14.78, 9.26, 13.38, 12.48, -0.24],
      sink: [2, 14.96, 9.55, 12.8, 8.11, -0.18],
      study: [3, 7.23, 4.34, 3.1, 1.22, -0.2],
      teahouse: [3, 13.43, 4.9, 15.49, 3.22, -0.26],
      pc: [0, 13.96, 7, 17.79, 3.72, -0.13],
      bal: [2, 13.6, -0.85, 17.15, -0.85, -0.1],
      hp: ['Hupan', 12.8, 8.41, 14.94, 11.02, -0.14],
      hp2: ['Hupan', 10.3, 7.45, 10.53, 10.7, -0.18],
      hp3: ['Hupan', 10.2, 6.75, 13.9, 3.45, -0.16],
      hp4: ['Hupan', 8.16, 2.9, 5.09, 4.66, -0.18],
      lb: ['Lianban', 4.42, 7.2, 5.35, 10.15, -0.18],
      sc: ['Shangcheng', 12.31, 8.37, 13.35, 10.91, -0.17],
      js: ['Jinshang', 4.8, 5.8, 1.2, 0.6, -0.14],
      dk: ['dj', -9.66, -5.49, -12.8, -9.46, -0.18],
      dl: ['dj', 4, 5, -1, 13, 0.035],
      dd: ['dj', -8.3, 4.86, -12.96, 8.08, -0.12],
      db: ['dj', 12, -17.7, 17, -20, -0.12],
      ds: ['dj', 2.62, -15.63, 0, -20, -0.14],
      da: ['dj', -4, 8.8, 1, 12, -0.05],
      cl: ['cr', 8.1, -3.52, 12, -7, -0.14],
      cb: ['cr', -16.55, 2.21, -18.92, 5.8, -0.19],
    };
    for (const [name, args] of Object.entries(tests)) {
      if (process.argv[4] && !new RegExp(process.argv[4]).test(name)) continue;
      await p.evaluate(([k, ...a]) => {
        let c = __v2.ctx;
        if (k === 'dj') at(c.penthouse.L2W, c.penthouse.Yf, ...a);
        else if (k === 'cr') {
          let t = c.towerA,
            f = t.FL.find((q) => q.k === 'room'),
            [x, z] = f.c;
          at(t.L2W, f.y, x + a[0], z + a[1], x + a[2], z + a[3], a[4]);
        } else {
          let f = typeof k === 'number' ? c.homeTaiwan.fl[k] : c['home' + k].fl;
          if (k === 'Jinshang') f = f.J1;
          f.ensure();
          at(f.L2W, f.Y, ...a);
        }
      }, args);
      await p.waitForTimeout(name === 'dk' || name === 'cl' ? 2100 : 650);
      if (name === 'dk' || name === 'cl') await p.evaluate(() => __v2.step(0.05, 20));
      const [raw, stats] = await p.evaluate(() => {
        const v = __v2,
          r = v.ctx.renderer;
        v.draw();
        const list = [];
        v.ctx.scene.traverseVisible((o) => {
          if (o.name === '宅内陈设') list.push(o.geometry.attributes.position.count / 3);
        });
        return [
          r.domElement.toDataURL('image/jpeg', 0.935).split(',')[1],
          [r.info.render.calls, r.info.render.triangles, list.length, list.reduce((a, b) => a + b, 0)],
        ];
      });
      fs.writeFileSync('raw/qa1212/reno_i' + name + (oldFlat ? 0 : 1) + '.jpg', Buffer.from(raw, 'base64'));
      console.log(name, stats);
      if (!oldFlat && ['cook', 'db'].includes(name))
        await p.screenshot({ path: 'raw/qa1212/reno_i' + name + '_hud.jpg' });
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
