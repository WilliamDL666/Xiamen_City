import assert from 'node:assert/strict';
import { badminton } from '../v2/court_shuttle_rules.js';
const idle = { x: 0, z: 0 };
const keys = ['KeyJ', 'KeyI', 'KeyK', 'KeyL'];
for (const mode of ['single', 'double', 'feed']) {
  let s = 9;
  const rand = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const g = badminton(mode, rand);
  assert.equal(g.actors.length, mode === 'double' ? 4 : 2);
  const used = new Set();
  for (let i = 0; i < 60 * 420 && !g.end; i++) {
    const f = g.flight,
      a = g.selected;
    const aim = f?.a.team ? { x: f.tx - a.x, z: f.tz - a.z } : idle;
    if (f?.serve) {
      assert.ok(f.tx * f.sx < 0);
      assert.ok(f.tz * f.sz < 0);
    }
    if (i % 8 === 0) g.input(i < 2000 ? keys[(i >> 3) % 4] : 'KeyK', true, aim);
    g.step(1 / 60, aim);
    if (g.flight && !g.flight.a.team) used.add(g.flight.type);
    for (const a of g.actors) assert.ok(Number.isFinite(a.x + a.z + a.yaw + a.stamina));
  }
  assert.ok(g.end);
  if (mode === 'feed') {
    assert.equal(g.feeds, 15);
    assert.ok(g.returns > 0);
  } else {
    assert.ok(Math.max(...g.score) >= 21);
    assert.ok(g.score.includes(30) || Math.abs(g.score[0] - g.score[1]) >= 2);
  }
  console.log(mode, g.score, [...used]);
}
for (const key of keys) {
  const g = badminton('feed', () => 0.7);
  for (let i = 0; i < 150 && !g.returns; i++) {
    if (i % 5 === 0) g.input(key, true, idle);
    g.step(1 / 60, idle);
  }
  assert.equal(g.returns, 1);
  assert.equal(g.flight.type, { KeyJ: 'clear', KeyK: 'smash', KeyI: 'drop', KeyL: 'drive' }[key]);
}
{
  const g = badminton('single', () => 0.42);
  g.score[0] = g.score[1] = 29;
  g.input('KeyJ', true, idle);
  for (let i = 0; i < 600 && !g.end; i++) g.step(1 / 60, idle);
  assert.ok(g.end);
  assert.ok(g.score.includes(30));
}
console.log('单打、双打、四种击球、多球训练和 30 分封顶通过');
