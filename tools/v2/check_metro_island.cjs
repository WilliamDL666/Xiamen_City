const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/metro_island.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/metro_island.html?notitle&' + (process.argv[3] || ''), {
      waitUntil: 'domcontentloaded',
      timeout: 170000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    const oldView = process.argv[3]?.startsWith('old');
    async function shot(key, func, arg) {
      const data = await p.evaluate(
        ([code, arg]) => {
          const v = __v2,
            c = v.ctx,
            cam = v.camera;
          const aim = (x, y, z, tx, ty, tz, fov = 62) => {
            cam.position.set(x, y, z);
            cam.fov = fov;
            cam.near = 0.08;
            cam.updateProjectionMatrix();
            cam.lookAt(tx, ty, tz);
            cam.updateMatrixWorld();
          };
          eval('(' + code + ')(v,c,aim,arg)');
          v.draw();
          return [
            c.renderer.domElement.toDataURL('image/jpeg', 0.94).split(',')[1],
            c.renderer.info.render.calls,
            c.renderer.info.render.triangles,
          ];
        },
        [func.toString(), arg],
      );
      fs.writeFileSync('raw/qa1212/reno_' + key + (oldView ? 0 : 1) + '.jpg', Buffer.from(data[0], 'base64'));
      console.log(key, data[1], data[2]);
    }
    await p.evaluate(() => {
      let v = __v2;
      v.setTod('day');
      v.ctx.weather?.set('sunny');
      v.ride.G.min = 720;
      v.step(0.02, 2);
    });
    async function scene(i, key, zone) {
      await p.evaluate(
        ([i, zone]) => {
          let v = __v2,
            s = (v.ctx.metro.all || v.ctx.metro.stations)[i],
            e = s.ENTS[0],
            [x, z] = zone === 'out' ? e.stand : s.L2W(30, 1);
          v.walk(x, z);
          v.P.y = zone === 'out' ? e.gy : zone === 'hall' ? s.HC : s.HP;
          v.step(0.02, 3);
        },
        [i, zone],
      );
      await p.waitForTimeout(520);
      await shot(
        key,
        (v, c, aim, [i, zone]) => {
          let s = (c.metro.all || c.metro.stations)[i],
            e = s.ENTS[0],
            orient = (u, h, w, t, a, b) => {
              let [x, z] = s.L2W(u, w),
                [tx, tz] = s.L2W(t, b);
              aim(x, h, z, tx, a, tz, 70);
            };
          if (zone === 'out') {
            c.metroEnts?.place();
            let a = Math.sin(e.yaw),
              b = Math.cos(e.yaw);
            aim(e.x - a * 10 + b * 5, e.gy + 2.1, e.z - b * 10 - a * 5, e.x, e.gy + 2, e.z, 49);
            c.metroEnts?.place();
          } else if (zone === 'hall') orient(31, s.HC + 1.64, -2.1, 17, s.HC + 1.62, 0.1);
          else orient(31, s.HP + 1.64, -3.5, 17, s.HP + 1.62, -4.8);
        },
        [i, zone],
      );
    }
    console.log(
      'ready',
      await p.evaluate(() => [
        __v2.ctx.metro?.stations.length,
        __v2.ctx.terrainHoles.n.value,
        __v2.ctx.metroDeco?.calls,
      ]),
    );
    await p.waitForFunction(() => window.__v2.ctx.metroEnts);
    await scene(0, 'mOut', 'out');
    await scene(4, 'mHall', 'hall');
    await scene(4, 'mPlat', 'plat');

    if (!oldView) {
      await scene(4, 'mHub', 'out');
      await p.evaluate(() => {
        const v = __v2,
          s = v.ctx.metro.lines[1].stations[1];
        let [x, z] = s.L2W(25, 0);
        v.walk(x, z);
        v.P.y = s.HC;
        v.step(0.016, 3);
        v.ctx.metroRide.press();
      });
      await p.locator('.xmgate').screenshot({ path: 'raw/qa1212/reno_mGate1.jpg' });
      await p.locator('.xmgate [data-route="3"]').click();
      await p.locator('.xmgate [data-k="0"]').click();
      console.log(
        'transfer ticket',
        await p.evaluate(() => {
          let r = __v2.ctx.metroRide;
          let tr = r.R.trip;
          r.R.trip = null;
          return tr;
        }),
      );

      await p.evaluate(() => __v2.ctx.metroEnts?.place());
      await p.addScriptTag({
        content: fs
          .readFileSync('tools/v2/check_metro_walk.js', 'utf8')
          .replaceAll('C.metro.stations', 'C.metro.all'),
      });
      const summary = await p.evaluate(() => {
        let c = __v2.ctx,
          mt = c.metro,
          r = c.metroRide;
        let bad = (x) => x.filter((q) => q.down !== 'ok' || q.up !== 'ok');
        return [
          mt.lines.map((l) => l.stations.length),
          c.metroEnts?.all.length,
          r?.tables.map((t) => t.KT),
          c.terrainHoles.n.value,
          bad(WT.run()),
          bad(WT.runPlat()),
        ];
      });
      console.log('station tests', JSON.stringify(summary).slice(0, 2150));
      await scene(8, 'nWushi', 'out');
      await scene(9, 'nTang', 'plat');
      await scene(10, 'nTorch', 'hall');
      await scene(22, 'nNorth', 'plat');
      await scene(27, 'mSport', 'out');
      await scene(27, 'mTicket', 'hall');
      await scene(41, 'mRail', 'plat');
      await p.waitForTimeout(450);
      await p.screenshot({ path: 'raw/qa1212/reno_mSign1.jpg', quality: 91 });
      const results = await p.evaluate(() => {
        const v = __v2,
          c = v.ctx,
          r = c.metroRide,
          m = c.metro,
          x = v.P;
        function stand(s, u, w, y) {
          let [a, b] = s.L2W(u, w);
          Object.assign(x, { x: a, z: b, y, air: false, vy: 0 });
          v.step(0.02, 2);
        }
        const log = [];
        for (const line of m.lines) {
          const st = line.stations[0];
          stand(st, 25, 0, st.HC);
          r.press();
          const menu = document.querySelector('.xmgate'),
            num = menu?.querySelectorAll('[data-k]').length;
          r.menuPick(0);
          stand(st, 20, 4, st.HC);
          log.push([line.no, num, r.line, r.R.trip?.target, r.R.trip?.inside]);
          const u = st.DOORS[-1][12];
          stand(st, u, -4, st.HP);
          r.arriveIn(0, 'N', -7);
          v.step(0.01, 2);
          stand(st, u, -m.TRACK_V, st.HP);
          let board = r.state().aboard;
          const badge = document.querySelector('#xmann.on .ln');
          const color = document.createElement('i').style;
          color.backgroundColor = line.color;
          if (badge?.textContent !== String(line.no) || badge.style.backgroundColor !== color.backgroundColor) {
            throw Error('上车线路号或线路色不正确 ' + line.no);
          }
          r.arriveIn(1, 'N', -6);
          v.step(0.01, 2);
          const dest = line.stations[1];
          const en = document.querySelector('#xmann.on small em')?.textContent;
          if (!en || en !== dest.en) throw Error('到站英文有误 ' + en + ' / ' + dest.en);
          stand(dest, u, -4.7, dest.HP);
          log.push([board, r.state().aboard, dest.name]);
          if (r.state().aboard) r.leave();
          stand(dest, 26, 0, dest.HC);
        }
        for (const s of m.publicStations.filter((s) => s.change)) {
          stand(s, 25, 0, s.HC);
          r.press();
          r.menuPick(0);
          stand(s, 0, 4, s.HC);
          const a = r.press();
          v.step(0.02, 2);
          const into = m.inside(x)?.id;
          const label = document.querySelector('#xmann.on .k')?.textContent;
          if (label !== '地铁 ' + s.change.no + ' 号线') throw Error('换乘线路有误 ' + label);
          const b = r.press();
          v.step(0.02, 2);
          log.push([s.name, a, into, b, m.inside(x)?.id]);
          stand(s, 26, 0, s.HC);
        }
        return log;
      });
      console.log('journeys', JSON.stringify(results));
      assert.deepEqual(summary.slice(0, 2), [[24, 17, 6], 69]);
      assert.deepEqual(summary.slice(4), [[], []]);
      for (let i = 0; i < 3; i++) {
        assert.deepEqual(results[2 * i + 1].slice(0, 2), [true, false]);
        assert.ok(results[6 + i][1] && results[6 + i][3]);
      }
      // 站名与入口用稳定 ID 关联，不依赖中文后缀。用真实车站和闸机验证手机横竖屏。
      const north = await p.evaluate(() => {
        const v = __v2,
          c = v.ctx,
          r = c.metroRide,
          m = c.metro,
          x = v.P,
          S = m.stations;
        function stand(s, u, z, y) {
          const [a, b] = s.L2W(u, z);
          Object.assign(x, { x: a, z: b, y, air: false, vy: 0 });
          v.step(0.02, 3);
        }
        let seen = [];
        for (const [i, j, dir] of [
          [7, 8, 'N'],
          [8, 9, 'N'],
          [10, 11, 'N'],
          [12, 13, 'N'],
          [13, 12, 'S'],
          [21, 22, 'N'],
          [23, 22, 'S'],
        ]) {
          const st = S[i],
            d = S[j],
            side = dir === 'N' ? -1 : 1,
            u = st.DOORS[side][12];
          stand(st, 25, 0, st.HC);
          r.press();
          r.menuPick(j > i ? j - 1 : j);
          stand(st, 20, 4, st.HC);
          stand(st, u, side * 4, st.HP);
          r.arriveIn(i, dir, -7);
          v.step(0.02, 2);
          stand(st, u, side * m.TRACK_V, st.HP);
          const board = r.state().aboard;
          if (Math.min(i, j) === 12) {
            let seg = r.SEG.find((o) => o.stage && o.dir === dir);
            r.T = seg.t0 + 15;
            v.step(0.02, 2);
            if (!r.state().seg?.stage) throw Error('未进入跨海段 ' + dir);
          }
          r.arriveIn(j, dir, -6);
          v.step(0.01, 3);
          const inTrain = r.state().aboard;
          stand(d, u, side * 4.7, d.HP);
          seen.push([st.name, d.name, board, inTrain, r.state().aboard]);
          if (r.state().aboard) r.leave();
          stand(d, 26, 0, d.HC);
        }
        return seen;
      });
      console.log('north', JSON.stringify(north));
      for (const row of north) assert.deepEqual(row.slice(2), [true, true, false]);
      const gates = await p.evaluate(async () => {
        const { ENTRANCES } = await import('/v2/entrances.js');
        const stations = __v2.ctx.metro.publicStations;
        const count = stations.map(
          (s) => ENTRANCES.filter((e) => e.id?.startsWith('metro_' + s.id + '_')).length,
        );
        return [
          count.reduce((a, b) => a + b, 0),
          count.every(Boolean),
          ENTRANCES.some((e) => e.name?.includes('站站')),
        ];
      });
      assert.deepEqual(gates, [69, true, false]);
      await p.evaluate(() => {
        const v = __v2,
          s = v.ctx.metro.lines[2].stations[0];
        const [x, z] = s.L2W(25, 0);
        v.walk(x, z);
        v.P.y = s.HC;
        v.step(0.02, 3);
        v.ctx.metroRide.press();
      });
      await p.locator('.xmgate [data-route="2"]').click();
      const gate = p.locator('.xmgate');
      assert.equal(await gate.locator('[data-k]').count(), 17);
      for (const [width, height] of [
        [390, 844],
        [844, 390],
      ]) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(350);
        const res = await gate.evaluate((el) => {
          const g = el.querySelector('.grid'),
            box = el.getBoundingClientRect();
          return [
            g.scrollWidth <= g.clientWidth + 1,
            box.left >= 0 && box.right <= innerWidth,
            box.top >= 0 && box.bottom <= innerHeight,
            !el.querySelector('h2').textContent.includes('站站'),
          ];
        });
        console.log('gate', width, res);
        assert.ok(res.every(Boolean));
        await p.screenshot({ path: 'raw/qa1212/reno_mPhone' + width + '1.jpg', quality: 91 });
      }
      await gate.locator('[data-k]').last().click();
      assert.equal(await p.evaluate(() => __v2.ctx.metroRide.R.trip?.target), '五通');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
