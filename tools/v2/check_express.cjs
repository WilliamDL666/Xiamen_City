const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/express.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/express.html?notitle&' + (process.argv[3] || ''), {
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
    p.setDefaultTimeout(15000);
    const state = () => p.evaluate(() => __v2.ctx.express?.state());
    const snap = async (name) => {
      await p.evaluate(() => __v2.draw());
      await p.waitForTimeout(275);
      await p.screenshot({ path: 'raw/qa1212/reno_ex' + name + '1.jpg', quality: 94 });
    };
    const click = (k) => p.locator('#xmRail [data-rail="' + k + '"]').click();
    const F = () => p.keyboard.press('f');
    const wait = async (main) => {
      await p.waitForFunction((s) => __v2.ctx.express.state().main === s, main, { timeout: 26000 });
    };
    await p.evaluate(async () => {
      let v = __v2,
        c = v.ctx,
        s = v.station;
      const [x, z] = s.L2W(0, 121),
        [a, b] = s.L2W(0, 96);
      await v.city.loadAround(x, z, 380);
      v.walk(x, z);
      Object.assign(v.P, { yaw: Math.atan2(a - x, b - z), pitch: 0.02, y: s.root.position.y });
      v.step(0.03, 24);
      localStorage.setItem('xm.infMoney', 'false');
    });
    console.log('start', await state());
    await wait('sale');
    await p.evaluate(() => {
      __v2.step(0.05, 93);
      const w = __v2.ctx.wallet;
      w.spend(w.money);
    });
    await snap('Start');
    await F();
    await snap('Ticket');
    await click('pay');
    assert.equal((await state()).ticket, null);
    await p.evaluate(() => __v2.ctx.wallet.add(50));
    await click('pay');
    await click('refund');
    assert.equal(await p.evaluate(() => __v2.ctx.wallet.money), 50);
    await p.evaluate(() => localStorage.setItem('xm.infMoney', 'true'));
    await F();
    await click('pay');
    assert.equal((await state()).ticket.paid, 0);
    await click('refund');
    await p.evaluate(() => localStorage.setItem('xm.infMoney', 'false'));
    assert.equal(await p.evaluate(() => __v2.ctx.wallet.money), 50);
    await F();
    await p.locator('[data-seat=A]').click();
    await click('pay');
    await snap('Pass');
    assert.equal((await state()).ticket.seat, 'A');
    await p.keyboard.press('Escape');
    await wait('guide');
    await F();
    await wait('check');
    await snap('Gate');
    await F();
    await wait('down');
    await F();
    await wait('door');
    await F();
    await p.evaluate(() => {
      let v = __v2;
      v.station.TRAIN.t = 7;
      v.step(0.03, 1);
    });
    assert.notEqual((await state()).main, 'board');
    await p.evaluate(() => __v2.step(0.05, 86));
    console.log('at train', await state());
    await wait('board');
    await snap('Door');
    await F();
    console.log('inside', await state());
    assert.equal((await state()).mode, 'train');
    await snap('Seat');
    await click('look');
    await p.evaluate(() => __v2.step(0.1, 99));
    await snap('Town');
    await p.evaluate(() => {
      let v = __v2;
      let n = Math.round((0.496 - v.ctx.express.state().t) * 520);
      if (n > 0) v.step(0.1, n);
    });
    await snap('Bay');
    await p.mouse.move(744, 380);
    await p.mouse.down();
    await p.mouse.move(690, 398, { steps: 3 });
    await p.mouse.up();
    await snap('Side');
    await click('look');
    await snap('Aisle');
    await click('rate');
    await p.evaluate(() => __v2.step(0.1, 84));
    await wait('arrive');
    await snap('Arrive');
    await click('arrive');
    await snap('North');
    console.log('north', await state());
    await click('metro');
    await p.evaluate(() => __v2.step(0.02, 15));
    await snap('Metro');
    console.log(
      'metro',
      await p.evaluate(() => {
        let c = __v2.ctx,
          s = c.metro.stations.find((i) => i.name === '厦门北站'),
          p = c.__P;
        return [
          s.W2L(p.x, p.z),
          s.HC,
          p.y,
          c.metroRide.line,
          document.querySelector('[data-rail="1"]')?.innerText,
        ];
      }),
    );
    await F();
    assert.equal((await state()).mode, 'north');
    await click('metro');
    await p.locator('.xprompt[data-rail="1"]').click();
    assert.equal((await state()).mode, 'north');
    await p.setViewportSize({ width: 390, height: 844 });
    await click('sale');
    await snap('Phone');
    await p.getByRole('button', { name: '关闭', exact: true }).click();
    await click('sale');
    await click('pay');
    await p.getByRole('button', { name: '返回站厅', exact: true }).click();
    await click('northGate');
    await p.evaluate(() => __v2.step(0.05, 27));
    assert.equal((await state()).mode, 'train');
    await snap('Return');
    await click('look');
    await p.evaluate(() => __v2.step(0.1, 230));
    await snap('Mobile');
    await click('skip');
    await click('arrive');
    await p.setViewportSize({ width: 1240, height: 760 });
    await p.evaluate(() => __v2.step(0.02, 13));
    await snap('End');
    console.log('end', await state());
    const result = await p.evaluate(() => {
      const v = __v2,
        p = v.P,
        c = v.ctx;
      return [
        c.wallet.money,
        Number(localStorage.getItem('xm.money')),
        v.station.W2L(p.x, p.z),
        p.y,
        !!c.blocked(p.x, p.z, p.y),
        c.express.modal(),
        localStorage.getItem('xm.rail.v1'),
      ];
    });
    console.log('balance', result);
    assert.deepEqual(result.slice(0, 2), [30, 30]);
    assert.deepEqual(result.slice(-3), [false, false, null]);
    await wait('exit');
    await F();
    await p.evaluate(() => __v2.step(0.05, 8));
    const out = await p.evaluate(() => {
      const v = __v2,
        p = v.P;
      return [v.station.W2L(p.x, p.z), v.ctx.blocked(p.x, p.z, p.y), v.ctx.express.state().main];
    });
    console.log('出站', out);
    assert.ok(out[0][1] > 100 && !out[1]);
    await snap('Exit');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
