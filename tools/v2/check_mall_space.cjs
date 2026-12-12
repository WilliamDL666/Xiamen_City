const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/mall_space.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/mall_space.html?notitle&' + (process.argv[3] || ''), {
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
    await p.waitForFunction(() => __v2.ctx.smIn && __v2.ctx.mixcIn && __v2.ctx.sm2In, {}, { timeout: 100000 });
    await tour([
      ['mallA', 'smIn', 1, 1.69, 23, -1, 2.42, -3, 69],
      ['mallB', 'smIn', -28, 1.67, -9, 2, 2.28, -10, 66],
      ['mallC', 'sm2In', 1, 1.66, 16, -2, 5, -1, 72],
      ['mallD', 'sm2In', -10, 6.9, -7, 3, 6, 6, 70],
      ['mallE', 'mixcIn', -2, 2.4, 8, -20, 6, -6, 72],
      ['mallF', 'mixcIn', -32, 8, -8, -10, 8, 1, 73],
    ]);
    await p.screenshot({ path: 'raw/qa1212/reno_mallHUD1.jpg', quality: 91 });
    const r = await p.evaluate(() => {
      const c = __v2.ctx,
        s = c.smIn,
        stats = ['smIn', 'sm2In', 'mixcIn'].map((k) => {
          let m = c[k];
          return [k, m.space?.calls, m.space?.tris, m.tris];
        });
      let failures = [],
        n = 0;
      for (let k = 1; k <= 3; k++) {
        for (let x of [-5.88, 5.88])
          for (let z = -4; z <= 22; z += 0.25) {
            let p = s.toW(x, z);
            n++;
            if (
              !s.surfaces(...p)?.some((y) => Math.abs(y - s.Y0 - s.LV[k]) < 0.01) ||
              s.blocker(...p, s.Y0 + s.LV[k])
            )
              failures.push([x, z, k]);
          }
        if (k > 1)
          for (let z = 2; z <= 14; z += 0.25) {
            let p = s.toW(0, z);
            n++;
            if (s.surfaces(...p)?.includes(s.Y0 + s.LV[k]) || !s.blocker(...p, s.Y0 + s.LV[k]))
              failures.push([0, z, k]);
          }
      }
      return { stats, failures: failures.slice(0, 10), n };
    });
    console.log(r);
    if (!oldView) {
      assert.deepEqual(r.failures, []);
      assert.ok(r.stats.every((s) => s[1] <= 5 && s[2] > 0));
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
