// 玩家自己的小摊位（地编 2026-12-17，主线后四章用）：在「我的店」盘下四果汤小摊后，中山路北侧摆一辆推车
// 车身用 stalls.js 同一套，招牌写 ctx.life.biz('cart').name（改店名跟着变）；白天和晚上有个帮工看摊，22:30 到第二天 9:00 收摊没人
import {makeStalls} from './stalls.js?v=1012';
import {makeToy} from './toy.js?v=1012';
const OPEN = [540, 1350];

export function makeMyCart(ctx) {
  const {THREE} = ctx, FACE = [.111, .994], SIDE = [.994, -.111];
  // 沙茶面摊往西，沿街找第一个车身四角和摊前都空着的位置
  const free = (x, z) => ctx.ground(x, z) > .3 && !ctx.blocked?.(x, z, ctx.ground(x, z) + .5), ok = (x, z) => [-1.4, 0, 1.4].every(a => [-1.2, -.6, 0, .6, 1.6].every(b => free(x + SIDE[0] * a + FACE[0] * b, z + SIDE[1] * a + FACE[1] * b)));
  let at = null; for (const d of [-14, -17, -20, -23, -26, -11, -30, 44, 48, 52]) {const x = -1490.36 + SIDE[0] * d, z = -1508.18 + SIDE[1] * d; if (ok(x, z)) {at = [x, z]; break;}}
  if (!at) at = [-1490.36 - SIDE[0] * 14, -1508.18 - SIDE[1] * 14];
  const S = {own: true, key: 'stall:mycart', name: '我的小摊', sign: '四果汤', sub: '四果汤 · 阿达子 · 冰西瓜', kind: 1, where: '中山路', at, face: FACE, body: '#d9607e', stripe: '#e88aa2'}; makeStalls(ctx, [S]);
  const av = makeToy(THREE).chibi({shirt: '#fff1e2', pants: '#4c5a78', hair: '#2a2220', hairStyle: 'bun'}); av.position.set(S.x - FACE[0] * .95, S.y, S.z - FACE[1] * .95); av.rotation.y = S.yaw; ctx.scene.add(av);
  let name = '';
  function paint(n) {
    const c = S.signMesh.material.map.image, q = c.getContext('2d'), W = c.width, H = c.height; q.fillStyle = S.body; q.fillRect(0, 0, W, H); q.fillStyle = '#ffe9b8'; q.fillRect(0, 0, W, 10); q.fillRect(0, H - 10, W, 10);
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fffaf0'; let fs = 66; do {q.font = `bold ${fs}px "Microsoft YaHei","PingFang SC",sans-serif`; fs -= 4;} while (q.measureText(n).width > W - 40 && fs > 28); q.fillText(n, W / 2, 66);
    q.font = '28px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText(S.sub, W / 2, 126); S.signMesh.material.map.needsUpdate = true; if (S.signMesh.material.emissiveMap) S.signMesh.material.emissiveMap.needsUpdate = true;}
  let t = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {t -= dt || 0; if (t > 0) return; t = 2; const b = ctx.life?.biz?.('cart'), P = ctx.__P, m = ((ctx.game.clock() % 1440) + 1440) % 1440; if (!b?.owned) return;
    if (b.name !== name) paint(name = b.name); const near = !P || Math.hypot(P.x - S.x, P.z - S.z) < 300; S.root.visible = near; av.visible = near && m >= OPEN[0] && m < OPEN[1];});
  return ctx.myCart = {x: S.x, z: S.z, root: S.root, keeper: av};
}
