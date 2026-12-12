const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/cable.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/cable.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    const oldR = process.argv[3]?.includes('oldrope');
    await p.waitForFunction(
      () => __v2.ctx._cable?.stations.length === 2 && __v2.ctx.wallet,
      {},
      { timeout: 120000 },
    );
    const snap = async (name) => {
      const jpg = await p.evaluate((name) => {
        if (name === 'station') {
          const v = __v2,
            S = v.ctx._cable.stations[0];
          v.camera.position.set(S.cx + 10, S.fl + 3.25, S.cz - 19);
          v.camera.lookAt(S.cx, S.fl + 2.85, S.cz);
          v.camera.updateMatrixWorld();
        }
        if (name === 'car' || name === 'tower') window.cableSight(name === 'tower');
        __v2.draw();
        return __v2.ctx.renderer.domElement.toDataURL('image/jpeg', 0.94).split(',')[1];
      }, name);
      fs.writeFileSync('raw/qa1212/reno_z' + name + (oldR ? 0 : 1) + '.jpg', Buffer.from(jpg, 'base64'));
    };
    console.log(
      await p.evaluate(() => {
        const v = __v2,
          c = v.ctx._cable;
        v.ride.G.min = 720;
        v.setTod('day');
        v.ctx.weather?.set('sunny');
        v.setMode('fly');
        const { cx, cz, fl } = c.stations[0];
        v.camera.position.set(cx + 12, fl + 5, cz - 18);
        v.controls.target.set(cx, fl + 3, cz);
        v.controls.update();
        v.step(0.04, 24);
        return [c.stations, c.sup];
      }),
    );
    if (!oldR) assert.equal(await p.evaluate(() => __v2.ctx._cable.sup.length - 2), 9);
    await p.waitForFunction(() => !__v2.ctx.deferLeft, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2000);
    await p.evaluate(() => {
      const v = __v2,
        S = v.ctx._cable.stations[0];
      v.setMode('walk');
      v.ctx.avatar.setThird(false);
      v.walk(S.cx + 8, S.cz - 17, -24, 0);
      v.step(0.05, 36);
    });
    await p.waitForTimeout(800);
    await snap('station');
    const boarding = async (i) =>
      p.evaluate((i) => {
        const v = __v2,
          c = v.ctx._cable,
          S = c.stations[i],
          a = S.board || S.exit;
        v.setMode('walk');
        v.ctx.avatar.setThird(false);
        v.walk(a[0], a[2], i ? 180 : 0, 0);
        Object.assign(v.P, { x: a[0], z: a[2], y: S.fl, vy: 0, air: false, pitch: 0 });
        v.ctx.wallet.tickets.cable = 2 - i;
        v.step(0.04, 4);
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f' }));
        v.step(0.02, 4);
        return [c.ride, v.ctx.wallet.tickets.cable];
      }, i);
    const aboard = await boarding(0);
    console.log(aboard);
    assert(aboard[0]);
    assert.equal(aboard[1], 1);
    await snap('cabin');
    const fast = (n) =>
      p.evaluate((n) => {
        const v = __v2;
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift' }));
        v.step(0.1, n);
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', key: 'Shift' }));
        v.step(0.02, 1);
        return [v.ctx._cable.ride, v.P.x, v.P.y, v.P.z];
      }, n);
    console.log(await fast(170));
    await snap('view');
    await p.evaluate(() => {
      const v = __v2;
      v.P.yaw -= 1.29;
      v.P.pitch = -0.21;
      v.step(0.01, 2);
    });
    await snap('side');
    const end = await fast(390);
    console.log(end);
    assert(!end[0]);
    const back = await boarding(1);
    assert(back[0]);
    assert.equal(back[1], 0);
    const start = await fast(567);
    console.log(start);
    assert(!start[0]);
    await p.evaluate(() => {
      const v = __v2;
      v.setMode('fly');
      window.cableSight = (tower) => {
        const c = v.ctx._cable,
          t = c.sup[Math.floor(c.sup.length / 2)],
          x = -88.5 + 97.5 * t[0],
          z = -1363.8 + 949.8 * t[0],
          p = Array.from({ length: 82 }, (_, i) => c.cabinAt(i)).sort(
            (a, b) => Math.abs(a.z - z) - Math.abs(b.z - z),
          )[0];
        if (tower) {
          v.camera.position.set(x + 9, t[1] + 1.1, z + 9);
          v.controls.target.set(x, t[1] - 2, z);
        } else {
          v.camera.position.set(p.x + 2.6, p.y + 1.48, p.z + Math.cos(p.yaw) * 3.25);
          v.controls.target.set(p.x, p.y + 1.52, p.z);
        }
        v.camera.near = 0.14;
        v.camera.updateProjectionMatrix();
        v.camera.lookAt(v.controls.target);
        v.camera.updateMatrixWorld();
      };
      window.cableSight(true);
    });
    await snap('tower');
    await p.evaluate(() => window.cableSight(false));
    await snap('car');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
