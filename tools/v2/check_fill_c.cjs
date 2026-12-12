const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/fill_c.html', html);
(async () => {
  let browser = await chromium.launch({
    channel: 'msedge',
    args: ['--mute-audio', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1240, height: 760 } });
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
      await p.route(/\/v2\/(achv|phone_ui)\.js(\?.*)?$/, (r) => {
        const file = new URL(r.request().url()).pathname.slice(1);
        const v = html.match(/\?v=(\d+)/)[1];
        const code = require('node:child_process')
          .execFileSync('git', ['show', '9fcdeed2:' + file], { encoding: 'utf8' })
          .replace(/\?v=\d+/g, '?v=' + v);
        return r.fulfill({ contentType: 'text/javascript', body: code });
      });
    await p.goto('http://qa1.localhost:8765/raw/qa1212/fill_c.html?notitle&' + (process.argv[3] || ''), {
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
      const path = 'raw/qa1212/reno_c' + key + (oldView ? 0 : 1) + '.jpg';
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
    const press = (sel) =>
      p
        .locator(sel)
        .first()
        .evaluate((e) => e.click());
    await p.waitForFunction(() => __v2.ctx.achv && __v2.ctx.phonePages?.achv, {}, { timeout: 90000 });
    await p.evaluate(() => {
      const v = __v2;
      v.setMode('walk');
      v.walk(976, 1074, 270, 0);
      v.ride.G.min = 720;
      v.setTod('day');
      v.step(0.05, 100);
    });
    await p.waitForTimeout(1300);
    await p.evaluate(() => {
      const v = __v2;
      v.step(0.05, 60);
      v.ctx.emit('eat', 'scm');
    });
    await shot('unlock', '#toast', '.a img[src*="a_eat_first"]');
    const n = await p.evaluate(async (oldView) => {
      const ctx = __v2.ctx;
      const all = ctx.achv.list(),
        paths = [...new Set(all.map((a) => a.art))];
      if (!oldView)
        await Promise.all(
          paths.map((src) => {
            const i = new Image();
            i.src = src;
            return i.decode();
          }),
        );
      const done = all.find((a) => a.id === 'eat_first').done;
      ctx.toast('成就', '');
      if (document.querySelector('#toast .a img')) throw Error('旧成就徽章残留');
      ctx.game.phone.toggle(true);
      return [all.length, paths.length, done, all.filter((a) => !a.hid || a.done).length];
    }, oldView);
    console.log(n);
    if (!oldView) assert.deepEqual(n.slice(0, 3), [86, 72, true]);
    await phone('achv');
    await shot('achv', '#gphone', '.xa-ic img', n[3]);
    assert.equal(await p.locator('.xa.hid .xa-ic img').count(), 0);
    assert.deepEqual(missing, []);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
