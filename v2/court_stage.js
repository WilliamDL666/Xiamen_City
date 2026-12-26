// 在实际场地上加比赛层。几何、画布、球员和篮网仅在比赛期间存在。
import { makeToy } from './toy.js?v=1012';
import { figureMaterial } from './street_twin.js?v=1012';
const { PI, sin, cos, hypot, min, max } = Math;
export function stage(ctx, h, game, badminton = false) {
  const { THREE: T, camera, scene } = ctx,
    toy = makeToy(T);
  const root = new T.Group(),
    pivot = new T.Vector3(),
    target = new T.Vector3();
  const ny = h.yaw,
    dz = badminton && !h.netCenter ? 12.425 : 0;
  root.name = '鹭岛运动场';
  root.position.set(h.x + sin(ny) * dz, h.y - 3.05 + 0.088, h.z + cos(ny) * dz);
  root.rotation.y = ny;
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set();
  const fov = camera.fov;
  const material = (o) => {
    const m = new T.MeshBasicMaterial(o);
    m.userData.noToy = true;
    materials.add(m);
    return m;
  };
  function mesh(g, m, x = 0, y = 0, z = 0, parent = root) {
    geometries.add(g);
    const o = new T.Mesh(g, m?.isMaterial ? m : material({ color: m }));
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function texture(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    fn(c.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    textures.add(tex);
    return tex;
  }
  function panel(w, h, x, y, z, map, angle = 0, parent = root) {
    const o = mesh(new T.PlaneGeometry(w, h), material({ map, transparent: true }), x, y, z, parent);
    o.rotation.y = angle;
    return o;
  }
  const shadow = texture(64, 64, (q) => {
    const grad = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#0c182c99');
    grad.addColorStop(0.55, '#101f3c60');
    grad.addColorStop(1, '#101f3c00');
    q.fillStyle = grad;
    q.fillRect(0, 0, 64, 64);
  });
  function shade(d) {
    const b = panel(d, d * 0.8, 0, 0.012, 0, shadow);
    b.rotation.x = -PI / 2;
    return b;
  }
  const ring = mesh(new T.RingGeometry(0.455, 0.515, 48).rotateX(-PI / 2), 0x67fff5, 0, 0.017);
  const arrow = mesh(new T.CircleGeometry(0.14, 3, PI / 2).rotateX(-PI / 2), 0xffbd38, 0, 0.019);
  const team = ['#ff641f', '#087c9b'];
  const players = game.actors.map((a) => {
    const looks = {
      hairStyle: ['short', 'bun', 'curly', 'bob', 'short', 'ponytail'][a.i],
      face: a.i % 2 ? 'oval' : 'round',
      eyes: a.i % 2 ? 'round' : 'big',
      skin: ['#f8d8b2', '#f8cda8', '#b67858', '#e3b080', '#ffdccb', '#b87c50'][a.i],
      hairColor: ['#382923', '#442922', '#2c2020', '#5e3930', '#212535', '#352529'][a.i],
    };
    const personal = !a.i ? ctx.avatar?.get() : a.i === 1 && game.mode === 'duel' && h.friend?.look;
    const body = toy.chibi({
      ...(personal || looks),
      av: 1,
      sit: false,
      top: badminton ? 'polo' : 'jersey',
      topColor: personal?.topColor || team[a.team],
      bottom: 'sportshorts',
      bottomColor: personal?.bottomColor || (badminton ? '#f3ebe2' : '#1a2e52'),
      hat: null,
      acc: null,
      bag: null,
      shoe: 'hightop',
      shoeColor: personal?.shoeColor || '#fff4e3',
    });
    const u = body.userData;
    if (u.inner?.isSkinnedMesh) u.inner.material = figureMaterial(ctx, u.inner.material);
    body.scale.set(personal?.w || 1, personal?.k || 1, personal?.w || 1).multiplyScalar(1.1);
    root.add(body);
    const bone = (name) => u.inner?.skeleton?.getBoneByName(name);
    const hands = [bone('hand.L'), bone('hand.R')];
    const spine = bone('spine');
    if (spine) {
      const number = texture(96, 96, (q) => {
        q.fillStyle =
          personal?.topColor && new T.Color(personal.topColor).getHSL({}).l > 0.68 ? '#132744' : '#fffbec';
        q.font = '900 72px Arial';
        q.textAlign = 'center';
        q.fillText(a.number, 48, 72);
      });
      panel(0.225, 0.225, 0, 0.208, -0.138, number, PI, spine);
    }
    return { body, u, shadow: shade(1.4), hands, spine, forearm: [bone('elbow.L'), bone('elbow.R')] };
  });
  const banner = texture(1024, 92, (q, w, h) => {
    q.fillStyle = '#112f54';
    q.fillRect(0, 0, w, h);
    q.fillStyle = '#ffa54f';
    q.fillRect(0, 0, 9, h);
    q.fillRect(w - 9, 0, 9, h);
    q.lineWidth = 3;
    q.strokeStyle = '#4ee1da';
    for (let row = 0; row < 3; row++) {
      q.beginPath();
      for (let i = 0; i <= w; i += 4) q.lineTo(i, 53 + row * 10 - 16 * sin(i * 0.021 + row * 0.4));
      q.stroke();
    }
    q.fillStyle = '#112f54';
    q.fillRect(166, 0, w - 332, h);
    q.font = 'bold 46px "Microsoft YaHei"';
    q.textAlign = 'center';
    q.fillStyle = '#fff6de';
    q.fillText(badminton ? '厦 门   ·   海 风 羽 球 会' : '厦 门   ·   鹭 岛 篮 球 联 赛', w * 0.5, 61);
  });
  for (const side of [-1, 1]) {
    const w = badminton ? 3.9 : 5.4,
      x = side * (badminton ? 2.4 : 4.52),
      z = badminton ? -7.73 : -2.18;
    mesh(new T.BoxGeometry(w + 0.08, w * 0.09 + 0.075, 0.2), 0x203250, x, w * 0.045 + 0.038, z);
    panel(w, w * 0.09, x, w * 0.045 + 0.04, z + 0.106, banner);
  }
  if (h.indoor) {
    // 篮筐后方木格栅与白鹭海湾横幅，背后留出看台出入口。
    // 看台下方的发光广告和原木护栏保留中间过道，比赛双方颜色一目了然。
    const rail = texture(1536, 96, (q, w, h) => {
      const fill = q.createLinearGradient(0, 0, w, 0);
      fill.addColorStop(0, '#ff8629');
      fill.addColorStop(0.52, '#df4529');
      fill.addColorStop(1, '#092a47');
      q.fillStyle = fill;
      q.fillRect(0, 0, w, h);
      q.fillStyle = '#fff6da';
      q.font = '900 italic 49px Arial';
      q.fillText('XIAMEN', 74, 65);
      q.fillText('SEA BREEZE', 1016, 65);
      q.font = 'bold 44px "Microsoft YaHei"';
      q.fillText('鹭岛运动季', 528, 64);
      for (let i = 0; i < 7; i++) {
        q.fillStyle = i % 2 ? '#ffffffaa' : '#65fae3';
        q.beginPath();
        const x = 810 + i * 23;
        q.moveTo(x, 76);
        q.lineTo(x + 42, 20);
        q.lineTo(x + 54, 20);
        q.lineTo(x + 12, 76);
        q.fill();
      }
    });
    for (const sign of [-1, 1]) {
      const x = sign * 9.16,
        z = badminton ? -0.7 : 3.7;
      mesh(new T.BoxGeometry(0.18, 0.89, 13.6), 0x152b44, x, 0.445, z);
      mesh(new T.BoxGeometry(0.21, 0.045, 13.65), 0xf6bb72, x, 0.906, z);
      panel(13.5, 0.83, x - sign * 0.095, 0.45, z, rail, (-sign * PI) / 2);
    }
    const mural = texture(1536, 384, (q, w, h) => {
      const g = q.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#173e62');
      g.addColorStop(1, '#239a9d');
      q.fillStyle = g;
      q.fillRect(0, 0, w, h);
      q.fillStyle = '#ffc468';
      q.beginPath();
      q.arc(1102, 162, 91, 0, 2 * PI);
      q.fill();
      for (let row = 0; row < 5; row++) {
        q.fillStyle = ['#79c8bd', '#4096a4', '#197c94', '#155779', '#133354'][row];
        q.beginPath();
        q.moveTo(0, h);
        for (let i = 0; i <= w; i += 4)
          q.lineTo(i, 235 + row * 24 - 22 * cos(i * 0.012 + row * 0.64) - 12 * sin(i * 0.03));
        q.lineTo(w, h);
        q.fill();
      }
      q.strokeStyle = '#fff4db';
      q.lineWidth = 6;
      for (let j = 0; j < 3; j++) {
        let x = 206 + j * 75,
          y = 76 + 28 * sin(3.6 * j + 2);
        q.beginPath();
        q.moveTo(x - 40, y - 16);
        q.quadraticCurveTo(x - 13, y - 14, x, y + 8);
        q.quadraticCurveTo(x + 13, y - 15, x + 40, y - 15);
        q.stroke();
      }
      q.fillStyle = '#fff5de';
      q.font = '900 72px "Microsoft YaHei"';
      q.fillText('海 风 正 好', 191, 218);
      q.font = 'bold 25px Arial';
      q.fillText('XIAMEN   •   CITY SPORTS', 198, 261);
    });
    const back = badminton ? -10.3 : -6.1;
    mesh(new T.BoxGeometry(21, 6.6, 0.25), 0x15314d, 0, 3.24, back - 0.14);
    panel(19.2, 4.8, 0, 3.28, back, mural);
    for (const y of [0.76, 5.81]) mesh(new T.BoxGeometry(19.25, 0.046, 0.1), 0xffd797, 0, y, back);
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++)
        mesh(
          new T.BoxGeometry(0.085, 6.18, 0.14),
          j % 2 ? 0xc48354 : 0xf7b96e,
          side * (9.72 + j * 0.207),
          3.16,
          back,
        );
  }
  scene.add(root);
  function drawPlayers(dt, pose) {
    for (const a of game.actors) {
      const b = players[a.i],
        { body, u } = b;
      const height = a.jump > 0 ? a.height * sin((PI * a.jump) / a.jumpTime) : 0;
      const speed = hypot(a.vx, a.vz);
      const k = 1 - Math.exp(-dt * 19);
      body.position.set(a.x, height, a.z);
      const d = a.yaw - body.rotation.y;
      body.rotation.y += Math.atan2(sin(d), cos(d)) * (game.elapsed < 0.12 ? 1 : k);
      b.shadow.position.set(a.x, 0.013, a.z);
      b.shadow.scale.setScalar(1 + height * 0.25);
      u.pose?.(height > 0.01 ? 'jump' : speed > 2.9 ? 'run' : speed > 0.25 ? 'walk' : 'idle', a.stride);
      if (u.rig) for (const hand of u.rig.hands) hand.rotation.set(0, 0, 0);
      if (b.spine) pose(a, b);
    }
    const a = game.selected;
    ring.position.set(a.x, 0.017, a.z);
    arrow.position.set(a.x, 0.019, a.z + 0.655);
  }
  function view(x, y, z, tx, ty, tz, angle) {
    pivot.set(x, y, z);
    target.set(tx, ty, tz);
    root.localToWorld(pivot);
    root.localToWorld(target);
    if (camera.fov !== angle) {
      camera.fov = angle;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(pivot);
    camera.lookAt(target);
  }
  function close() {
    if(h.net)h.net.visible=true;
    root.removeFromParent();
    for (const p of players) p.u.disposeRig?.();
    for (const o of [...geometries, ...materials, ...textures]) o.dispose();
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  return { root, mesh, material, panel, texture, players, shade, drawPlayers, view, close };
}
