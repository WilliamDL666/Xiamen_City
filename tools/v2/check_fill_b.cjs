const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/fill_b.html', html);
(async () => {
  let browser = await chromium.launch({
    channel: 'msedge',
    args: ['--mute-audio', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1240, height: 760 } });
    const mapIcons = new Set();
    p.on('response', (r) => {
      if (r.url().includes('/assets/ui/map/') && r.ok()) mapIcons.add(r.url());
    });
    const missing = [];
    p.on('response', (r) => {
      if (r.status() === 404) {
        missing.push(r.url());
        console.log(r.url());
      }
    });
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
        localStorage.setItem('xm.taskpoints', JSON.stringify({ acc: { xd05: { s: 0, c: 1, f: [0], t: 1 } } }));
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
    if (process.argv[3]?.startsWith('old'))
      await p.route(
        /\/v2\/(game|phone_ui|lifeui|mediaui|decor_shop|task_map|minimap|taskpoints|mall_act|sm_shopkit|nearby_shops|cruise_ride|play|charcreate)\.js(\?.*)?$/,
        (r) => {
          const file = new URL(r.request().url()).pathname.slice(1);
          const v = html.match(/\?v=(\d+)/)[1];
          const code = require('node:child_process')
            .execFileSync('git', ['show', 'eb63ff78:' + file], { encoding: 'utf8' })
            .replace(/\?v=\d+/g, '?v=' + v);
          return r.fulfill({ contentType: 'text/javascript', body: code });
        },
      );
    if (process.argv[3] === 'oldfill')
      await p.route('**/ui/home/home_jinshang.jpg', (r) => r.fulfill({ status: 204 }));
    await p.goto('http://qa1.localhost:8765/raw/qa1212/fill_b.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    const oldView = process.argv[3]?.startsWith('old'),
      rev = html.match(/\?v=(\d+)/)[1];
    async function shot(key, sel, sub, min = 1) {
      const el = p.locator(sel).last();
      await el.waitFor({ timeout: 14000 });
      await p.waitForTimeout(340);
      const count = await el.evaluate(async (e, sub) => {
        const all = sub ? [...e.querySelectorAll(sub)] : [];
        await Promise.all(all.map((i) => i.decode()));
        return all.filter((i) => i.naturalWidth > 0).length;
      }, sub);
      console.log(key, count);
      const path = 'raw/qa1212/reno_b' + key + (oldView ? 0 : 1) + '.jpg';
      if (sel === '.xmgate' || sel === '#toast') {
        const b = await el.boundingBox();
        const border = sel === '#toast' ? 56 : 28;
        await p.screenshot({
          path,
          clip: {
            x: Math.max(0, b.x - border),
            y: Math.max(0, b.y - border),
            width: b.width + border * 2,
            height: b.height + border * 2,
          },
          timeout: 20000,
        });
      } else await el.screenshot({ path, timeout: 19000 });
      if (!oldView && sub) assert(count >= min, key + ' ' + count);
    }
    async function phone(pg) {
      await p.evaluate((pg) => {
        const g = __v2.ctx.game;
        g.phone.page = pg;
        g.phone.render();
        const bd = document.querySelector('#gphone .bd');
        if (bd) bd.scrollTop = 0;
      }, pg);
    }
    const center = (sel) =>
      p
        .locator(sel)
        .first()
        .evaluate((e) => e.scrollIntoView({ block: 'center' }));
    async function press(sel, result) {
      const target = p.locator(sel).first();
      for (let i = 0; i < 5; i++) {
        if (result && (await p.locator(result).count())) return;
        if (await target.count()) await target.evaluate((e) => e.click());
        await p.waitForTimeout(520);
        if (!result || (await p.locator(result).count())) return;
      }
      throw Error(
        '无法打开 ' +
          sel +
          ' 等待 ' +
          result +
          ': ' +
          (await p
            .locator('#gphone .bd')
            .innerText()
            .then((t) => t.slice(0, 116))),
      );
    }
    await p.waitForFunction(
      () =>
        __v2.ctx.taskpoints &&
        __v2.ctx.life &&
        __v2.ctx.play &&
        __v2.ctx.phonePages?.homes &&
        __v2.ctx.mallAct &&
        __v2.ctx.cruiseRide,
      {},
      { timeout: 90000 },
    );
    await p.evaluate(() => {
      const v = __v2;
      v.setMode('walk');
      v.walk(1575, -3590, 0, 0);
      v.ride.G.min = 720;
      v.setTod('day');
      v.step(0.04, 20);
      v.ctx.game.phone.toggle(true);
    });
    await phone('home');
    await center('#gphone [data-xp="avatar"]');
    await shot('app', '#gphone', 'img[src*="app_avatar"],img[src*="app_idcard"]', 2);
    await phone('biz');
    await press('[data-xl="bsel:milktea"]', '.xl-staff');
    await center('.xl-staff');
    await shot('staff', '#gphone', '.xl-staff img', 3);
    await phone('homes');
    await center('.xhm.cur .xhm-pic');
    await shot('homes', '#gphone', '.xhm-pic img', 5);
    await phone('eshop');
    await shot('eshop', '#gphone', '.xl-tabs img', 12);
    await press('[data-xl="tab:reno"]', '[data-xl^="dkroom:"]');
    await shot('decor', '#gphone', 'img[src*="decor/room_"]', 4);
    await press('[data-xl^="dkroom:"]', '[data-xl^="dkslot:"]');
    await press('[data-xl^="dkslot:"]', '.xl-it');
    await center('.xl-it');
    await shot('style', '#gphone', 'img[src*="decor/style_"]', 4);
    await phone('task');
    await p.waitForTimeout(490);
    await press('#gphone [data-xp="tab:tp"]', '[data-tp="drop:xd05"]');
    await p.waitForTimeout(240);
    if (!(await p.locator('[data-tp="drop:xd05"]').count()))
      await press('#gphone [data-xp="tab:tp"]', '[data-tp="drop:xd05"]');
    await center('[data-tp="drop:xd05"]');
    await shot('quest', '#gphone', '.find-objects img', 3);
    await phone('bag');
    await shot('bag', '#gphone', 'img[src*="/find/"]', 1);
    await p.evaluate(async (rev) => {
      const v = __v2;
      v.ctx.game.phone.toggle(false);
      const { filmList } = await import('/v2/media.js?v=' + rev);
      await import('/v2/mediaui.js?v=' + rev);
      window.picker = xmUI.mediaPicker(filmList(), () => {});
    }, rev);
    await shot('media', '.xpick', 'img[src*="media/film_"]', 4);
    await p.evaluate(() => {
      picker.close();
      const a = Object.values(__v2.ctx.mallAct).find((a) => a.spots.some((s) => s.menu === 'bbq'));
      a.run(a.spots.findIndex((s) => s.menu === 'bbq'));
      window.qaStore = a;
    });
    await shot('shop', '.xmgate', 'h2 img');
    await p.evaluate(() => {
      qaStore.close();
      __v2.ctx.play.open({ deck: true });
    });
    await shot('deck', '#xplay', 'img[src*="/cruise/"]', 10);
    await p.evaluate(() => {
      __v2.ctx.play.close();
      const v = __v2;
      v.mini.open();
      v.mini.B.mpp = 0.65;
      v.mini.B.dirty = true;
      v.step(0.05, 7);
    });
    await p.waitForTimeout(1100);
    await p.evaluate(() => {
      __v2.mini.B.dirty = true;
      __v2.step(0.05, 7);
    });
    await shot('map', '#bigmap', '');
    console.log('地图图片请求', mapIcons.size);
    if (!oldView) assert(mapIcons.size > 0);
    await p.evaluate(async (rev) => {
      __v2.mini.close();
      const c = await import('/v2/charcreate.js?v=' + rev);
      window.qaCC = c.openCharCreate(__v2.ctx);
    }, rev);
    await shot('face', '#xcc', '[data-cc="cat"] img', 8);
    await press('[data-cc="grp"][data-k="wear"]', '[data-cc="cat"][data-k="top"]');
    await shot('wear', '#xcc', '[data-cc="cat"] img', 7);
    if (!oldView) {
      assert.equal(await p.locator('.cc-grid > .cc-dot').count(), 0);
      await p.locator('.cc-it .cc-dot').nth(1).click();
      await p.locator('.cc-it .cc-dot.on').first().waitFor();
      assert((await p.locator('.cc-it .cc-dot').count()) > 0);
    }
    await p.evaluate(() => qaCC.close());
    assert.deepEqual(missing, []);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
