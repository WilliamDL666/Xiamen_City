const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/fill_f.html', html);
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
      await p.route(/\/v2\/(item_art|tower|mall_more|charcreate)\.js(\?.*)?$/, (r) => {
        const file = new URL(r.request().url()).pathname.slice(1);
        const v = html.match(/\?v=(\d+)/)[1];
        const code = require('node:child_process')
          .execFileSync('git', ['show', '0de0fff7:' + file], { encoding: 'utf8' })
          .replace(/\?v=\d+/g, '?v=' + v);
        return r.fulfill({ contentType: 'text/javascript', body: code });
      });
    await p.goto('http://qa1.localhost:8765/raw/qa1212/fill_f.html?notitle&' + (process.argv[3] || ''), {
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
      const path = 'raw/qa1212/reno_f' + key + (oldView ? 0 : 1) + '.jpg';
      if (sel === '.xmgate' || sel === '#toast' || sel === '.xmenu:visible') {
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
    await p.waitForFunction(() => __v2.ctx.mallMore?.IA && __v2.ctx.towerA?.IA, {}, { timeout: 65000 });
    await p.evaluate(() => {
      const v = __v2;
      v.setMode('walk');
      v.walk(976, 1074, 270, 0);
      v.ride.G.min = 720;
      v.setTod('day');
      v.step(0.05, 96);
    });
    await p.waitForTimeout(1000);
    await p.evaluate(() => __v2.step(0.06, 110));
    await p.waitForTimeout(400);
    const menuNames = [
      '看看叠衣台',
      '点一杯喜茶',
      '开冷柜',
      '买个冰淇淋',
      '两两书吧 · 买本书',
      '闽南剪纸',
      '奖品兑换',
      '关东煮 · 咖啡',
    ];
    for (const [idx, n] of menuNames.entries()) {
      const length = await p.evaluate((n) => {
        const c = __v2.ctx.mallMore;
        const target = c.IA.find((t) => {
          try {
            return t.label().join('|').includes(n);
          } catch {
            return false;
          }
        });
        if (!target) throw Error('找不到店内入口 ' + n);
        target.act();
        return document.querySelectorAll('.xmenu[style*="display: block"] [data-i]').length;
      }, n);
      assert(length > 0, n);
      await shot('store' + idx, '.xmenu:visible', '[data-i] img', length);
      await p.evaluate(() => __v2.ctx.mallMore.closeMenu());
    }
    await p.evaluate(() => {
      const c = __v2.ctx.towerA;
      const stamps = c.IA.filter((o) => o.label?.()?.[0] === '盖纪念章');
      if (stamps.length !== 4) throw Error('纪念章 ' + stamps.length);
      stamps.forEach((t) => t.act());
      c.IA.find((t) => t.label?.()?.[0] === '领登顶证书').act();
    });
    await shot(
      'tower',
      oldView ? 'div:has(> div:text-is("登 顶 证 书")):visible' : '#tower-certificate',
      'img',
      5,
    );
    await p.evaluate(() => {
      const g = __v2.ctx.game;
      for (const id of [
        '邮轮模型',
        '船长帽',
        '白鹭冰箱贴',
        '丝巾',
        '喜茶 5 元券',
        '娃娃·小海龟',
        '冰淇淋券',
        '停车 2 小时',
        '《渡轮上的五分钟》',
      ])
        g.addItem(id);
      for (const id of ['hotel_suite_meal', 'home_tart', 'home_ytz', 'home_tea', 'home_egg', 'home_mojito'])
        g.consume({
          kind: 'food',
          id,
          n: {
            hotel_suite_meal: '套房闽南菜',
            home_tart: '自家烤的蛋挞',
            home_ytz: '冰镇杨桃汁',
            home_tea: '自家泡的功夫茶',
            home_egg: '番茄炒蛋',
            home_mojito: '无酒精莫吉托',
          }[id],
          st: 1,
          p: 0,
        });
      __v2.step(0.08, 72);
      g.phone.toggle(true);
    });
    await p.waitForTimeout(1250);
    await phone('bag');
    await shot('bag', '#gphone', '.qi img:not([src$="/bag.png"])', 10);
    await phone('food');
    await p.evaluate(() => {
      const el = [...document.querySelectorAll('#gphone *')].find(
        (e) => e.childElementCount === 0 && e.textContent.includes('别处吃到的'),
      );
      el?.scrollIntoView({ block: 'center' });
    });
    await shot('food', '#gphone', '.row img', 6);
    await p.evaluate(async (rev) => {
      __v2.ctx.game.phone.toggle(false);
      const c = await import('/v2/charcreate.js?v=' + rev);
      window.qaCC = c.openCharCreate(__v2.ctx);
    }, rev);
    await p.locator('[data-cc="grp"][data-k="wear"]').click();
    let total = 0;
    for (const k of ['top', 'bottom', 'shoe', 'hat', 'glasses', 'bag', 'acc']) {
      const x = p.locator('[data-cc="cat"][data-k="' + k + '"]');
      if (!(await x.evaluate((b) => b.classList.contains('on')))) await x.click();
      if (['top', 'bottom', 'shoe', 'bag', 'acc'].includes(k)) await shot('wear' + k, '#xcc', '.cc-choice img');
      const paths = await p.evaluate(async () => {
        const list = [...document.querySelectorAll('.cc-choice img')];
        await Promise.all(list.map((e) => e.decode()));
        return list.map((i) => i.src);
      });
      if (!oldView) assert.equal(new Set(paths).size, paths.length, k);
      total += paths.length;
    }
    console.log('衣帽间', total);
    assert.equal(total, 59);
    await p.locator('[data-cc="cat"][data-k="top"]').click();
    for (const [width, height] of [
      [390, 844],
      [780, 380],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(450);
      if (!oldView)
        assert(
          await p.evaluate(
            () =>
              document.querySelector('#xcc .cc-nm').getBoundingClientRect().bottom <=
              document.querySelector('#xcc .cc-pv canvas').getBoundingClientRect().top + 2,
          ),
        );
      const dims = await p.evaluate(() => {
        const e = document.querySelector('#xcc .cc-body');
        const btn = document.querySelector('#xcc [data-cc="save"]').getBoundingClientRect();
        e.scrollTop = e.scrollHeight;
        return [
          btn.bottom <= innerHeight && btn.right <= innerWidth,
          e.clientHeight,
          e.scrollHeight - e.scrollTop - e.clientHeight,
        ];
      });
      console.log('款式区与保存按钮', width, dims);
      if (!oldView) assert(dims[0] && dims[1] > 80 && dims[2] <= 1);
      await p.evaluate(() => {
        document.querySelector('#xcc .cc-body').scrollTop = 0;
      });
      await shot('mobile' + width, '#xcc', '.cc-choice img', 10);
    }
    await p.evaluate(() => qaCC.close());
    if (!oldView) {
      await p.setViewportSize({ width: 1240, height: 760 });
      const total = await p.evaluate(async (rev) => {
        const { taskBag, finds, findURL } = await import('/v2/scene_icons.js?v=' + rev);
        const list = __v2.ctx.taskpoints.list.filter((p) => p.steps[0].k === 'find');
        for (const point of list) {
          const items = point.steps[0].items;
          for (const { n } of items) {
            const img = new Image();
            img.src = findURL(n);
            await img.decode();
          }
          for (const [s, f, count] of [
            [0, [], 0],
            [0, [0], 1],
            [1, [], items.length],
            [2, [], 0],
          ]) {
            const prog = { s, f };
            const body = taskBag({
              taskpoints: { list, state: () => ({ acc: s === 2 ? {} : { [point.id]: prog } }) },
            });
            if ((body.match(/<img/g) || []).length !== count) throw Error(point.id);
            if (s !== 2 && (finds(point, prog).match(/✓/g) || []).length !== count) throw Error(point.n);
          }
        }
        return list.length;
      }, rev);
      console.log('找物任务', total);
      assert(total >= 11);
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
