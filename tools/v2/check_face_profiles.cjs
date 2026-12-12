const fs = require('node:fs'),
  { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    channel: 'msedge',
    args: ['--mute-audio', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage();
    let errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const base = 'http://qa1.localhost:8765',
      v = fs.readFileSync('v2/index.html', 'utf8').match(/\?v=\d+/)[0];
    await p.route('**/faces-test.html', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body:
          '<!doctype html><meta charset="utf-8"><script type="importmap">' +
          JSON.stringify({
            imports: {
              three: '/raw/qa1212/node_modules/three/build/three.module.js',
              'three/addons/': '/raw/qa1212/node_modules/three/examples/jsm/',
            },
          }) +
          '</script>',
      }),
    );
    await p.goto(base + '/v2/faces-test.html');
    const data = await p.evaluate(async (v) => {
      const T = await import('three'),
        { makeStage, FACE, normLook } = await import('./avatar_parts.js' + v);
      const stage = makeStage(T, { w: 365, h: 370, bg: '#ffeed7' }),
        cv = document.createElement('canvas');
      cv.width = 1095;
      cv.height = 1110;
      const g = cv.getContext('2d');
      let i = 0,
        seen = [];
      for (let [face, name] of Object.entries(FACE.face)) {
        const avatar = normLook({
          av: 1,
          hairStyle: 'short',
          face,
          eyes: 'round',
          hairColor: '#572d22',
          shirt: '#4482aa',
          skin: '#ffcc9a',
        });
        if (normLook(JSON.parse(JSON.stringify(avatar))).face !== face) throw Error('face');
        stage.setLook(avatar);
        stage.aim('face', 1);
        stage.camera.zoom = 1.34;
        stage.camera.updateProjectionMatrix();
        stage.render();
        let x = (i % 3) * 365,
          y = Math.floor(i / 3) * 370;
        g.drawImage(stage.renderer.domElement, x, y, 365, 370);
        g.fillStyle = '#65381f';
        g.font = 'bold 26px Microsoft YaHei';
        g.textAlign = 'center';
        g.fillText(name, x + 182, y + 347);
        i++;
        seen.push(stage.renderer.domElement.toDataURL().length);
      }
      const out = cv.toDataURL('image/jpeg', 0.94).split(',')[1];
      stage.dispose();
      return { out, seen, defaultFace: normLook({ face: 'missing' }).face };
    }, v);
    console.log(data.seen, data.defaultFace);
    assert.equal(data.defaultFace, 'round');
    assert.equal(data.seen.length, 9);
    fs.writeFileSync('docs/img/codex/face_profiles.jpg', Buffer.from(data.out, 'base64'));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
