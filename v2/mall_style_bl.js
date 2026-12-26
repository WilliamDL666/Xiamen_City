// ---------- 宝龙一城样板店型（生图建模 12-24）：两头开门的甜品店（街上、室内中庭回廊）----------
// 坐标：u 沿门头、v 从街面（0）到室内门（D）。中间直通不放任何东西；左墙卡座配三张小桌，右墙中段点单台，高柜只贴右墙两头。
// 数据里写 plus: 'mall_style_bl'，店的样式写 {t: 'taro', ...} 就生效。
import {STYLED as catalog,STYLES as shops} from './mall_style_b1.js?v=1012';
import {DEF} from './mall_powerlong.js?v=1012';
import {room, blocker, stand} from './mall_style.js?v=1012';
import {gold, shell} from './finish_objects.js?v=1012';

const WOOD = '#a8744a', WOODL = '#c99a68', CREAM = '#fbf1dc', INK = '#2a2b2f', LIGHT = '#fff3cf', TARO = '#8a6aa8', YAM = '#e8b84a', JELLY = '#4a3a30', BALL = '#f6ecd8', RED = '#9a3a44';

// 一碗甜品：白碗、汤面、几颗芋圆地瓜圆
function bowl(R, u, y, v, k) {
  R.pot(shell, u, y, v, [[0, .04], [.02, .06], [.075, .095]], 10);
  R.disk([BALL, JELLY, '#c9a8d8'][k % 3], u, y + .062, v, .082, .008, 10);
  [[-.035, -.02, TARO], [.03, -.03, YAM], [.005, .035, BALL], [-.03, .03, RED]].forEach(([du, dv, c]) => R.pot(c, u + du, y + .068, v + dv, [[0, .018], [.022, .022], [.036, .008]], 6));
}
// 罐头礼盒：圆罐、方盒轮着放
function tin(R, i, u, y, v, col) {
  if (i % 3 === 2) {R.B(col, u, y, v, .2, .16, .2); R.B(gold, u, y + .06, v, .206, .03, .206);}
  else {R.pot(i % 3 ? TARO : col, u, y, v, [[0, .075], [.19, .075], [.2, .05]], 10); R.B(CREAM, u, y + .06, v, .155, .07, .09); R.disk(gold, u, y + .2, v, .056, .025, 10);}
}
const pendant = (R, u, v, col) => {R.B(INK, u, 2.42, v, .012, R.H - 2.42 - .03, .012);
  R.pot(col, u, 2.16, v, [[0, .2], [.08, .18], [.2, .09], [.26, .03]], 10, .7); R.disk(LIGHT, u, 2.16, v, .14, .012, 10, 1.4);};

export const STYLES = {...shops,
  *taro(O, T) {
    const {hw, D} = O, cfg = O.cfg, W = 2 * hw, Z = blocker(O), lift = .05 + (cfg.lift || 0), mid = D / 2;
    const a = 1.15, b = D - 1.15, L = b - a, gap = 1.1, tables = [2.0, mid, D - 2.0];
    const res = room(O, T, O.name, R => {
      const {B, H} = R;
      // 木地板：顺着进深铺长条
      for (let u = -hw + .03, i = 0; u < hw - .1; u += .3, i++) {const w = Math.min(.292, hw - .03 - u); B([WOODL, '#bd8c5a', '#d2a574'][i % 3], u + w / 2, .012, mid, w, .022, D - .06);}
      B(CREAM, 0, H, mid, W, .05, D, 0, .42);
      for (const v of [1.6, mid, D - 1.6]) R.disk('#fff7dc', 0, H - .012, v, .12, .012, 10, 1.4);
      for (const s of [-1, 1]) {B(cfg.c, s * (hw - .03), 0, mid, .05, 2.78, D - .1); B(gold, s * (hw - .06), 2.14, mid, .03, .035, D - .2);}
      // 左墙：长卡座、靠背、三张小圆桌、每桌一个圆凳
      B(WOOD, -hw + .3, .03, mid, .48, .36, L); B(cfg.c2, -hw + .32, .39, mid, .5, .09, L); B(cfg.c2, -hw + .11, .5, mid, .12, .56, L);
      for (let v = a + .5; v < b - .2; v += .72) B(gold, -hw + .175, .52, v, .012, .5, .014);
      tables.forEach((v, i) => {const u = -hw + .98;
        R.disk(INK, u, .03, v, .2, .03, 12); B(INK, u, .06, v, .06, .66, .06); R.disk(shell, u, .72, v, .34, .04, 16);
        bowl(R, u - .08, .76, v - .12, i); bowl(R, u + .08, .76, v + .13, i + 1);
        R.disk(INK, u + .62, .03, v, .14, .02, 10); B(INK, u + .62, .05, v, .045, .38, .045); R.pot(cfg.c2, u + .62, .43, v, [[0, .17], [.04, .19], [.08, .15]], 12);
        pendant(R, u, v, cfg.c);});
      // 右墙中段：点单台（台面一排样品碗加玻璃罩沿），店员站台后
      const cu = hw - .84;
      B(cfg.c, cu, .06, mid, .5, .9, 1.9, .04); B(shell, cu, .96, mid, .58, .05, 1.98); B(gold, cu, .9, mid, .53, .035, 1.93);
      for (let v = mid - .8; v < mid + .85; v += .2) B(WOODL, hw - 1.095, .16, v, .016, .66, .05);
      for (let j = 0; j < 4; j++) bowl(R, cu - .1, 1.01, mid - .72 + j * .3, j);
      B(gold, cu - .2, 1.01, mid - .27, .012, .24, 1.2); B(gold, cu - .12, 1.25, mid - .27, .18, .012, 1.22);
      B(INK, cu + .05, 1.01, mid + .62, .2, .2, .26);
      stand(R, O, hw - .36, mid, .3);
      // 右墙两头的高柜：芋圆干货、罐头礼盒
      let n = 0;
      for (const [p, q] of [[a, mid - gap], [mid + gap, b]]) {const u = hw - .24, c = (p + q) / 2;
        B(WOOD, u, .03, c, .36, .72, q - p); B(shell, u, .75, c, .39, .03, q - p);
        for (const y of [.78, 1.3, 1.82]) {if (y > .8) B(WOODL, u, y - .04, c, .34, .04, q - p); for (let v = p + .18; v < q - .12; v += .27) tin(R, n++, u - .02, y, v, cfg.c);}
        for (const v of [p, q]) B(WOOD, u, .03, v, .38, 2.26, .045);
        B(WOOD, u, 2.29, c, .4, .06, q - p + .05);}
      // 两面侧墙高处的店名灯箱，朝着中间
      for (const s of [-1, 1]) {const yaw = -s * R.f * Math.PI / 2; R.sign(s * (hw - .1), 2.45, mid, 2.6, .62, O.name, cfg.en, cfg.c, LIGHT, yaw);
        for (const e of [-1, 1]) B(LIGHT, s * (hw - .09), 2.44, mid + e * 1.4, .03, .64, .04, 0, 1.2);}
      pendant(R, cu, mid - .5, cfg.c2); pendant(R, cu, mid + .5, cfg.c2);
      // 两头门边右侧各一个矮展台（不进中间通道）
      for (const v of [.55, D - .55]) {const u = hw - .85, out = v < mid ? -1 : 1;
        B(WOOD, u, .03, v, 1.2, .5, .42); B(shell, u, .53, v, 1.26, .035, .48);
        for (let x = -.45; x <= .46; x += .3) {bowl(R, u + x, .565, v + out * .1, n++); tin(R, n++, u + x, .565, v - out * .11, cfg.c);}}
    }, lift);
    Z.blk(-hw + .3, mid, .52, L);
    for (const v of tables) {Z.blk(-hw + .98, v, .68, .68); Z.blk(-hw + 1.6, v, .38, .38);}
    Z.blk(hw - .56, mid, 1.1, 2.0);
    for (const c of [(a + mid - gap) / 2, (mid + gap + b) / 2]) Z.blk(hw - .24, c, .4, mid - gap - a);
    for (const v of [.55, D - .55]) Z.blk(hw - .85, v, 1.26, .48);
    Z.guest(1.7, mid - .5); Z.guest(-1.45, 3.3); Z.guest(-1.45, D - 3.0);
    return res;},
};
export const STYLED = {};
// 取同一套商品模型和店铺行为，按分区调整主墙、地毯和陈列，避免两家商场使用相同的配色。
const bayColors=[['#256677','#b06745'],['#8e5141','#1b625b'],['#3a6581','#675234'],
                 ['#885372','#6d3c54'],['#21546c','#234739'],['#955523','#81352f'],['#47766c','#204963']];
Object.entries(DEF.own).forEach(([lk,[name]],i)=>{
  const style=catalog[name];if(!style)return;
  const [c,c2]=bayColors[(i+Number(lk[1])*2)%bayColors.length];
  STYLED[name]={...style,c,c2,branch:true,b:style.b===0?1:0};
});
