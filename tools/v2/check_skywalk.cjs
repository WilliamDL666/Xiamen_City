const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/skywalk.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/skywalk.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    const oldView = process.argv[3]?.startsWith('old');
    async function shot(key, func, arg) {
      const data = await p.evaluate(
        ([code, arg]) => {
          const v = __v2,
            c = v.ctx,
            cam = v.camera;
          const aim = (x, y, z, tx, ty, tz, fov = 62) => {
            cam.position.set(x, y, z);
            cam.fov = fov;
            cam.near = 0.08;
            cam.updateProjectionMatrix();
            cam.lookAt(tx, ty, tz);
            cam.updateMatrixWorld();
          };
          eval('(' + code + ')(v,c,aim,arg)');
          v.draw();
          return [
            c.renderer.domElement.toDataURL('image/jpeg', 0.94).split(',')[1],
            c.renderer.info.render.calls,
            c.renderer.info.render.triangles,
          ];
        },
        [func.toString(), arg],
      );
      fs.writeFileSync('raw/qa1212/reno_' + key + (oldView ? 0 : 1) + '.jpg', Buffer.from(data[0], 'base64'));
      console.log(key, data[1], data[2]);
    }
    await p.evaluate(() => {
      let v = __v2;
      v.setTod('day');
      v.ctx.weather?.set('sunny');
      v.ride.G.min = 720;
      v.step(0.02, 2);
    });
    await p.waitForFunction(() => __v2.ctx.towerA, null, { timeout: 140000 });
    const apt = await p.evaluate(() => {
      let v = __v2,
        t = v.ctx.towerA;
      return t.FL.filter((f) => ['room', 'sky'].includes(f.k)).map((f) => {
        let v = f.walk
          .filter((a, i) => !(i % Math.max(1, Math.round(f.walk.length / 16))))
          .map(([x, z]) => [Math.round(x - f.c[0]), Math.round(z - f.c[1])]);
        return [
          f.k,
          f.c,
          f.bx,
          v,
          t.IA.filter((a) => a.f === f).map((a) => [
            a.label()[0],
            Math.round(a.x - f.c[0]),
            Math.round(a.z - f.c[1]),
          ]),
        ];
      });
    });
    console.log(JSON.stringify(apt).slice(0, 1100));
    async function room(key, start, end, k = 'room', fov = 73) {
      await p.evaluate(
        ([s, k]) => {
          const v = __v2,
            t = v.ctx.towerA,
            f = t.FL.find((a) => a.k === k),
            [x, z] = t.L2W(f.c[0] + s[0], f.c[1] + s[2]);
          v.walk(x, z);
          v.ctx.avatar.setThird(false);
          Object.assign(v.P, { x, z, y: f.y, air: false, vy: 0 });
          v.step(0.035, 4);
        },
        [start, k],
      );
      await shot(
        key,
        (v, c, aim, [s, e, k, fov]) => {
          const t = c.towerA,
            f = t.FL.find((a) => a.k === k);
          function pt([x, y, z]) {
            let [a, b] = t.L2W(f.c[0] + x, f.c[1] + z);
            return [a, y + f.y, b];
          }
          aim(...pt(s), ...pt(e), fov);
        },
        [start, end, k, fov],
      );
    }
    async function routes(k) {
      const result = await p.evaluate((k) => {
        const v = __v2,
          c = v.ctx,
          t = c.towerA,
          f = t.FL.find((a) => a.k === k),
          p = f.c,
          jobs = t.IA.filter((a) => a.f === f);
        const clear = (x, z) => {
          const [u, w] = t.L2W(x, z);
          return !c.blockedB(u, w, f.y);
        };
        if (k === 'room')
          for (const a of ['stove', 'fridge']) {
            const n = c.homeKitchens.conrad[a],
              [x, z] = t.W2L(n.x, n.z);
            jobs.push({ x, z, r: 0.7, label: () => [a] });
          }
        const nearest = jobs.map((a) => 99),
          points = [[...f.lift]],
          seen = new Set();
        for (let i = 0; i < points.length; i++) {
          const [x, z] = points[i];
          for (let j = 0; j < jobs.length; j++)
            nearest[j] = Math.min(nearest[j], Math.hypot(x - jobs[j].x, z - jobs[j].z));
          for (let [dx, dz] of [
            [0.4, 0],
            [-0.4, 0],
            [0, 0.4],
            [0, -0.4],
          ]) {
            const u = x + dx,
              w = z + dz,
              key = Math.round(u * 10) + ':' + Math.round(w * 10);
            if (seen.has(key) || Math.hypot(u - p[0], w - p[1]) > 32) continue;
            seen.add(key);
            if (clear(u, w)) points.push([u, w]);
          }
        }
        return [
          points.length,
          jobs.length,
          jobs.flatMap((a, j) => (nearest[j] <= a.r ? [] : [[a.label()[0], a.r, nearest[j]]])),
        ];
      }, k);
      console.log('route', k, JSON.stringify(result));
      assert.ok(result[0] > 500);
      assert.deepEqual(result[2], []);
    }

    const [edge, knee] = await p.evaluate(() => {
      const t = __v2.ctx.towerA,
        f = t.FL.find((q) => q.k === 'sky');
      return [t.SKY.zm - f.c[1], t.SKY.skin - f.c[1]];
    });
    await room('wEntry', [-3.4, 1.58, edge - 6], [0, 1.31, edge + 4], 'sky');
    await room('wOver', [7.25, 7.6, edge + 9.5], [0, 0.1, edge + 1], 'sky');
    await room('wPortal', [0, 1.54, edge - 8.38], [0, 1.66, edge + 2], 'sky', 81);
    await room('wCurve', [-3.83, 1.59, knee - 0.62], [-2.3, 1.12, knee + 4.73], 'sky');
    await room('wDown', [-3.63, 1.62, knee + 2.59], [-2.92, -0.31, knee + 4.65], 'sky', 84);
    await room('wSide', [10.2, 7.3, knee + 10.8], [0, 0.5, knee + 2.1], 'sky', 64);
    await routes('sky');
    const out = await p.evaluate(() => {
      const v = __v2,
        c = v.ctx,
        t = c.towerA,
        f = t.FL.find((q) => q.k === 'sky'),
        z = t.SKY.skin;
      const ok = (u, w) => {
        let [x1, z1] = t.L2W(u + f.c[0], w);
        return [
          [0, 0.28],
          [0, -0.28],
          [0.28, 0],
          [-0.28, 0],
        ].every(([x, y]) => !c.blockedB(x + x1, y + z1, f.y));
      };
      const fails = [];
      for (const i of [-1, 1])
        for (let w = f.c[1] + 5.6; w < z + 1.6; w += 0.08) {
          if (!ok(3.8 * i, w)) fails.push([i, w - z]);
        }
      for (let i = 0; i <= 180; i++) {
        const x = Math.cos((i * Math.PI) / 180),
          y = Math.sin((i * Math.PI) / 180);
        if (
          !ok(3.8 * x, z + 1.6 + 3.8 * y) ||
          ok(1.85 * x, z + 1.6 + 1.85 * y) ||
          ok(5.76 * x, z + 1.6 + 5.76 * y)
        )
          fails.push(i);
      }
      const capture = t.IA.find((a) => a.f === f && a.label()[0] === '天台合影');
      capture.act();
      const launched = !!c.photo.on;
      c.photo.close();
      return [fails.length, fails.slice(0, 12), launched];
    });
    console.log('guardrail', JSON.stringify(out));
    assert.equal(out[0], 0);
    assert.ok(out[2]);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
