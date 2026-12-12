// 仓库根目录启动 8765 服务，安装 npm install --prefix raw/qa1212 playwright-core，运行 node tools/v2/check_kitchen.cjs [egg ...]。
// 用隔离的 Edge 和模拟时钟依次完成练习、小测和正式做菜。截图覆盖 docs/img/codex/kitchen_*，过程图存 raw/qa1212。
const { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 800 } }),
      err = [];
    p.on('pageerror', (e) => {
      err.push(e.message);
      if (err.length < 3) console.error(e.stack);
    });
    const url = 'http://qa1.localhost:8765/v2/kitchen-test.html';
    await p.route(url, (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body></body>' }),
    );
    await p.goto(url);
    await p.evaluate(async () => {
      localStorage.setItem('xm.sfx', '0');
      window.results = [];
      window.pay = 0;
      let t = performance.now(),
        i = 0,
        frames = new Map();
      window.requestAnimationFrame = (f) => (frames.set(++i, f), i);
      window.cancelAnimationFrame = (n) => frames.delete(n);
      window.tick = (n = 1) => {
        while (n--) {
          const a = [...frames.values()];
          frames.clear();
          t += 40;
          for (let f of a) f(t);
        }
      };
      window.label = () => document.querySelector('.skillLesson')?.innerText;
      window.key = (code) => dispatchEvent(new KeyboardEvent('keydown', { code }));
      window.cv = () => document.querySelector('canvas');
      window.ptr = (type, x, y) =>
        cv().dispatchEvent(new PointerEvent('pointer' + type, { clientX: x, clientY: y, bubbles: true }));
      window.click = (r) => {
        ptr('down', r.cx ?? r.x, r.cy ?? r.y);
        ptr('up', r.cx ?? r.x, r.cy ?? r.y);
      };
      window.drag = (a, z) => {
        ptr('down', a.cx, a.cy);
        ptr('move', z.cx, z.cy);
        ptr('up', z.cx, z.cy);
      };
      window.opts = { debug: true, onEnd: (r) => results.push(r), onClose: () => results.push('close') };
    });
    const shot = async (id) =>
      p.screenshot({ path: 'docs/img/codex/kitchen_' + id + '.jpg', quality: 88, timeout: 15000 });
    for (const id of process.argv.length > 2
      ? process.argv.slice(2)
      : 'egg shrimp soup greens clam squid noodle fish bass'.split(' ')) {
      await p.evaluate(async (id) => {
        results = [];
        pay = 0;
        window.snaps = {};
        const f = (await import('./homecook.js')).openHomeCook;
        window.game = f({
          ...opts,
          dish: id === 'bass' ? 'fish' : id,
          fishName: id === 'bass' ? '鲈鱼' : undefined,
          beforeStart: () => !!++pay,
        });
        tick(2);
      }, id);
      await p.waitForTimeout(700);
      for (let round = 0; round < 3; round++) {
        if (round === 2)
          await p.evaluate(() => {
            [...document.querySelectorAll('.skillLesson button')].find((b) => b.innerText === '开始').click();
            tick(2);
          });
        const report = await p.evaluate(
          ({ id, round }) => {
            const { S, LAY: l, recipe: d, chipRects, handArea } = __homeCookDbg;
            const sum = d.steps.reduce((s, a) => s + a.w, 0);
            const snap = (k) => {
              if (!round && !snaps[k]) snaps[k] = cv().toDataURL('image/jpeg', 0.87);
            };
            for (let i = 0; i < 60 && !S.ended; i++) {
              let a = S.act;
              tick();
              if (a.k === 'soak') {
                drag(l.boardChip, l.saltbowl);
                tick(180);
                snap('soak');
                drag(l.saltbowl, l.board);
              }
              if (a.k === 'wash') {
                drag(l.boardChip, l.sink);
                ptr('down', l.sink.cx, l.sink.cy);
                tick(60);
                snap('wash');
                ptr('up', l.sink.cx, l.sink.cy);
              }
              if (a.k === 'chop') {
                if (S.ch.cuts === a.cuts - 1) snap('cut');
                for (let t = 0; t < 120 && Math.abs(S.ch.marker - S.ch.zone) > 0.021; t++) tick();
                click(l.board);
              }
              if (a.k === 'order') {
                drag(chipRects(a.items.length - S.ord.got)[0], l[d.vessel]);
              }
              if (a.k === 'heat') {
                for (let k = 0; k <= a.fire; k++) click(a.to === 'pot' ? l.knobR : l.knobL);
                for (let j = 0; j < 300 && S.h.cook < a.secs; j++) tick();
                snap('heat');
                click(l.action);
              }
              if (a.k === 'season') {
                for (let [key, n] of Object.entries(a.need))
                  while (n--) click(l.bottles.find((b) => b.id === key).box);
                tick(6);
                snap('pour');
                click(l.action);
              }
              if (a.k === 'mix' || a.k === 'fold') {
                let r = handArea();
                if (a.k === 'mix') click(r);
                click(r);
                tick(15);
                if (S.act !== a || S.motion.progress) throw Error(id + ' 静点跳过手势');
                ptr('down', r.cx, r.cy);
                for (let j = 0; j < 42; j++) {
                  let x = a.k === 'mix' ? Math.cos(j * 0.43) : j % 2 ? -1 : 1;
                  ptr('move', r.cx + r.w * 0.3 * x, r.cy + r.h * 0.3 * Math.sin(j * 0.43));
                  if (j === 3) {
                    tick();
                    snap(a.k);
                  }
                }
                ptr('up', r.cx, r.cy);
                tick(13);
              }
              if (a.k === 'plate') drag(l[d.vessel], l[d.serve]);
            }
            tick(2);
            return { ok: S.ended, k: S.act.k, score: S.score, msg: S.note, sum, results, pay };
          },
          { id, round },
        );
        if (!report.ok) throw Error(id + ' ' + JSON.stringify(report));
        assert.equal(report.sum, 100);
        if (round < 2) {
          assert.equal(report.pay + report.results.length + report.score, 0);
          await p.evaluate(() => tick(2));
          assert.match(await p.evaluate(() => label()), round ? /学会了/ : /小测/);
          if (round) await shot(id + '_plate');
        } else {
          assert.equal(report.pay, 1);
          assert.equal(report.results.length, 1);
          assert.ok(report.score >= 90);
          await shot(id + '_final');
          console.log('PASS', id, report.score);
        }
      }
      for (let [k, v] of Object.entries(await p.evaluate(() => snaps)))
        require('fs').writeFileSync(
          'raw/qa1212/' + id + '_' + k + '.jpg',
          Buffer.from(v.split(',')[1], 'base64'),
        );
      await p.evaluate(() => {
        game.close();
        tick();
      });
      assert.deepEqual(err, []);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
