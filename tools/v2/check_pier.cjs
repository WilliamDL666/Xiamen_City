const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/pier.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/pier.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    await p.waitForFunction(() => __v2.ctx.quests && __v2.ctx.photo && __v2.ctx.cityBus, {}, { timeout: 180000 });
    const oldPier = process.argv[3] === 'oldpier';
    const shot = async (name) => {
      await p.waitForTimeout(850);
      await p.screenshot({ path: 'raw/qa1212/pier_' + name + '.jpg', quality: 91 });
    };
    const start = await p.evaluate(() => {
      const v = __v2,
        c = v.ctx;
      v.setMode('walk');
      v.ride.G.min = 740;
      const r = c.cityBus.routes.find((r) => r.ref === '29' && r.stops.at(-1).name === '鹭江道'),
        from = r.stops.find((s) => s.name === '曾厝垵').entry;
      v.walk(from.x, from.z, 0, 0);
      v.step(0.05, 15);
      v.draw();
      return [c.quests.Q.main, c.quests.tracked().t, from, r.id, c.cityBus.fleet.some((b) => b.route === r)];
    });
    console.log(start);
    await p.waitForTimeout(9300);
    await shot(oldPier ? 'old' : 'task');
    if (!oldPier) {
      assert.equal(start[0], 0);
      const open = async () => p.locator('#qtrack [data-pier-open]').click({ timeout: 15000 });
      const opt = (t) => p.locator('#pierChoice button').filter({ hasText: t }).first().click({ timeout: 15000 });
      await open();
      console.log(await p.locator('#pierChoice').innerText());
      await shot('choices');
      await opt(/^公交/);
      assert.ok((await p.evaluate(() => __v2.ctx.quests.tracked().d)).includes('曾厝垵'));
      await open();
      await opt(/^步行/);

      await open();
      await opt(/^开车/);
      await p.waitForFunction(() => __v2.ctx.getMode() === 'drive', {}, { timeout: 30000 });
      const car = await p.evaluate(() => __v2.ctx.quests.tracked().at);
      console.log('下车点', car);
      assert.match(car.n, /下车点/);
      await p.setViewportSize({ width: 960, height: 650 });
      await shot('drive');
      console.log(
        '车速',
        await p.evaluate(() => [
          document.querySelector('#qtrack').getBoundingClientRect().bottom,
          document.querySelector('#speed').getBoundingClientRect().top,
        ]),
      );
      assert.ok(
        await p.evaluate(
          () =>
            document.querySelector('#qtrack').getBoundingClientRect().bottom <=
            document.querySelector('#speed').getBoundingClientRect().top,
        ),
      );
      await p.evaluate(() => {
        const v = __v2;
        v.setMode('walk');
        v.walk(-2151, -1588, 0, 0);
        v.step(0.05, 25);
      });
      assert.equal(await p.evaluate(() => __v2.ctx.quests.Q.main), 0);
      await open();
      await opt(/^步行/);
      await p.waitForTimeout(8300);
      await shot('last');
      await p.evaluate(() => {
        const v = __v2,
          d = v.ctx.quests.tracked().at;
        v.walk(d.x, d.z, 0, 0);
        v.step(0.05, 38);
        v.draw();
      });
      await p.waitForFunction(
        async () => (await __v2.ctx.photo.album()).some((x) => x.where.includes('初访路线')),
        {},
        { timeout: 12000 },
      );
      let info = await p.evaluate(async () => {
        const c = __v2.ctx;
        let a = await c.photo.album();
        return [c.quests.Q.main, c.game.S.stamps['厦门轮渡码头'], a.length, (await c.photo.get(a[0].id)).data];
      });
      console.log(info.slice(0, 3));
      assert.equal(info[0], 1);
      assert.ok(info[1]);
      assert.equal(info[2], 1);
      fs.writeFileSync('raw/qa1212/pier_card.jpg', Buffer.from(info[3].split(',')[1], 'base64'));
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
