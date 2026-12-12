const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/civic.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/civic.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    const prior = process.argv[3] === 'oldcivic';
    await p.waitForFunction(() => __v2.ctx.sportsCenter?.mesh && __v2.ctx.quests, {}, { timeout: 180000 });
    const state = await p.evaluate(() => {
      let v = __v2,
        c = v.ctx;
      v.ride.G.min = 720;
      v.setTod('day');
      v.view(1421, -5496, 384, 44, 110);
      v.step(0.05, 10);
      return [
        c.sports.tracks.find((t) => t.id === 'tyzx')?.lanes,
        c.sports.hoops.length,
        c.sports.dance?.x,
        c.civic?.name,
      ];
    });
    console.log(state);
    if (!prior) {
      assert.equal(state[3], '厦门文化艺术中心');
      const inside = await p.evaluate(() => {
        const v = __v2,
          { blocked, world } = v.ctx.civic.userData.civicPlan;
        const check = (u, b) => blocked(...world(u, b), 2);
        const halls = [
          [-52, -90],
          [52, -90],
          [52, 90],
          [-52, 90],
        ];
        return [
          halls.every((t) => check(...t)),
          Array.from({ length: 331 }, (_, i) => i - 165).every((u) => !check(u, 0)),
          !blocked(1552, -5533, 2),
          v.ctx.civic.children.length,
        ];
      });
      console.log('四馆墙体、中央通道、导览落点、批次', inside);
      assert.deepEqual(inside.slice(0, 3), [true, true, true]);
    }
    if (!prior) {
      const halls = await p.evaluate(() => {
        const v = __v2,
          c = v.ctx;
        const guides = v.guide.items.filter((i) => ['厦门文化艺术中心', '厦门市体育中心'].includes(i.n));
        return guides.map((g) => [g.n, c.guideLand(g)?.x]);
      });
      console.log('导览', halls);
      assert.equal(halls.length, 2);
      const extra = await p.evaluate(() => {
        const c = __v2.ctx;
        return [
          c.sportsCenter.seats?.count,
          c.sportsCenter.bowlAt(1380.6, -5082.7),
          c.sports.pitches.some((t) => t.id === 'tyzx'),
          c.sportsCenter.bowl.filter((s) => s.gate).length,
        ];
      });
      console.log('座椅、中央草坪、球场、开口', extra);
      assert.ok(extra[0] > 12000 && extra[1] === null && extra[2] && extra[3] > 0);
    }
    assert.equal(state[0], 8);
    assert.ok(state[1] >= 24);
    await p.waitForTimeout(5700);
    async function shot(name, x, y, z, tx, ty, tz, night = false, walk = false) {
      const res = await p.evaluate(
        ([x, y, z, tx, ty, tz, night, walk]) => {
          let v = __v2,
            c = v.ctx;
          v.ride.G.min = night ? 1200 : 720;
          v.setTod(night ? 'night' : 'day');
          if (walk) {
            v.setMode('walk');
            c.avatar.setThird(false);
            v.walk(
              x,
              z,
              (Math.atan2(tx - x, tz - z) * 180) / Math.PI,
              Math.atan2(ty - y, Math.hypot(tx - x, tz - z)),
            );
          } else {
            v.setMode('fly');
            v.camera.position.set(x, y, z);
            v.controls.target.set(tx, ty, tz);
            v.controls.update();
          }
          v.step(0.045, 20);
          v.draw();
          return [v.camera.position.toArray(), c.renderer.info.render.calls];
        },
        [x, y, z, tx, ty, tz, night, walk],
      );
      console.log(name, res);
      await p.waitForTimeout(1500);
      const raw = await p.evaluate(() => {
        const v = __v2;
        v.draw();
        return v.ctx.renderer.domElement.toDataURL('image/jpeg', 0.93).split(',')[1];
      });
      const file = 'raw/qa1212/civ_' + name + (prior ? '0' : '1');
      fs.writeFileSync(file + '.jpg', Buffer.from(raw, 'base64'));
      if (walk) await p.screenshot({ path: file + 'hud.jpg', quality: 90 });
    }
    await shot('air', 1735, 286, -5398, 1421, 4, -5496);
    await shot('main', 1598, 11, -5547, 1480, 10, -5512);
    await shot('walk', 1544, 3.62, -5531, 1460, 9, -5507, false, true);
    await shot('night', 1609, 28, -5532, 1480, 10, -5512, true);
    if (!prior) {
      await shot('inside', 1489, 3.62, -5515, 1465, 7, -5497, false, true);
      await shot('roof', 1442, 316, -5160, 1422, 10, -5496);
    }
    if (!prior) {
      const walk = await p.evaluate(() => {
        const v = __v2,
          c = v.ctx,
          plan = c.civic.userData.civicPlan;
        const [x, z] = plan.world(110, 0);
        v.setMode('walk');
        v.walk(x, z, -74.13, 0);
        v.P.yaw = 0.277 - Math.PI / 2;
        const start = [v.P.x, v.P.z];
        dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
        v.step(0.05, 164);
        dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
        return [Math.hypot(v.P.x - start[0], v.P.z - start[1]), v.P.y];
      });
      console.log('东广场穿过横梁', walk);
      assert.ok(walk[0] > 16);
    }
    await shot('field', 1548, 229, -4844, 1381, 3, -5083);
    await shot('pitch', 1380.6, 3.62, -5082.7, 1289, 17, -5054, false, true);
    await shot('gate', 1420, 5, -4946, 1407, 9, -4991);
    await shot('lamps', 1396, 12, -5028, 1369, 16, -5120, true);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
