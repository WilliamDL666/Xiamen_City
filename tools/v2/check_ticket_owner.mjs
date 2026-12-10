import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// 使用实际票窗API与索道归属getter，验证共用面板不会互相关闭。
const game = readFileSync('v2/game.js', 'utf8'), marks = readFileSync('v2/xmmarks.js', 'utf8');
const apiText = /ctx\.ticketUI = (\{[^\n]+\});/.exec(game)[1];
const cableText = /const tk = (\{get open\(\)[^\n]+\});/.exec(marks)[1];
const build = new Function('tkOpt', 'tkOpen', 'tkClose', 'return ' + apiText);
for (const type of ['ferry', 'cable', null]) {
  let closes = 0;
  const api = build(type ? {key: type} : null, () => {}, () => closes++);
  const cable = new Function('ctx', 'return ' + cableText)({ticketUI: api});
  assert.equal(api.key, type); assert.equal(api.isOpen, !!type); assert.equal(cable.open, type === 'cable');
  if (cable.open) api.close();
  assert.equal(closes, type === 'cable' ? 1 : 0);
}
console.log('票窗归属三种状态通过：索道只认自己的票窗，轮渡和空窗口不被误关。');
