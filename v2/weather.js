// ---------- 天气（地编 2026-12-11，总策划派活：排在景色第 5 项之后）----------
// 第 ① 步：天空、云、雾、光照跟着天气变，慢慢过渡；按厦门各月气候每天排三段天气；手机设置里能手动切；?noweather 整个关掉。
// 天气种类：sunny 晴 / cloudy 多云 / overcast 阴 / drizzle 小雨 / rain 中雨 / storm 暴雨 / thunder 雷雨 / seafog 海雾（只在春天早上）。台风不做。
// 画面全部叠在 scenery.js 上（scenery.setWeather(p)）：云量、云的暗度、天和雾发灰、雾的远近、阳光和天光强弱、曝光、海面发灰。
// 给别的模块用：ctx.weather
//   .get() → {kind, name, icon, seg, p}      当前天气（p 是正在过渡的参数，见 KIND）
//   .cover / .rain / .wet                     0～1，当前云量、雨量、地面湿度（过渡中的值；雨和湿地面第 ② 步用）
//   .set(kind | 'auto')                       手动切（今天剩下的时段都用它，存档记住）；'auto' 回到自动安排
//   .plan(day) → [早, 午, 晚]                 某天三段天气（今天含手动改过的）；.forecast() 今天、明天给手机用
//   .on(fn)                                   天气换了回调 fn(get())
//   .fire / .fireDay(day, 'dawn'|'dusk')     第 ③ 步 火烧云：当前强度 0～1；某天日出、黄昏有没有火烧云
//   .setFire(true | false | null)             测试用：今天这段强制有 / 没有火烧云，null 回到自动
//   火烧云：晴、多云的日出（05:30–07:00）和黄昏（17:00–19:00）约 25% 的日子有；满天云烧成橙红、海面映红，开始时手机弹一句「今天有火烧云」
//   .closed(id) → 原因 | null               第 ④ 步：暴雨时海上体验（'sea'）、摩天轮（'ferris'）、钓鱼（'fish…'）暂停；各模块开始前问一句
//   ctx.pedK                                  0.45～1：下雨路人少（street.js 读）
//   夜空：天空着色器里有 uniform float uCover（= cover），night_sky.js 用它把星星、月亮、流星压暗。
import {makeWeatherFX} from './weather_fx.js?v=905';
export const WX_NAMES = {sunny: '晴', cloudy: '多云', overcast: '阴', drizzle: '小雨', rain: '中雨', storm: '暴雨', thunder: '雷雨', seafog: '海雾'};
export const WX_ICONS = {sunny: '☀️', cloudy: '⛅', overcast: '☁️', drizzle: '🌦️', rain: '🌧️', storm: '🌧️', thunder: '⛈️', seafog: '🌫️'};
// 地编 12-13：GPT A 批天气图标（assets/ui/icons/wx_<kind>.png）；界面里用 wxImg(kind) 出 <img>，纯文字场合（提示条）照旧用 WX_ICONS 的 emoji
export const WX_IMG = Object.fromEntries(Object.keys(WX_ICONS).map(k => [k, `../assets/ui/icons/wx_${k==='rain'?'drizzle':k==='thunder'?'storm':k}.png?v=905`]));
export const wxImg = (k, px = 18) => WX_IMG[k] ? `<img src="${WX_IMG[k]}" alt="${WX_ICONS[k] || ''}" style="width:${px}px;height:${px}px;vertical-align:-4px;object-fit:contain">` : (WX_ICONS[k] || '');
// 每种天气的参数（都是相对白天 / 黄昏 / 夜里原来那套的倍数或混合量）
//   cover 云量  dark 云变暗  grey 天和雾发灰  fn/ff 雾近 / 远 ×  fl 雾亮度 ×  sun 阳光 ×  hemi 天光 ×  exp 曝光 ×  wgrey 海面发灰  rain 雨量  wet 地面湿
const KIND = {
  sunny:    {cover: 0,   dark: 0,   grey: 0,   fn: 1,   ff: 1,   fl: 1,    sun: 1,   hemi: 1,    exp: 1,   wgrey: 0,   rain: 0,   wet: 0,   wamp: 1},
  cloudy:   {cover: .45, dark: .12, grey: .1,  fn: .85, ff: .9,  fl: 1,    sun: .82, hemi: 1.02, exp: .98, wgrey: .08, rain: 0,   wet: 0,   wamp: 1.05},
  overcast: {cover: .9,  dark: .45, grey: .6,  fn: .45, ff: .55, fl: .95,  sun: .22, hemi: 1.15, exp: .9,  wgrey: .72, rain: 0,   wet: 0,   wamp: 1.15},
  drizzle:  {cover: .96, dark: .6,  grey: .7,  fn: .22, ff: .35, fl: .88,  sun: .15, hemi: 1.08, exp: .84, wgrey: .8,  rain: .35, wet: .65, wamp: 1.3},
  storm:    {cover: 1,   dark: .97, grey: .85, fn: .1,  ff: .2,  fl: .48,  sun: .06, hemi: .82,  exp: .58, wgrey: .92, rain: 1,   wet: 1,   wamp: 1.9},   // 第 ② 步：暴雨再暗一档，乌云压城
  rain:     {cover: .98, dark: .75, grey: .78, fn: .17, ff: .29, fl: .78, sun: .12, hemi: 1.03, exp: .82, wgrey: .84, rain: .61, wet: .84, wamp: 1.48},
  thunder:  {cover: 1, dark: .99, grey: .88, fn: .08, ff: .17, fl: .45, sun: .045, hemi: .88, exp: .65, wgrey: .96, rain: .94, wet: 1, wamp: 1.86},
  seafog:   {cover: .55, dark: .1,  grey: .85, fn: .03, ff: .11, fl: 1.12, sun: .5,  hemi: 1.15, exp: .97, wgrey: .55, rain: 0,   wet: .15, wamp: .9},
};
const KEYS = Object.keys(KIND.sunny), ORDER = ['sunny', 'cloudy', 'overcast', 'drizzle', 'storm', 'seafog'];
// 季节表依旧六类，只在抽到降雨后继续细分。兼容旧存档和停业规则。
const choices = [...ORDER.slice(0,4),'rain','storm','thunder','seafog'];
// 厦门各月天气权重 [晴, 多云, 阴, 小雨, 暴雨, 海雾]：冬季干晴，2～4 月回南天多雾多阴，5～6 月梅雨，7～9 月午后雷阵雨，10～11 月秋高气爽
const CLIMATE = {1: [3, 3, 3, 2, 0, .5], 2: [2, 3, 3, 3, 0, 1.5], 3: [2, 3, 3, 3, .3, 2.5], 4: [2, 3, 3, 3, .8, 2.5], 5: [2, 3, 2, 4, 1.5, 1], 6: [2, 3, 2, 4, 2, 0],
  7: [4, 3, 1, 1.5, 2.5, 0], 8: [4, 3, 1, 1.5, 3, 0], 9: [4, 3, 1, 1.5, 2, 0], 10: [6, 3, 1, .8, .2, 0], 11: [5, 3, 2, 1, 0, 0], 12: [4, 3, 3, 1.2, 0, .3]};
const SEG_AT = [0, 660, 1020];   // 早 00:00–10:59，午 11:00–16:59，晚 17:00–23:59
const SEG_NAME = ['早上', '下午', '晚上'];

export function makeWeather(ctx, scenery) {
  if (/[?&]noweather/.test(location.search) || !scenery || !scenery.setWeather) return null;
  const classic = new URLSearchParams(location.search).has('oldrain');
  const clock = () => ctx.game && ctx.game.clock ? ctx.game.clock() : 0;
  const dayN = () => Math.floor(clock() / 1440), mday = () => ((clock() % 1440) + 1440) % 1440;
  const segOf = m => m >= SEG_AT[2] ? 2 : m >= SEG_AT[1] ? 1 : 0;
  const hash = n => {n = (n ^ 61) ^ (n >>> 16); n = Math.imul(n, 9); n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296;};
  const month = d => {try {return ctx.calendar ? ctx.calendar.date(d).m : new Date(Date.UTC(2026, 11, 4) + d * 864e5).getUTCMonth() + 1;} catch (e) {return 12;}};
  // 某天某段：按月份权重抽，和上一段有一半机会连着（天气不会一会儿一变）
  function pick(d, s, prev) {
    const w = CLIMATE[month(d)].slice();
    if (s > 0) w[5] = 0;                  // 海雾只在早上
    if (s === 1) w[4] *= 1.7; else w[4] *= .45;   // 雷阵雨多在午后
    if (prev && (prev !== 'seafog' || s === 0) && hash(d * 7919 + s * 131 + 5) < .5) return prev;
    let tot = 0; for (const x of w) tot += x;
    let r = hash(d * 7919 + s * 131 + 17) * tot;
    for (let i = 0; i < 6; i++) {r -= w[i]; if (r <= 0) {
      const branch=hash(d*1171+s*263+137);
      if(!classic && i===3 && branch<.42)return 'rain';
      if(!classic && i===4 && branch<.5)return 'thunder';
      return ORDER[i];
    }}
    return 'sunny';
  }
  const autoPlan = d => {const a = []; let prev = null; for (let s = 0; s < 3; s++) {prev = pick(d, s, prev); a.push(prev);} return a;};
  // 存档：只记今天手动改过的段（其余由日期算出来，读档后同一天天气不变）
  const SK = 'xm.weather';
  let ov = {}; try {const o = JSON.parse(localStorage.getItem(SK) || 'null'); if (o && o.d === dayN() && o.ov) ov = o.ov;} catch (e) {}
  let ovDay = dayN();
  const saveOv = () => {try {localStorage.setItem(SK, JSON.stringify({d: ovDay, ov}));} catch (e) {}};
  const plan = d => {const a = autoPlan(d); if (d === ovDay) for (const s in ov) a[s] = ov[s]; return a;};

  // 当前参数：从 from 慢慢过渡到 to。正常速度下约 12 秒（≈12 游戏分钟）走完——
  // 只按游戏时间算的话 1.5 游戏分钟 = 1.5 秒，一眨眼就变了；所以按「真实 20 秒 + 游戏 30 分钟」两头一起推，暂停时也会慢慢变完，快进时更快，跳时间（睡觉）直接到位
  const p = {...KIND.sunny}, from = {...p};
  let wetTrace=0;
  let kind = null, prog = 1, lastClock = clock(), lastDay = dayN();
  const fns = [];
  function target() {return plan(dayN())[segOf(mday())];}
  function go(k, instant) {
    if (k === kind && !instant) return;
    kind = k; Object.assign(from, p); prog = instant ? 1 : 0;
    if (instant) {Object.assign(p, KIND[k]);wetTrace=0;scenery.setWeather(p);}
    const info = api.get(); for (const f of fns) try {f(info);} catch (e) {console.warn('weather on', e);}
    try {ctx.emit && ctx.emit('weather', info);} catch (e) {}
  }
  const ease = t => t * t * (3 - 2 * t);
  // ---- 第 ③ 步 火烧云 ----
  const FIRE_WIN = {dawn: [330, 420], dusk: [1020, 1140]};
  const fireDay = (d, w) => hash(d * 3571 + (w === 'dusk' ? 7 : 3)) < .25;
  let fire = 0, fireForce = null, fireTold = '';
  function fireTarget() {
    const w = ctx.getTod && ctx.getTod(); if (w !== 'dawn' && w !== 'dusk') return [0, w];
    const d = dayN(), on = fireForce && fireForce.d === d && fireForce.w === w ? fireForce.on : fireDay(d, w);
    if (!on || (kind !== 'sunny' && kind !== 'cloudy')) return [0, w];
    const [a, b] = FIRE_WIN[w], m = mday(), x = m >= a && m < b ? (m - a) / (b - a) : .5;   // 时段里先慢慢烧起来，快结束时退掉（手动切天色时按正中算）
    return [Math.min(1, x / .25) * (1 - Math.max(0, (x - .72) / .28)) * (kind === 'cloudy' ? 1 : .9), w];
  }
  function fireTick(dt, dm) {
    const [t, w] = fireTarget(), jump = Math.abs(dm) > 90;
    const r = Math.min(dt, .25) / 8 + Math.max(dm, 0) / 15;
    const f = jump ? t : fire + Math.max(-r, Math.min(r, t - fire));
    if (f !== fire) {fire = f; scenery.setFire && scenery.setFire(f);}
    const key = dayN() + w;
    if (t > .05 && fireTold !== key) {fireTold = key;
      try {ctx.toast && ctx.toast('🌅 今天有火烧云', w === 'dusk' ? '傍晚的云和海都烧红了，快去海边看' : '日出时满天红霞，快去海边看');} catch (e) {}
      try {ctx.emit && ctx.emit('firecloud', {w});} catch (e) {}}
  }
  function tick(dt) {
    const c = clock(), dm = c - lastClock; lastClock = c;
    fireTick(dt, dm);
    ctx.pedK = 1 - .55 * Math.min(1, p.rain);   // 第 ④ 步：小雨少两成路人，暴雨剩一半不到
    const d = dayN(); if (d !== lastDay) {lastDay = d; if (d !== ovDay) {ovDay = d; ov = {}; saveOv();}}
    const want = target();
    if (want !== kind) go(want, Math.abs(dm) > 90);   // 一下跳了一个半小时以上（睡觉、跳时间）：直接换好
    const blending = prog<1;
    if (blending) {
      prog = Math.min(1, prog + Math.min(dt, .25) / 20 + Math.max(dm, 0) / 30);
      const e = ease(prog), T = KIND[kind];
      for (const k of KEYS) p[k] = from[k] + (T[k] - from[k]) * e;
    }
    // 停雨后地面比天空慢干。跳时直接还原目标湿度，流动雨纹由雨量独立控制。
    let drying=false;
    if(!classic) {
      wetTrace=Math.max(0,wetTrace-Math.min(.25,dt)/78-Math.max(dm,0)/146);
      if(p.rain>.08)wetTrace=Math.max(wetTrace,p.wet*.93);
      const wet=Math.max(wetTrace,blending?p.wet:KIND[kind].wet);
      drying=wet!==p.wet;
      p.wet=wet;
    }
    if(blending || drying)scenery.setWeather(p);
  }
  const api = {
    get: () => ({kind, name: WX_NAMES[kind], icon: WX_ICONS[kind], img: wxImg(kind), seg: segOf(mday()), p: {...p}, manual: ov[segOf(mday())] != null, fire}),
    get fire() {return fire;}, fireDay,
    setFire(on) {const w = ctx.getTod && ctx.getTod(); fireForce = on == null ? null : {d: dayN(), w, on: !!on};},
    get cover() {return p.cover;}, get rain() {return p.rain;}, get wet() {return p.wet;},
    set(k) {
      const s = segOf(mday());
      if (k === 'auto' || !KIND[k]) {ov = {};} else {for (let i = s; i < 3; i++) ov[i] = k;}
      ovDay = dayN(); saveOv(); go(target());
    },
    plan, names: WX_NAMES, icons: WX_ICONS, img: wxImg, kinds: classic?ORDER:choices, classic, segName: SEG_NAME,
    forecast() {const d = dayN(); return [d, d + 1].map((x, i) => {const pl = plan(x), ok = k => k === 'sunny' || k === 'cloudy';
      return {label: i ? '明天' : '今天', date: ctx.calendar ? ctx.calendar.text(x) : '', segs: pl.map((k, s) => ({k, name: WX_NAMES[k], icon: WX_ICONS[k], img: wxImg(k, 16), seg: SEG_NAME[s]})),
        fire: {dawn: fireDay(x, 'dawn') && ok(pl[0]), dusk: fireDay(x, 'dusk') && ok(pl[2])}};});},
    closed(id) {   // 第 ④ 步：暴雨（雨量过了七成）时户外水上项目暂停
      if (p.rain < .7 || !/^(sea|ferris|fish)/.test(id || '')) return null;
      return /^fish/.test(id) ? '暴雨天海边风浪大，雨停了再来钓' : '暴雨天暂停营业，雨停了再来';},
    on(fn) {fns.push(fn);},
    params: KIND, rawParams: () => p, sand: () => !!(scenery.isSand && scenery.isSand()),
  };
  go(target(), true); scenery.setWeather(p);
  (ctx.onFrame = ctx.onFrame || []).push(tick);
  try {api.fx = makeWeatherFX(ctx, api, scenery);} catch (e) {console.warn('weather fx', e);}
  api.sheltered=api.fx?.sheltered;
  return ctx.weather = api;
}
