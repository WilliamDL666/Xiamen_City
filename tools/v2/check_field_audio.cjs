const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
const html = fs
  .readFileSync('v2/index.html', 'utf8')
  .replace('<head>', '<head><base href="/v2/">')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/raw/qa1212/node_modules/three/');
fs.writeFileSync('raw/qa1212/field_audio.html', html);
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
    await p.goto('http://qa1.localhost:8765/raw/qa1212/field_audio.html?notitle&' + (process.argv[3] || ''), {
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
    await p.waitForFunction(() => window.__v2?.ctx.metroRide && !__v2.ctx.deferLeft, {}, { timeout: 180000 });
    async function tour(points) {
      for (const [key, place, ...position] of points) {
        const pos = await p.evaluate(
          async ([place, P]) => {
            let v = __v2,
              c = v.ctx,
              arr = P.slice(),
              [x, y, z, u, h, w, fov] = arr,
              m = c[place];
            const a =
              place === 'station' ? [2135.8, -3029.3, 0.6977] : place === 'civic' ? [1422, -5496, 0.277] : null;
            if (a) {
              const [cx, cz, t] = a,
                cs = Math.cos(t),
                sn = Math.sin(t),
                g = v.ground(cx, cz);
              arr = [
                cx + cs * x + sn * z,
                g + y,
                cz - sn * x + cs * z,
                cx + cs * u + sn * w,
                g + h,
                cz - sn * u + cs * w,
                fov,
              ];
            } else if (place === 'world') {
              arr[1] += v.ground(x, z);
              arr[4] += v.ground(u, w);
            } else if (place === 'road') {
              const yy = (a, b) => {
                let d = 1e8,
                  o = 0;
                for (const r of c._deckWays || []) {
                  if (r?.foot) continue;
                  for (const p of r?.pts || []) {
                    let e = Math.hypot(p.x - a, p.z - b);
                    if (e < d) {
                      d = e;
                      o = p.y;
                    }
                  }
                }
                return o;
              };
              arr[1] += yy(x, z);
              arr[4] += yy(u, w);
            } else if (place !== 'abs') {
              const [ax, az] = m.toW(x, z),
                [bx, bz] = m.toW(u, w);
              arr = [ax, m.Y0 + y, az, bx, m.Y0 + h, bz, fov];
            }
            await v.city.loadAround(arr[0], arr[2], 450);
            v.walk(arr[0], arr[2]);
            v.P.y = arr[1] - 1.64;
            v.step(0.02, 3);
            return arr;
          },
          [place, position],
        );
        await p.waitForTimeout(450);
        await shot(
          key,
          (v, c, aim, P) => {
            v.P.y = P[1] - 1.64;
            v.step(0.02, 1);
            aim(...P);
          },
          pos,
        );
      }
    }
    await p.keyboard.press('Shift');
    const ready = await p.evaluate(async () => {
      const v = __v2,
        c = v.ctx;
      v.walk(-1500, -1460);
      v.step(0.08, 5);
      const ac = new AudioContext(),
        names = [
          'street',
          'market',
          'rail',
          'express',
          'bell',
          'rain',
          'thunder',
          'surf',
          'park',
          'motor',
          'bus',
          'rotor',
          'door',
          'click',
          'step1',
          'step2',
          'tile',
        ];
      for (const n of names) {
        const b = await ac.decodeAudioData(
          await (await fetch('/assets/media/field/' + n + '.ogg')).arrayBuffer(),
        );
        const a = b.getChannelData(0);
        if (!a.some((v) => Math.abs(v) > 0.01)) throw Error(n + ' 无声');
      }
      await ac.close();
      return c.fieldAudio.state();
    });
    console.log('decoded 17', ready);
    await p.waitForFunction(() => __v2.ctx.fieldAudio.state().peak > 0.001, {}, { timeout: 17000 });
    const d = await p.evaluate(() => {
      const v = __v2,
        c = v.ctx,
        log = [];
      for (let k of ['smIn', 'rail', 'street']) {
        const a = c.smIn,
          m = c.metro.stations[8],
          pos = k === 'smIn' ? a.toW(0, 10) : k === 'rail' ? m.L2W(1, 3) : [-770, -1300];
        v.walk(...pos);
        if (k === 'rail') v.P.y = m.HP;
        if (k === 'smIn') v.P.y = a.Y0 + 0.05;
        v.step(0.09, 12);
        log.push([k, c.fieldAudio.state().scene, c.fieldAudio.state().loops]);
      }
      return log;
    });
    console.log('scenes', d);
    await p.evaluate(() => document.querySelector('#snd').click());
    await p.waitForFunction(() => __v2.ctx.fieldAudio.state().context === 'suspended');
    assert.deepEqual(
      await p.evaluate(() => [localStorage.getItem('xm.citySound'), __v2.ctx.fieldAudio.state().gain]),
      ['0', 0],
    );
    await p.evaluate(() => document.querySelector('#snd').click());
    await p.waitForFunction(
      () => __v2.ctx.fieldAudio.state().context === 'running' && __v2.ctx.fieldAudio.state().peak > 0.001,
    );
    console.log('restored', await p.evaluate(() => __v2.ctx.fieldAudio.state()));
    await p.screenshot({ path: 'raw/qa1212/reno_soundCity1.jpg', quality: 91 });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
