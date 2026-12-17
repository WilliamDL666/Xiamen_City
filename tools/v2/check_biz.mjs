// 我的店 · 小摊位回本、三家大店收入检查（地编 12-17）：node tools/v2/check_biz.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const B = JSON.parse(readFileSync(new URL('../../v2/data/content/shop_items.json', import.meta.url), 'utf8')).biz, src = readFileSync(new URL('../../v2/life.js', import.meta.url), 'utf8');
const base = Object.fromEntries([...src.match(/BIZ_BASE = \{([^}]+)\}/)[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], +m[2]])), order = [...src.match(/const k = \[([^\]]+)\]\.indexOf\(id\)/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
const hash = n => {const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x);};   // 和 life.js 同一条
const ev = (id, d) => {const k = order.indexOf(id) + 1, E = B[id].events; return hash(d * 7.3 + k * 13.1) < .25 ? 0 : E[Math.floor(hash(d * 3.1 + k * 5.7) * E.length)].income / 100;};
const day = (id, d, full, L = full ? 9 : 0, n = full ? 9 : 0) => {const b = B[id], s = b.staff.slice(0, n), l = b.levels.slice(0, L).reduce((a, x) => a + x.income, 0) / 100, e = s.reduce((a, x) => a + +x.effect.match(/(\d+)%/)[1], 0) / 100; return Math.max(0, base[id] * (1 + l) * (1 + e) * (1 + ev(id, d)) * .4 - s.reduce((a, x) => a + x.wage, 0));};
for (const id in B) {assert(base[id] > 0 && order.includes(id), id); assert(B[id].events.length && B[id].reviews.some(r => r.good) && B[id].reviews.some(r => !r.good));}
const back = []; for (let s = 0; s < 300; s++) {let m = 0, d = 0; while (m < B.cart.buy) m += day('cart', s + d++); back.push(d);} back.sort((a, b) => a - b);
const avg = (id, full, L, n) => {let t = 0; for (let d = 0; d < 400; d++) t += day(id, d, full, L, n); return t / 400;}, c = avg('cart'), q = avg('bbq', true), mid = back[150];
assert(mid >= 7 && mid <= 10 && back[15] >= 7 && back[285] <= 10, '回本天数 ' + [back[0], mid, back.at(-1)]); assert(c < q, '小摊不能比配齐的烤串摊赚得多'); assert(B.cart.buy < Math.min(B.milktea.buy, B.bbq.buy, B.noodle.buy));
console.log(`小摊位：每天平均 ¥${c.toFixed(0)}，回本 ${back[0]}～${back.at(-1)} 天（多数 ${mid} 天）`);
for (const id of ['bbq', 'milktea', 'noodle']) {const b = B[id], z = avg(id), L = avg(id, 0, 4, 0), f = avg(id, 1); assert(z > c, id + ' 空店要比小摊赚得多'); assert(f <= 1400, id + ' 全配齐不超过 1400');
  for (const l of [3, 4]) for (let n = 1; n <= 3; n++) assert(avg(id, 0, l, n) > avg(id, 0, l, n - 1), `${id} 装修 ${l} 档时雇第 ${n} 人要多赚`);
  console.log(`${{bbq: '烤串摊', milktea: '奶茶店', noodle: '沙茶面店'}[id]}：空店 ¥${z.toFixed(0)} → 装修满 ¥${L.toFixed(0)} → 全配齐 ¥${f.toFixed(0)}，空店回本 ${Math.ceil(b.buy / z)} 天`);}
