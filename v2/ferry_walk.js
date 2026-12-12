// 船局部坐标：+X 是船艏。每帧只转换一次站位，转向和海浪一起跟随。
export function makePassenger(THREE) {
  const point = new THREE.Vector3();
  const inside = (x, z) => {
    const a = Math.abs(x),
      b = Math.abs(z);
    if (x < -12.4 || x > 14 || b > Math.min(3.44, (15 - x) * 0.74, 3.42 + (x + 12) * 0.8)) return false;
    if (a <= 9.36 && b > 2.6) return false;
    if (Math.abs(a - 9) < 0.36 && b > 0.65) return false;
    return !(a < 7.66 && b > 0.78 && Math.abs(x - 2 * Math.floor(x / 2) - 1) < 0.67);
  };
  return {
    x: 11.6,
    z: 0,
    seated: false,
    heading: null,
    move(dx, dz) {
      if (this.seated || this.heading == null) return;
      const c = Math.cos(this.heading),
        s = Math.sin(this.heading);
      const x = this.x + dx * c - dz * s,
        z = this.z + dx * s + dz * c;
      if (inside(x, this.z)) this.x = x;
      if (inside(this.x, z)) this.z = z;
    },
    follow(P, boat, action) {
      const hd = boat.rotation.y;
      if (this.heading == null) {
        P.yaw = hd - Math.PI / 2;
        P.pitch = -0.05;
      } else P.yaw += hd - this.heading;
      this.heading = hd;
      const row = 2 * Math.floor(this.x / 2) + 1,
        near = Math.abs(this.x) <= 8;
      if (action && near) {
        this.seated = !this.seated;
        if (this.seated) {
          this.side = this.z < 0 ? -1 : 1;
          P.yaw = hd + (this.side === 1 ? 0.46 : Math.PI - 0.46);
        } else P.yaw = hd + Math.PI / 2;
        P.pitch = -0.07;
      }
      point.set(
        this.seated ? row + 0.075 : this.x,
        this.seated ? 1.4 : 1.824,
        this.seated ? this.side * 2.4 : this.z,
      );
      boat.localToWorld(point);
      Object.assign(P, { x: point.x, y: point.y, z: point.z, air: false, vy: 0, jT: 0, land: 0 });
      return this.seated ? 'F 起身' : near ? 'F 坐到窗边' : '沿中间过道进舱';
    },
  };
}
