const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/rail_detail.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/rail_detail.html?notitle&' + (process.argv[3] || ''), {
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
    await p.waitForFunction(() => window.__v2?.ctx.metroRide && !__v2.ctx.deferLeft, {}, { timeout: 180000 });
    async function tour(points) {
      for (const [key, place, ...position] of points) {
        const pos = await p.evaluate(
          async ([place, P]) => {
            let v = __v2,
              c = v.ctx,
              arr = P.slice(),
              [x, y, z, u, h, w, fov] = arr,
              m = c[place];
            const a =
              place === 'station' ? [2135.8, -3029.3, 0.6977] : place === 'civic' ? [1422, -5496, 0.277] : null;
            if (a) {
              const [cx, cz, t] = a,
                cs = Math.cos(t),
                sn = Math.sin(t),
                g = v.ground(cx, cz);
              arr = [
                cx + cs * x + sn * z,
                g + y,
                cz - sn * x + cs * z,
                cx + cs * u + sn * w,
                g + h,
                cz - sn * u + cs * w,
                fov,
              ];
            } else if (place === 'world') {
              arr[1] += v.ground(x, z);
              arr[4] += v.ground(u, w);
            } else if (place === 'road') {
              const yy = (a, b) => {
                let d = 1e8,
                  o = 0;
                for (const r of c._deckWays || []) {
                  if (r?.foot) continue;
                  for (const p of r?.pts || []) {
                    let e = Math.hypot(p.x - a, p.z - b);
                    if (e < d) {
                      d = e;
                      o = p.y;
                    }
                  }
                }
                return o;
              };
              arr[1] += yy(x, z);
              arr[4] += yy(u, w);
            } else if (place !== 'abs') {
              const [ax, az] = m.toW(x, z),
                [bx, bz] = m.toW(u, w);
              arr = [ax, m.Y0 + y, az, bx, m.Y0 + h, bz, fov];
            }
            await v.city.loadAround(arr[0], arr[2], 450);
            v.walk(arr[0], arr[2]);
            v.P.y = arr[1] - 1.64;
            v.step(0.02, 3);
            return arr;
          },
          [place, position],
        );
        await p.waitForTimeout(1450);
        await p.evaluate(() => {
          for (let j = 0; j < 5; j++) __v2.step(0.02, 4);
        });
        await shot(
          key,
          (v, c, aim, P) => {
            v.P.y = P[1] - 1.64;
            v.step(0.02, 1);
            aim(...P);
          },
          pos,
        );
      }
    }
    await tour([
      ['stA', 'station', -13, 2.3, 128, 1, 9, 93, 70],
      ['stB', 'station', 0, 11.7, 39, 0, 13, -30, 69],
      ['stC', 'station', 36, 1.68, 4, 0, 3, 4, 70],
      ['stD', 'station', -26, 11.66, 35, -7, 12.51, 37, 70],
      ['stE', 'station', -10, 11.68, 51, -1, 13.51, 9, 73],
    ]);
    const route = await p.evaluate(() => {
      let v = __v2,
        s = v.station,
        c = v.ctx,
        h = s.holes.find((h) => h.p === s.TRAIN.PM),
        z = h.p.zc,
        failed = [],
        n = 0;
      function probe(x, q, y) {
        let u = s.L2W(x, q);
        n++;
        if (c.blocked(...u, y + s.root.position.y)) failed.push([x, q, y]);
      }
      for (let d of [-1, 1]) {
        for (let q = 112; q >= 87; q -= 0.5) probe(0, q * d, 0);
        for (let q = 87; q >= 61; q -= 0.5) probe(-10.6, q * d, (10 * (87 - q)) / 26);
        for (let q = 60; q >= -60; q -= 0.5) probe(-10, q, 10);
      }
      for (let x = -14; x < 24; x += 0.25)
        probe(x, z - 0.91, x <= -8 ? 10 : x >= 8 ? h.p.top : 10 - ((x + 8) / 16) * (10 - h.p.top));
      for (let q = z - 0.91; q >= s.TRAIN.zt + 3; q -= 0.2) probe(23.7, q, h.p.top);
      s.TRAIN.t = 32;
      return {
        fail: failed.length,
        first: failed.slice(0, 3),
        last: failed.slice(-3),
        n,
        calls: s.details?.calls,
        faces: s.details?.tris,
      };
    });
    console.log(route);
    const stray = await p.evaluate(
      () =>
        __v2.ctx.street.ST.peds.filter(
          (t) =>
            t.y == null &&
            !t.ys &&
            t.p.some((p) => {
              let [u, v] = __v2.station.W2L(...p);
              return Math.abs(u) < 59 && Math.abs(v) < 95;
            }),
        ).length,
    );
    console.log('站内旧地面线', stray);
    if (!oldView) assert.equal(stray, 0);
    await tour([['stF', 'station', 18, 2.76, 34, 25, 3.08, 28.8, 69]]);
    await p.screenshot({ path: 'raw/qa1212/reno_stHUD1.jpg', quality: 90 });
    if (!oldView) {
      assert.ok(route.faces > 0);
      assert.equal(route.fail, 0);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
