const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/skylife.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/skylife.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    const oldSky = process.argv[3]?.includes('oldskylife');
    const missing = [];
    p.on('response', (r) => {
      if (r.status() === 404) missing.push(r.url());
    });
    await p.waitForFunction(() => __v2.ctx.skyTraffic, {}, { timeout: 150000 });
    const state = async () =>
      await p.evaluate(() => {
        const v = __v2;
        return [
          v.ctx.skyTraffic.state(),
          v.ctx.scene.getObjectByName('环岛路 · 纸鸢')?.visible,
          v.ctx.scene.getObjectByName('鹭岛 · 鸥群')?.visible,
        ];
      });
    const snap = async (name) => {
      const jpg = await p.evaluate(() => {
        __v2.draw();
        return __v2.ctx.renderer.domElement.toDataURL('image/jpeg', 0.94).split(',')[1];
      });
      fs.writeFileSync('raw/qa1212/reno_sky' + name + (oldSky ? 0 : 1) + '.jpg', Buffer.from(jpg, 'base64'));
    };
    await p.evaluate(() => {
      let v = __v2;
      v.setMode('walk');
      v.ctx.avatar.setThird(false);
      v.ride.G.min = 720;
      v.setTod('day');
      v.ctx.weather?.set('sunny');
      v.walk(976, 1055, 0, 0.49);
      v.P.pitch = 0.49;
      v.step(0.06, 48);
    });
    await p.waitForTimeout(2400);
    const s = await state();
    console.log(s);
    if (!oldSky) {
      assert(s[1]);
      assert(s[2]);
    }
    await snap('shore');
    await p.evaluate(() => {
      const v = __v2;
      v.P.pitch = 0.56;
      let s = v.ctx.skyTraffic.state();
      for (let i = 0; i < 750 && (!s.plane || s.time < 23); i++) {
        v.step(0.09);
        s = v.ctx.skyTraffic.state();
      }
      const a = s.plane;
      if (a) {
        v.P.yaw = Math.atan2(a[0] - v.P.x, a[2] - v.P.z);
        v.P.pitch = Math.atan2(a[1] - v.P.y, Math.hypot(a[0] - v.P.x, a[2] - v.P.z));
        v.step(0.02, 1);
      }
    });
    console.log(await state());
    await snap('jet');
    if (!oldSky) {
      await p.evaluate(() => {
        const v = __v2;
        v.ctx.photo.open();
        v.camera.fov = 23;
        v.camera.updateProjectionMatrix();
      });
      const raw = await p.evaluate(() => {
        const v = __v2;
        const a = v.ctx.skyTraffic.state().plane;
        v.camera.lookAt(...a);
        v.draw();
        const data = v.ctx.renderer.domElement.toDataURL('image/jpeg', 0.94);
        v.ctx.photo.close();
        return data.split(',')[1];
      });
      fs.writeFileSync('raw/qa1212/reno_skyzoom1.jpg', Buffer.from(raw, 'base64'));
    }
    if (!oldSky) {
      await p.evaluate(() => {
        const v = __v2,
          k = v.ctx.scene.getObjectByName('环岛路 · 纸鸢');
        v.walk(980, 1087, 0, 1.04);
        v.P.pitch = 1.04;
        v.step(0.04, 6);
      });
      await snap('kite');
      await p.evaluate(() => {
        const v = __v2,
          o = v.ctx.scene.getObjectByName('鹭岛 · 鸥群'),
          p = o.position;
        v.walk(p.x, p.z - 19, 0, 0.4);
        v.P.y = p.y - 8;
        v.P.pitch = 0.4;
        v.step(0.01);
      });
      await snap('birds');
      await p.evaluate(() => {
        const v = __v2;
        v.setTod('night');
        v.ride.G.min = 1200;
        v.step(0.08, 54);
      });
      const night = await state();
      console.log(night);
      assert(!night[1] && !night[2]);
      assert(!night[0].plane);
    }
    assert.deepEqual(missing, []);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
