// 住宅的平面镜。局部 +Z 朝向房间，反射相机的近裁剪面就是镜框。
// 只画室内组和正在使用的角色，玻璃背后、其他街区以及主界面的标记不会进入倒影。
export function homeMirror(ctx, parent, x, y, z, yaw, w, h, options = {}) {
  const T = ctx.THREE;
  const geom = options.circle ? new T.CircleGeometry(w / 2, 48) : new T.PlaneGeometry(w, h);
  if (options.arch) {
    const shape = new T.Shape();
    shape.moveTo(-w / 2, -h / 2);
    shape.lineTo(w / 2, -h / 2);
    shape.absarc(0, h / 2 - w / 2, w / 2, 0, Math.PI, false);
    shape.closePath();
    geom.copy(new T.ShapeGeometry(shape, 24));
    const uv = geom.attributes.uv,
      pos = geom.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / w, 0.5 + pos.getY(i) / h);
  }
  const m = new T.MeshBasicMaterial({ color: 0xabb9c3 });
  m.userData.toy = true;
  const face = new T.Mesh(geom, m);
  face.name = 'homeMirror';
  face.position.set(x, y, z);
  face.rotation.y = yaw;
  parent.add(face);
  if (/[?&]oldmirrors\b/.test(location.search)) return face;
  const eye = new T.Vector3(),
    cam = new T.PerspectiveCamera(),
    room = new T.Scene();
  const halfTurn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
  const sky = new T.HemisphereLight(0xfff8eb, 0xd1b199, 1.55),
    key = new T.DirectionalLight(0xffecd5, 1.65);
  room.background = new T.Color(0x9aafc4);
  room.matrixWorldAutoUpdate = false;
  sky.updateMatrixWorld();
  key.position.set(2, 4, 3);
  key.updateMatrixWorld();
  room.add(sky, key);
  let rt = null,
    last = -Infinity;
  const release = () => {
    if (rt) {
      rt.dispose();
      rt = null;
      m.map = null;
      m.color.setHex(0xabb9c3);
      m.needsUpdate = true;
    }
  };
  // 离开镜前释放显存，装修拆掉的镜子也不保留回调。
  const active = (ctx.homeReflections ??= new Map());
  if (!ctx.mirrorGC) {
    ctx.mirrorGC = true;
    (ctx.onFrame ??= []).push(() => {
      const now = performance.now();
      for (const [surface, data] of active)
        if (!surface.parent || now - data.t > 1800) {
          data.free();
          active.delete(surface);
        }
    });
  }
  face.addEventListener('removed', () => {
    active.delete(face);
    release();
    m.dispose();
  });
  face.onBeforeRender = (renderer, scene, camera) => {
    if (camera !== ctx.camera || scene !== ctx.scene || ctx.getMode?.() !== 'walk' || ctx.cutscene) return;
    eye.copy(camera.position);
    face.worldToLocal(eye);
    if (eye.z <= 0.045 || eye.lengthSq() > 49 || Math.abs(eye.y) > h * 0.5 + 1.3) return;
    const now = performance.now(),
      avatar = ctx.avatar,
      body = avatar?.mesh;
    if (rt && now - last < (eye.z < 3 ? 45 : 120)) return;
    if (!rt) {
      const scale = 512 / Math.max(w, h);
      rt = new T.WebGLRenderTarget(Math.round(w * scale), Math.round(h * scale));
      rt.texture.repeat.x = -1;
      rt.texture.offset.x = 1;
      m.map = rt.texture;
      m.color.setHex(0xf6faff);
      m.needsUpdate = true;
      active.set(face, { t: now, free: release });
    }
    active.get(face).t = last = now;
    cam.position.set(eye.x, eye.y, -eye.z).applyMatrix4(face.matrixWorld);
    face.getWorldQuaternion(cam.quaternion).multiply(halfTurn);
    const near = eye.z + 0.009,
      ratio = near / eye.z;
    cam.near = near;
    cam.far = 55;
    cam.projectionMatrix.makePerspective(
      (eye.x - w / 2) * ratio,
      (eye.x + w / 2) * ratio,
      (h / 2 - eye.y) * ratio,
      (-h / 2 - eye.y) * ratio,
      near,
      55,
    );
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    const old = renderer.getRenderTarget(),
      auto = renderer.shadowMap.autoUpdate,
      visible = body?.visible;
    try {
      // 借用已更新的世界矩阵，不移动主场景中的节点。
      const sources = options.sources || [options.root || parent];
      room.children.push(...sources);
      if (body && ctx.__P) {
        avatar.poseForMirror?.(ctx.__P, now);
        body.visible = true;
        body.updateMatrixWorld(true);
        room.children.push(body);
      }
      face.visible = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(room, cam);
    } finally {
      renderer.setRenderTarget(old);
      renderer.shadowMap.autoUpdate = auto;
      face.visible = true;
      if (body) body.visible = visible;
      room.children.length = 2;
    }
  };
  return face;
}
