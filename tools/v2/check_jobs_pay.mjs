// 打工工钱：同一份工每天前 3 班全额，第 4 班起打六折；换一份工、过了 0 点重新算；刷新网页不能清掉次数
// 用法：node tools/v2/check_jobs_pay.mjs
import assert from 'node:assert/strict';
import {cutPay, shiftsOn} from '../../v2/jobs_pay.js';
let S = {j: {}};
const work = (d, id, full) => {S = JSON.parse(JSON.stringify(S)); const T = shiftsOn(S, d), n = T[id] || 0; T[id] = n + 1; return cutPay(full, n);};   // 每班前都当作刷新了一次网页
assert.deepEqual([1, 2, 3, 4, 5].map(() => work(7, 'waiter', 80)), [80, 80, 80, 48, 48]);
assert.equal(work(7, 'cook', 80), 80); assert.equal(work(7, 'waiter', 80), 48);                      // 换份工是全额，换回来还是六折
assert.equal(work(8, 'waiter', 80), 80);                                                             // 第二天重新算
assert.deepEqual([0, 2, 3, 4].map(n => cutPay(70, n, 12)), [82, 82, 54, 54]); assert.equal(cutPay(0, 5, 9), 9);              // 小费不折：只有底薪、提成、奖金打六折
for (const bad of [null, 5, {d: 8}, {d: 8, n: 3}]) {const s = {day: bad}; assert.deepEqual(shiftsOn(s, 8), {});}
console.log('打工工钱检查通过');
