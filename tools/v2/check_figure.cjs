// npm install --prefix raw/qa1212 playwright-core three@0.160.0
// 根目录启动 8765 后 node tools/v2/check_figure.cjs。静音 Edge，单页顺序切换，输出到 raw/qa1212。
const { chromium } = require(process.cwd() + '/raw/qa1212/node_modules/playwright-core'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
const dir = 'raw/qa1212/',
  root = 'http://qa1.localhost:8765/';
const views = [
  { topColor: '#598c87', bottomColor: '#30354c', hairColor: '#282525', brows: 'thick' },
  {
    face: 'oval',
    eyes: 'lash',
    brows: 'arch',
    hairStyle: 'bob',
    hairColor: '#633a26',
    topColor: '#ed7162',
    bottomColor: '#dec4a1',
    w: 0.93,
    k: 0.955,
  },
  {
    face: 'square',
    hairStyle: 'side',
    eyes: 'big',
    top: 'jacket',
    topColor: '#315074',
    bottom: 'jeans',
    glasses: 'gold',
    acc: 'tie',
    shoe: 'loafer',
    shoeColor: '#4c372a',
  },
  {
    face: 'heart',
    hairStyle: 'twinbun',
    top: 'stripe',
    topColor: '#247990',
    bottom: 'pleated',
    bottomColor: '#bf485a',
    acc: 'earrings',
    bag: 'crossbody',
    eyes: 'smile',
    mouth: 'grin',
    skin: '#e8b996',
  },
  {
    brows: 'thick',
    eyes: 'droop',
    top: 'hoodie',
    bottom: 'shorts',
    hat: 'cap',
    bag: 'backpack',
    acc: 'watch',
    hatColor: '#314d61',
    skin: '#b9825a',
    freckles: true,
    topColor: '#ddaa44',
  },
];
(async () => {
  const browser = await chromium.launch({
    channel: 'msedge',
    args: ['--mute-audio', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1200, height: 734 } }),
      errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    fs.writeFileSync(
      dir + 'studio13.html',
      '<meta charset="utf-8"><base href="/v2/"><script type="importmap">' +
        JSON.stringify({
          imports: {
            three: '/raw/qa1212/node_modules/three/build/three.module.js',
            'three/addons/': '/raw/qa1212/node_modules/three/examples/jsm/',
          },
        }) +
        '</script><body></body>',
    );
    for (const old of [true, false]) {
      await p.goto(root + dir + 'studio13.html?' + (old ? 'figure812' : 'refined'));
      const stats = await p.evaluate(
        async ({ views, old }) => {
          const T = await import('three'),
            m = await import('./avatar_parts.js'),
            st = m.makeStage(T, { w: 400, h: 680, bg: '#fcfaf5', pr: 1 });
          st.camera.position.set(0, 0.865, 6);
          st.camera.lookAt(0, 0.85, 0);
          st.camera.fov = 17.8;
          st.camera.updateProjectionMatrix();
          const gl = st.renderer.getContext(),
            px = new Uint8Array(4);
          const results = [],
            images = {},
            poses = ['idle', 'walk', 'run', 'jump', 'drive', 'sit', 'bike', 'phone', 'wave'];
          for (const [i, v] of views.entries()) {
            const body = st.setLook(v),
              mesh = body.userData.inner,
              geo = mesh.geometry;
            for (const attr of Object.values(geo.attributes))
              if (!attr.array.every(Number.isFinite)) throw Error('无效顶点');
            const weights = geo.attributes.skinWeight;
            for (let j = 0; j < weights.count; j++)
              if (Math.abs(weights.getX(j) + weights.getY(j) - 1) > 0.0001) throw Error('权重异常');
            if (mesh.skeleton.bones.length !== 15) throw Error('骨骼数量异常');
            const snapshot = (id) => {
              st.render();
              images[id] = st.renderer.domElement.toDataURL('image/jpeg', 0.96);
            };
            st.holder.rotation.y = 0;
            snapshot('front' + i);
            if (i < 2) {
              st.camera.position.set(0, 1.51 * v.k || 1.51, 2.25);
              st.camera.lookAt(0, 1.46 * (v.k || 1), 0);
              st.camera.fov = 24;
              st.camera.updateProjectionMatrix();
              snapshot('portrait' + i);
              st.camera.position.set(0, 0.865, 6);
              st.camera.lookAt(0, 0.85, 0);
              st.camera.fov = 17.8;
              st.camera.updateProjectionMatrix();
            }
            if (i < 2) {
              for (const [j, mode] of poses.entries()) {
                body.userData.pose(mode, 1.15, 0.13);
                st.holder.rotation.y = mode === 'drive' ? 1.12 : mode === 'walk' ? -0.76 : -0.56;
                st.render();
                if (!mesh.skeleton.boneMatrices.every(Number.isFinite)) throw Error(mode);
                if (!old) {
                  if (mode === 'jump') st.camera.position.z = 7.75;
                  snapshot(mode + i);
                  st.camera.position.z = 6;
                }
              }
              body.userData.pose('idle', 0, 0);
              st.holder.rotation.y = -Math.PI / 2;
              snapshot('side' + i);
              st.holder.rotation.y = Math.PI;
              snapshot('back' + i);
            }
            st.holder.rotation.y = 0;
            body.userData.pose('idle', 0, 0);
            geo.computeBoundingBox();
            const box = geo.boundingBox;
            results.push({
              tri: m.countTris(body),
              height: box.max.y - box.min.y,
              calls: st.renderer.info.render.calls,
            });
          }
          const body = st.setLook(views[0]),
            timings = [];
          for (let i = -12; i < 80; i++) {
            const t = performance.now();
            body.userData.pose('walk', i * 0.12, 0);
            st.render();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            if (i >= 0) timings.push(+(performance.now() - t).toFixed(2));
          }
          timings.sort((a, b) => a - b);
          st.dispose();
          return { results, images, median: timings[39], p95: timings[75], max: timings[79] };
        },
        { views, old },
      );
      const prefix = old ? 'before_' : 'after_';
      for (const [k, url] of Object.entries(stats.images))
        fs.writeFileSync(dir + prefix + k + '.jpg', Buffer.from(url.split(',')[1], 'base64'));
      delete stats.images;
      console.log(prefix, stats);
    }
    const img = (key, title) => '<div><b>' + title + '</b><img src="/' + dir + key + '.jpg"></div>';
    const sheet = async (name, content, w = 400, n = 3) => {
      const rows = Math.ceil(content.split('<div>').slice(1).length / n);
      await p.setViewportSize({ width: w * n, height: rows * (Math.round(w * 1.7) + 54) });
      await p.setContent(
        '<!doctype html><meta charset="utf-8"><style>body{display:grid;grid-auto-rows:max-content;grid-template-columns:repeat(' +
          n +
          ',1fr);margin:0;background:#faf9f7;font:18px Microsoft YaHei;color:#314456}b{display:block;background:#22353e;color:white;line-height:54px;text-align:center}img{display:block;width:100%;height:' +
          Math.round(w * 1.7) +
          'px;object-fit:cover}div{overflow:hidden}</style>' +
          content,
      );
      await p.evaluate(() => Promise.all(Array.from(document.images, (i) => i.decode())));
      assert.ok(
        await p.evaluate(() =>
          Array.from(document.images).every(
            (i) => i.getBoundingClientRect().bottom <= i.parentElement.getBoundingClientRect().bottom + 1,
          ),
        ),
        name,
      );
      await p.screenshot({ path: dir + name + '.jpg', quality: 94, fullPage: true });
    };
    for (const i of [0, 1]) {
      const title = i ? '女款' : '男款';
      await sheet(
        i ? 'toy_girl' : 'toy_boy',
        '<div><b>' +
          title +
          ' · C 方案参考</b><img style="object-position:' +
          (i ? 84 : 14) +
          '% center" src="/raw/avatar_1212/C_toy.png"></div>' +
          img('before_front' + i, 'v812 · 初版') +
          img('after_front' + i, '游戏实机 · 卡通精修'),
      );
    }
    await sheet(
      'toy_faces',
      views
        .map((_, i) =>
          img(
            'after_front' + i,
            ['短发 · 粗眉', '齐耳短发 · 弯眉', '侧分 · 方脸', '双丸子 · 笑眼', '棒球帽 · 雀斑'][i],
          ),
        )
        .join(''),
      300,
      5,
    );
    await sheet(
      'toy_angles',
      [0, 1]
        .map((i) =>
          ['front', 'side', 'back'].map((v, j) => img('after_' + v + i, ['正面', '侧面', '背面'][j])).join(''),
        )
        .join(''),
      300,
      3,
    );
    await sheet(
      'toy_actions',
      ['idle', 'walk', 'run', 'jump', 'drive', 'sit', 'bike', 'phone', 'wave']
        .map((v, i) =>
          img(
            'after_' + v + (i % 2),
            ['站立', '走路', '跑步', '跳跃', '驾驶', '坐下', '骑行', '看手机', '招手'][i],
          ),
        )
        .join(''),
      276,
      3,
    );
    await sheet(
      'toy_details',
      img('before_portrait0', '男款 · 调整前') +
        img('after_portrait0', '男款 · 调整后') +
        img('before_portrait1', '女款 · 调整前') +
        img('after_portrait1', '女款 · 调整后'),
      354,
      4,
    );
    assert.deepEqual(errs, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
