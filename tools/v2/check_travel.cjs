const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/travel.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/travel.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    await p.waitForFunction(() => __v2.ctx.smIn && __v2.ctx.quests, {}, { timeout: 180000 });
    const oldUI = process.argv[3] === 'oldtravel';
    const shot = async (n) => {
      await p.waitForTimeout(600);
      await p.screenshot({ path: 'raw/qa1212/hud_' + n + (oldUI ? '0' : '1') + '.jpg', quality: 91 });
    };
    const step = () =>
      p.evaluate(() => {
        __v2.step(0.05, 15);
        __v2.draw();
      });
    for (const w of [960, 1240, 1920]) {
      await p.setViewportSize({ width: w, height: w === 960 ? 650 : 760 });
      await p.evaluate(() => {
        const v = __v2,
          c = v.ctx.smIn,
          [x, z] = c.toW(-3, 24);
        v.setMode('walk');
        v.walk(x, z, 0, -0.04);
        Object.assign(v.P, { x, z, y: c.Y0 + c.LV[1], air: false });
        v.step(0.04, 11);
        v.ctx.avatar.setThird(true);
        v.step(0.04, 11);
        v.draw();
      });
      if (w === 960) await p.waitForTimeout(6600);
      await shot('walk' + w);
      const rows = await p.locator('#nearbyShops li:visible').count();
      console.log('步行', w, rows);
      if (!oldUI) {
        assert.equal(rows, 2);
        await p.keyboard.press('n');
        assert.ok((await p.locator('#nearbyShops li:visible').count()) > 2);
        await p.keyboard.press('Escape');
      }
      await p.evaluate(() => {
        const v = __v2;
        v.walk(-1610, -1530, 0, 0);
        v.setMode('drive');
        v.step(0.05, 10);
        v.draw();
      });
      await shot('drive' + w);
      if (!oldUI) {
        const result = await p.evaluate(() => {
          const bars = [...document.querySelectorAll('#bar button')].filter((x) => x.getClientRects().length),
            s = document.querySelector('#speed').getBoundingClientRect();
          return [
            bars.map((x) => x.textContent),
            bars.every((b) => {
              const r = b.getBoundingClientRect();
              return (
                r.left > 0 &&
                r.right < s.left &&
                b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
              );
            }),
            !!document.querySelector('#xtip')?.textContent.includes('开网约车'),
          ];
        });
        console.log(w, result);
        assert.equal(result[0].length, 4);
        assert.equal(result[1], true);
        assert.equal(result[2], false);
        assert.ok(
          await p.evaluate(
            () =>
              document.querySelector('#qtrack').getBoundingClientRect().bottom <=
              document.querySelector('#speed').getBoundingClientRect().top,
          ),
          '任务挡住车速',
        );
        await p.locator('[data-car=view]').click({ timeout: 30000 });
        await p.locator('[data-car=out]').click({ timeout: 30000 });
        await p.waitForFunction(() => __v2.ctx.getMode() === 'walk', {}, { timeout: 30000 });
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
