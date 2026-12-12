const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/fill_e.html', html);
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
    if (process.argv[3]?.startsWith('old'))
      await p.route(/\/v2\/(game|play|sportsui|lifeui|gifts)\.js(\?.*)?$/, (r) => {
        const file = new URL(r.request().url()).pathname.slice(1);
        const v = html.match(/\?v=(\d+)/)[1];
        const code = require('node:child_process')
          .execFileSync('git', ['show', '3db0a924:' + file], { encoding: 'utf8' })
          .replace(/\?v=\d+/g, '?v=' + v);
        return r.fulfill({ contentType: 'text/javascript', body: code });
      });
    await p.goto('http://qa1.localhost:8765/raw/qa1212/fill_e.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    const oldView = process.argv[3]?.includes('oldfill');
    const errs = [];
    p.on('response', (r) => {
      if (r.status() === 404) errs.push(r.url());
    });
    await p.waitForFunction(
      () => __v2.ctx.gifts && __v2.ctx.phonePages?.sport && __v2.ctx.play && __v2.ctx.life,
      {},
      { timeout: 130000 },
    );
    await p.evaluate(() => {
      const v = __v2,
        g = v.ctx.game;
      v.setMode('walk');
      v.walk(976, 1074, 270, 0);
      v.ride.G.min = 720;
      v.setTod('day');
      v.step(0.05, 25);
      for (const k of [
        '鲜鱼·鲈鱼',
        '家常菜·清蒸鲈鱼',
        '菜·小管',
        '菜·上海青',
        '菜·豆腐',
        'snack_pie',
        'sofa_rattan',
        'catbag',
        ...g.GIFT.map((f) => f.id),
      ])
        g.addItem(k);
      for (const [id, n] of [
        ['shop_tea2', '铁观音'],
        ['shop_ice', '花生冰淇淋'],
        ['shop_tea', '茶饮'],
        ['shop_sgt', '四果汤'],
      ])
        g.consume({ id, n, kind: 'food', p: 0, st: 4, d: '旅行美食' });
      g.phone.toggle(true);
    });
    async function snap(page, sel, sub, min = 1) {
      const el = p.locator(sel).first();
      await el.waitFor({ timeout: 12000 });
      await p.waitForTimeout(360);
      const count = await el.evaluate(async (e, sub) => {
        const all = [...e.querySelectorAll(sub)];
        await Promise.all(all.map((i) => i.decode?.().catch(() => {})));
        return all.filter((i) => i.naturalWidth > 0).length;
      }, sub);
      console.log(page, count);
      await el.screenshot({ path: 'raw/qa1212/reno_e' + page + (oldView ? 0 : 1) + '.jpg', timeout: 16000 });
      if (!oldView) assert(count >= min, page + ' ' + count);
    }
    for (const [pg, sub, num] of [
      [
        'bag',
        '.qi img[src*="/minigame/"],.qi img[src*="/fish/"],.qi img[src*="/menu/"],.qi img[src*="/life/"]',
        6,
      ],
      ['food', '.row img', 1],
      ['biz', '.pic img', 3],
      ['sport', '.xsp-it .ic img', 7],
    ]) {
      await p.evaluate((pg) => {
        const g = __v2.ctx.game;
        g.phone.page = pg;
        g.phone.render();
        if (pg === 'food') {
          const el = [...document.querySelectorAll('#gphone *')].find(
            (e) => e.childElementCount === 0 && e.textContent.includes('别处吃到的'),
          );
          el?.scrollIntoView({ block: 'center' });
        }
      }, pg);
      await snap(pg, '#gphone', sub, num);
    }
    await p.evaluate(() => {
      const ctx = __v2.ctx;
      ctx.game.phone.toggle(false);
      ctx.play.open();
      const el =
        document.querySelector('#xplay img[src*="play_heli"]') ||
        [...document.querySelectorAll('#xplay button')].find((e) => e.textContent.includes('直升机'));
      if (el) {
        const det = el.closest('details');
        if (det) det.open = true;
        el.scrollIntoView({ block: 'center' });
      }
    });
    await snap('play', '#xplay', 'img[src*="play_heli"], img[src*="play_xmu_"],img[src*="play_nightmarket"]', 2);
    await p.evaluate(() => {
      const c = __v2.ctx;
      c.play.close();
      const o = c.gifts.NPC.find((e) => e.av) || c.gifts.NPC[0];
      __v2.walk(o.x, o.z, 0, 0);
      c.gifts.open(o.id);
    });
    await snap('gift', '#gfMenu', 'button img', 1);
    assert.deepEqual(errs, []);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
