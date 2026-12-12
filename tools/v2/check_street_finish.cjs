// 仓库根目录启动本地 8765 服务，npm install --prefix raw/qa1212 playwright-core three@0.160.0
// node tools/v2/check_street_finish.cjs oldstreetfinish 以及 node tools/v2/check_street_finish.cjs
// 使用独立临时浏览器存档。固定画幅、静态和移动视角，含 GPU 同步耗时，不能当作行驶帧率。
const legacy = process.argv[2] === 'oldstreetfinish';
const prefix = 'raw/qa1212/' + (legacy ? 'before_' : 'after_');
const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/street_qa.html', html);
(async () => {
  let browser = await chromium.launch({
    channel: 'msedge',
    args: ['--mute-audio', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1120, height: 680 } });
    let errors = [];
    p.on('pageerror', (e) => {
      if (errors.length < 3) console.error(e.stack);
      errors.push(e.message);
    });
    p.on('console', (m) => {
      if (m.type() === 'error' && m.text().includes('THREE')) errors.push(m.text().slice(0, 185));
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
    await p.addInitScript((old) => {
      localStorage.setItem('xm.avatar', JSON.stringify(old));
      localStorage.setItem('xm.tut', JSON.stringify({ done: true, tips: { garage: true } }));
      localStorage.setItem('xm.sfx', '0');
      localStorage.setItem('xm.clock', '1160');
    }, old);
    await p.goto(
      'http://qa1.localhost:8765/raw/qa1212/street_qa.html?notitle&' + (legacy ? 'oldstreetfinish' : ''),
      { waitUntil: 'domcontentloaded', timeout: 90000 },
    );
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 150000 });
    const rows = [];
    const gpu = await p.evaluate(() => {
      let v = __v2,
        gl = v.ctx.renderer.getContext(),
        d = gl.getExtension('WEBGL_debug_renderer_info');
      return d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL);
    });
    console.log('GPU', gpu);
    for (const [id, cx, cz, min] of [
      ['lujiang', -2074, -1582, 880],
      ['baicheng', 976, 1074, 860],
      ['siming', -1480, -1730, 1160],
    ]) {
      const entry = await p.evaluate(
        async ({ cx, cz, min }) => {
          const v = __v2;
          v.ctx.avatar.setThird(false);
          v.ctx.fx.autoRes.feed = () => {};
          v.ctx.renderer.setPixelRatio(1);
          v.ctx.fx.composer.setPixelRatio(1);
          v.ctx.fx.nightFX.setPixelRatio(1);
          let best = Infinity,
            r;
          for (let l of v.street.ST.lanes)
            for (let k = 1; k < l.p.length; k++) {
              const [x, z] = l.p[k - 1],
                [x1, z1] = l.p[k],
                len = Math.hypot(x1 - x, z1 - z),
                u = (x + x1) * 0.5,
                b = (z + z1) * 0.5,
                d = Math.hypot(cx - u, cz - b) + Math.max(0, 15 - len);
              if (d < best && len > 3) {
                r = [u, b, (Math.atan2(x1 - x, z1 - z) * 180) / Math.PI];
                best = d;
              }
            }
          v.ride.G.min = min;
          v.walk(...r, -0.069);
          await v.city.loadAround(r[0], r[1], 630);
          v.step(0.02, 5);
          v.draw();
          return r;
        },
        { cx, cz, min },
      );
      await p.waitForTimeout(6800);
      await p.evaluate(() => {
        let v = __v2;
        v.step(0.03, 10);
        v.draw();
      });
      const row = await p.evaluate(() => {
        const v = __v2;
        v.step(0.02, 4);
        v.draw();
        const r = v.ctx.renderer,
          gl = r.getContext(),
          px = new Uint8Array(4),
          sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const a = [];
        assertSize();
        function assertSize() {
          if (gl.drawingBufferWidth !== 1120 || gl.drawingBufferHeight !== 680) throw Error('非预期画幅');
        }
        r.info.autoReset = false;
        try {
          v.bench(3);
          let calls;
          for (let i = 0; i < 21; i++) {
            r.info.reset();
            const now = performance.now();
            v.draw();
            sync();
            const t = performance.now() - now;
            if (i > 0) a.push(Math.round(t * 100) / 100);
            calls = r.info.render.calls;
          }
          a.sort((a, b) => a - b);
          return {
            median: (a[9] + a[10]) / 2,
            p95: a[18],
            ms: a,
            calls,
            w: gl.drawingBufferWidth,
            h: gl.drawingBufferHeight,
          };
        } finally {
          r.info.autoReset = true;
        }
      });

      const jpg = await p.evaluate(() => {
        __v2.draw();
        return __v2.ctx.renderer.domElement.toDataURL('image/jpeg', 0.93);
      });
      fs.writeFileSync(prefix + id + '.jpg', Buffer.from(jpg.split(',')[1], 'base64'));
      // 同一车道上前进 6 米，视角左右扫过街边。带游戏逻辑和渲染，固定步长。
      const move = async () =>
        p.evaluate(([x, z, deg]) => {
          const v = __v2,
            gl = v.ctx.renderer.getContext(),
            px = new Uint8Array(4),
            yaw = (deg * Math.PI) / 180;
          const samples = [];
          let worst = { total: 0 };
          for (let i = 0; i < 65; i++) {
            const t = i / 64,
              now = performance.now();
            v.P.x = x + Math.sin(yaw) * 6 * t;
            v.P.z = z + Math.cos(yaw) * 6 * t;
            v.P.yaw = yaw + Math.sin(t * Math.PI * 2) * 0.32;
            v.step(0.025);
            const updated = performance.now();
            v.draw();
            const rendered = performance.now();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            const end = performance.now();
            if (i) {
              samples.push(end - now);
              if (end - now > worst.total)
                worst = {
                  frame: i,
                  total: end - now,
                  step: updated - now,
                  draw: rendered - updated,
                  sync: end - rendered,
                };
            }
          }
          samples.sort((a, b) => a - b);
          return { median: (samples[31] + samples[32]) / 2, p95: samples[60], max: samples[63], worst };
        }, entry);
      row.motion = await move();
      await p.waitForTimeout(2300);
      row.repeat = await move();
      console.log(id, entry, row.median, row.p95, row.calls, row.motion.worst, row.repeat.p95);
      rows.push({ id, entry, row });
      fs.writeFileSync(prefix + 'bench.json', JSON.stringify({ gpu, rows, errors }, null, 2));
    }
    assert.deepEqual(errors, []);
    console.log('完成', prefix);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
