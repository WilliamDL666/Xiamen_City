// 依赖见 check_figure.cjs。临时存档只写在 qa1.localhost 独立上下文。
const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/city.html', html);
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
      if (m.type() === 'error' && m.text().includes('THREE')) console.log(m.text().slice(0, 185));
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
      localStorage.setItem('xm.tut', JSON.stringify({ done: true }));
      localStorage.setItem('xm.sfx', '0');
      localStorage.setItem('xm.clock', '780');
    }, old);
    const shot = async (name) => {
      await p.waitForTimeout(1600);
      await p.screenshot({ path: 'raw/qa1212/softcity_' + name + '.jpg', quality: 90, timeout: 45000 });
    };
    await p.goto('http://qa1.localhost:8765/raw/qa1212/city.html?notitle', {
      waitUntil: 'domcontentloaded',
      timeout: 180000,
    });
    await p.waitForFunction(() => window.__v2?.ctx.avatar, {}, { timeout: 200000 });
    console.log(
      await p.evaluate(() => {
        let v = __v2;
        v.setTod('day');
        v.setMode('walk');
        v.ctx.avatar.setThird(true);
        return [v.P.x, v.P.z, v.ctx.avatar.get(), v.ctx.avatar.tris(), v.ctx.getMode()];
      }),
    );
    await p.waitForTimeout(5500);
    await p.evaluate(() => {
      let v = __v2;
      v.walkAt(-638, 509, 0);
      v.ctx.avatar.setThird(true);
      v.step(0.04, 6);
      v.draw();
    });
    await p.waitForTimeout(1600);
    let check = await p.evaluate(() => {
      const v = __v2;
      let av = v.ctx.avatar;
      return {
        visible: av.mesh.visible,
        bones: av.mesh.children[0].userData.inner?.skeleton?.bones.length,
        profile: JSON.parse(localStorage.getItem('xm.avatar')),
        busy: av.busy(),
        m: v.ctx.getMode(),
        third: av.third(),
        vehicle: v.drive.carModelId,
      };
    });
    console.log(check);
    await p.waitForTimeout(12500);
    await p.evaluate(() => {
      let v = __v2;
      v.P.yaw += Math.PI;
      v.ctx.avatar.setThird(true);
      v.step(0.04, 10);
      v.draw();
    });
    await shot('save');
    await p.keyboard.down('w');
    await p.waitForTimeout(420);
    await p.screenshot({ path: 'raw/qa1212/softcity_walk.jpg', quality: 93, timeout: 45000 });
    await p.keyboard.up('w');
    assert.ok(await p.evaluate(() => __v2.ctx.avatar.mesh.visible));
    assert.deepEqual(check.profile, old);
    console.log(
      await p.evaluate(() => {
        let v = __v2;
        v.ctx.avatar.setThird(false);
        v.step(0.03, 3);
        v.draw();
        return ['first', v.ctx.avatar.mesh.visible];
      }),
    );
    console.log(
      await p.evaluate(() => {
        let v = __v2;
        v.ctx.avatar.setThird(true);
        v.setMode('drive');
        v.step(0.03, 2);
        v.draw();
        return ['drive', v.ctx.getMode(), v.drive.S.on, v.drive.car.getObjectByName('playerDriver')?.visible];
      }),
    );
    await p.keyboard.down('w');
    await p.waitForTimeout(1050);
    const seated = await p.evaluate(() => {
      const v = __v2,
        d = v.drive.car.getObjectByName('playerDriver');
      return {
        speed: v.drive.S.v,
        shirt: d.userData.look?.topColor,
        hair: d.userData.look?.hairStyle,
        bones: d.userData.inner?.skeleton?.bones.length,
        bag: d.userData.look?.bag,
        visible: d.visible,
      };
    });
    console.log('驾驶员', seated);
    await p.screenshot({ path: 'raw/qa1212/softcity_drive.jpg', quality: 94, timeout: 45000 });
    await p.keyboard.up('w');
    assert.equal(seated.shirt, old.topColor);
    assert.equal(seated.hair, old.hairStyle);
    assert.equal(seated.bones, 15);
    assert.ok(seated.speed > 0);
    assert.ok(seated.visible);
    console.log(
      await p.evaluate(() => {
        let v = __v2;
        v.drive.setVehicle('bike');
        v.drive.update(0, {});
        return ['bike', v.drive.bike.children.map((c) => !!c.userData.pose)];
      }),
    );
    await shot('bike');
    console.log(
      await p.evaluate(() => {
        let v = __v2;
        v.setMode('walk');
        v.ctx.avatar.setThird(true);
        v.ctx.avatar.wave();
        v.step(0.03, 3);
        v.draw();
        return [v.ctx.getMode(), v.ctx.avatar.mesh.visible];
      }),
    );
    console.log('errors', errors.slice(0, 5));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
