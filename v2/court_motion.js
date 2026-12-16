// 地面坐标都在球场组内，关节长度从蒙皮读取，适配玩家自己的身高和肩宽。
export function courtMotion(T, root) {
  const V = () => new T.Vector3(),
    down = V().set(0, -1, 0),
    target = V(),
    axis = V(),
    pole = V(),
    bend = V(),
    q = new T.Quaternion(),
    inv = q.clone();
  // 解析双关节。手掌接触点保留指根长度，肘关节朝外、朝下张开。
  function reach(player, i, point, weight = 1) {
    const r = player.u.rig;
    if (!r || weight <= 0) return;
    const arm = r.arms[i],
      lower = r.elbows[i],
      hand = r.hands[i],
      s = i ? 1 : -1;
    arm.parent.updateWorldMatrix(true, false);
    target.copy(point);
    root.localToWorld(target);
    arm.parent.worldToLocal(target);
    target.sub(arm.position);
    const a = lower.position.length(),
      b = hand.position.length() + 0.064;
    const d = T.MathUtils.clamp(target.length(), 0.09, a + b - 0.0001);
    axis.copy(target).normalize();
    pole.set(0.57 * s, -1, -0.45);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const t = (d * d + a * a - b * b) / (2 * d);
    bend
      .copy(axis)
      .multiplyScalar(t)
      .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - t * t)));
    q.setFromUnitVectors(down, pole.copy(bend).normalize());
    arm.quaternion.slerp(q, weight);
    target.sub(bend).normalize().applyQuaternion(inv.copy(q).invert());
    q.setFromUnitVectors(down, target);
    lower.quaternion.slerp(q, weight);
  }
  function local(out, b, x, y, z) {
    out.set(x, y, z);
    b.body.localToWorld(out);
    return root.worldToLocal(out);
  }
  return { reach, local };
}

// 蓄力、垫步和防守屈膝时保持鞋底高度。骨骼每帧已由基础姿态归位。
export function setBase(r, angle, spread = 0) {
  const lower = -r.knees[0].position.y,
    calf = -r.feet[0].position.y;
  const other = Math.asin(Math.min(0.97, (lower * Math.sin(angle)) / calf));
  r.hips.position.y -= lower + calf - (lower * Math.cos(angle) + calf * Math.cos(other)) * Math.cos(spread);
  for (let i = 0; i < 2; i++) {
    const sign = i ? 1 : -1;
    r.legs[i].rotation.set(-angle, 0, sign * spread);
    r.knees[i].rotation.x = angle + other;
    r.feet[i].rotation.set(-other, sign * 0.13, -sign * spread);
  }
}

// 一个常驻的动态几何体绘出连续速度带。游戏暂停、换场或球权改变即清除。
export function speedTrail(T, root, width, color, life = 0.19) {
  const count = 24,
    geometry = new T.BufferGeometry(),
    p = new T.BufferAttribute(new Float32Array(count * 2 * 3), 3);
  const tones = [],
    faces = [];
  const hot = new T.Color(0xfffbdf),
    cold = new T.Color(color);
  for (let j = 0; j < count; j++) {
    const shade = hot.clone().lerp(cold, Math.min(1, j / 5));
    for (let i = 0; i < 2; i++) tones.push(shade.r, shade.g, shade.b, 1 - j / (count - 1));
    if (j) {
      const k = j * 2;
      faces.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  geometry.setIndex(faces);
  geometry.setAttribute('position', p);
  geometry.setAttribute('color', new T.Float32BufferAttribute(tones, 4));
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    opacity: 0.83,
  });
  mat.forceSinglePass = true;
  mat.userData.noToy = true;
  const mesh = new T.Mesh(geometry, mat);
  mesh.visible = false;
  mesh.frustumCulled = false;
  root.add(mesh);
  const history = Array.from({ length: count }, () => new T.Vector3()),
    ages = new Float64Array(count);
  let start = 0,
    total = 0,
    previous;
  function update(dt, ball, id) {
    if (!id || previous !== id) {
      total = 0;
      previous = id;
      mesh.visible = false;
    }
    if (!id) return;
    if (total && history[start].distanceToSquared(ball) < 0.00012) return;
    start = (start + count - 1) % count;
    history[start].copy(ball);
    ages[start] = 0;
    total = Math.min(total + 1, count);
    const vertical =
      total > 1 &&
      Math.abs(history[start].y - history[(start + 1) % count].y) >
        0.76 * history[start].distanceTo(history[(start + 1) % count]);
    for (let j = 0; j < total; j++) {
      const k = (start + j) % count,
        pt = history[k];
      if (j) ages[k] += dt;
      if (ages[k] > life) {
        total = j;
        break;
      }
      const w = width * (1 - ages[k] / life) ** 2;
      for (let sign = 0; sign < 2; sign++) {
        const offset = sign ? w : -w;
        p.setXYZ(
          2 * j + sign,
          pt.x + (vertical ? offset : 0),
          pt.y + (vertical ? 0 : offset),
          pt.z + 0.44 * offset,
        );
      }
    }
    mesh.visible = total > 1;
    geometry.setDrawRange(0, 6 * (total - 1));
    p.needsUpdate = true;
  }
  return {
    update,
    close() {
      mesh.removeFromParent();
      geometry.dispose();
      mat.dispose();
    },
  };
}
