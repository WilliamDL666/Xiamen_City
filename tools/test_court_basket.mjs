import assert from 'node:assert/strict';
import { basketball } from '../v2/court_basket_rules.js';
const still = { x: 0, z: 0 };
function tick(m, n, d = still) {
  for (let i = 0; i < n; i++) m.step(1 / 60, d);
}
function hit(m, key) {
  m.input('Key' + key, true, still);
  m.input('Key' + key, false, still);
}
{
  const m = basketball('three', () => 0.8);
  assert.equal(m.actors.length, 6);
  hit(m, 'J');
  assert.equal(m.flight.kind, 'pass');
  tick(m, 60);
  assert.equal(m.holder.team, 0);
  assert.notEqual(m.selected.i, 0);
  tick(m, 820);
  assert.equal(m.attack, false);
  assert.ok(m.shotClock > 13.9 && m.shotClock <= 14);
}
{
  const m = basketball('free');
  tick(m, 72, { x: 0, z: -1 });
  hit(m, 'I');
  assert.equal(m.flight.kind, 'dunk');
  tick(m, 71);
  assert.equal(m.score[0], 2);
  assert.equal(m.dunks, 1);
}
{
  const m = basketball('arc');
  m.input('KeyK', true, still);
  tick(m, 36);
  m.input('KeyK', false, still);
  tick(m, 120);
  assert.equal(m.threes, 1);
  assert.equal(m.score[0], 3);
  assert.equal(m.selected.x, -5.15);
  tick(m, 3600);
  assert.ok(m.end);
  assert.ok(m.elapsed <= 60.1);
}
for (const mode of ['three', 'duel', 'arc', 'free']) {
  let seed = 22;
  const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const m = basketball(mode, next);
  for (let i = 0; i < 11600 && !m.end; i++) {
    const dir = { x: Math.sin(i * 0.04), z: Math.cos(i * 0.02), run: i % 20 < 12 };
    if (i % 16 === 0) hit(m, ['J', 'L', 'Q', 'I'][Math.floor(next() * 4)]);
    if (i % 72 === 0) m.input('KeyK', true, dir);
    if (i % 72 === 36) m.input('KeyK', false, dir);
    m.step(1 / 60, dir);
    assert.ok(!!m.holder !== !!m.flight);
    for (const a of m.actors) assert.ok(Number.isFinite(a.x + a.z + a.yaw + a.stamina));
  }
  assert.equal(m.end, mode !== 'free');
}
console.log('篮球对战、扣篮、换球权、三分和四种模式连续输入通过');
