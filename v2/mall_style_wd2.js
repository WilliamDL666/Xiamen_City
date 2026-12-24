// ---------- 万达二层（亲子 · 家电）专门店样式（生图建模 12-24）----------
// wdelec 国美：电视墙、冰箱排、洗衣机排、挂机空调、手机电脑台、小家电台；wdkids 儿童城：童车、儿童自行车、婴儿床、玩具架、公仔、滑梯角
// wdhair 儿童理发：小汽车理发椅、镜子、洗头盆、等候区。数据里写 plus: 'mall_style_wd2'（本文件把一层的样式一起带上）
import {room, blocker, stand, item} from './mall_style.js?v=1012';
import {gold, shell} from './finish_objects.js?v=1012';
import {studio} from './retail_wear.js?v=1012';
import {STYLES as S1, STYLED as D1, base, caseBox, stool, table, register} from './mall_style_wd.js?v=1012';

const RED = '#d8392f', DEEP = '#96241f', OR = '#f08a35', AM = '#ffc84f', CREAM = '#fff0d2', WHITE = '#fff8ec', WOOD = '#a8603a', WOODL = '#d59a5c', INK = '#2a2b2f', LIGHT = '#fff3cf', SILVER = '#c9ced4', BLUE = '#5ab0d8', GREEN = '#6ab86a', PINK = '#ff9fb0', PI = Math.PI;

// 竖着的圆片（面向 ±u 或 ±v）：几条横条叠出来，省面
export function vdisk(R, u, y, v, r, col, axis = 'u', th = .02) {const n = 5, h = 2 * r / n;
  for (let i = 0; i < n; i++) {const c = -r + (i + .5) * h, w = 2 * Math.sqrt(Math.max(0, r * r - c * c)); if (axis === 'u') R.B(col, u, y + c - h / 2, v, th, h, w); else R.B(col, u, y + c - h / 2, v, w, h, th);}}
// 竖着的轮子：一圈小段
export function wheel(R, u, y, v, r, col, axis = 'u') {const d = r * .64; for (let i = 0; i < 9; i++) {const a = i / 9 * PI * 2, c = Math.cos(a) * r * .84, s = Math.sin(a) * r * .84;
  if (axis === 'u') R.B(col, u, y + s - d / 2, v + c, .04, d, d); else R.B(col, u + c, y + s - d / 2, v, d, d, .04);} R.B(SILVER, u, y - d * .4, v, axis === 'u' ? .055 : d * .8, d * .8, axis === 'u' ? d * .8 : .055);}
// 毛绒熊
export function bear(R, u, y, v, s, col = '#c8823a') {R.ball(col, u, y + .2 * s, v, .2 * s); R.ball(col, u, y + .5 * s, v, .15 * s); for (const e of [-1, 1]) {R.ball(col, u + e * .11 * s, y + .63 * s, v, .06 * s); R.ball(col, u + e * .17 * s, y + .24 * s, v - .06 * s, .08 * s); R.ball(col, u + e * .12 * s, y + .05 * s, v - .12 * s, .09 * s);}
  R.ball('#f4e0c0', u, y + .46 * s, v - .12 * s, .07 * s); R.ball(INK, u, y + .48 * s, v - .19 * s, .022 * s); for (const e of [-.06, .06]) R.ball(INK, u + e * s, y + .55 * s, v - .135 * s, .018 * s);}
// 后墙大招牌
function headSign(R, title, en, col = RED) {const {B, H, D} = R; B(col, 0, H - 1.0, D - .13, 5.7, .86, .05); R.sign(0, H - .96, D - .18, 5.2, .76, title, en, col, LIGHT); for (const e of [-1, 1]) B(LIGHT, e * 2.94, H - .96, D - .16, .06, .76, .05, .01, 1.3);}
// 吊牌
function hang(R, u, v, t, s, col = RED) {for (const e of [-.6, .6]) R.B(INK, u + e, R.H - .5, v, .012, .5, .012); R.sign(u, R.H - .86, v, 1.6, .36, t, s, col, LIGHT);}

// ================= 国美：家电一眼认得出 =================
function* wdElec(O, T) {
  const {hw, D} = O, Z = blocker(O), blks = [];
  const res = room(O, T, O.name, R => {
    const {B, H, f} = R, blk = (u, v, wu, dv) => blks.push([u, v, wu, dv]); base(R, {floor: '#f4ecdc', lane: 0, ribbons: false});
    for (let u = -hw + 1.6; u < hw - 1.2; u += 3.0) {B(RED, u, H - .12, D / 2, .16, .1, D - .8); B(LIGHT, u, H - .135, D / 2, .09, .014, D - 1.0, 0, 1.3);}
    // 后墙：电视墙（三排五列，画面是天、海、山、日落几种）
    B('#23272e', 0, 0, D - .07, 2 * hw - .12, H - .02, .06); headSign(R, O.name, O.cfg.en);
    const SCR = [['#5ab0e8', '#3a8a4a', '#ffe06a'], ['#ff9a5a', '#7a2a5a', '#ffd04a'], ['#8ad0f0', '#1f6a9a', '#ffffff'], ['#2a2a5a', '#14603a', '#f4f4ff'], ['#ffb0c0', '#4a8ad0', '#fff0a0']];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {const u = -hw + 1.7 + i * (2 * hw - 3.4) / 5, y = .38 + j * .8, w = Math.min(2.2, (2 * hw - 3.4) / 5 - .3), c = SCR[(i + j * 2) % 5];
      B('#101216', u, y, D - .16, w + .08, .72, .05); B(c[0], u, y + .3, D - .19, w, .38, .012, 0, .9); B(c[1], u, y + .04, D - .19, w, .26, .012, 0, .7); vdisk(R, u + w * .2, y + .5, D - .2, .09, c[2], 'v', .012); B(SILVER, u, y - .05, D - .2, .34, .03, .1);}
    B(WOOD, 0, .02, D - .5, 2 * hw - 2.6, .3, .55, .02); blk(0, D - .4, 2 * hw - 2.4, .8);
    // 左墙：冰箱排
    {const u = -hw + .48; for (let v = 1.3, i = 0; v < D - 1.6; v += .98, i++) {const c = [WHITE, SILVER, RED, '#3a3d44', WHITE][i % 5];
        B(c, u, .06, v, .68, 1.82, .86, .05); B(INK, u + .345, 1.22, v, .006, .012, .84); if (i % 2) B(INK, u + .345, .08, v, .006, 1.14, .012);
        for (const [y, dv] of i % 2 ? [[.5, -.08], [.5, .08], [1.38, -.08], [1.38, .08]] : [[.6, -.3], [1.34, -.3]]) B(c === SILVER ? INK : SILVER, u + .37, y, v + dv, .035, .42, .03, .01);
        if (i % 2 === 0) B(BLUE, u + .35, 1.5, v + .18, .008, .14, .2, 0, .9);}
      blk(u, (1.3 + D - 1.6) / 2, .75, D - 2.3);}
    // 右墙：洗衣机排，上面一层烘干机柜和挂机空调
    {const u = hw - .48; for (let v = 1.3, i = 0; v < D - 1.6; v += .86, i++) {const c = i % 3 === 2 ? SILVER : WHITE;
        B(c, u, .06, v, .66, .9, .76, .04); B(SILVER, u - .335, .76, v, .012, .16, .72); B(BLUE, u - .344, .81, v + .14, .006, .07, .18, 0, 1); vdisk(R, u - .35, .84, v - .2, .045, INK);
        vdisk(R, u - .338, .41, v, .27, '#8a929c'); vdisk(R, u - .35, .41, v, .2, '#2a3a50'); vdisk(R, u - .358, .46, v - .05, .07, '#9ac8e8', 'u', .008);}
      blk(u, (1.3 + D - 1.6) / 2, .72, D - 2.3);}
    for (const s of [-1, 1]) {const u = s * (hw - .22); for (let v = 2.2; v < D - 1.6; v += 2.4) {B(WHITE, u, 2.32, v, .28, .34, 1.15, .08); B(INK, u - s * .145, 2.36, v, .008, .05, .95); B(GREEN, u - s * .147, 2.56, v + .38, .006, .02, .06, 0, 1.4);}
      R.sign(s * (hw - .1), 2.86, D / 2, 2.6, .42, s < 0 ? '冰 箱 · 空 调' : '洗 衣 机 · 空 调', '', RED, LIGHT, -s * f * PI / 2);}
    // 中间：两张手机电脑台、两张厨房小家电台、一张电视大屏体验台
    for (const [u, v] of [[-3.6, 3.6], [3.6, 3.6]]) {B(WHITE, u, .03, v, 2.6, .76, 1.0, .06); B(RED, u, .03, v - .505, 2.4, .1, .012); B(gold, u, .79, v, 2.66, .02, 1.06);
      for (let i = 0; i < 6; i++) {const x = u - 1.05 + i * .42; B(INK, x, .81, v - .22, .16, .012, .3, .008); B(['#5ab0e8', '#ff9a5a', '#8ad06a'][i % 3], x, .822, v - .22, .13, .004, .24, 0, .9);}
      for (let i = 0; i < 3; i++) {const x = u - .8 + i * .8; B(SILVER, x, .81, v + .2, .5, .02, .34); B(INK, x, .83, v + .36, .5, .32, .025); B(['#3a6ab0', '#2a8a7a', '#8a4a9a'][i], x, .85, v + .345, .46, .28, .006, 0, .9);}
      blk(u, v, 2.65, 1.05);}
    for (const [u, v] of [[-3.6, 6.8], [3.6, 6.8]]) {B(WOODL, u, .03, v, 2.4, .72, 1.0, .05); B(shell, u, .75, v, 2.46, .04, 1.06);
      if (u < 0) {for (const [i, c] of [RED, WHITE, '#3a3d44'].entries()) {const x = u - .75 + i * .75; R.pot(c, x, .79, v - .1, [[0, .2], [.06, .24], [.24, .23], [.3, .17], [.33, .05]], 10); B(INK, x, .9, v - .34, .1, .06, .02); B(SILVER, x, 1.11, v - .1, .09, .035, .09);}}
      else {for (const [i, c] of [SILVER, RED].entries()) {const x = u - .55 + i * 1.1; B(c, x, .79, v, .78, .46, .46, .04); B('#20242a', x - .09, .85, v - .235, .48, .34, .008); B(AM, x - .09, .9, v - .24, .2, .16, .004, 0, .9); for (let k = 0; k < 3; k++) B(INK, x + .27, .9 + k * .09, v - .235, .08, .04, .008);}}
      blk(u, v, 2.45, 1.05);}
    // 立式空气净化器、吸尘器
    for (const [u, v] of [[-1.0, 5.2], [1.0, 5.2]]) {if (u < 0) {B(WHITE, u, .03, v, .42, 1.05, .42, .1); B(INK, u, .82, v - .212, .28, .14, .006); B(GREEN, u, 1.08, v, .16, .012, .16, 0, 1.3);}
      else {B(RED, u, .03, v, .3, .08, .34, .02); B(SILVER, u, .11, v + .06, .035, .85, .035); B(RED, u, .72, v + .06, .16, .3, .14, .03); B(INK, u, .98, v + .06, .06, .12, .16);}
      blk(u, v, .5, .5);}
    for (const [u, t, s] of [[-3.6, '手 机 电 脑', 'PHONE & PC'], [3.6, '新 品 体 验', 'NEW']]) hang(R, u, 2.6, t, s);
    hang(R, -3.6, 6.8, '厨 房 电 器', 'KITCHEN'); hang(R, 3.6, 6.8, '微 波 烤 箱', 'OVEN');
    // 收银台（左前）
    const cu = -3.4, cv = D - 2.4; B(RED, cu, .03, cv, 2.6, .98, .6, .05); B(shell, cu, 1.01, cv, 2.7, .05, .72); R.sign(cu, .42, cv - .32, 1.1, .34, '收 银 台', 'CASHIER', RED, LIGHT);
    for (const e of [-1, 1]) {register(R, cu + e * .7, cv, 1.06); stand(R, O, cu + e * .6, cv + .66, .3);} blk(cu, cv + .3, 2.7, 1.3);
  }, .06 + (O.cfg.lift || 0));
  for (const q of blks) Z.blk(...q);
  Z.guest(-hw / 2, 2.2); Z.guest(hw / 2, 2.2); Z.guest(0, 4.4); Z.guest(-6, 6); Z.guest(6, 8);
  return res;
}

// ================= 儿童城：童车、玩具一眼认得出 =================
function pram(R, u, v, col) {const {B} = R;   // 婴儿车：车篮、遮阳篷、推把、四个轮
  B(col, u, .44, v, .5, .26, .72, .09); B(CREAM, u, .68, v - .1, .42, .04, .42, .02);
  for (let i = 0; i < 4; i++) B(col, u, .7 + Math.sin(i * .42) * .26, v + .34 - i * .085, .5 - i * .01, .06, .11, .02);
  for (const e of [-.23, .23]) {B(SILVER, u + e, .2, v - .18, .03, .3, .03); B(SILVER, u + e, .2, v + .2, .03, .3, .03); B(SILVER, u + e, .62, v + .46, .025, .45, .025); wheel(R, u + e, .16, v - .28, .13, INK); wheel(R, u + e, .16, v + .28, .13, INK);}
  B(INK, u, 1.06, v + .46, .5, .045, .045, .015);}
function bike(R, u, v, col) {const {B} = R;   // 儿童自行车：两个大轮、车架、车座、车把、辅助轮
  wheel(R, u, .27, v - .34, .24, INK); wheel(R, u, .27, v + .34, .24, INK); B(col, u, .36, v, .05, .06, .66); B(col, u, .27, v + .12, .05, .34, .05); B(col, u, .27, v - .24, .05, .46, .05);
  B(INK, u, .6, v + .14, .12, .05, .2, .02); B(SILVER, u, .72, v - .24, .34, .035, .035); for (const e of [-.19, .19]) B(INK, u + e, .715, v - .24, .07, .045, .045);
  B(col, u, .5, v - .3, .07, .14, .14, .02); for (const e of [-.12, .12]) wheel(R, u + e, .09, v + .34, .07, SILVER);}
function crib(R, u, v) {const {B} = R;   // 婴儿床
  B(WOODL, u, .34, v, 1.2, .08, .7, .02); B(WHITE, u, .42, v, 1.12, .12, .62, .04); B('#bfe0f4', u + .18, .54, v, .68, .05, .6, .02); B(PINK, u - .38, .54, v, .26, .09, .4, .04);
  for (const a of [-.6, .6]) for (const b of [-.35, .35]) B(WOODL, u + a, .02, v + b, .06, .96, .06);
  for (const b of [-.35, .35]) {B(WOODL, u, .9, v + b, 1.2, .05, .045); for (let x = -.48; x <= .48; x += .16) B(WOODL, u + x, .42, v + b, .025, .48, .025);}
  B(SILVER, u + .55, .95, v, .02, .5, .02); B(SILVER, u + .35, 1.43, v, .42, .02, .02); for (const [i, c] of [AM, PINK, BLUE].entries()) R.ball(c, u + .17 + i * .16, 1.28 - (i % 2) * .06, v, .055);}

function* wdKids(O, T) {
  const {hw, D} = O, Z = blocker(O), blks = [], TOY = [RED, AM, BLUE, GREEN, PINK, OR];
  const res = room(O, T, O.name, R => {
    const {B, H, f} = R, S = studio(T), blk = (u, v, wu, dv) => blks.push([u, v, wu, dv]); base(R, {floor: '#fdf0d4', wall: '#fff6e4', lane: 0});
    B('#8ad0f0', 0, 0, D - .07, 2 * hw - .12, H - .02, .06); for (const [u, y, r] of [[-6.4, 2.6, .42], [-5.9, 2.7, .34], [5.6, 2.75, .4], [6.1, 2.62, .3]]) vdisk(R, u, y, D - .12, r, WHITE, 'v', .03);
    headSign(R, O.name, O.cfg.en, OR);
    // 左墙：玩具架（积木盒、小车、公仔、球）
    {const u = -hw + .36; B(CREAM, -hw + .09, .1, D / 2, .03, 2.3, D - 2.6);
      for (const [j, y] of [.12, .7, 1.28, 1.86].entries()) {B(WOODL, u, y, D / 2, .46, .04, D - 2.6); for (let v = 1.55, i = j; v < D - 1.5; v += .5, i++) {const c = TOY[i % 6], t = (i + j) % 4;
          if (t === 0) {B(c, u, y + .04, v, .3, .34, .34, .02); B(WHITE, u + .155, y + .14, v, .006, .14, .2);}
          else if (t === 1) {B(c, u, y + .09, v, .2, .12, .36, .04); B(c, u, y + .2, v - .03, .16, .1, .18, .03); for (const e of [-.12, .12]) wheel(R, u + .11, y + .09, v + e, .055, INK);}
          else if (t === 2) bear(R, u, y + .02, v, .6, i % 3 ? '#c8823a' : '#f4efe6');
          else {R.ball(c, u, y + .19, v, .15); R.ring(WHITE, u, y + .19, v, .152, .012);}}}
      for (const v of [1.3, D / 2, D - 1.3]) B(OR, u, .02, v, .5, 2.3, .05);
      blk(u, D / 2, .55, D - 2.6); R.sign(-hw + .1, 2.72, D / 2, 2.4, .44, '玩 具 世 界', 'TOYS', RED, LIGHT, f * PI / 2);}
    // 右墙：奶粉尿布货架（前半）+ 童装挂杆（后半）
    {const u = hw - .34; B(CREAM, hw - .09, .1, 3.6, .03, 2.0, 4.4);
      for (const [j, y] of [.12, .66, 1.2, 1.74].entries()) {B(WHITE, u, y, 3.6, .42, .035, 4.4); for (let v = 1.6, i = 0; v < 5.7; v += .3, i++) {
          if (j < 2) {B(j ? '#f4c84a' : '#6ab0d8', u, y + .035, v, .26, .34, .26, .06); B(WHITE, u - .132, y + .14, v, .006, .12, .16);}
          else {R.pot(SILVER, u, y + .035, v, [[0, .1], [.24, .1], [.26, .085]], 8); R.disk(j === 2 ? '#d8b04a' : '#4a8ad0', u, y + .12, v, .104, .1, 8);}}}
      blk(u, 3.6, .5, 4.4); R.sign(hw - .1, 2.52, 3.6, 2.2, .44, '奶 粉 · 尿 布', 'BABY CARE', BLUE, WHITE, -f * PI / 2);
      const a = 6.3, b = D - 1.3; B(gold, u - .1, 1.34, (a + b) / 2, .03, .03, b - a); for (const v of [a, b]) B(gold, u - .1, .02, v, .035, 1.34, .035);
      for (let v = a + .25, i = 0; v < b - .15; v += .38, i++) {B(gold, u - .1, 1.24, v, .012, .1, .012); S.local(u - .1, .2, v, -PI / 2, .72, () => S.shirt(TOY[i % 6], i % 3 ? 0 : 1));}
      blk(u - .1, (a + b) / 2, .6, b - a); R.sign(hw - .1, 2.52, (a + b) / 2, 2.0, .44, '童 装', 'KIDS WEAR', PINK, WHITE, -f * PI / 2);}
    // 中间：童车一排、儿童自行车一排、两张婴儿床
    B(RED, -3.4, .012, 3.3, 5.4, .03, 1.5, .02); for (let i = 0; i < 5; i++) pram(R, -5.6 + i * 1.1, 3.3, [RED, '#3a6ab0', '#3a3d44', OR, '#5a9a6a'][i]); blk(-3.4, 3.3, 5.5, 1.3); hang(R, -3.4, 3.3, '童 车', 'STROLLERS');
    B(BLUE, 3.4, .012, 3.3, 5.0, .03, 1.5, .02); for (let i = 0; i < 4; i++) bike(R, 1.7 + i * 1.15, 3.3, [RED, BLUE, AM, GREEN][i]); blk(3.4, 3.3, 5.0, 1.2); hang(R, 3.4, 3.3, '儿 童 车', 'BIKES', OR);
    for (const u of [2.3, 4.6]) {crib(R, u, 6.4); blk(u, 6.4, 1.3, .8);} hang(R, 3.4, 6.4, '婴 儿 床', 'CRIBS', BLUE);
    // 左后：游戏角（地垫、滑梯、球池）和一只大熊
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) B(TOY[(i + j * 2) % 6], -5.9 + i * .6, .03, 6.3 + j * .6, .58, .02, .58);
    B(RED, -5.3, .03, 7.6, .9, .9, .5, .06); for (let i = 0; i < 6; i++) B(AM, -5.3, .86 - i * .15, 7.32 - i * .2, .6, .07, .24, .02); for (const e of [-.34, .34]) for (let i = 0; i < 6; i++) B(OR, -5.3 + e, .86 - i * .15, 7.32 - i * .2, .07, .18, .24, .02);
    B(BLUE, -3.5, .03, 7.2, 1.5, .34, 1.4, .1); for (let i = 0; i < 36; i++) R.ball(TOY[i % 6], -4.1 + (i % 6) * .23, .38 + (i % 2) * .04, 6.65 + Math.floor(i / 6) * .22, .11);
    blk(-4.3, 7.2, 3.4, 2.1);
    bear(R, 0, .03, 7.6, 2.4); B(RED, 0, .72, 7.26, .5, .1, .12, .03); blk(0, 7.6, 1.2, 1.0);
    // 门口：小火车展台
    B(WOODL, 0, .03, 1.35, 2.2, .5, .8, .05); B(GREEN, 0, .53, 1.35, 2.14, .02, .74); for (const b of [-.17, .17]) B(INK, 0, .555, 1.35 + b, 1.9, .012, .025);
    for (const [i, c] of [RED, BLUE, AM].entries()) {const x = -.6 + i * .6; B(c, x, .6, 1.35, .48, .2, .3, .04); if (!i) {B(c, x - .1, .8, 1.35, .2, .16, .26, .03); R.pot(INK, x + .12, .8, 1.35, [[0, .05], [.14, .06]], 8);} for (const e of [-.15, .15]) for (const b of [-.17, .17]) wheel(R, x + e, .61, 1.35 + b, .05, INK, 'v');}
    blk(0, 1.35, 2.2, .85);
    // 收银台（右后）
    const cu = hw - 3.0, cv = D - 2.3; B(OR, cu, .03, cv, 2.6, .98, .6, .08); B(shell, cu, 1.01, cv, 2.7, .05, .72); R.sign(cu, .42, cv - .32, 1.1, .34, '收 银 台', 'CASHIER', OR, WHITE);
    for (const e of [-1, 1]) {register(R, cu + e * .7, cv, 1.06); stand(R, O, cu + e * .6, cv + .66, .3);} blk(cu, cv + .3, 2.7, 1.3);
    R.mesh(S.finish());
  }, .06 + (O.cfg.lift || 0));
  for (const q of blks) Z.blk(...q);
  Z.guest(-6, 2.0); Z.guest(6, 2.0); Z.guest(0, 4.6); Z.guest(-1.6, 6.2); Z.guest(5.8, 7.6);
  return res;
}

// ================= 儿童理发 =================
function* wdHair(O, T) {
  const {hw, D} = O, Z = blocker(O), blks = [], mid = D / 2;
  const res = room(O, T, O.name, R => {
    const {B, H, f} = R, blk = (u, v, wu, dv) => blks.push([u, v, wu, dv]); base(R, {floor: '#fdf0d4', wall: '#fff6e4', lane: 0});
    B('#bfe6d0', 0, 0, D - .07, 2 * hw - .12, H - .02, .06); headSign(R, O.name, O.cfg.en, OR);
    const n = Math.max(2, Math.floor((D - 4) / 2.2));
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {const v = 2.6 + i * (D - 5) / Math.max(1, n - 1), x = s * (hw - 1.15), c = [RED, '#3a8ad0', AM, GREEN][(i * 2 + (s > 0 ? 1 : 0)) % 4];
      // 镜子、台面、瓶瓶罐罐
      const m = s * (hw - .1); B(gold, m, .95, v, .04, 1.25, .95, .02); B('#e8f4f8', m - s * .025, 1.02, v, .01, 1.12, .82, 0, .3); B(WOODL, s * (hw - .28), .82, v, .4, .05, 1.1, .02);
      for (let k = 0; k < 4; k++) R.pot([PINK, BLUE, GREEN, AM][k], s * (hw - .26), .87, v - .36 + k * .24, [[0, .045], [.14, .045], [.17, .02], [.2, .02]], 8);
      // 小汽车理发椅
      B(c, x, .22, v, 1.0, .3, .62, .12); B(c, x + s * .26, .5, v, .3, .22, .56, .08); B(CREAM, x - s * .1, .52, v, .42, .1, .44, .04); B(CREAM, x - s * .34, .56, v, .12, .46, .44, .04);
      for (const a of [-.34, .34]) for (const b of [-.34, .34]) wheel(R, x + a, .16, v + b, .14, INK, 'v'); R.ring(INK, x + s * .14, .78, v, .1, .018); for (const b of [-.2, .2]) B(AM, x + s * .51, .34, v + b, .02, .08, .12, .01, 1.2);
      blk(x, v, 1.1, .8);}
    // 后部：洗头盆两只、收银台
    for (const u of [-hw + 1.3, -hw + 2.4]) {B(WHITE, u, .03, D - .7, .7, .82, .6, .1); R.disk('#bfe6f4', u, .852, D - .72, .22, .012, 12); B(SILVER, u, .86, D - .48, .04, .22, .04); B(SILVER, u, 1.05, D - .56, .035, .035, .18);} blk(-hw + 1.85, D - .7, 1.9, .7);
    const cu = hw - 1.6, cv = D - 1.3; B(OR, cu, .03, cv, 1.6, .98, .56, .08); B(shell, cu, 1.01, cv, 1.7, .05, .66); register(R, cu - .3, cv, 1.06); stand(R, O, cu + .25, cv + .58, .3); blk(cu, cv + .28, 1.7, 1.2);
    // 门口等候区：长凳、绘本架、气球
    for (const s of [-1, 1]) {const u = s * (hw - .42); if (s < 0) {B(GREEN, u, .03, 1.25, .5, .4, 1.5, .1); B(PINK, u - .17, .43, 1.25, .14, .4, 1.5, .06); blk(u, 1.25, .55, 1.5);}
      else {B(WOODL, u, .03, 1.25, .44, .9, 1.2, .02); for (const y of [.36, .66]) for (let v = .75; v < 1.8; v += .13) B([RED, AM, BLUE, GREEN, PINK][Math.floor(v * 7) % 5], u - .23, y, v, .02, .24, .1); blk(u, 1.25, .5, 1.25);}}
    for (const [i, c] of [RED, AM, BLUE, PINK, GREEN].entries()) {const x = hw - .7 - i * .1, v = 2.1 + (i % 2) * .12; R.ball(c, x, 2.3 + (i % 3) * .2, v, .17); B(SILVER, x, .9, v, .006, 1.3 + (i % 3) * .2, .006);}
    R.sign(0, H - .5, 2.2, 2.2, .34, '剪 发 · 洗 头 · 造 型', '', OR, WHITE);
  }, .05 + (O.cfg.lift || 0));
  for (const q of blks) Z.blk(...q);
  Z.guest(0, 2.2); Z.guest(0, mid + 1);
  return res;
}

export const STYLES = {...S1, wdelec: wdElec, wdkids: wdKids, wdhair: wdHair};
const st = (t, en, c = RED) => ({t, c, c2: OR, en});
export const STYLED = {...D1,
  '国美电器': st('wdelec', 'HOME APPLIANCES'), '鹭岛电器': st('wdelec', 'HOME APPLIANCES'), '儿童城': st('wdkids', 'KIDS CITY', OR), '童趣城': st('wdkids', 'KIDS CITY', OR), '小剪刀理发': st('wdhair', 'KIDS HAIRCUT', OR),
};
