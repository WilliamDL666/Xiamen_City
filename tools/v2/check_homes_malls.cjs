// 从仓库根目录运行，先启动 8765 静态服务并安装同版依赖。
// npm install --prefix raw/qa1212 playwright-core three@0.160.0
// node tools/v2/check_homes_malls.cjs mall_ refined sm,sm2,sment,mcout,smshop,mc,mcent
// 第二个参数可以换成 oldmallrefine 或 oldresfinish，省略第三个参数会检查全部机位。
// Edge 临时上下文，不连接日常浏览器，测试存档随上下文销毁。
const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/places.html', html);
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
        errors.push(m.text().slice(0, 185));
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/places.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });

    await p.waitForFunction(
      () => __v2.ctx.homeTaiwan && __v2.ctx.smIn && __v2.ctx.sm2In && __v2.ctx.mixcIn,
      {},
      { timeout: 170000 },
    );
    await p.evaluate(() => {
      let v = __v2;
      v.setMode('walk');
      v.ctx.avatar.setThird(false);
      v.ride.G.min = 880;
      window.at = (conv, y, a, b, x, z, tilt = -0.12) => {
        let v = __v2,
          [X, Z] = conv(a, b),
          [X1, Z1] = conv(x, z);
        v.walk(X, Z, (Math.atan2(X1 - X, Z1 - Z) * 180) / Math.PI, tilt);
        Object.assign(v.P, { x: X, z: Z, y, vy: 0, air: false, pitch: tilt });
        v.step(0.035, 10);
        v.draw();
      };
      window.flat = (k, a, b, x, z, tilt) => {
        let c = __v2.ctx[k],
          f = c.fl;
        if (k === 'homeTaiwan') f = f[1];
        if (k === 'homeJinshang') f = f.J1;
        f.ensure();
        at(f.L2W, f.Y, a, b, x, z, tilt);
        return [f.dims(), f.Y, f.g.visible];
      };
      window.shops = (k, f, a, b, x, z, t) => {
        let c = __v2.ctx[k];
        at(c.toW, c.Y0 + c.LV[f], a, b, x, z, t);
        return { shops: c.WALK.length, levels: c.LV.length, stairs: c.E.length, triangles: c.tris };
      };
    });
    const bench = process.argv[5] === 'bench';
    if (bench)
      await p.evaluate(() => {
        const { renderer, fx } = __v2.ctx;
        fx.autoRes.feed = () => {};
        for (const target of [renderer, fx.composer, fx.nightFX]) target.setPixelRatio(1);
      });
    const tests = {
      lb: () => flat('homeLianban', 8.6, 3.4, 4.4, 2, -0.14),
      sc: () => flat('homeShangcheng', 8.4, 4.8, 5, 2.3, -0.16),
      hp: () => flat('homeHupan', 10.2, 6.75, 13.9, 3.45, -0.16),
      tw: () => flat('homeTaiwan', 6.9, 2.17, 4, 5, -0.12),
      js: () => flat('homeJinshang', 4.8, 5.8, 1.2, 0.6, -0.14),
      jsB: () => {
        const c = __v2.ctx.homeJinshang;
        c.choose('B');
        const u = c.UNITS.B;
        c.fl[u.J].ensure();
        const r = u.rooms[0];
        at(c.L2W, c.Y3, u.u0 + r[1] + 1, r[4] - 0.6, u.u0 + r[3] - 0.6, r[2] + 0.7);
        return c.pick();
      },
      jsC: () => {
        const c = __v2.ctx.homeJinshang;
        c.choose('C');
        const u = c.UNITS.C;
        c.fl[u.J].ensure();
        const r = u.rooms[0];
        at(c.L2W, c.Y3, u.u0 + r[1] + 1, r[4] - 0.6, u.u0 + r[3] - 0.6, r[2] + 0.7);
        return c.pick();
      },
      jsD: () => {
        const c = __v2.ctx.homeJinshang;
        c.choose('D');
        const u = c.UNITS.D;
        c.fl[u.J].ensure();
        const r = u.rooms[0];
        at(c.L2W, c.Y3, u.u0 + r[1] + 1, r[4] - 0.6, u.u0 + r[3] - 0.6, r[2] + 0.7);
        return c.pick();
      },
      dj: () => {
        const c = __v2.ctx.penthouse;
        at(c.L2W, c.Yf, 4, 5, -1, 13, 0.047);
      },
      cr: () => {
        const c = __v2.ctx.towerA,
          f = c.FL.find((q) => q.k === 'room'),
          bx = f.bx[0] + 6.5,
          bz = f.c[1] - 8;
        at(c.L2W, f.y, bx - 2.9, bz + 1.6, bx + 1, bz, -0.11);
      },
      bnb: () => {
        const v = __v2;
        at((x, z) => [x, z], v.ground(-696, 259), -696.6, 259.2, -692.7, 261.3, 0.02);
      },
      sm: () => shops('smIn', 1, -3, 24, 0, -7, 0.06),
      sm2: () => shops('sm2In', 0, -2, 12, 0, -4, 0.28),
      sment: () => shops('smIn', 1, 0, 66, 0, 34, 0.18),
      mcout: () => shops('mixcIn', 0, 22, 83, 22, 41, 0.24),
      smshop: () => shops('smIn', 1, -13, -11, -34, -8, 0.03),
      mc: () => shops('mixcIn', 0, -10, 10, -17, -7, 0.27),
      mcent: () => shops('mixcIn', 0, 22, 47, 22, 22, 0.14),
    };
    if (process.argv[4]) for (const k of process.argv[4].split(',')) assert.ok(Object.hasOwn(tests, k), k);
    for (const [key, fn] of Object.entries(tests)) {
      if (process.argv[4] && !process.argv[4].split(',').includes(key)) continue;
      try {
        let r = await p.evaluate(fn);
        await p.waitForTimeout(2500);
        await p.evaluate(() => {
          __v2.step(0.045, 42);
          __v2.draw();
        });
        await p.waitForTimeout(500);
        const p1 = await p.evaluate(() => {
          let v = __v2,
            r = v.ctx.renderer;
          r.info.autoReset = false;
          r.info.reset();
          v.draw();
          let calls = r.info.render.calls;
          r.info.autoReset = true;
          return {
            jpg: v.ctx.renderer.domElement.toDataURL('image/jpeg', 0.92),
            y: v.P.y,
            ind: v.ctx.indoor?.state?.()?.on,
            calls,
          };
        });
        assert.ok(p1.jpg.length > 15000 && Number.isFinite(p1.y) && p1.calls > 0, key);
        if (['sm', 'sm2', 'mc', 'mcent', 'smshop'].includes(key)) assert.equal(p1.ind, 'mall');
        if (/^js[BCD]$/.test(key)) assert.equal(r, key.slice(-1));
        fs.writeFileSync(
          'raw/qa1212/' + (process.argv[2] || 'check_') + key + '.jpg',
          Buffer.from(p1.jpg.split(',')[1], 'base64'),
        );
        // 固定机位转头，计入模拟、绘制、GPU 同步。只用于同机对比。
        const times =
          bench &&
          (await p.evaluate(() => {
            const v = __v2,
              gl = v.ctx.renderer.getContext(),
              px = new Uint8Array(4);
            if (gl.drawingBufferWidth !== 1240 || gl.drawingBufferHeight !== 760) throw Error('画幅不一致');
            const yaw = v.P.yaw,
              a = [];
            for (let i = -8; i < 48; i++) {
              const start = performance.now();
              v.P.yaw = yaw + 0.26 * Math.sin((i * Math.PI) / 24);
              v.step(0.025);
              v.draw();
              gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
              if (i >= 0) a.push(+(performance.now() - start).toFixed(1));
            }
            v.P.yaw = yaw;
            a.sort((x, y) => x - y);
            return { median: (a[23] + a[24]) / 2, p95: a[45], max: a[47] };
          }));
        console.log(key, r, p1.y, p1.ind, p1.calls, times || '');
      } catch (e) {
        console.error(key, e.message);
        errors.push(e.message);
      }
    }
    console.log('errors', errors.slice(0, 4));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
