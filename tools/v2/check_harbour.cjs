const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/harbour.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/harbour.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    await p.waitForFunction(() => __v2.ctx.cruiseRide && __v2.ctx._ferry, {}, { timeout: 180000 });
    let oldShip = process.argv[3] === 'oldharbour';
    let shot = async (s) => {
      await p.waitForTimeout(s === 'boat' ? 9200 : s === 'board' ? 6300 : 3300);
      const raw = await p.evaluate(() => {
        __v2.draw();
        return __v2.ctx.renderer.domElement.toDataURL('image/jpeg', 0.94).split(',')[1];
      });
      fs.writeFileSync('raw/qa1212/port_view' + s + (oldShip ? 0 : 1) + '.jpg', Buffer.from(raw, 'base64'));
      await p.screenshot({ path: 'raw/qa1212/port_' + s + (oldShip ? 0 : 1) + '.jpg', quality: 91 });
    };
    console.log(
      await p.evaluate(() => {
        const v = __v2,
          c = v.ctx,
          F = c._ferry,
          R = c.cruiseRide;
        v.setMode('walk');
        c.avatar.setThird(false);
        v.ride.G.min = 720;
        let [x, z] = F.FST[0].c;
        v.walk(x, z, 0, 0);
        c.wallet.tickets.ferry = 2;
        v.step(0.03, 5);
        return [v.P.x, v.P.z, F.FST, R.boardPos()];
      }),
    );
    await p.keyboard.press('f');
    const step = (n = 3) =>
      p.evaluate((n) => {
        let v = __v2;
        v.step(0.05, n);
        v.draw();
        let r = v.ctx._ferry.ride;
        return r ? [r.x, r.z, r.seated, v.P.y] : false;
      }, n);
    console.log('上船', await step(10));
    await shot('boat');
    if (!oldShip) {
      await p.keyboard.down('w');
      let r = await step(45);
      await p.keyboard.up('w');
      console.log('进舱', r);
      assert.ok(Math.abs(r[0]) < 8);
      await shot('inside');
      await p.keyboard.press('f');
      assert.ok((await step())[2]);
      await shot('seat');
      await p.keyboard.press('f');
      assert.ok(!(await step())[2]);
      await p.keyboard.down('Shift');
      assert.equal(await step(1400), false);
      await p.keyboard.up('Shift');
    }
    if (oldShip) {
      await p.keyboard.down('Shift');
      await step(1400);
      await p.keyboard.up('Shift');
    }
    console.log(
      '东渡',
      await p.evaluate(() => {
        const v = __v2,
          R = v.ctx.cruiseRide,
          [x, y, z, yaw] = R.boardPos();
        v.walk(x, z, 0, 0);
        Object.assign(v.P, { x, y, z, yaw, pitch: 0, air: false });
        R.onBoard();
        v.step(0.04, 14);
        v.draw();
        return [v.P.y, R.state()];
      }),
    );
    await p.waitForTimeout(2000);
    await shot('board');
    if (!oldShip) {
      for (const [k, y] of [
        ['ia_cabin', 20],
        ['ia_dining', 26],
        ['ia_theatre', 32],
        ['ia_lift_top', 44],
        ['ia_lobby', 14],
      ]) {
        await p.locator('#shipFloors').click({ timeout: 5000 });
        await p
          .locator('[data-deck-go="' + k + '"]')
          .first()
          .click({ timeout: 4000 });
        await step(10);
        const py = await p.evaluate(() => __v2.P.y);
        console.log(k, py);
        assert.ok(Math.abs(py - y) < 0.3);
        await shot(k);
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
