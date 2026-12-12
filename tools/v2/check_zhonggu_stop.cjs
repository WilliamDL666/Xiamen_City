const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/zhonggu_stop.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/zhonggu_stop.html?notitle&' + (process.argv[3] || ''), {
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
    const run = async (fn) => p.evaluate(fn);
    await p.evaluate(async () => {
      const v = __v2;
      v.setMode('fly');
      v.camera.position.set(-78, 14, -1350);
      v.controls.target.set(-50, 8, -1307);
      v.controls.update();
      await v.city.loadAround(-50, -1307, 640, () => {});
      v.step(0.05, 20);
    });
    await p.waitForFunction(() => !__v2.ctx.deferLeft, null, { timeout: 140000 });
    await p.addScriptTag({ content: fs.readFileSync('tools/v2/check_metro_walk.js', 'utf8') });
    console.log(
      'stations',
      await run(() => {
        const v = __v2,
          c = v.ctx,
          a = c._cable,
          P = v.P;
        v.walk(-87, -1301);
        c.avatar.setThird(false);
        v.step(0.05, 5);
        window.walkPathTo = (goal, put = false) => {
          const [x, y, z] = goal;
          if (put) {
            Object.assign(P, { x, y, z, vy: 0, air: false });
            v.step(0.01, 3);
            return;
          }
          const X = P.x,
            Z = P.z,
            n = Math.ceil(Math.hypot(x - X, z - Z) / 0.092);
          for (let k = 1; k <= n; k++) {
            let xx = X + ((x - X) * k) / n,
              zz = Z + ((z - Z) * k) / n;
            let h = WT.floorAt(xx, zz, P.y);
            if (h < P.y - 1 || !Number.isFinite(h)) throw Error('floor ' + [xx, zz, P.y, h]);
            for (const [u, w] of [
              [0, 0],
              [0.28, 0],
              [0, 0.28],
              [-0.28, 0],
              [0, -0.28],
            ]) {
              const fn = u || w ? c.blockedB : c.blocked;
              if (fn(xx + u, zz + w, P.y) && !fn(P.x + u, P.z + w, P.y))
                throw Error(
                  'blocked ' + JSON.stringify([a.stations[0].local(xx, zz), P.y, h, WT.who(xx + u, zz + w, P.y)]),
                );
            }
            P.x = xx;
            P.z = zz;
            P.y = h;
          }
          v.step(0.02, 3);
        };
        window.key = (code, key) => {
          dispatchEvent(new KeyboardEvent('keydown', { code, key }));
          v.step(0.02, 3);
          dispatchEvent(new KeyboardEvent('keyup', { code, key }));
        };
        window.see = (i, cam, look, angle = 65) => {
          const s = a.stations[i],
            q = ([x, y, z]) => {
              const ang = Math.atan2(59, 893) + i * Math.PI;
              return [
                s.cx + x * Math.cos(ang) + z * Math.sin(ang),
                y,
                s.cz - x * Math.sin(ang) + z * Math.cos(ang),
              ];
            };
          return [...q(cam), ...q(look), angle];
        };
        c.wallet.tickets.cable = 0;
        key('KeyF', 'f');
        if (a.tk.open || a.ride) throw Error('路上不能买票');
        return a.stations.map((s) => [s.entry, s.fl, s.booth, s.board]);
      }),
    );
    await shot('cRoad', (v, c, aim) => {
      aim(-83, 7, -1345, -55, 8, -1311, 63);
    });
    await shot('cView', (v, c, aim) => {
      aim(...see(0, [-26, 18, -33], [-6, 7, -9], 58));
    });
    await run(() => {
      const v = __v2,
        s = v.ctx._cable.stations[0];
      v.walk(s.entry[0], s.entry[2], 94);
      v.step(0.05, 3);
      s.path.slice(1, 3).forEach((x) => walkPathTo(x));
      key('KeyF', 'f');
    });
    assert.ok(await run(() => __v2.ctx._cable.tk.open));
    console.log(
      'purchase',
      await run(() => {
        let v = __v2;
        document.querySelector('button.tkt[data-k="round"]').click();
        return [v.P.x, v.P.y, v.P.z, v.ctx.getMode(), v.ctx.wallet.tickets.cable];
      }),
    );
    await shot('cBooth', (v, c, aim) => {
      const s = c._cable.stations[0];
      aim(...see(0, [-15.4, s.booth[1] + 1.83, -17.92], [-10.5, s.booth[1] + 1.37, -19.65], 76));
    });
    for (let i of [0, 1]) {
      const status = await p.evaluate((i) => {
        let v = __v2,
          c = v.ctx,
          a = c._cable,
          s = a.stations[i];
        if (!i && Math.abs(v.P.x - s.booth[0]) > 2) throw Error('position ' + [v.P.x, v.P.y, v.P.z, c.getMode()]);
        key('KeyF', 'f');
        if (a.ride) throw Error('非乘车处误上车');
        if (!i) s.path.slice(3).forEach((x) => walkPathTo(x));
        else walkPathTo(s.board);
        return [s.local(v.P.x, v.P.z), v.P.y, c.wallet.tickets.cable];
      }, i);
      console.log('board', i, status);
      if (!i)
        await shot('cGate', (v, c, aim) => {
          let h = c._cable.stations[0].fl;
          aim(...see(0, [-10.96, h + 1.77, 0.56], [-4, h + 1.55, -0.22], 70));
        });
      const result = await p.evaluate((i) => {
        let v = __v2,
          a = v.ctx._cable;
        key('KeyF', 'f');
        if (!a.ride) throw Error('不能乘车');
        dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift' }));
        for (let k = 0; k < 640 && a.ride; k++) v.step(0.1);
        dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', key: 'Shift' }));
        v.step(0.02, 5);
        return [a.ride, Math.abs(v.P.y - a.stations[1 - i].fl) < 0.15, v.ctx.wallet.tickets.cable];
      }, i);
      assert.deepEqual(result, [null, true, 1 - i]);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
