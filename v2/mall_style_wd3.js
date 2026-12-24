// ---------- 万达三层（餐饮 · 电玩 · KTV）专门店样式（生图建模 12-24）----------
// wdbanquet 国惠大酒楼、wdcrab 丙州煎蟹、wdhakka 鑫客家府第、wdarcade 大玩家、wdktv 大歌星；
// wddine 通用餐馆（cfg.v：hotpot 火锅 / minnan 闽南菜 / japan 日料 / bbq 烤肉 / noodle 面馆 / tea 茶点 / snack 小吃）、wdsweet 甜品饮品
// 数据里写 plus: 'mall_style_wd3'（本文件把一、二层的样式一起带上）。桌位 dineTables 和 mall_wanda_play.js 登记座位用同一套
import {room, blocker, stand} from './mall_style.js?v=1012';
import {gold, shell} from './finish_objects.js?v=1012';
import {STYLES as S2, STYLED as D2, bear} from './mall_style_wd2.js?v=1012';
import {base, table, stool, register, cup} from './mall_style_wd.js?v=1012';
import {L3_EATS} from './mall_wanda_eats.js?v=1012';

const RED = '#d8392f', DEEP = '#96241f', OR = '#f08a35', AM = '#ffc84f', CREAM = '#fff0d2', WHITE = '#fff8ec', WOOD = '#a8603a', WOODD = '#6a3a24', WOODL = '#d59a5c', INK = '#2a2b2f', LIGHT = '#fff3cf', SILVER = '#c9ced4', BLUE = '#2f7aa8', AQUA = '#7fd0e0', GREEN = '#4a8a4a', PINK = '#ff9fb0', PI = Math.PI;

// ================= 桌位 =================
// 返回 [{u, v, long}]：u 沿门头、v 往店里；long = 长桌（左右各两座），否则圆桌四座
// 通用餐馆按业态分摆法（kind 写成 'wddine:摆法'）：booth 卡座、round 圆桌、bar 靠墙吧台高凳、tea 茶席、queue 明档排队 + 两人小桌
export const layoutOf = v => ({hotpot: 'booth', bbq: 'booth', minnan: 'round', japan: 'bar', noodle: 'bar', tea: 'tea', snack: 'queue'})[v] || 'queue';
export function dineTables(hw, D, back = 3.6, kind = '') {
  const lay = kind.split(':')[1], out = [], cols = hw >= 6 ? [-hw + 1.7, -hw + 4.4, hw - 4.4, hw - 1.7] : [-hw + 1.6, hw - 1.6], rows = [];
  for (let j = 0; j < 4; j++) {const v = 1.9 + j * 2.3; if (v > D - back) break; rows.push(v);}
  if (lay === 'bar') {   // 一个高凳记一条：u 是台面中线，sit = [座面高, 台面高]
    for (const s of [-1, 1]) for (let v = 1.5; v <= D - 3.5; v += .85) out.push({u: s * (hw - .38), v, long: true, bar: s, chairs: [[-s * .57, 0]], sit: [.74, 1.05]});
    if (hw >= 6) for (const v of rows) for (const u of [-hw + 4.4, hw - 4.4]) out.push({u, v, long: false});
    return out;
  }
  for (const v of rows) for (const [i, u] of cols.entries()) {
    const edge = i === 0 || i === cols.length - 1;
    if (lay === 'queue') {if (edge) out.push({u, v, long: false, chairs: [[0, -.66], [0, .66]]});}
    else if (lay === 'tea') out.push({u, v, long: true, tea: true});
    else out.push({u, v, long: lay !== 'round' && kind !== 'wdbanquet' && edge});
  }
  return out;
}
export const chairsOf = t => t.chairs ? t.chairs : t.long ? [[-.62, -.3], [-.62, .3], [.62, -.3], [.62, .3]] : [[0, -.66], [0, .66], [-.66, 0], [.66, 0]];
const BACK = {wdbanquet: 3.8, wdcrab: 4.0, wdhakka: 3.8, wddine: 3.6, wdsweet: 3.9};
export const backOf = kind => BACK[kind] || 3.6;

// ---- 小件 ----
function plate(R, u, y, v, food, r = .1) {R.disk(WHITE, u, y, v, r, .012, 10); R.disk(food, u, y + .012, v, r * .66, .03, 8);}
function teapot(R, u, y, v, col = DEEP) {R.pot(col, u, y, v, [[0, .045], [.05, .075], [.1, .055], [.12, .02], [.14, .022]], 8); R.B(col, u + .09, y + .05, v, .07, .02, .02);}
function fish(R, u, y, v, col = '#d8702a', s = 1) {R.B(col, u, y, v, .2 * s, .05 * s, .09 * s, .025 * s); R.B(col, u + .13 * s, y, v, .06 * s, .045 * s, .13 * s, .01); R.ball(INK, u - .07 * s, y + .05 * s, v - .02 * s, .012 * s);}
export function crabModel(R, u, y, v, s = 1, col = '#d9602a') {R.B(col, u, y, v, .2 * s, .07 * s, .14 * s, .04 * s); for (const e of [-1, 1]) {R.B(col, u + e * .12 * s, y + .02, v - .08 * s, .07 * s, .05 * s, .09 * s, .02 * s); for (const k of [-.02, .03, .08]) R.B(col, u + e * .14 * s, y, v + k * s, .09 * s, .018 * s, .02 * s);} for (const e of [-.04, .04]) R.ball(INK, u + e * s, y + .09 * s, v - .06 * s, .012 * s);}
function lantern(R, u, v, col = RED, y = 2.55, r = .24) {R.B(INK, u, y + r, v, .01, R.H - y - r, .01); R.ball(col, u, y, v, r, .7); for (const e of [-r, r]) R.disk(gold, u, y + e - .03, v, r * .5, .05, 8); R.B(AM, u, y - r - .2, v, .03, .18, .03);}
// 后墙菜牌和店名
function backWall(R, title, en, col, items = []) {const {B, H, D, hw, f} = R; B(col, 0, 0, D - .07, 2 * hw - .12, H - .02, .06); B(DEEP, 0, H - 1.02, D - .13, 5.2, .9, .05); R.sign(0, H - .98, D - .18, 4.8, .8, title, en, DEEP, LIGHT);
  items.forEach((t, i) => R.sign((i - (items.length - 1) / 2) * 1.7, 1.55, D - .14, 1.5, .62, t[0], t[1], RED, LIGHT));}
// 桌椅
function setTables(R, list, deco, {cloth, seat = RED} = {}) {const {B} = R;
  list.forEach((t, i) => {const {u, v} = t;
    if (t.bar) {const s = t.bar, x = u - s * .57;   // 靠墙吧台 + 高脚凳
      B(WOODL, u, 1.0, v, .56, .05, .86); B(WOODD, u + s * .16, .03, v, .16, .97, .86); B(gold, u - s * .27, .96, v, .025, .04, .86);
      R.disk(seat, x, .68, v, .17, .07, 12); B(INK, x, .02, v, .045, .66, .045); R.disk(INK, x, .02, v, .17, .025, 12); R.disk(SILVER, x, .28, v, .12, .015, 12);}
    else if (t.tea) {B(WOODD, u, .70, v, .72, .06, 1.2, .012); B('#c8b070', u, .761, v, .3, .004, 1.1); for (const [e, f] of [[-.28, -.5], [.28, -.5], [-.28, .5], [.28, .5]]) B(WOODD, u + e, .02, v + f, .07, .68, .07);
      for (const [dx, dz] of chairsOf(t)) {B(seat, u + dx, .41, v + dz, .42, .06, .42, .02); B(WOODD, u + dx, .02, v + dz, .34, .39, .34); B(WOODD, u + dx * 1.34, .45, v + dz, .06, .55, .42, .02);}}
    else if (t.long) {B(WOODL, u, .72, v, .72, .04, 1.15, .012); B(INK, u, .02, v, .09, .7, .09); R.disk(INK, u, .02, v, .26, .025, 10);
      for (const e of [-1, 1]) {B(seat, u + e * .66, .36, v, .38, .09, 1.15, .03); B(WOODD, u + e * .66, .02, v, .3, .34, 1.05); B(seat, u + e * .87, .42, v, .09, .66, 1.15, .03); B(gold, u + e * .87, 1.08, v, .11, .03, 1.17);}}
    else {if (cloth) {R.disk(cloth, u, .5, v, .44, .24, 16); R.disk(CREAM, u, .74, v, .46, .022, 16); B(INK, u, .02, v, .09, .5, .09);} else table(R, u, v, .36);
      for (const [dx, dz] of chairsOf(t)) {stool(R, u + dx, v + dz, seat);}}
    deco?.(u, v, i, t);});}
function blockTables(blk, list) {for (const t of list) t.bar ? blk(t.u - t.bar * .3, t.v, 1.0, .86) : t.long ? blk(t.u, t.v, 2.0, 1.2) : blk(t.u, t.v, 1.6, 1.6);}
// 收银台
function cashier(R, O, blk, u, v, col = RED) {const {B} = R; B(col, u, .03, v, 1.5, .98, .56, .06); B(shell, u, 1.01, v, 1.6, .05, .66); register(R, u - .3, v, 1.06); stand(R, O, u + .25, v + .58, .3); blk(u, v + .28, 1.6, 1.2);}
const openShop = (O, T, draw, lift = .05) => {const Z = blocker(O), blks = []; const res = room(O, T, O.name, R => draw(R, (u, v, wu, dv) => blks.push([u, v, wu, dv])), lift + (O.cfg.lift || 0)); for (const q of blks) Z.blk(...q); return {res, Z};};

// ================= 通用餐馆：桌椅 + 后面的明档灶台 + 菜品模型 =================
const V = {
  hotpot: {floor: '#e8c9a0', wall: '#fbe4c4', back: '#8a2a20', seat: RED, menu: [['鸳鸯锅', '¥88'], ['鲜牛肉', '¥42'], ['手打虾滑', '¥36']], food: ['#c8402a', '#f08a7a', '#f4e8d0', '#6a9a48']},
  minnan: {floor: '#e2c496', wall: '#fbe9cc', back: '#7a3a24', seat: WOOD, menu: [['海蛎煎', '¥32'], ['姜母鸭', '¥68'], ['面线糊', '¥16']], food: ['#e8b84a', '#8a4a2a', '#f4e8c0', '#5a8a3a']},
  japan: {floor: '#d9c3a0', wall: '#f4ecdc', back: '#2a3a5a', seat: '#2f4a6a', menu: [['寿司拼盘', '¥78'], ['鳗鱼饭', '¥58'], ['豚骨拉面', '¥36']], food: ['#f08a5a', '#f4f4f0', '#c8402a', '#3a6a3a']},
  bbq: {floor: '#d2b088', wall: '#f0dcc0', back: '#3a302a', seat: '#b8501f', menu: [['雪花牛肉', '¥68'], ['五花肉', '¥38'], ['烤串拼盘', '¥46']], food: ['#a84a2a', '#e8a07a', '#8a3a1a', '#7a9a3a']},
  noodle: {floor: '#e8cfa4', wall: '#fbeed4', back: '#b8501f', seat: OR, menu: [['沙茶面', '¥22'], ['牛肉面', '¥32'], ['花生汤', '¥10']], food: ['#e8862a', '#f4dca0', '#b86a2a', '#5a8a3a']},
  tea: {floor: '#e0c9a4', wall: '#eef0dc', back: '#2f5a44', seat: '#3f7a5a', menu: [['铁观音', '¥38'], ['虾饺皇', '¥28'], ['马蹄糕', '¥16']], food: ['#f4f0e0', '#f0c8a0', '#d8b05a', '#8ab060']},
  snack: {floor: '#ead4ac', wall: '#fff0d2', back: '#a8271f', seat: AM, menu: [['土笋冻', '¥15'], ['烧肉粽', '¥14'], ['薄饼', '¥18']], food: ['#cfe0d0', '#b8783a', '#f4e4b8', '#e8552a']},
};
function* wdDine(O, T) {
  const {hw, D} = O, k = O.cfg.v || 'snack', c = V[k] || V.snack, lay = layoutOf(k), list = dineTables(hw, D, backOf('wddine'), 'wddine:' + lay);
  const {res, Z} = openShop(O, T, (R, blk) => {
    const {B, H} = R, cv = D - 2.15; base(R, {floor: c.floor, wall: c.wall, lane: 0, ribbons: false});
    for (let u = -hw + 1.2; u < hw - .8; u += 2.4) {B(c.back, u, H - .1, D / 2, .14, .08, D - .8); B(LIGHT, u, H - .115, D / 2, .06, .012, D - 1.2, 0, 1.3);}
    backWall(R, O.name, O.cfg.en, c.back, c.menu);
    // 桌子和桌上的东西
    setTables(R, list, (u, v, i, t) => {const y = t.bar ? 1.05 : .765;
      if (k === 'hotpot') {R.disk(INK, u, .765, v, .15, .03, 12); R.pot(RED, u, .79, v, [[0, .12], [.07, .14]], 12); R.disk('#e8802a', u, .852, v, .125, .006, 12); B(SILVER, u, .852, v, .25, .012, .012);}
      else if (k === 'bbq') {R.disk('#3a3a3e', u, .765, v, .17, .04, 12); for (let q = -2; q <= 2; q++) B(SILVER, u + q * .055, .81, v, .012, .008, .28); for (const [e, f] of [[-.06, -.04], [.05, .05], [.02, -.08]]) B(c.food[0], u + e, .82, v + f, .09, .018, .05, .008);}
      else if (k === 'tea') {teapot(R, u - .08, .765, v); for (let q = 0; q < 2; q++) {R.pot('#c8a05a', u + .12, .765 + q * .05, v, [[0, .085], [.045, .09]], 10);} cup(R, u, .765, v + .14);}
      else {plate(R, u - .09, y, v, c.food[i % 4], .085); R.pot(WHITE, u + .1, y, v + .06, [[0, .04], [.05, .07]], 10); R.disk(c.food[(i + 1) % 4], u + .1, y + .043, v + .06, .058, .008, 8); B(DEEP, u + .04, y, v - .13, .035, .11, .035);}
    }, {seat: c.seat});
    blockTables(blk, list);
    // 明档：长灶台、锅和蒸笼、抽油烟机、玻璃后面的菜品模型
    const w = Math.min(2 * hw - 3.2, 8); B(c.back, -.6, .03, cv, w, .9, .6, .03); B(shell, -.6, .93, cv, w + .1, .05, .72); for (let u = -w / 2 - .4; u < w / 2 - .8; u += .34) B(WOODL, u, .14, cv - .31, .2, .68, .012);
    const n = Math.max(3, Math.floor(w / 1.1));
    for (let i = 0; i < n; i++) {const u = -.6 - w / 2 + (i + .5) * w / n;
      if (i % 3 === 0) {B(SILVER, u, .98, cv + .1, .6, .08, .4); R.pot(INK, u, 1.06, cv + .1, [[0, .1], [.09, .19], [.1, .2]], 12); R.disk(c.food[0], u, 1.14, cv + .1, .17, .008, 12); R.ball('#ff8a2a', u, 1.02, cv - .12, .03, 1.2);}
      else if (i % 3 === 1) {for (let q = 0; q < 3; q++) R.pot('#c8a05a', u, .98 + q * .11, cv + .06, [[0, .19], [.1, .2]], 12); R.pot('#a8823a', u, 1.31, cv + .06, [[0, .2], [.07, .06]], 12);}
      else {B(SILVER, u, .98, cv + .08, .7, .3, .42, .04); for (let q = 0; q < 3; q++) plate(R, u - .22 + q * .22, 1.29, cv + .06, c.food[(q + i) % 4], .09);}
      B(GLASSC, u, 1.0, cv - .34, w / n - .1, .42, .012, 0, .3); plate(R, u, .985, cv - .2, c.food[(i + 2) % 4], .11);}
    B(SILVER, -.6, 2.18, cv + .2, w, .22, .55, .04); B(LIGHT, -.6, 2.17, cv + .2, w - .2, .012, .3, 0, 1.3); B(SILVER, -.6, 2.4, cv + .35, .5, H - 2.5, .25);
    for (const u of [-w / 4 - .6, w / 4 - .6]) stand(R, O, u, cv + .66, .3);
    blk(-.6, cv + .25, w + .1, 1.3);
    cashier(R, O, blk, hw - 1.25, D - 2.6, c.back);
    for (const u of [-hw * .5, hw * .5]) lantern(R, u, 1.2, c.seat === RED ? RED : OR);
    // 两侧墙：菜单牌和菜品画框交替
    for (const s of [-1, 1]) for (let v = 1.7, i = 0; v < D - 3.0; v += 2.0, i++) {
      if ((i + (s > 0 ? 1 : 0)) % 2) R.sign(s * (hw - .1), 1.5, v, 1.4, .9, c.menu[i % 3][0], c.menu[i % 3][1], c.back, LIGHT, -s * R.f * PI / 2);
      else {const x = s * (hw - .125); B(gold, s * (hw - .085), 1.42, v, .03, 1.06, 1.3); B(WHITE, s * (hw - .108), 1.48, v, .012, .94, 1.18); B(SILVER, x, 1.62, v, .012, .06, .86);
        B(c.food[i % 4], x, 1.68, v, .014, .34, .66, .006); R.ball(c.food[(i + 1) % 4], x, 2.04, v - .14, .13); R.ball(c.food[(i + 2) % 4], x, 2.0, v + .17, .1); B(GREEN, x, 2.14, v + .02, .014, .05, .16);}
    }
    // 明档排队的栏杆
    if (lay === 'queue') {const qv = cv - 1.2; for (let q = 0; q < 4; q++) {const u = -2.4 + q * 1.2; B(gold, u, .02, qv, .05, .95, .05); R.disk(INK, u, .02, qv, .14, .025, 10); if (q < 3) B(RED, u + .6, .86, qv, 1.2, .035, .035); R.disk(AM, u + .3, .034, qv + .42, .11, .006, 12);}
      R.sign(1.75, .98, qv, .8, .3, '排队取餐', '', DEEP, LIGHT);}
  });
  Z.guest(0, 2.0); Z.guest(0, 4.4); Z.guest(0, D - 3.3);
  return res;
}
const GLASSC = '#cfe6ee';

// ================= 甜品饮品：柜台 + 玻璃展示柜 + 小桌 =================
function* wdSweet(O, T) {
  const {hw, D} = O, list = dineTables(hw, D, backOf('wdsweet'), 'wdsweet'), FR = ['#ff6a5a', '#ffb02a', '#8a5ab0', '#6ab86a', '#f6e27a', '#ff9fb0'];
  const {res, Z} = openShop(O, T, (R, blk) => {
    const {B} = R, cv = D - 2.2, w = Math.min(2 * hw - 3, 6.5); base(R, {floor: '#f6e2c0', wall: '#fff6e4', lane: 0, ribbons: false});
    for (let v = 1.4, i = 0; v < D - 1; v += 2.0, i++) for (const u of [-hw * .5, hw * .5]) {R.disk(FR[i % 6], u, R.H - .14, v, .26, .1, 12); R.disk(LIGHT, u, R.H - .155, v, .18, .012, 12, 1.4);}
    backWall(R, O.name, O.cfg.en, '#f6c8a0', [['招牌', '¥18'], ['新品', '¥22'], ['第二份半价', '']]);
    setTables(R, list, (u, v, i) => {cup(R, u - .08, .765, v, FR[i % 6]); plate(R, u + .1, .765, v + .05, FR[(i + 2) % 6], .07);}, {seat: OR});
    blockTables(blk, list);
    B(PINK, -.5, .03, cv, w, .92, .58, .08); B(shell, -.5, .95, cv, w + .1, .05, .68);
    for (let i = 0, u = -.5 - w / 2 + .4; u < -.5 + w / 2 - .3; u += .42, i++) {plate(R, u, 1.0, cv - .1, FR[i % 6], .13); R.ball(FR[(i + 3) % 6], u, 1.09, cv - .1, .045); if (i % 2) {R.pot(WHITE, u, 1.0, cv + .18, [[0, .05], [.2, .065]], 10); R.disk(FR[(i + 1) % 6], u, 1.19, cv + .18, .055, .012, 8); B(RED, u + .02, 1.2, cv + .18, .012, .12, .012);}}
    B(GLASSC, -.5, 1.0, cv - .33, w, .32, .012, 0, .3); B(gold, -.5, 1.32, cv - .33, w, .018, .02);
    stand(R, O, -.5, cv + .64, .3); blk(-.5, cv + .25, w + .1, 1.25);
    cashier(R, O, blk, hw - 1.1, D - 3.0, OR);
  });
  Z.guest(0, 2.0); Z.guest(0, D - 3.4);
  return res;
}

// ================= 国惠大酒楼：金屏风、大圆桌红桌裙、海鲜明档 =================
function* wdBanquet(O, T) {
  const {hw, D} = O, list = dineTables(hw, D, backOf('wdbanquet'), 'wdbanquet');
  const {res, Z} = openShop(O, T, (R, blk) => {
    const {B, H, f} = R; base(R, {floor: '#c8402a', wall: '#fbe4c4', foot: DEEP, lane: 0, ribbons: false});
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) R.disk('#e2a84c', -hw + 1.1 + i * (2 * hw - 2.2) / 8, .033, 1.0 + j * (D - 2) / 5, .12, .004, 8);
    // 金屏风后墙：九扇 + 大招牌 + 一对红柱
    B(DEEP, 0, 0, D - .07, 2 * hw - .12, H - .02, .06); for (let i = -4; i <= 4; i++) {const u = i * 1.05; B(gold, u, .5, D - .13, .98, 2.1, .05); B('#e8c060', u, .6, D - .17, .82, 1.9, .012);
      for (let k = 0; k < 4; k++) R.ball(i % 2 ? RED : DEEP, u + Math.sin(k * 2.2 + i) * .24, .95 + k * .42, D - .19, .09);}
    R.sign(0, H - .92, D - .2, 4.6, .76, O.name, O.cfg.en, RED, LIGHT); for (const e of [-1, 1]) {R.pot(RED, e * 5.1, .02, D - .45, [[0, .26], [.12, .22], [H - .3, .2], [H - .1, .27]], 12); B(gold, e * 5.1, 1.5, D - .68, .24, .9, .02);}
    // 圆桌 + 转盘 + 菜
    setTables(R, list, (u, v, i) => {R.disk(gold, u, .765, v, .25, .025, 16); fish(R, u, .81, v, '#c86a2a', .9); plate(R, u - .17, .79, v + .1, '#6a9a48', .065); plate(R, u + .16, .79, v - .12, '#e8b84a', .065); teapot(R, u + .1, .79, v + .17, WHITE);
      for (const [dx, dz] of chairsOf(list[i])) B(RED, u + dx * 1.3, .5, v + dz * 1.3, dx ? .08 : .38, .56, dz ? .08 : .38, .03);}, {cloth: RED, seat: DEEP});
    blockTables(blk, list);
    // 右后海鲜缸、左后明档
    const tu = hw - 2.1, tv = D - 1.5; B(DEEP, tu, .03, tv, 3.0, .75, .8, .03); B(AQUA, tu, .78, tv, 2.9, .85, .7, 0, .35); B(gold, tu, 1.63, tv, 3.04, .05, .84);
    for (let q = 0; q < 6; q++) fish(R, tu - 1.1 + q * .44, 1.0 + (q % 3) * .2, tv - .37, ['#e8602a', '#8a9aaa', '#d8a02a'][q % 3], 1.1); for (let q = 0; q < 4; q++) crabModel(R, tu - .9 + q * .6, .82, tv - .34, .9);
    blk(tu, tv, 3.1, 1.0); R.sign(tu, 1.86, tv - .42, 1.8, .36, '生猛海鲜', 'SEAFOOD', BLUE, WHITE);
    const su = -hw + 2.3; B(DEEP, su, .03, tv, 3.4, .9, .65, .03); B(shell, su, .93, tv, 3.5, .05, .75);
    for (let q = 0; q < 4; q++) {const u = su - 1.2 + q * .8; plate(R, u, .98, tv - .1, ['#c8502a', '#a8602a', '#e8d090', '#6a9a48'][q], .17); if (q === 0) {crabModel(R, u, 1.02, tv - .1, 1.2, RED);} if (q === 1) fish(R, u, 1.02, tv - .1, '#b86a2a', 1.2);}
    B(GLASSC, su, .98, tv - .39, 3.4, .36, .012, 0, .3); stand(R, O, su, tv + .66, .3); blk(su, tv + .25, 3.5, 1.3);
    // 门口迎宾台和灯笼
    for (const s of [-1, 1]) {const u = s * (hw - .6); R.pot(WHITE, u, .02, .75, [[0, .2], [.15, .32], [.6, .34], [.85, .18], [.95, .22]], 14); R.ring(BLUE, u, .5, .75, .345, .02); for (let k = 0; k < 5; k++) R.ball(GREEN, u + Math.cos(k * 1.3) * .14, 1.12 + (k % 3) * .16, .75 + Math.sin(k * 1.3) * .14, .17); blk(u, .75, .75, .75);}
    for (let i = 0; i < 4; i++) for (const v of [2.2, 5.4]) lantern(R, -hw + 2.6 + i * (2 * hw - 5.2) / 3, v, RED, 2.75, .3);
    for (const s of [-1, 1]) R.sign(s * (hw - .1), 2.3, D / 2, 2.6, .5, '婚宴 · 家宴 · 团圆饭', '', DEEP, LIGHT, -s * f * PI / 2);
  });
  Z.guest(0, 2.0); Z.guest(0, 4.2); Z.guest(0, D - 3.2); Z.guest(-4.2, D - 2.8);
  return res;
}

// ================= 丙州煎蟹：大铁板煎蟹明档、活蟹水箱、蓝白海味 =================
function* wdCrab(O, T) {
  const {hw, D} = O, list = dineTables(hw, D, backOf('wdcrab'), 'wdcrab');
  const {res, Z} = openShop(O, T, (R, blk) => {
    const {B, H} = R, cv = D - 2.35; base(R, {floor: '#e6cfa4', wall: '#eaf4f2', foot: BLUE, band: OR, lane: 0, ribbons: false});
    for (let v = 1.2; v < D - 1; v += 1.5) {B(WOODD, 0, H - .14, v, 2 * hw - .4, .12, .16);}
    backWall(R, O.name, O.cfg.en, BLUE, [['招牌煎蟹', '¥88'], ['姜葱蟹', '¥98'], ['蟹粥', '¥48']]);
    for (let i = 0; i < 14; i++) B(AQUA, -hw + .5 + i * (2 * hw - 1) / 13, .75 + (i % 2) * .07, D - .13, .5, .05, .02);
    setTables(R, list, (u, v, i) => {plate(R, u, .765, v, '#8a3a1a', .15); crabModel(R, u, .8, v, .85); if (i % 2) teapot(R, u + .2, .765, v + .14); else cup(R, u + .2, .765, v + .12);}, {seat: BLUE});
    blockTables(blk, list);
    // 大铁板：两口平底煎盘，里面摆蟹和姜片
    const w = Math.min(2 * hw - 3.6, 5); B('#7a3a24', -.8, .03, cv, w, .9, .72, .03); B(shell, -.8, .93, cv, w + .1, .05, .82);
    for (const e of [-w / 4, w / 4]) {const u = -.8 + e; R.disk(INK, u, .98, cv, .42, .08, 18); R.disk('#5a4a3a', u, 1.062, cv, .37, .008, 18);
      for (let q = 0; q < 4; q++) {const a = q * 1.57 + .5; crabModel(R, u + Math.cos(a) * .18, 1.07, cv + Math.sin(a) * .18, .8);} for (let q = 0; q < 7; q++) B(AM, u + Math.cos(q * 2.4) * .26, 1.07, cv + Math.sin(q * 2.4) * .26, .05, .015, .025);}
    B(GLASSC, -.8, 1.0, cv - .42, w, .34, .012, 0, .3); B(SILVER, -.8, 2.2, cv + .15, w, .24, .6, .04); B(LIGHT, -.8, 2.19, cv + .15, w - .2, .012, .34, 0, 1.3); B(SILVER, -.8, 2.44, cv + .3, .5, H - 2.54, .25);
    stand(R, O, -.8, cv + .72, .3); blk(-.8, cv + .25, w + .1, 1.35);
    // 右后活蟹水箱（两层）
    const tu = hw - 1.15; for (const [j, y] of [.55, 1.25].entries()) {B(BLUE, tu, y - .08, D - 1.6, 1.7, .08, .9, .02); B(AQUA, tu, y, D - 1.6, 1.6, .52, .82, 0, .35); for (let q = 0; q < 3; q++) crabModel(R, tu - .5 + q * .5, y + .05 + ((q + j) % 2) * .18, D - 2.03, 1.0, j ? '#5a7a5a' : '#6a8a6a');}
    B(BLUE, tu, .02, D - 1.6, 1.7, .46, .9, .02); blk(tu, D - 1.6, 1.8, 1.0); R.sign(tu, 1.9, D - 2.05, 1.4, .34, '活蟹现挑', 'FRESH CRAB', RED, LIGHT);
    cashier(R, O, blk, -hw + 1.2, D - 2.9, BLUE);
    for (const s of [-1, 1]) {for (let v = 2.0; v < D - 2.5; v += 2.3) {R.ring(WOODD, s * (hw - .12), 1.8, v, .02, .02); B(WOODL, s * (hw - .1), 1.4, v, .03, .8, 1.0); crabModel(R, s * (hw - .2), 1.78, v, 1.4, RED);} lantern(R, s * hw * .5, 1.3, OR);}
  });
  Z.guest(0, 2.0); Z.guest(0, 4.4); Z.guest(1.4, D - 3.4);
  return res;
}

// ================= 鑫客家府第：土楼圆拱门、夯土墙色、酒坛、盐焗鸡 =================
function* wdHakka(O, T) {
  const {hw, D} = O, list = dineTables(hw, D, backOf('wdhakka'), 'wdhakka');
  const {res, Z} = openShop(O, T, (R, blk) => {
    const {B, H} = R, cv = D - 2.2; base(R, {floor: '#c8a070', wall: '#e8cfa0', foot: WOODD, band: DEEP, lane: 0, ribbons: false});
    for (let v = 1.0; v < D - .8; v += 1.3) B(WOODD, 0, H - .16, v, 2 * hw - .4, .14, .14); for (const u of [-hw * .4, hw * .4]) B(WOODD, u, H - .28, D / 2, .16, .12, D - .8);
    // 后墙：土楼外墙（圆拱门、一圈小窗、瓦檐）
    B('#c89858', 0, 0, D - .07, 2 * hw - .12, H - .02, .06); B(INK, 0, H - .72, D - .2, 2 * hw - .6, .12, .3); for (let u = -hw + .5; u < hw - .3; u += .3) B('#4a3a32', u, H - .62, D - .22, .2, .09, .36);
    for (let u = -hw + 1.0; u < hw - .8; u += 1.15) {B(WOODD, u, H - 1.35, D - .13, .42, .44, .04); B(AM, u, H - 1.29, D - .16, .28, .32, .012, 0, .6); B(WOODD, u, H - 1.29, D - .17, .025, .32, .012);}
    for (let i = 0; i <= 16; i++) {const a = i / 16 * PI; B('#8a5a3a', Math.cos(a) * 1.55, .75 + Math.sin(a) * 1.15, D - .16, .34, .3, .06, .05);} for (const e of [-1.55, 1.55]) B('#8a5a3a', e, 0, D - .16, .34, .85, .06); B('#3a2418', 0, 0, D - .11, 2.8, 1.75, .02);
    R.sign(0, H - .64, D - .42, 4.4, .6, O.name, O.cfg.en, DEEP, LIGHT);
    setTables(R, list, (u, v, i) => {R.pot('#8a5a3a', u - .1, .765, v, [[0, .07], [.05, .12]], 12); R.disk('#e8c060', u - .1, .808, v, .1, .012, 12); plate(R, u + .13, .765, v + .06, '#7a3a1a', .09); R.pot('#6a4a32', u + .08, .765, v - .14, [[0, .03], [.09, .045], [.11, .025]], 8);}, {seat: WOOD});
    blockTables(blk, list);
    // 盐焗鸡明档
    const w = Math.min(2 * hw - 4.4, 3.8); B(WOOD, 0, .03, cv, w, .9, .62, .03); B(shell, 0, .93, cv, w + .1, .05, .72);
    for (let q = 0; q < 3; q++) {const u = -w / 3 + q * w / 3; R.pot('#7a5a3a', u, .98, cv, [[0, .2], [.1, .28], [.16, .29]], 14); R.disk('#f4f0e0', u, 1.12, cv, .25, .025, 14);
      R.ball('#e8a83a', u, 1.22, cv, .13); R.ball('#e8a83a', u + .13, 1.2, cv - .03, .075); for (const e of [-.07, .07]) R.B('#d8902a', u + e - .08, 1.16, cv - .14, .04, .04, .13);}
    B(GLASSC, 0, .98, cv - .37, w, .4, .012, 0, .3); stand(R, O, 0, cv + .66, .3); blk(0, cv + .25, w + .1, 1.25); R.sign(0, .4, cv - .33, 1.6, .34, '盐焗鸡 · 客家酿豆腐', '', DEEP, LIGHT);
    // 两后角酒坛垛
    for (const s of [-1, 1]) {const u = s * (hw - .95); for (const [du, y, dv] of [[-.3, .02, 0], [.3, .02, 0], [0, .62, 0]]) {R.pot('#6a3a22', u + du, y, D - .75, [[0, .17], [.14, .28], [.4, .26], [.52, .13], [.6, .15]], 12); R.disk(RED, u + du, y + .6, D - .75, .14, .06, 10); B(RED, u + du, y + .2, D - 1.035, .22, .22, .012);} blk(u, D - .75, 1.3, .7);}
    cashier(R, O, blk, hw - 1.3, D - 2.8, WOODD);
    for (let i = 0; i < 3; i++) for (const v of [1.3, D - 3.2]) lantern(R, -hw * .6 + i * hw * .6, v, RED, 2.6, .24);
  });
  Z.guest(0, 2.0); Z.guest(0, 4.2); Z.guest(0, D - 3.2);
  return res;
}

// ================= 大玩家：抓娃娃机、投篮机、节奏鼓、兑奖柜台 =================
function clawBox(R, u, v, yaw, col, i) {const {B} = R, C = ['#ffffff', '#f4c27a', '#6fbf73', '#f3b0c3', '#e0a050', '#8ac0f0'];
  B(col, u, .03, v, .9, .82, .84, .05); B(INK, u - .2 * yaw, .4, v - .43, .2, .18, .012); B(AM, u + .2, .7, v - .43, .09, .05, .02, .01, 1.2);
  for (const a of [-.43, .43]) for (const b of [-.4, .4]) B(col, u + a, .85, v + b, .045, 1.0, .045); B(col, u, 1.85, v, .94, .24, .88, .05); B(LIGHT, u, 1.84, v, .7, .012, .6, 0, 1.4);
  for (let k = 0; k < 6; k++) R.ball(C[(k + i) % 6], u - .26 + (k % 3) * .26, .98 + (k % 2) * .06, v - .14 + Math.floor(k / 3) * .3, .13);
  B(SILVER, u + .08, 1.5, v, .012, .34, .012); for (const e of [-.07, .07]) B(gold, u + .08 + e, 1.38, v, .025, .12, .025); B(gold, u + .08, 1.48, v, .1, .05, .1);
  R.sign(u, 1.87, v - .45, .84, .2, '抓娃娃', '¥10 一次', RED, LIGHT);}
function hoopBox(R, u, v) {const {B} = R;
  for (const e of [-.55, .55]) {B(DEEP, u + e, .03, v, .08, 1.0, 1.7, .02); B(DEEP, u + e, 1.0, v + .7, .08, 1.3, .08);} B(OR, u, .62, v - .3, 1.02, .07, .9); B(OR, u, .82, v + .35, 1.02, .07, .5);
  B(WHITE, u, 1.55, v + .72, 1.1, .72, .05); B(RED, u, 1.66, v + .69, .42, .3, .012); R.ring(OR, u, 1.66, v + .48, .17, .018); for (let k = 0; k < 5; k++) B(WHITE, u - .14 + k * .07, 1.48, v + .48, .008, .17, .008);
  B(INK, u, 2.3, v + .72, 1.2, .26, .1, .02); R.sign(u, 2.32, v + .65, 1.0, .22, '投篮机', '¥5 一局', INK, AM);
  for (const [du, dv] of [[-.25, -.55], [.1, -.4], [.3, -.6]]) R.ball('#e8702a', u + du, .82, v + dv, .12);}
function cabinet(R, u, v, col, scr) {const {B} = R; B(col, u, .03, v, .72, .86, .6, .05); B(INK, u, .89, v - .12, .7, .08, .42, .03); R.ball(RED, u - .18, 1.02, v - .2, .035); for (let k = 0; k < 3; k++) B([AM, AQUA, PINK][k], u + .02 + k * .09, .97, v - .2, .05, .025, .05);
  B(col, u, .97, v + .14, .72, .86, .34, .05); B(scr, u, 1.08, v - .035, .58, .54, .012, 0, .9); B(col, u, 1.83, v + .05, .76, .24, .5, .04); B(scr, u, 1.87, v - .2, .6, .14, .012, 0, 1.3);}
function* wdArcade(O, T) {
  const {hw, D} = O;
  const {res, Z} = openShop(O, T, (R, blk) => {
    const {B, H, f} = R, NEON = ['#ff4f8a', '#3ad0e0', '#ffd23a', '#8ae05a', '#b06aff']; base(R, {floor: '#3a2a52', wall: '#2e2244', foot: RED, band: '#ff4f8a', lane: 0, ribbons: false});
    for (let i = 0; i < 40; i++) B(NEON[i % 5], -hw + .8 + (i * 2.73) % (2 * hw - 1.6), .034, .8 + (i * 1.91) % (D - 1.6), .22, .004, .22, 0, .7);
    for (let v = 1.0, i = 0; v < D - .5; v += 1.4, i++) {B(NEON[i % 5], 0, H - .14, v, 2 * hw - .6, .06, .1, 0, 1.3);}
    B('#1e1630', 0, 0, D - .07, 2 * hw - .12, H - .02, .06); R.sign(0, H - .95, D - .16, 6, .8, O.name, O.cfg.en, '#b02a6a', LIGHT);
    // 前排：抓娃娃机沿门面排开（中间留进门的路）
    const nc = Math.max(3, Math.min(7, Math.floor((hw - 2.0) / 1.12)));
    for (const s of [-1, 1]) {for (let i = 0; i < nc; i++) {const u = s * (2.0 + i * 1.12); clawBox(R, u, 1.55, 1, ['#f29bb8', '#7cc3f0', '#f6cf5a', '#8fdcc0'][i % 4], i + (s > 0 ? 2 : 0));} blk(s * (2.0 + (nc - 1) * .56), 1.55, nc * 1.12, .95);}
    // 中排：投篮机（左）、节奏鼓（中）、赛车座（右）
    const nh = hw > 9 ? 4 : 2;
    for (let i = 0; i < nh; i++) hoopBox(R, -hw + 1.0 + i * 1.35, 4.6); blk(-hw + 1.0 + (nh - 1) * .675, 4.6, nh * 1.35, 1.8);
    for (const u of [-.8, .8]) {B(INK, u, .03, 5.0, .9, .25, .8, .04); R.pot(RED, u, .28, 5.0, [[0, .34], [.5, .34]], 16); R.disk('#f4e8d0', u, .782, 5.0, .34, .03, 16); R.ring(gold, u, .815, 5.0, .34, .02); B(WOODL, u - .12, .82, 4.9, .04, .03, .36); B(WOODL, u + .12, .82, 4.9, .04, .03, .36);
      B(INK, u, .78, 5.5, .06, 1.0, .06); B(INK, u, 1.6, 5.52, .92, .58, .08, .02); B(NEON[u < 0 ? 0 : 1], u, 1.66, 5.47, .8, .46, .012, 0, .9);}
    blk(0, 5.2, 2.6, 1.2); R.sign(0, 2.3, 5.5, 1.8, .3, '节奏鼓', '¥5 一局', INK, AM);
    for (let i = 0; i < nh; i++) {const u = hw - 1.1 - i * 1.35; B(INK, u, .03, 4.8, .9, .16, 1.5, .03); B(NEON[i % 5], u, .19, 4.35, .42, .5, .4, .08); B(NEON[i % 5], u, .6, 4.1, .46, .55, .12, .06); B(INK, u, .19, 5.35, .7, .7, .3, .04); R.ring(SILVER, u, .98, 5.18, .15, .02); B(INK, u, 1.0, 5.55, .86, .62, .08, .02); B(AQUA, u, 1.06, 5.5, .74, .5, .012, 0, .9);}
    blk(hw - 1.1 - (nh - 1) * .675, 4.9, nh * 1.35, 1.7);
    // 节奏鼓两边：跳舞机
    if (hw > 9) for (const s of [-1, 1]) {const u = s * 4.3; B('#20182e', u, .03, 5.0, 1.9, .16, 1.6, .04); for (const [du, dv, c] of [[-.55, 0, 0], [.55, 0, 1], [0, .45, 2], [0, -.45, 3]]) B(NEON[c], u + du, .19, 5.0 + dv, .46, .012, .4, 0, 1.1);
      B(INK, u, .03, 5.95, 1.7, 1.9, .18, .03); B(NEON[s < 0 ? 4 : 1], u, .9, 5.85, 1.4, .9, .012, 0, .9); R.sign(u, 2.0, 5.83, 1.4, .26, '跳舞机', 'DANCE', INK, AM); blk(u, 5.3, 2.0, 1.6);}
    // 后排：两片立式街机
    if (D > 9.5) for (const s of [-1, 1]) {const n = Math.max(2, Math.floor((hw - 3.2) / .95)); for (let i = 0; i < n; i++) cabinet(R, s * (2.4 + i * .95), 7.5, [RED, '#3a6ad0', '#8a3ab0', OR][i % 4], NEON[(i + 2) % 5]); blk(s * (2.4 + (n - 1) * .475), 7.5, n * .95, .7);}
    // 后部：兑奖柜台和奖品墙
    const cv = D - 2.0, w = Math.min(2 * hw - 5, 9);
    for (const [j, y] of [1.0, 1.55, 2.1].entries()) {B(WOODL, 0, y, D - .32, w, .04, .42); B(LIGHT, 0, y - .012, D - .5, w - .2, .012, .03, 0, 1.3);
      for (let u = -w / 2 + .35, i = j; u < w / 2 - .25; u += .62, i++) {if ((i + j) % 3 === 0) bear(R, u, y + .04, D - .32, .68, ['#c8823a', '#f4efe6', '#ff9fb0'][i % 3]); else if ((i + j) % 3 === 1) {B(NEON[i % 5], u, y + .04, D - .32, .3, .3, .24, .04); B(WHITE, u, y + .14, D - .445, .14, .1, .008);} else {R.ball(NEON[i % 5], u, y + .2, D - .32, .16); R.ring(WHITE, u, y + .2, D - .32, .164, .012);}}}
    B(RED, 0, .03, cv, w, .9, .6, .04); B(GLASSC, 0, .5, cv - .31, w - .2, .36, .012, 0, .35); for (let u = -w / 2 + .4; u < w / 2 - .3; u += .34) B(NEON[Math.abs(Math.round(u * 3)) % 5], u, .58, cv - .28, .12, .12, .05, .03);
    B(shell, 0, .93, cv, w + .1, .05, .72); R.sign(0, .1, cv - .34, 1.8, .34, '兑奖柜台', 'PRIZES', DEEP, LIGHT);
    for (const e of [-1, 1]) {register(R, e * w * .3, cv, .98); stand(R, O, e * w * .18, cv + .64, .3);} blk(0, cv + .3, w + .1, 1.3);
    for (const s of [-1, 1]) {for (let v = 3.0, i = 0; v < D - 1.5; v += 1.2, i++) B(NEON[(i + (s > 0 ? 2 : 0)) % 5], s * (hw - .1), 1.2 + (i % 2) * .5, v, .02, .8, .08, 0, 1.4);
      R.sign(s * (hw - .1), 2.55, D / 2, 2.8, .46, '游戏彩票换好礼', '', '#2a1a4a', AM, -s * f * PI / 2);}
  }, .1);
  Z.guest(0, 3.2); Z.guest(-3, 3.2); Z.guest(3, 6.4); Z.guest(0, 7.6); Z.guest(-6, 3.0); Z.guest(6, 3.0);
  return res;
}

// ================= 大歌星：前台和等候区、一排开着门的包厢、大屏和彩灯 =================
function* wdKtv(O, T) {
  const {hw, D} = O, rv = 5.4, n = Math.max(2, Math.min(6, Math.floor(2 * hw / 4.4))), bw = 2 * hw / n;
  const {res, Z} = openShop(O, T, (R, blk) => {
    const {B, H, f} = R, NEON = ['#ff4f8a', '#3ad0e0', '#ffd23a', '#b06aff'], NAMES = ['海风', '月光', '白鹭', '榕树', '琴声', '晚潮'], SONG = ['鹭岛晚风', '茉莉花', '海上月', '环岛路', '骑楼雨', '轮渡'];
    base(R, {floor: '#2e2440', wall: '#3a2a55', foot: DEEP, band: '#b06aff', lane: 0, ribbons: false});
    for (let i = 0; i < 4; i++) B(NEON[i], 0, .034, 3.4 + i * .42, 2 * hw - 1, .004, .06, 0, 1.2);
    B('#1e1630', 0, 0, D - .07, 2 * hw - .12, H - .02, .06);
    // 走廊墙：每间一个门洞
    B('#4a2a6a', 0, 2.4, rv, 2 * hw - .2, H - 2.42, .14);
    for (let i = 0; i <= n; i++) {const u = -hw + i * bw, edge = i === 0 || i === n, w = edge ? .5 : 1.0, x = edge ? u + (i ? -.3 : .3) : u; B('#4a2a6a', x, 0, rv, w, 2.4, .14); blk(x, rv, w, .2);
      if (!edge) {B('#4a2a6a', u, 0, (rv + D) / 2, .14, H - .02, D - rv); blk(u, (rv + D) / 2, .2, D - rv);}}
    for (let i = 0; i < n; i++) {const c = -hw + (i + .5) * bw, neon = NEON[i % 4], sw = Math.min(2.5, bw - 1.6);
      for (const e of [-1, 1]) B(neon, c + e * (bw / 2 - .52), 0, rv - .085, .05, 2.4, .025, 0, 1.4); B(neon, c, 2.4, rv - .085, bw - 1.0, .05, .025, 0, 1.4);
      R.sign(c, 2.5, rv - .09, Math.min(1.8, bw - 1.2), .34, '包厢 ' + (i + 1) + ' · ' + NAMES[i], '', '#2a1a4a', AM);
      B(INK, c, .9, D - .16, sw + .2, 1.6, .08, .02); B(['#3a6ad0', '#d04a8a', '#2a9a8a'][i % 3], c, .98, D - .21, sw, 1.44, .012, 0, .8); R.sign(c, 1.55, D - .23, sw * .72, .34, '♪ ' + SONG[i], '', '#2a2a7a', '#ffffff');
      // U 形沙发和茶几
      const sv = D - 2.8, x = 1.42, col = ['#c02a5a', '#6a3ab0', '#2a7a9a'][i % 3];
      B(col, c, .03, sv - 1.0, Math.min(2.4, bw - 1.2), .42, .55, .1); B(col, c, .45, sv - 1.23, Math.min(2.4, bw - 1.2), .48, .16, .07);
      for (const e of [-1, 1]) {B(col, c + e * x, .03, sv, .5, .42, 1.5, .1); B(col, c + e * (x + .2), .45, sv, .14, .48, 1.5, .06); blk(c + e * x, sv, .55, 1.5);}
      B(INK, c, .03, sv + .1, 1.1, .42, .64, .06); B(NEON[2], c, .452, sv + .1, 1.0, .006, .55, 0, .6); for (const [du, cc] of [[-.33, NEON[1]], [0, AM], [.33, NEON[0]]]) R.pot(cc, c + du, .46, sv + .1, [[0, .03], [.16, .045]], 8); plate(R, c + .2, .46, sv + .3, '#ff6a5a', .11);
      for (const e of [-.14, .14]) {B(INK, c + e, .46, sv - .14, .035, .035, .2); R.ball(SILVER, c + e, .49, sv - .26, .035);}
      // 点歌台：宽 .55、深 .45、高 1.15
      {const u = c + 1.75, v = D - 1.1; B(INK, u, .02, v, .55, .06, .45, .02); B('#3a3050', u, .08, v, .3, .84, .24, .04); B(INK, u, .92, v, .55, .23, .1, .02); B('#3ad0e0', u, .945, v - .055, .47, .18, .006, 0, 1.1); blk(u, v, .6, .5);}
      B(INK, c, H - .5, D - 2.5, .012, .46, .012); R.ball(SILVER, c, H - .66, D - 2.5, .18, .6); for (let k = 0; k < 8; k++) B(NEON[k % 4], c - bw * .35 + (k * .83) % (bw * .7), H - .08, rv + .6 + (k * 1.31) % (D - rv - 1.2), .18, .03, .18, 0, 1.3);
      blk(c, sv - 1.05, Math.min(2.4, bw - 1.2), .6); blk(c, sv + .1, 1.1, .64);}
    // 大厅：左边前台，右边零食饮料架，两边等候沙发，中间小舞台立麦
    const fu = -Math.min(hw - 2.6, 5.5), fv = 2.3; B('#5a2a7a', fu, .03, fv, 3.2, 1.0, .65, .12); B(shell, fu, 1.03, fv, 3.3, .05, .76); B(NEON[0], fu, .2, fv - .335, 2.9, .06, .012, 0, 1.4); B(NEON[1], fu, .7, fv - .335, 2.9, .06, .012, 0, 1.4);
    register(R, fu - .6, fv, 1.08); stand(R, O, fu + .6, fv + .68, .3); R.sign(fu, 2.15, fv + .9, 2.8, .66, '前台开房', '¥68 唱三首', '#b02a6a', LIGHT); blk(fu, fv + .3, 3.3, 1.3);
    const su = Math.min(hw - 2.6, 5.5); for (const [j, y] of [.5, .95, 1.4].entries()) {B(SILVER, su, y, 2.6, 2.6, .035, .5); for (let u = su - 1.15, i = j; u < su + 1.2; u += .28, i++) if (j < 2) R.pot(NEON[i % 4], u, y + .035, 2.6, [[0, .055], [.2, .055], [.25, .025], [.3, .025]], 8); else B(NEON[i % 4], u, y + .035, 2.6, .2, .24, .22, .03);}
    for (const e of [-1.3, 1.3]) B(INK, su + e, .03, 2.6, .05, 1.5, .5); R.sign(su, 1.8, 2.6, 1.8, .34, '零食饮料', '', '#2a1a4a', AM); blk(su, 2.6, 2.7, .55);
    if (hw > 9) for (const s of [-1, 1]) {const u = s * (hw - 2.4); B('#6a3ab0', u, .03, 1.9, 2.4, .42, .7, .12); B('#6a3ab0', u, .45, 2.2, 2.4, .5, .18, .08); R.disk(INK, u, .03, 1.0, .35, .42, 12); R.disk(NEON[2], u, .452, 1.0, .3, .008, 12, .7); blk(u, 1.9, 2.5, .8); blk(u, 1.0, .75, .75);
      const pu = s * (hw - 4.6); R.disk('#4a2a6a', pu, .03, 3.9, .6, .14, 20); R.ring(NEON[s < 0 ? 0 : 1], pu, .17, 3.9, .6, .025); B(INK, pu, .17, 3.9, .025, 1.3, .025); R.ball(SILVER, pu, 1.52, 3.9, .07); blk(pu, 3.9, 1.2, 1.2);}
    R.sign(0, H - .62, rv - .1, 4.6, .56, O.name, O.cfg.en, '#b02a6a', LIGHT);
    for (let i = 0; i < 9; i++) R.ball(NEON[i % 4], -hw + 1.5 + i * (2 * hw - 3) / 8, 3.0, 1.2, .14, 1.2);
    for (const s of [-1, 1]) R.sign(s * (hw - .1), 2.3, 2.8, 2.2, .46, '欢唱时光', '好声音大歌星', '#2a1a4a', AM, -s * f * PI / 2);
  }, .1);
  Z.guest(0, 2.0); Z.guest(0, 4.2); Z.guest(-2, 4.4); Z.guest(3, 4.4); Z.guest(-6, 4.4);
  return res;
}

export const STYLES = {...S2, wddine: wdDine, wdsweet: wdSweet, wdbanquet: wdBanquet, wdcrab: wdCrab, wdhakka: wdHakka, wdarcade: wdArcade, wdktv: wdKtv};
const st = (t, en, c = RED, more = {}) => ({t, c, c2: OR, en, ...more});
const EN = {hotpot: 'HOT POT', minnan: 'MINNAN CUISINE', japan: 'JAPANESE', bbq: 'BARBECUE', noodle: 'NOODLES', tea: 'TEA HOUSE', snack: 'XIAMEN SNACKS', sweet: 'DESSERT & DRINKS'};
export const STYLED = {...D2,
  '奶芙甜品屋': st('wdsweet', 'DESSERT HOUSE', OR),
  '国惠大酒楼': st('wdbanquet', 'GUOHUI RESTAURANT'), '惠和酒楼': st('wdbanquet', 'HUIHE RESTAURANT'),
  '丙州煎蟹': st('wdcrab', 'BINGZHOU PAN-FRIED CRAB'), '海味煎蟹': st('wdcrab', 'PAN-FRIED CRAB'),
  '鑫客家府第': st('wdhakka', 'HAKKA CUISINE'), '客家府第': st('wdhakka', 'HAKKA CUISINE'),
  '大玩家': st('wdarcade', 'ARCADE · PLAYER', OR), '开心电玩城': st('wdarcade', 'HAPPY ARCADE', OR),
  '大歌星': st('wdktv', 'KTV · SUPER STAR'), '星声 KTV': st('wdktv', 'STAR KTV'),
  ...Object.fromEntries(L3_EATS.map(([n, , v]) => [n, v === 'sweet' ? st('wdsweet', EN[v], OR) : st('wddine', EN[v], RED, {v})])),
};
