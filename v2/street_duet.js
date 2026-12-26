// 街头互动只在近景短时使用两副独立骨骼，不改街道实例和玩家的捏脸数据。
import { makeAvatarParts } from './avatar_parts.js?v=1012';
import { figureMaterial } from './street_twin.js?v=1012';
const { PI, sin, cos, min, max } = Math;

async function saveTogether(ctx, where) {
  const { renderer, camera, scene, photo } = ctx;
  if (!photo?.db) throw Error('相册尚未就绪');
  renderer.render(scene, camera);
  const cv = renderer.domElement;
  const thumb = document.createElement('canvas');
  thumb.width = 320;
  thumb.height = Math.max(1, Math.round((320 * cv.height) / cv.width));
  thumb.getContext('2d').drawImage(cv, 0, 0, thumb.width, thumb.height);
  const time = Date.now(),
    filter = 'none',
    gameTime = ctx.game?.hhmm?.(ctx.game.clock()) || '';
  const main = { time, where, filter, gameTime, data: cv.toDataURL('image/jpeg', 0.93) };
  const preview = { time, where, filter, data: thumb.toDataURL('image/jpeg', 0.85) };
  const db = await photo.db();
  const saved = await new Promise((resolve, reject) => {
    const tx = db.transaction(['photos', 'thumbs'], 'readwrite'),
      photos = tx.objectStore('photos');
    let ok = false;
    tx.onabort = tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve(ok);
    const count = photos.count();
    count.onsuccess = () => {
      if (count.result >= photo.MAX) return;
      const request = photos.add(main);
      request.onsuccess = () => {
        tx.objectStore('thumbs').put({ ...preview, id: request.result });
        ok = true;
      };
    };
  });
  if (saved) ctx.emit?.('photo', { where, filter });
  return saved;
}

// 双方的手对准同一接触点，不同肩高的街坊共用一套动作。
function reach(T, root, rig, side, x, y, z, f) {
  const arm = rig.arms[side],
    elbow = rig.elbows[side];
  arm.parent.updateWorldMatrix(true, false);
  const end = arm.parent.worldToLocal(root.localToWorld(new T.Vector3(x, y, z))).sub(arm.position);
  const axis = end.clone().normalize(),
    bend = new T.Vector3(side ? 0.5 : -0.5, -1, -0.3);
  bend.addScaledVector(axis, -bend.dot(axis)).normalize();
  const a = -elbow.position.y,
    b = -rig.hands[side].position.y + 0.065,
    d = T.MathUtils.clamp(end.length(), 0.09, a + b - 0.001);
  const along = (a * a - b * b + d * d) / (2 * d),
    mid = axis
      .clone()
      .multiplyScalar(along)
      .addScaledVector(bend, Math.sqrt(max(0, a * a - along * along)));
  const down = new T.Vector3(0, -1, 0),
    upper = new T.Quaternion().setFromUnitVectors(down, mid.clone().normalize());
  const lower = new T.Quaternion().setFromUnitVectors(
    down,
    end.sub(mid).normalize().applyQuaternion(upper.clone().invert()),
  );
  arm.quaternion.slerp(upper, f);
  elbow.quaternion.slerp(lower, f);
}
const smooth = (t) => {
  t = max(0, min(t, 1));
  return t * t * (3 - 2 * t);
};
export function streetDuet(ctx, npc, friend, kind, done) {
  const { THREE: T, camera, scene, __P: p } = ctx;
  const selfie = kind === 'photo',
    dance = kind === 'dance',
    coffee = kind === 'coffee',
    shop = kind === 'shop',
    gift = kind === 'gift',
    hold=kind==='hold', hug = kind === 'hug',
    five = kind === 'five';
  const duration = hold?5.6:dance || coffee || shop ? 4.6 : selfie ? 3.3 : 2.45;
  const previous = { pos: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov };
  const maker = makeAvatarParts(T),
    root = new T.Group(),
    props = [];
  root.name = '鹭岛街坊 · ' + friend.name;
  root.position.set(p.x, p.y, p.z);
  // 优先沿原视线朝向，其次选邻近的空位，避免将镜头压在沿街墙面后。
  const distance = (selfie ? 2.21 : 3.28) * max(1, (selfie ? 0.95 : dance ? 1 : 0.82) / camera.aspect);
  root.rotation.y = p.yaw + PI;
  let best = Infinity;
  for (const turn of [0, 0.68, -0.68, 1.57, -1.57, 2.35, -2.35, PI]) {
    const yaw = p.yaw + PI + turn,
      sx = sin(yaw),
      sz = cos(yaw);
    let blocked = 0;
    for (const t of [0, 0.22, 0.46, 0.7, 1]) {
      const d = distance * t,
        w = (1 - t) * (dance ? 0.97 : 0.72);
      for (const lateral of t === 1 ? [0] : [0, w, -w]) {
        if (ctx.blocked?.(p.x + d * sx + lateral * sz, p.z + d * sz - lateral * sx, p.y)) blocked++;
      }
    }
    if (blocked < best) {
      root.rotation.y = yaw;
      best = blocked;
    }
    if (!blocked) break;
  }
  function prop(parent, g, color, x, y, z) {
    const o = new T.Mesh(g, new T.MeshLambertMaterial({ color }));
    parent.add(o);
    o.position.set(x, y, z);
    props.push(o);
    return o;
  }
  const pair = [ctx.avatar?.get() || {}, friend.look].map((look, i) => {
    const actor = maker.build({ ...look, av: 1, sit: false }),
      u = actor.userData;
    const size = i ? friend.size : 1;
    actor.scale.set(look.w || 1, look.k || 1, look.w || 1).multiplyScalar(size);
    u.inner.material = figureMaterial(ctx, u.inner.material);
    root.add(actor);
    const shadow = prop(root, new T.CircleGeometry(0.32, 22), 0x172341, 0, 0.021, 0);
    shadow.rotation.x = -PI / 2;
    shadow.scale.y = 0.63;
    shadow.material.transparent = true;
    shadow.material.opacity = 0.25;
    shadow.material.depthWrite = false;
    const object = new T.Group();
    u.rig.hands[+!i].add(object);
    object.position.set(0, -0.09, 0);
    if (coffee) {
      prop(object, new T.CylinderGeometry(0.056, 0.042, 0.16, 16), 0xfff1cb, 0, 0, 0);
      prop(object, new T.CylinderGeometry(0.054, 0.049, 0.062, 16), i ? 0x169084 : 0xdd6622, 0, 0, 0);
      prop(object, new T.CylinderGeometry(0.06, 0.061, 0.023, 16), 0x522f1b, 0, 0.085, 0);
    } else if (shop) {
      prop(object, new T.BoxGeometry(0.14, 0.29, 0.3), i ? 0xee8442 : 0x16a397, 0, -0.21, 0);
      const handle = prop(object, new T.TorusGeometry(0.077, 0.009, 6, 12), 0xffedae, 0, -0.064, 0);
      handle.rotation.y = PI / 2;
      prop(object, new T.BoxGeometry(0.142, 0.055, 0.302), 0xffebbd, 0, -0.198, 0);
    }
    const foot = root.localToWorld(new T.Vector3((i ? 1 : -1) * (dance ? 0.59 : 0.4), 0, 0));
    const ground = ctx.bikeFloor?.(foot.x, foot.z, p.y);
    const lift = Number.isFinite(ground) && Math.abs(ground - p.y) < 0.36 ? ground - p.y : 0;
    return { actor, u, object, shadow, lift };
  });
  let present;
  if (gift) {
    present = new T.Group();
    root.add(present);
    prop(present, new T.BoxGeometry(0.206, 0.17, 0.2), 0xe35b31, 0, 0, 0);
    prop(present, new T.BoxGeometry(0.215, 0.04, 0.21), 0xff8952, 0, 0.074, 0);
    prop(present, new T.BoxGeometry(0.045, 0.19, 0.215), 0xffdf6e, 0, 0, 0);
    for (const s of [-1, 1])
      prop(present, new T.TorusGeometry(0.034, 0.01, 6, 16), 0xffcf4a, 0.033 * s, 0.12, 0).scale.y = 0.72;
  }
  scene.add(root);
  let t = 0,
    closed = false,
    snapped = false;
  const eye = new T.Vector3(),
    lookAt = new T.Vector3();
  function end(completed) {
    if (closed) return;
    closed = true;
    if (ctx.cutscene === frame) {
      ctx.cutscene = null;
      camera.position.copy(previous.pos);
      camera.quaternion.copy(previous.q);
      camera.fov = previous.fov;
      camera.updateProjectionMatrix();
    }
    scene.remove(root);
    document.body.classList.remove('xstreetPair');
    window.xmUI?.release?.('streetPair');
    for (const { u } of pair) u.disposeRig();
    for (const o of props) {
      o.geometry.dispose();
      o.material.dispose();
    }
    delete npc.socialHidden;
    const live = ctx.streetPeople?.pool.live.get(npc);
    if (live) live.root.visible = true;
    done(completed);
  }
  function frame(dt) {
    if (closed) return;
    if (ctx.getMode() !== 'walk' || npc.impact || ctx.cutscene !== frame) return end(false);
    t += dt;
    if (t > duration) return end(true);
    const f = smooth(t / 0.55) * smooth((duration - t) / 0.53),
      sway = sin(t * 8.1),
      beat = cos(t * 8.1);
    const mid = (pair[0].actor.scale.y + pair[1].actor.scale.y) / 2;
    const y = mid * (five ? 1.39 : gift ? 0.96 : 0.96 + 0.052 * sway);
    if (present) present.position.set(0.15 * (smooth((t - 1) / 0.55) - 0.5), y + 0.055 * f, 0.13);
    for (let i = 0; i < 2; i++) {
      const { actor, u, object, shadow, lift } = pair[i],
        r = u.rig,
        s = i ? 1 : -1;
      r.cheer=true;
      u.pose(shop || hold ? 'walk' : 'idle', hold?t*5.52+i*.22:shop ? t * 7.8 : t);
      const x = hold?.363-.041*f:selfie
        ? 0.32
        : dance
          ? 0.59
          : hug
            ? 0.5 - 0.306 * f
            : coffee
              ? 0.49
              : shop
                ? 0.48
                : five
                  ? 0.42 - 0.087 * f
                  : 0.42 - 0.035 * f;
      const z = hold?.98*(t/duration-.5):hug?s*.091*f:shop ? 0.9 * (t / duration - 0.5) : selfie || dance || hug || coffee ? 0 : -s * 0.148;
      actor.position.set(x * s, lift, z);
      shadow.position.set(x * s, lift + 0.021, z);
      actor.rotation.y = -s * (hold?.063:shop ? 0.04 : selfie ? 0.24 : dance ? 0.21 : coffee ? 0.79 : 1.42);
      r.head.rotation.set(0, s * (selfie ? 0.24 : dance ? 0.16 : 0.06), 0.035 * sway);
      if(hold){
        const raise=Math.max(...pair.map(q=>q.lift+q.actor.scale.y*.86));
        r.head.rotation.y=-s*(.07+.34*Math.max(0,Math.sin(t*1.8)))*f;
        r.head.rotation.z=s*.06*f;
        reach(T,root,r,1-i,s*.008,raise+.035*Math.cos(t*5.52),z+.12+.066*Math.sin(t*5.52),f);
      }else if (selfie) {
        r.head.rotation.z = s * 0.13 * f;
        r.arms[i].rotation.set(-1.04 * f, 0, s * 0.84 * f);
        r.elbows[i].rotation.set(-1.68 * f, 0, 0.27 * s * f);
        r.arms[1 - i].rotation.set(0.14, 0, -s * 0.24);
      } else if (dance) {
        actor.position.x += 0.086 * sway * f;
        actor.position.y += 0.055 * Math.abs(beat) * f;
        r.spine.rotation.z = 0.2 * sway * f;
        r.head.rotation.z = -0.09 * sway * f;
        for (let k = 0; k < 2; k++) {
          const dir = k ? 1 : -1,
            w = dir * sway;
          r.arms[k].rotation.set(-0.3 - 0.65 * beat * f, 0, dir * (1.06 + 0.86 * w) * f);
          r.elbows[k].rotation.x = -0.86 - 0.58 * w;
          r.legs[k].rotation.set(-max(0, w) * 0.64 * f, 0, 0.19 * dir);
          r.knees[k].rotation.x = max(0, w) * 0.85 * f;
        }
      } else if (hug) {
        for (let k = 0; k < 2; k++)
          reach(T, root, r, k, -s * 0.14, mid * (k ? 1.09 : 0.99), s * (k ? 1 : -1) * 0.227 - s*.077, f);
        r.head.rotation.y = -.46*s*f;r.head.rotation.z = 0.1 * s * f;
      } else if (shop || coffee) {
        if (coffee) {
          reach(T, root, r, 1 - i, s * (0.26 - 0.105 * f), mid * (1.01 + 0.09 * f + 0.05 * sway), 0.22, f);
          r.head.rotation.x = 0.04 + 0.054 * s * beat;
        }
        object.updateWorldMatrix(true, false);
        object.quaternion
          .copy(object.parent.getWorldQuaternion(new T.Quaternion()).invert())
          .multiply(root.quaternion);
      } else {
        reach(T, root, r, 1, s * (gift ? 0.11 : 0.015), y, gift ? 0.135 : 0.016, f);
        if (gift) reach(T, root, r, 0, s * 0.15, y - 0.034, -0.035, f);
        if (five) r.head.rotation.x = -0.12 * f;
      }
    }
    eye.set(selfie ? 0 : 0.1 * cos(t), selfie ? 1.49 * mid : 1.24 * mid, distance);
    lookAt.set(0, (selfie ? 1.26 : 0.82) * mid, 0);
    camera.position.copy(root.localToWorld(eye));
    camera.lookAt(root.localToWorld(lookAt));
    if (selfie && !snapped && t > 1.44) {
      snapped = true;
      saveTogether(ctx, '与' + friend.name + '的街头合影')
        .then((ok) => ctx.toast?.(ok ? '合影已存入手机相册' : '相册已满，合影未保存'))
        .catch(() => ctx.toast?.('合影未保存，请检查相册空间'));
    }
  }
  frame.focusCamera = true;
  frame.streetPair = true;
  ctx.cutscene = frame;
  document.body.classList.add('xstreetPair');
  window.xmUI?.hold?.('streetPair');
  camera.fov = selfie ? 39 : 45;
  camera.updateProjectionMatrix();
  npc.socialHidden = true;
  const live = ctx.streetPeople?.pool.live.get(npc);
  if (live) live.root.visible = false;
  frame(0);
  return () => end(false);
}
