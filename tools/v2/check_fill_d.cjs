const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/fill_d.html', html);
(async () => {
  let browser = await chromium.launch({
    channel: 'msedge',
    args: ['--mute-audio', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1240, height: 760 } });
    const missing = [];
    p.on('response', (r) => {
      if (r.status() === 404) missing.push(r.url());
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
      await p.route(
        /\/v2\/(mall_act|sm_shopkit|postcard_sites|ui_art|penthouse_up|item_art)\.js(\?.*)?$/,
        (r) => {
          const file = new URL(r.request().url()).pathname.slice(1);
          const v = html.match(/\?v=(\d+)/)[1];
          const code = require('node:child_process')
            .execFileSync('git', ['show', 'cf7c5cfb:' + file], { encoding: 'utf8' })
            .replace(/\?v=\d+/g, '?v=' + v);
          return r.fulfill({ contentType: 'text/javascript', body: code });
        },
      );
    await p.goto('http://qa1.localhost:8765/raw/qa1212/fill_d.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    const oldView = process.argv[3]?.startsWith('old'),
      nums = html.match(/\?v=(\d+)/)[1];
    const menus =
      'bbq,hotpot,hotpot2,seafood,tea,nw,burger,food,cafe,popcorn,market,jewel,book,digital,kidswear,jewelry,beauty,sport2,home'.split(
        ',',
      );
    await p.evaluate(
      async ({ menus, nums }) => {
        const v = __v2;
        v.setMode('walk');
        v.walk(1575, -3590, 0, 0);
        v.setTod('day');
        v.ride.G.min = 720;
        v.step(0.04, 9);
        const { makeMallAct, MENUS } = await import('/v2/mall_act.js?v=' + nums);
        await import('/v2/sm_shopkit.js?v=' + nums);
        const live = Object.values(v.ctx.mallAct || {});
        const spots = menus.map((menu, i) => ({
          menu,
          act: 'menu',
          F: { ox: 0, oz: 0, tx: 1, tz: 0, nx: 0, nz: 1 },
          y: 0,
          shop: { name: MENUS[menu].title, id: menu },
        }));
        const test = makeMallAct(v.ctx, {
          id: 'qaMenu',
          name: '商场',
          spots,
          Y0: 0,
          toW: (x, z) => [x, z],
          toL: (x, z) => [x, z],
        });
        window.menuOpen = (i) => {
          const key = menus[i];
          const real = live.find((a) => a.spots.some((s) => s.menu === key && ['shop', 'menu'].includes(s.act)));
          if (real) {
            real.run(real.spots.findIndex((s) => s.menu === key && ['shop', 'menu'].includes(s.act)));
            return true;
          }
          test.run(i);
          return false;
        };
        window.menuClose = () => test.close();
      },
      { menus, nums },
    );
    let real = 0;
    for (let i = 0; i < menus.length; i++) {
      if (await p.evaluate((i) => menuOpen(i), i)) real++;
      const menu = p.locator('.xmgate').last();
      await menu.waitFor({ timeout: 6000 });
      const totals = await menu.evaluate(async (x) => {
        const rows = [...x.querySelectorAll('[data-k]')],
          imgs = [...x.querySelectorAll('[data-k] img')];
        await Promise.all(
          imgs.map((m) =>
            m.decode().catch(() => {
              throw Error('解码失败 ' + m.src);
            }),
          ),
        );
        return [rows.length, imgs.filter((y) => y.naturalWidth).length];
      });
      console.log(menus[i], totals);
      if (!oldView) assert(totals[0] > 0 && totals[0] === totals[1], menus[i]);
      await menu.screenshot({
        path: 'raw/qa1212/reno_d' + menus[i] + (oldView ? 0 : 1) + '.jpg',
        timeout: 13000,
      });
      await p.evaluate(() => menuClose());
    }
    console.log('在场店铺', real);
    if (!oldView) {
      const report = await p.evaluate(async (nums) => {
        const { itemArt } = await import('/v2/item_art.js?v=' + nums);
        const { STAMP_ART, SPOT_ART } = await import('/v2/ui_art.js?v=' + nums);
        const paths = [
          '菜·豆腐',
          '鲜鱼·黑鲷',
          '状元饼',
          '对堂饼',
          '三红饼',
          '四进饼',
          '二举饼',
          '一秀饼',
          ...Array.from({ length: 6 }, (_, k) => 'plush_' + k),
        ].map((k) => itemArt(k));
        for (const k of ['园林植物园', '白鹭洲音乐喷泉', '邮轮 · 环鼓浪屿'])
          paths.push('../assets/ui/spot/' + SPOT_ART[k] + '.jpg', '../assets/ui/stamp/' + STAMP_ART[k] + '.png');
        for (const a of paths) {
          if (!a) throw Error('缺图');
          const img = new Image();
          img.src = a;
          await img.decode();
        }
        return paths.length;
      }, nums);
      assert.equal(report, 20);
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
