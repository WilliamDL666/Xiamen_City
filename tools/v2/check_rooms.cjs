const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/rooms.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/rooms.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    await p.waitForFunction(
      () => __v2.ctx.homeTaiwan && __v2.ctx.penthouse && __v2.ctx.cruiseRide,
      {},
      { timeout: 180000 },
    );
    const prior = process.argv[3] === 'oldrooms';
    await p.evaluate(() => {
      const v = __v2;
      v.setMode('walk');
      v.ctx.avatar.setThird(false);
      v.ride.G.min = 1120;
      v.setTod('dusk');
      window.at = (conv, y, a, b, x, z, tilt = -0.12) => {
        const [X, Z] = conv(a, b),
          [X1, Z1] = conv(x, z);
        v.walk(X, Z, (Math.atan2(X1 - X, Z1 - Z) * 180) / Math.PI, tilt);
        Object.assign(v.P, { x: X, z: Z, y, vy: 0, air: false, pitch: tilt });
        v.step(0.035, 12);
        v.draw();
      };
    });
    if (!process.argv[4] || process.argv[4].includes('lobby')) {
      const checks = await p.evaluate(async () => {
        const ship = __v2.ctx.cruiseShip,
          i = ship.interior;
        await i.detailReady;
        return [
          [-6, 0, 14.08],
          [15, -4, 20.08],
          [18, -5.2, 20.08],
          [24, 0, 26.08],
          [27, -1.3, 32.08],
          [-18, -4, 44.06],
        ].map((v) => i.blocked(...v));
      });
      console.log('船内通道', checks);
      assert.ok(checks.every((v) => !v));
    }
    const views = {
      tw: [0, 5.9, 2.12, 3.9, 12.8, -0.08],
      chairs: [0, 6.8, 7.2, 3.15, 2.8, -0.18],
      bed: [2, 17, 3.1, 12.9, 4, -0.22],
      hall: [1, 6.9, 2.17, 4, 5, -0.12],
      dj: ['dj', 2.75, -14.4, 0, -6, 0.035],
      master: ['dj', 10.8, -12, 6.8, -12, -0.17],
      hotel: ['cr'],
      lobby: [14.08, -6, 0, 10, 0, 0.08],
      cabin: [20.08, 15, -4, 18, -9, -0.1],
      dinner: [26.08, 12, 0, 23, 6, -0.015],
      theatre: [32.08, -4, 0, 45, 0, 0],
      deck: [44.06, -18, -4, -5, 0, -0.05],
    };
    for (const [name, args] of Object.entries(views)) {
      if (process.argv[4] && !new RegExp(process.argv[4]).test(name)) continue;
      await p.evaluate(([i, ...a]) => {
        const v = __v2,
          c = v.ctx;
        if (i === 'dj') at(c.penthouse.L2W, c.penthouse.Yf, ...a);
        else if (i === 'cr') {
          const t = c.towerA,
            f = t.FL.find((q) => q.k === 'room'),
            x = f.bx[0] + 6.5,
            z = f.c[1] - 8;
          at(t.L2W, f.y, x - 2.9, z + 1.6, x + 1, z, -0.11);
        } else if (i < 4) {
          let f = c.homeTaiwan.fl[i];
          f.ensure();
          at(f.L2W, f.Y, ...a);
        } else at(c.cruiseShip.S2W, i, ...a);
      }, args);
      await p.waitForTimeout(1100);
      const raw = await p.evaluate(() => {
        __v2.draw();
        return __v2.ctx.renderer.domElement.toDataURL('image/jpeg', 0.94).split(',')[1];
      });
      fs.writeFileSync('raw/qa1212/reno_' + name + (prior ? '0' : '1') + '.jpg', Buffer.from(raw, 'base64'));
      console.log(name, raw.length);
      assert.ok(raw.length > 9500);
      if (!prior && ['tw', 'lobby'].includes(name))
        await p.screenshot({ path: 'raw/qa1212/reno_' + name + '_hud.jpg' });
    }
    if (!prior && (!process.argv[4] || process.argv[4].includes('dj'))) {
      const movie = await p.evaluate(() => {
        const v = __v2,
          c = v.ctx.penthouse;
        at(c.L2W, c.Yf, 0, -11.5, 0, -6, 0);
        c.act('movie');
        v.step(0.04, 10);
        const playing = c.state().movieOn;
        c.getUp();
        return [playing, c.state().movieOn];
      });
      assert.deepEqual(movie, [true, false]);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
