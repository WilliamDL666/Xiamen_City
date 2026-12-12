const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/presidential.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/presidential.html?notitle&' + (process.argv[3] || ''), {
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

    await room('sReception', [0, 1.6, 6], [10, 1.4, 8]);
    await room('sBed', [-10, 1.6, -4.8], [-17, 1.22, -8]);
    await room('sView', [13, 1.6, 1], [12, 1.5, -8]);
    await room('sMaster', [-17.04, 1.61, -4.14], [-11.4, 1.31, -6.54], 'room', 68);
    await room('sLiving', [8.08, 1.56, -3.72], [12.46, 1.14, -6.1], 'room', 77);
    await room('sKitchen', [8, 1.6, 3.68], [11.3, 1.34, -1.8]);
    await room('sDinner', [7.4, 1.65, 9.6], [11.78, 1.41, 6.6], 'room', 69);
    await room('sBath', [-18, 1.62, 3.29], [-16.7, 1.13, 7.38]);
    await routes('room');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
