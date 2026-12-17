// 掉线后重新打开、放回原处的离线检查：node tools/v2/check_gl_return.mjs
import fs from 'fs';
const src = fs.readFileSync(new URL('../../v2/teleport_fix.js', import.meta.url), 'utf8');
let cls = new Set(), ids = new Set(), sel = false;
globalThis.window = {}; globalThis.location = {search: ''};
globalThis.document = {body: {classList: {contains: k => cls.has(k)}}, getElementById: k => ids.has(k) ? {classList: {contains: () => true}} : null, querySelector: () => sel};
const M = {}; globalThis.sessionStorage = {getItem: k => M[k] ?? null, setItem: (k, v) => {M[k] = String(v);}, removeItem: k => {delete M[k];}};
const {makeTeleportFix, takeOnce} = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(src));
let bad = 0; const ok = (n, c) => {console.log(c ? '过' : '不过', n); if (!c) bad++;};
const K = 'xm.glpos', OLD = 'xm.resume', clear = () => {for (const k in M) delete M[k]; cls = new Set(); ids = new Set(); sel = null; window = globalThis.window = {}; location.search = '';};
const mk = (o = {}) => {const c = {__P: {x: 100, y: 5, z: 200, yaw: 1.2, pitch: 0}, ground: (x, z) => x < 0 ? .2 : 5, blocked: (x, z) => x > 900, getMode: () => 'walk', onFrame: [], homes: {state: () => ({cur: 'bnb'}), goHome() {c.went = (c.went || 0) + 1;}}, toast() {}, ...o}; return c;};
const rec = () => JSON.parse(M[K] ?? 'null'), frame = (c, n = 1) => {for (let i = 0; i < n; i++) for (const f of c.onFrame) f(.016);};
const shot = (o, pre) => {clear(); pre?.(); makeTeleportFix(mk(o)).remember(); return rec();};

const r = shot(); ok('户外步行：记下位置和朝向', r.x === 100 && r.z === 200 && r.yaw === 1.2);
{const c = mk({ground: () => 7.5}); c.__P = {x: 0, y: 0, z: 0, yaw: 0}; M[OLD] = JSON.stringify({x: 1, y: 1, z: 1, t: Date.now()}); const f = makeTeleportFix(c); ok('读一次就删', !(K in M)); ok('挡掉开局回家', c._skipAutoHome === true); frame(c);
  ok('放回原处，高度按地面重算，比老记录优先', c.__P.x === 100 && c.__P.z === 200 && c.__P.y === 7.5 && c.__P.yaw === 1.2 && !c.went); ok('第二次读没有了', takeOnce() === null);}
{clear(); const f = makeTeleportFix(mk()); f.remember(); const a = M[K]; const c = mk(); ok('同一页只记第一次', (f.remember(), M[K] === a));}
const t = v => () => v, busy = {busy: t(true)};
for (const [n, o, pre] of [
  ['开车', {getMode: t('drive')}], ['共享单车', {sharedBike: {active: true}}], ['公交', {cityBus: {state: () => ({riding: '951'})}}], ['地铁车厢', {metroRide: {R: {aboard: true}}}], ['邮轮', {cruiseRide: {state: () => ({onboard: true})}}],
  ['自己的船', {myboat: busy}], ['出海', {sea: busy}], ['飞机', {flight: busy}], ['直升机', {heliTour: busy}], ['摩天轮', {ferrisRide: busy}], ['缆车', {_cable: {ride: {}}}], ['轮渡', {_ferry: {ride: {}}}], ['游艇游湖', {lagoonTrip: {active: t(true)}}], ['游泳', {seaSwim: {active: true}}],
  ['商场、地铁站厅', {indoor: {state: () => ({on: 'mall'})}}], ['自己家里', {homeFlats: {a: {inside: t(true)}}}], ['店里', {freeZones: [t(true)]}], ['地下', {__P: {x: 1, y: 0, z: 1, yaw: 0}}],
  ['过场', {cutscene: {}}], ['剧情', {story: {busy: true}}], ['剧情在说话', {story: {speaking: true}}], ['上班', {work: {cur: t('milk')}}], ['运动', {sport: busy}], ['钓鱼', {fishing: busy}], ['带货', {trade: {loaded: t(true)}}],
  ['小游戏', {}, () => cls.add('xscene')], ['新手教学', {}, () => {sel = {};}], ['有面板暂停', {}, () => {window.xmUI = {held: t(true)};}], ['还在加载', {}, () => ids.add('load')],
  ['水里', {__P: {x: -5, y: .2, z: 0, yaw: 0}}], ['楼里', {__P: {x: 950, y: 5, z: 0, yaw: 0}}], ['位置坏了', {__P: {x: NaN, y: 5, z: 0}}]]) ok('不记：' + n, shot(o, pre)?.home === 1);
ok('开着手机走路：照记', shot({phoneUI: {open: true}}, () => {window.xmUI = {held: t(true)};})?.x === 100);
{clear(); M[K] = '{"home":1}'; M[OLD] = JSON.stringify({x: 1, y: 1, z: 1, t: Date.now()}); const c = mk(); makeTeleportFix(c); frame(c); ok('记了回家：不用老记录，照开局回家走', !c._skipAutoHome && c.__P.x === 100 && !(K in M));}
for (const s of ['{坏', 'null', '5', '"a"', '{"x":"1","z":2}', '{"x":null}', '[]', '']) {clear(); M[K] = s; let e = null, c = mk(); try {makeTeleportFix(c); frame(c);} catch (x) {e = x;} ok('坏数据不报错、回家门口：' + s, !e && !c._skipAutoHome && !(K in M));}
for (const [n, x] of [['水里', -5], ['楼里', 950]]) {clear(); M[K] = JSON.stringify({x, z: 0, yaw: 0}); const c = mk(); makeTeleportFix(c); frame(c, 3); ok('重开后落点在' + n + '：回家门口一次', c.went === 1 && c.__P.x === 100);}
{clear(); M[OLD] = JSON.stringify({x: 33, y: 9, z: 44, yaw: 0, t: Date.now()}); const c = mk(); makeTeleportFix(c); frame(c); ok('平时刷新：和以前一样回原位置、用原来的高度', c.__P.x === 33 && c.__P.y === 9);}
{clear(); const c = mk(); makeTeleportFix(c); frame(c); ok('平时新开：照旧', !c._skipAutoHome && c.__P.x === 100);}
console.log(bad ? `${bad} 条不过` : '全部通过'); process.exitCode = bad ? 1 : 0;
