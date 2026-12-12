// 根目录运行。测试依赖 npm install --prefix raw/qa1212 playwright-core three@0.160.0
const { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  fs = require('fs');
(async () => {
  const browser = await chromium.launch({
    channel: 'msedge',
    args: ['--mute-audio', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1200, height: 750 } });
    p.on('pageerror', (e) => console.error(e.stack));
    p.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') console.error(m.text().slice(0, 180));
    });
    let logs = {};
    const assert = require('node:assert/strict');
    for (let mode of ['after', 'before']) {
      await p.goto(
        'http://qa1.localhost:8765/tools/v2/props/shop.html' + (mode === 'before' ? '?oldprops' : '?fineprops'),
      );
      await p.waitForFunction(() => window.ready, null, { timeout: 8500 });
      if (mode === 'after') console.log((logs.library = await p.evaluate(() => check())));
      const rec = (logs[mode] = {});
      for (const k of [
        'jewelry',
        'beauty',
        'sport2',
        'mx_cloth',
        'digital',
        'book',
        'mx_market',
        'mx_food',
        'home',
      ]) {
        const r = await p.evaluate((k) => show(k), k);
        rec[k] = r;
        assert.equal(r.far, 0);
        assert.equal(r.restored, r.changes);
        assert.equal(r.changes > 0, mode === 'after');
        assert.ok(r.near.calls < 300 && r.near.triangles < 400000);
        await p.screenshot({ path: 'docs/img/codex/props_' + k + '_' + mode + '.jpg', quality: 91 });
        r.ms = await p.evaluate(() => bench());
        console.log(mode, k, r.changes, r.far, r.restored, r.near.calls, r.near.triangles, r.ms);
      }
    }
    fs.writeFileSync('docs/img/codex/props_acceptance.json', JSON.stringify(logs, null, 2));
  } finally {
    await browser.close();
  }
})();
