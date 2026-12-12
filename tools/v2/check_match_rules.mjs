import { match } from '../../v2/football_rules.js';
import assert from 'node:assert/strict';
for (const [x, z, result] of [
  [53, 10, '球门球'],
  [-53, 6, '角球'],
  [1, 35, '界外球'],
  [53, 0, '开球'],
]) {
  const m = match();
  m.kick('pass');
  Object.assign(m.ball, { x, z, vx: 0, vz: 0 });
  m.step(0.01);
  assert.equal(m.restart.kind, result);
  assert.equal(m.goals[0], Number(!z));
}
{
  const m = match(),
    p = m.players[8];
  p.x = 48;
  p.z = -2;
  m.kick('pass', 1, 0);
  Object.assign(m.ball, { x: 48, z: -2, vx: 0, vz: 0 });
  m.step(0.01);
  assert.equal(m.restart.kind, '间接任意球');
}
{
  const m = match(),
    p = m.players[9],
    q = m.players[12];
  for (let i = 0; i < 2; i++) {
    m.restart = null;
    m.owner = p;
    Object.assign(p, { x: 40, z: 1, yaw: Math.PI / 2 });
    q.x = 38.8;
    q.z = 1;
    m.step(0.5);
    Object.assign(q, { x: 38.8, z: 1, wait: 0 });
    m.tackle(q);
    assert.equal(m.restart.kind, '点球');
  }
  assert.equal(q.red, true);
}
const m = match();
for (let i = 0; i <= 18000; i++) m.step(1 / 60);
assert.equal(m.time, 300);
assert.ok(m.end);
assert.equal(m.half, 2);
assert.ok(m.shots[1] > 0);
assert.ok(m.players.every((p) => Number.isFinite(p.x + p.z)));
console.log('11 对 11 · 判罚与全场计时通过');
