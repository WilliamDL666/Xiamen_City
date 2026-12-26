// ---------- 万达二层（亲子 · 家电）专门店样式（生图建模 12-24）----------
// wdelec 国美：电视墙、冰箱排、洗衣机排、挂机空调、手机电脑台、小家电台；wdkids 儿童城：童车、儿童自行车、婴儿床、玩具架、公仔、滑梯角
// wdhair 儿童理发：小汽车理发椅、镜子、洗头盆、等候区。数据里写 plus: 'mall_style_wd2'（本文件把一层的样式一起带上）
import {props} from './mall_showcase_props.js?v=1012';
import {room, blocker, stand, item} from './mall_style.js?v=1012';
import {gold, shell} from './finish_objects.js?v=1012';
import {studio} from './retail_wear.js?v=1012';
import {STYLES as S1, STYLED as D1, base, caseBox, stool, table, register} from './mall_style_wd.js?v=1012';

const RED = '#d8392f', DEEP = '#96241f', OR = '#f08a35', AM = '#ffc84f', CREAM = '#fff0d2', WHITE = '#fff8ec', WOOD = '#a8603a', WOODL = '#d59a5c', INK = '#2a2b2f', WOODD = '#6a3a24', LIGHT = '#fff3cf', SILVER = '#c9ced4', BLUE = '#5ab0d8', GREEN = '#6ab86a', PINK = '#ff9fb0', PI = Math.PI;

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
    const model=props(R,T);
    // 左墙：冰箱排
    {const u = -hw + .48; for (let v = 1.3, i = 0; v < D - 1.6; v += .98, i++) {const c = [WHITE, SILVER, RED, '#3a3d44', WHITE][i % 5];
        if(model('fridge',u,.037,v,PI/2,1,['#ffffff','#c0dbef','#ffe1bf','#b5c5df','#fff4dd'][i%5]))continue;
        B(c, u, .06, v, .68, 1.82, .86, .05); B(INK, u + .345, 1.22, v, .006, .012, .84); if (i % 2) B(INK, u + .345, .08, v, .006, 1.14, .012);
        for (const [y, dv] of i % 2 ? [[.5, -.08], [.5, .08], [1.38, -.08], [1.38, .08]] : [[.6, -.3], [1.34, -.3]]) B(c === SILVER ? INK : SILVER, u + .37, y, v + dv, .035, .42, .03, .01);
        if (i % 2 === 0) B(BLUE, u + .35, 1.5, v + .18, .008, .14, .2, 0, .9);}
      blk(u, (1.3 + D - 1.6) / 2, .75, D - 2.3);}
    // 右墙：洗衣机排，上面一层烘干机柜和挂机空调
    {const u = hw - .48; for (let v = 1.3, i = 0; v < D - 1.6; v += .86, i++) {const c = i % 3 === 2 ? SILVER : WHITE;
        if(model('washer',u,.037,v,-PI/2,1.05,['#ffffff','#dbe9ff','#ffefe0'][i%3]))continue;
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
    const model=props(R,T);
    // 中间：童车一排、儿童自行车一排、两张婴儿床
    B(RED, -3.4, .012, 3.3, 5.4, .03, 1.5, .02); for (let i = 0; i < 5; i++) if(!model('stroller',-5.6+i*1.1,.044,3.3,-.43,1,['#ffedd6','#cfecff','#fcbbd6','#ffe6af','#c8ffe2'][i]))pram(R, -5.6 + i * 1.1, 3.3, [RED, '#3a6ab0', '#3a3d44', OR, '#5a9a6a'][i]); blk(-3.4, 3.3, 5.5, 1.3); hang(R, -3.4, 3.3, '童 车', 'STROLLERS');
    B(BLUE, 3.4, .012, 3.3, 5.0, .03, 1.5, .02); for (let i = 0; i < 4; i++) if(!model('bike',1.7+i*1.15,.044,3.3,.55,1,['#ffffff','#b1e5ff','#ffe97d','#aaf7d4'][i]))bike(R, 1.7 + i * 1.15, 3.3, [RED, BLUE, AM, GREEN][i]); blk(3.4, 3.3, 5.0, 1.2); hang(R, 3.4, 3.3, '儿 童 车', 'BIKES', OR);
    for (const u of [2.3, 4.6]) {crib(R, u, 6.4); blk(u, 6.4, 1.3, .8);} hang(R, 3.4, 6.4, '婴 儿 床', 'CRIBS', BLUE);
    // 左后：游戏角（地垫、滑梯、球池）和一只大熊
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) B(TOY[(i + j * 2) % 6], -5.9 + i * .6, .03, 6.3 + j * .6, .58, .02, .58);
    B(RED, -5.3, .03, 7.6, .9, .9, .5, .06); for (let i = 0; i < 6; i++) B(AM, -5.3, .86 - i * .15, 7.32 - i * .2, .6, .07, .24, .02); for (const e of [-.34, .34]) for (let i = 0; i < 6; i++) B(OR, -5.3 + e, .86 - i * .15, 7.32 - i * .2, .07, .18, .24, .02);
    B(BLUE, -3.5, .03, 7.2, 1.5, .34, 1.4, .1); for (let i = 0; i < 36; i++) R.ball(TOY[i % 6], -4.1 + (i % 6) * .23, .38 + (i % 2) * .04, 6.65 + Math.floor(i / 6) * .22, .11);
    blk(-4.3, 7.2, 3.4, 2.1);
    if(!model('bear',0,.035,10.4,0,1.12))bear(R, 0, .03, 10.4, 2.4); blk(0, 10.4, 1.2, 1.0);
    // 门口：小火车展台
    B(WOODL, 0, .03, 1.35, 2.2, .5, .8, .05); B(GREEN, 0, .53, 1.35, 2.14, .02, .74); for (const b of [-.17, .17]) B(INK, 0, .555, 1.35 + b, 1.9, .012, .025);
    for (const [i, c] of [RED, BLUE, AM].entries()) {const x = -.6 + i * .6; B(c, x, .6, 1.35, .48, .2, .3, .04); if (!i) {B(c, x - .1, .8, 1.35, .2, .16, .26, .03); R.pot(INK, x + .12, .8, 1.35, [[0, .05], [.14, .06]], 8);} for (const e of [-.15, .15]) for (const b of [-.17, .17]) wheel(R, x + e, .61, 1.35 + b, .05, INK, 'v');}
    blk(0, 1.35, 2.2, .85);
    // 中后部试玩区：拼图地垫上一张积木试玩桌，两个矮展台（小汽车、机器人），走道在两侧
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) B([AM, BLUE, GREEN, PINK][(i + j) % 4], -1.75 + i * .5, .031, 7.25 + j * .5, .48, .012, .48);
    playTable(R, 0, 8.0, 2.0, .9, '#4a9ad0'); blk(0, 8.0, 2.7, 1.4); hang(R, 0, 7.2, '积 木 试 玩 区', 'TRY & PLAY', OR);
    B(WOODL, 3.6, .02, 8.3, 1.8, .34, .95, .05); for (const [i, c] of [RED, BLUE, AM].entries()) {const x = 3.0 + i * .6; if (i === 1) {B(c, x, .36, 8.3, .26, .3, .18, .03); B(SILVER, x, .66, 8.3, .2, .18, .16, .03); for (const e of [-.05, .05]) R.ball(INK, x + e, .77, 8.21, .022); for (const e of [-.18, .18]) B(SILVER, x + e, .4, 8.3, .06, .22, .06);}
      else {B(c, x, .42, 8.3, .42, .12, .24, .05); B(c, x - .03, .54, 8.3, .22, .11, .2, .04); for (const e of [-.14, .14]) for (const b of [-.13, .13]) wheel(R, x + e, .42, 8.3 + b, .065, INK, 'v');}} blk(3.6, 8.3, 1.85, 1.0);
    B(WOODL, -1.7, .02, 5.5, 1.2, .22, .8, .05); for (const [i, c] of [RED, GREEN].entries()) {const x = -2.0 + i * .6; B(c, x, .34, 5.5, .28, .18, .6, .1); B(c, x, .5, 5.65, .24, .16, .2, .06); B(INK, x, .56, 5.36, .2, .035, .035); B(INK, x, .48, 5.36, .03, .1, .03); for (const e of [-.15, .15]) for (const b of [-.2, .2]) wheel(R, x + e, .32, 5.5 + b, .08, INK);} blk(-1.7, 5.5, 1.25, .85);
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

// ================= 儿童摄影：三面布景、相机和柔光灯、相框墙 =================
function frameShot(R, u, y, v, w, h, c, axis) {const {B} = R; if (axis === 'u') {B(gold, u, y, v, .025, h, w); B(c, u + (u < 0 ? .016 : -.016), y + .04, v, .006, h - .08, w - .08); vdisk(R, u + (u < 0 ? .022 : -.022), y + h * .55, v, h * .16, '#f4d0b0', 'u', .006);}}
function softbox(R, u, v) {const {B} = R; B(INK, u, .02, v, .5, .03, .5); B(INK, u, .02, v, .035, 1.7, .035); B('#3a3d44', u, 1.55, v, .62, .62, .16, .03); B(LIGHT, u, 1.6, v - .085, .54, .52, .006, 0, 1.3);}
function* wdPhoto(O, T) {
  const {hw, D} = O, Z = blocker(O), blks = [];
  const res = room(O, T, O.name, R => {
    const {B, H} = R, blk = (u, v, wu, dv) => blks.push([u, v, wu, dv]); base(R, {floor: '#f2e2c8', wall: '#fff2ea', lane: 0});
    for (const [i, c] of ['#8ad0f0', '#ffb8c8', '#a8d8a0'].entries()) {const u = (i - 1) * (2 * hw - .3) / 3; B(c, u, 0, D - .07, (2 * hw - .3) / 3 - .06, H - .02, .06); B(c, u, .03, D - .75, (2 * hw - .3) / 3 - .3, .012, 1.3); B(SILVER, u, H - .1, D - .13, (2 * hw - .3) / 3 - .1, .06, .05);}
    headSign(R, O.name, O.cfg.en, '#c2507a');
    // 布景里的道具：小椅子、大熊、气球、小木马
    const sv = D - 1.3; B(WOODL, -.1, .34, sv, .46, .05, .42); B(WOODL, -.1, .39, sv + .19, .46, .5, .05); for (const a of [-.19, .19]) for (const b of [-.17, .17]) B(WOODL, -.1 + a, .02, sv + b, .045, .34, .045);
    bear(R, .75, .03, sv, 1.1); for (const [i, c] of [RED, AM, BLUE].entries()) {const u = -1.0 - i * .24; R.ball(c, u, 1.5 + i * .25, sv + .2, .18); B(SILVER, u, .4, sv + .2, .006, 1.1 + i * .25, .006);}
    B(RED, 2.6, .35, sv, .2, .3, .7, .08); R.ball(RED, 2.6, .85, sv - .34, .14); for (const e of [-.14, .14]) B(WOODD, 2.6 + e, .02, sv, .05, .06, .9); B(AM, 2.6, .12, sv - .2, .08, .25, .06); B(AM, 2.6, .12, sv + .2, .08, .25, .06);
    B(WHITE, -2.6, .03, sv, 1.0, .5, .5, .1); R.ball(PINK, -2.8, .66, sv, .14); R.ball(AM, -2.45, .66, sv, .12); blk(0, sv, 2 * hw - 1.2, 1.1);
    // 相机三脚架和两盏柔光灯
    const cv = D - 3.9; for (const [du, dv] of [[-.3, -.2], [.3, -.2], [0, .3]]) B(INK, du * .7, .02, cv + dv * .7, .035, 1.15, .035); B(INK, 0, 1.17, cv, .34, .22, .2, .04); R.ball('#3a4a60', 0, 1.28, cv + .12, .08); B(RED, .11, 1.39, cv, .06, .025, .06); blk(0, cv, .7, .7);
    for (const u of [-1.9, 1.9]) {softbox(R, u, D - 2.9); blk(u, D - 2.9, .6, .5);}
    // 两面相框墙
    for (const s of [-1, 1]) for (let j = 0; j < 2; j++) for (let i = 0, v = 1.5; v < D - 3.6; v += .95, i++) frameShot(R, s * (hw - .09), .95 + j * .75, v + (j % 2) * .2, .7, .56, ['#8ad0f0', '#ffd27a', '#ffb8c8', '#a8d8a0'][(i + j * 2) % 4], 'u');
    // 左前等候长凳和小服装架、右前前台
    B('#c2507a', -hw + .45, .03, 2.3, .55, .4, 1.8, .1); B(PINK, -hw + .24, .43, 2.3, .14, .42, 1.8, .06); blk(-hw + .45, 2.3, .6, 1.8);
    const fu = hw - 1.25; B('#c2507a', fu, .03, 2.6, 1.5, .98, .56, .08); B(shell, fu, 1.01, 2.6, 1.6, .05, .66); register(R, fu - .3, 2.6, 1.06); stand(R, O, fu + .25, 3.18, .3); blk(fu, 2.9, 1.6, 1.2);
    R.sign(0, H - .5, 2.2, 2.6, .34, '满月照 · 亲子照 · 证件照', '', '#c2507a', WHITE);
  }, .05 + (O.cfg.lift || 0));
  for (const q of blks) Z.blk(...q);
  Z.guest(0, 2.0); Z.guest(0, 4.6); Z.guest(-1.6, 5.2);
  return res;
}

// ================= 积木桌：矮桌、小凳、分色积木箱墙、大模型 =================
function brick(R, u, y, v, w, d, c) {R.B(c, u, y, v, w, .07, d); for (let x = u - w / 2 + .05; x < u + w / 2 - .03; x += .1) R.B(c, x, y + .07, v, .045, .025, .045);}
function playTable(R, u, v, w, d, col) {const {B} = R, C = [RED, AM, BLUE, GREEN, WHITE, OR]; B(col, u, .44, v, w, .07, d, .03); for (const a of [-1, 1]) for (const b of [-1, 1]) B(WOODL, u + a * (w / 2 - .08), .02, v + b * (d / 2 - .08), .07, .42, .07);
  for (let i = 0; i < 9; i++) {const x = u - w / 2 + .2 + (i * .43) % (w - .4), z = v - d / 2 + .16 + (i * .29) % (d - .32); for (let k = 0; k <= i % 3; k++) brick(R, x, .51 + k * .07, z, .2, .1, C[(i + k) % 6]);}
  for (const [du, dv] of [[-w / 2 - .22, 0], [w / 2 + .22, 0], [-w * .2, -d / 2 - .22], [w * .2, d / 2 + .22]]) {R.disk(C[Math.floor(Math.abs(du * 7 + dv * 5)) % 6], u + du, .02, v + dv, .15, .28, 10);}}
function* wdBlock(O, T) {
  const {hw, D} = O, Z = blocker(O), blks = [], C = [RED, AM, BLUE, GREEN, WHITE, OR];
  const res = room(O, T, O.name, R => {
    const {B, H, f} = R, blk = (u, v, wu, dv) => blks.push([u, v, wu, dv]); base(R, {floor: '#f6e8c8', wall: '#fff6e4', lane: 0});
    B('#ffd860', 0, 0, D - .07, 2 * hw - .12, H - .02, .06); headSign(R, O.name, O.cfg.en, OR);
    // 两面分色积木箱墙
    for (const s of [-1, 1]) {const u = s * (hw - .32); for (let j = 0; j < 3; j++) {const y = .3 + j * .55; B(WOODL, u, y - .04, D / 2 + .2, .46, .04, D - 3.4); for (let v = 1.95, i = j; v < D - 1.5; v += .55, i++) {B(C[i % 6], u, y, v, .38, .34, .46, .05); B(INK, u - s * .195, y + .2, v, .008, .08, .24); brick(R, u - s * .03, y + .34, v, .16, .1, C[(i + 2) % 6]);}}
      blk(u, D / 2 + .2, .5, D - 3.4); R.sign(s * (hw - .1), 2.4, D / 2, 2.2, .42, '按颜色取积木', '', OR, WHITE, -s * f * PI / 2);}
    // 后墙展台：灯塔、大桥、小房子
    B(WOOD, 0, .02, D - .5, 2 * hw - 1.6, .6, .6, .03); for (let k = 0; k < 7; k++) B(k % 2 ? RED : WHITE, -2.2, .62 + k * .15, D - .5, .42 - k * .03, .15, .42 - k * .03); B(AM, -2.2, 1.67, D - .5, .2, .14, .2, 0, 1.2);
    for (const e of [-.7, .7]) B(OR, e, .62, D - .5, .14, .9, .2); B(RED, 0, 1.0, D - .5, 2.3, .08, .24); for (let x = -1.05; x <= 1.1; x += .15) B(SILVER, x, 1.08, D - .5, .018, .34 - Math.min(.3, Math.abs(Math.abs(x) - .7) * .5), .018);
    B(BLUE, 2.2, .62, D - .5, .8, .5, .45); for (let k = 0; k < 4; k++) B(RED, 2.2, 1.12 + k * .08, D - .5, .9 - k * .22, .08, .52); B(AM, 2.2, .72, D - .735, .18, .26, .012); blk(0, D - .5, 2 * hw - 1.6, .7);
    // 三张矮桌
    for (const [u, v, c] of [[-1.3, 3.4, '#4a9ad0'], [1.3, 5.6, '#6ab86a'], [-1.3, 7.6, '#f0a040']]) {playTable(R, u, v, 1.3, .9, c); blk(u, v, 1.9, 1.4);}
    const fu = hw - 1.3; B(OR, fu, .03, 2.0, 1.2, .98, .5, .08); B(shell, fu, 1.01, 2.0, 1.3, .05, .6); register(R, fu - .2, 2.0, 1.06); stand(R, O, fu + .22, 2.52, .3); blk(fu, 2.25, 1.3, 1.1);
    R.sign(0, H - .5, 2.2, 2.4, .34, '积木畅玩 ¥39 一小时', '', RED, WHITE);
  }, .05 + (O.cfg.lift || 0));
  for (const q of blks) Z.blk(...q);
  Z.guest(0, 1.8); Z.guest(1.2, 3.6); Z.guest(-.2, 5.4); Z.guest(1.2, 7.8);
  return res;
}

// ================= 家居小电器：水壶、电饭煲、风扇、吹风机 =================
function kettle(R, u, y, v, c) {R.disk(INK, u, y, v, .1, .025, 10); R.pot(c, u, y + .025, v, [[0, .1], [.14, .095], [.21, .06], [.23, .02]], 10); R.B(INK, u, y + .1, v + .12, .025, .14, .03);}
function cooker(R, u, y, v, c) {R.pot(c, u, y, v, [[0, .13], [.16, .15], [.2, .11], [.22, .03]], 12); R.B(INK, u, y + .06, v - .15, .1, .06, .012); R.B(GREEN, u, y + .085, v - .158, .03, .015, .004, 0, 1.4);}
function fan(R, u, y, v, c) {R.disk(c, u, y, v, .11, .025, 10); R.B(SILVER, u, y + .02, v, .025, .22, .025); vdisk(R, u, y + .38, v, .16, c, 'v', .05); vdisk(R, u, y + .38, v - .032, .12, '#e8f0f4', 'v', .008); R.ball(c, u, y + .38, v - .045, .03);}
function dryer(R, u, y, v, c) {R.B(c, u, y + .14, v, .12, .11, .22, .05); R.B(INK, u, y + .15, v - .14, .08, .08, .06, .02); R.B(c, u, y + .02, v + .03, .05, .13, .06);}
function* wdAppl(O, T) {
  const {hw, D} = O, Z = blocker(O), blks = [], C = [WHITE, RED, SILVER, '#3a3d44', '#8ac8b0'], K = [kettle, cooker, fan, dryer];
  const res = room(O, T, O.name, R => {
    const {B, H, f} = R, blk = (u, v, wu, dv) => blks.push([u, v, wu, dv]); base(R, {floor: '#f4ecdc', lane: 0, ribbons: false});
    for (const u of [-hw * .45, hw * .45]) {B(RED, u, H - .12, D / 2, .14, .1, D - .8); B(LIGHT, u, H - .135, D / 2, .08, .014, D - 1.0, 0, 1.3);}
    B('#e8e4da', 0, 0, D - .07, 2 * hw - .12, H - .02, .06); headSign(R, O.name, O.cfg.en);
    for (const s of [-1, 1]) {const u = s * (hw - .34); for (let j = 0; j < 3; j++) {const y = .42 + j * .6; B(WOODL, u, y - .04, D / 2 + .2, .48, .04, D - 2.8); B(LIGHT, u - s * .22, y - .05, D / 2 + .2, .02, .012, D - 3.0, 0, 1.3);
          for (let v = 1.75, i = j + (s > 0 ? 2 : 0); v < D - 1.2; v += .46, i++) K[j === 2 ? (i % 2 ? 2 : 3) : (i + j) % 2](R, u, y, v, C[i % 5]);}
      blk(u, D / 2 + .2, .52, D - 2.8); R.sign(s * (hw - .1), 2.45, D / 2, 2.4, .42, s < 0 ? '厨 房 小 电' : '生 活 小 电', '', RED, LIGHT, -s * f * PI / 2);}
    for (let u = -2.4; u < 2.5; u += .8) fan(R, u, .5, D - .55, C[Math.abs(Math.round(u * 2)) % 5]); B(WOODL, 0, .02, D - .55, 5.6, .48, .6, .03); blk(0, D - .55, 5.6, .7);
    for (const v of [3.4, 6.4]) {B(WHITE, 0, .03, v, 2.0, .72, .95, .05); B(RED, 0, .03, v - .48, 1.8, .1, .012); B(shell, 0, .75, v, 2.06, .04, 1.0); cooker(R, -.6, .79, v, RED); kettle(R, 0, .79, v, SILVER); fan(R, .55, .79, v + .15, WHITE); dryer(R, .7, .79, v - .25, '#8ac8b0'); blk(0, v, 2.1, 1.05);}
    const fu = hw - 1.6; B(RED, fu, .03, D - 1.9, 1.4, .98, .5, .05); B(shell, fu, 1.01, D - 1.9, 1.5, .05, .6); register(R, fu - .25, D - 1.9, 1.06); stand(R, O, fu + .25, D - 1.38, .3); blk(fu, D - 1.65, 1.5, 1.1);
  }, .06 + (O.cfg.lift || 0));
  for (const q of blks) Z.blk(...q);
  Z.guest(-1.6, 2.2); Z.guest(1.6, 4.8); Z.guest(-1.6, 7.6);
  return res;
}

// ================= 宠物用品：宠粮墙、猫爬架、小猫小狗、鱼缸 =================
function cat(R, u, y, v, c) {R.B(c, u, y, v, .18, .15, .28, .07); R.ball(c, u, y + .2, v - .13, .1); for (const e of [-.055, .055]) {R.B(c, u + e, y + .27, v - .13, .04, .06, .03); R.ball(INK, u + e * .7, y + .22, v - .22, .014);} R.B(c, u, y + .1, v + .16, .045, .2, .045, .02);}
function dog(R, u, y, v, c) {R.B(c, u, y + .08, v, .22, .2, .36, .08); R.ball(c, u, y + .38, v - .18, .13); R.B(CREAM, u, y + .3, v - .31, .1, .08, .08, .03); R.ball(INK, u, y + .37, v - .36, .025); for (const e of [-.12, .12]) {R.B(WOODD, u + e, y + .28, v - .17, .05, .17, .09, .02); R.ball(INK, u + e * .45, y + .43, v - .29, .016);} for (const a of [-.07, .07]) for (const b of [-.12, .12]) R.B(c, u + a, y, v + b, .055, .1, .055);}
function* wdPet(O, T) {
  const {hw, D} = O, Z = blocker(O), blks = [], C = [OR, '#6ab86a', BLUE, RED, AM];
  const res = room(O, T, O.name, R => {
    const {B, H, f} = R, blk = (u, v, wu, dv) => blks.push([u, v, wu, dv]); base(R, {floor: '#eee0c4', wall: '#f4f6e4', foot: GREEN, lane: 0, ribbons: false});
    for (let v = 1.2; v < D - .8; v += 1.8) for (const u of [-hw * .45, hw * .45]) {R.disk(INK, u, H - .1, v, .09, .1, 8); R.disk('#fff7dc', u, H - .112, v, .07, .012, 8, 1.4);}
    B('#a8d8b0', 0, 0, D - .07, 2 * hw - .12, H - .02, .06); headSign(R, O.name, O.cfg.en, '#3f8a5a');
    // 左墙：宠粮袋和罐头
    {const u = -hw + .34; for (let j = 0; j < 3; j++) {const y = .14 + j * .62; B(WOODL, u, y - .03, D / 2 + .2, .48, .035, D - 3); for (let v = 1.8, i = j; v < D - 1.3; v += .42, i++) if (j < 2) {B(C[i % 5], u, y, v, .26, .46, .34, .06); B(WHITE, u + .135, y + .14, v, .006, .18, .2);} else {R.pot(SILVER, u, y, v, [[0, .09], [.13, .09], [.14, .075]], 8); R.disk(C[i % 5], u, y + .04, v, .093, .06, 8);}}
      blk(u, D / 2 + .2, .52, D - 3); R.sign(-hw + .1, 2.4, D / 2, 2.0, .42, '猫 粮 · 狗 粮', '', '#3f8a5a', WHITE, f * PI / 2);}
    // 右墙：猫爬架和两层小窝
    {const u = hw - .55; for (const [v, hs] of [[2.6, [.5, 1.05, 1.6]], [4.0, [.8, 1.35]]]) {B(INK, u, .02, v, .7, .06, .7); for (const [i, h] of hs.entries()) {B('#c8a070', u + (i % 2 ? .14 : -.14), .08, v, .09, h, .09); B('#e8d4b0', u + (i % 2 ? .08 : -.1), h + .06, v, .46, .08, .46, .04);} cat(R, u + (hs.length % 2 ? -.1 : .08), hs[hs.length - 1] + .14, v, hs.length % 2 ? '#f08a35' : '#e8e4da'); blk(u, v, .75, .75);}
      for (let i = 0; i < 4; i++) {const v = 5.4 + i * .95; B(WHITE, u, .02, v, .72, .62, .82, .04); B('#cfe6ee', u - .37, .1, v, .012, .46, .66, 0, .3); (i % 2 ? dog : cat)(R, u - .1, .06, v, ['#d8a060', '#8a8a92', '#f4efe6', '#3a3230'][i]); B(C[i % 5], u, .66, v, .5, .12, .6, .05);} blk(u, 6.8, .8, 4.0);
      R.sign(hw - .1, 2.4, 6.6, 2.0, .42, '寄 养 · 洗 护', '', '#3f8a5a', WHITE, -f * PI / 2);}
    // 中间：小狗展台、窝垫、玩具筐；后墙鱼缸
    B(WOODL, -.3, .02, 3.6, 1.5, .34, 1.0, .06); dog(R, -.6, .36, 3.6, '#e8c890'); cat(R, .15, .36, 3.55, '#8a8a92'); blk(-.3, 3.6, 1.55, 1.05);
    for (const [i, c] of [PINK, BLUE, AM].entries()) {const u = -1.1 + i * .9; R.disk(c, u, .02, 6.2, .34, .14, 14); R.disk(CREAM, u, .16, 6.2, .24, .04, 14);} blk(-.2, 6.2, 2.6, .75);
    B(WOOD, -.6, .02, D - .5, 3.0, .7, .6, .03); B('#7fd0e0', -.6, .72, D - .5, 2.9, .75, .5, 0, .5); B(INK, -.6, 1.47, D - .5, 3.0, .08, .6); for (let i = 0; i < 9; i++) {const x = -1.9 + i * .33, y = .88 + (i % 3) * .18; B([OR, RED, AM][i % 3], x, y, D - .77, .11, .06, .012); B([OR, RED, AM][i % 3], x + .075, y - .005, D - .77, .04, .07, .012);} for (let i = 0; i < 6; i++) B(GREEN, -1.8 + i * .5, .73, D - .755, .05, .2 + (i % 3) * .1, .012); blk(-.6, D - .5, 3.1, .7);
    const fu = hw - 1.5; B('#3f8a5a', fu, .03, D - 1.7, 1.4, .98, .5, .08); B(shell, fu, 1.01, D - 1.7, 1.5, .05, .6); register(R, fu - .25, D - 1.7, 1.06); stand(R, O, fu + .25, D - 1.18, .3); blk(fu, D - 1.45, 1.5, 1.1);
  }, .05 + (O.cfg.lift || 0));
  for (const q of blks) Z.blk(...q);
  Z.guest(.8, 2.2); Z.guest(-1.4, 5.0); Z.guest(.8, 7.6);
  return res;
}

export const STYLES = {...S1, wdelec: wdElec, wdkids: wdKids, wdhair: wdHair, wdphoto: wdPhoto, wdblock: wdBlock, wdappl: wdAppl, wdpet: wdPet};
const st = (t, en, c = RED) => ({t, c, c2: OR, en});
export const STYLED = {...D1,
  '国美电器': st('wdelec', 'HOME APPLIANCES'), '鹭岛电器': st('wdelec', 'HOME APPLIANCES'), '儿童城': st('wdkids', 'KIDS CITY', OR), '童趣城': st('wdkids', 'KIDS CITY', OR), '小剪刀理发': st('wdhair', 'KIDS HAIRCUT', OR),
  '小脚印影像馆': st('wdphoto', 'KIDS PHOTO'), '搭搭积木桌': st('wdblock', 'BRICK TABLES', OR), '清风小电器': st('wdappl', 'HOME APPLIANCES'), '毛球宠物屋': st('wdpet', 'PET SUPPLIES'),
};
