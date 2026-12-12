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

{
  const m = match();
  m.requestSub();
  assert.equal(m.owner.no, 12);
  m.requestSub(m.players[4]);
  assert.equal(m.subCount, 2);
  assert.equal(m.subWindows, 1);
  m.kick('pass');
  m.requestSub(m.players[3]);
  assert.equal(m.pending.length, 1);
  m.place('任意球', 0, 28, 0);
  assert.equal(m.subCount, 3);
  assert.equal(m.subWindows, 2);
  assert.equal(m.players.filter((p) => p.team && Math.abs(p.x - 37.23) < 0.01).length, 4);
  m.place('角球', 0, 52, 33);
  m.requestSub(m.players[2]);
  m.requestSub(m.players[1]);
  m.requestSub(m.players[5]);
  assert.equal(m.subCount, 5);
  assert.equal(m.subWindows, 3);
}
for (const [z, h] of [
  [3.66, 0],
  [0, 2.33],
]) {
  const m = match();
  m.kick('shot');
  Object.assign(m.ball, { x: 52.38, z, h, vx: 25, vz: 0, vy: 0 });
  m.step(0.016);
  assert.ok(m.ball.vx < 0);
  assert.equal(m.goals[0], 0);
}

{
  const m = match();
  m.kick('pass');
  const p = m.players[12];
  Object.assign(p, { x: 40, z: 1, yaw: Math.PI / 2, spread: 0.34 });
  Object.assign(m.ball, { x: 40, z: 1.61, vx: 0, vz: 0, vy: 0, h: 1.1 });
  m.step(0.001);
  assert.match(m.notice, /手球/);
  assert.equal(m.restart.kind, '点球');
}
{
  const m = match();
  m.restart = null;
  m.step(0.5);
  for (const p of m.players) if (p.team && !p.keeper) p.x = 0;
  const q = m.owner,
    p = m.players[12];
  Object.assign(q, { x: 31, z: 0, yaw: Math.PI / 2, vx: 7 });
  Object.assign(p, { x: 29.8, z: 0 });
  Object.assign(m.ball, { x: 31.7, z: 0 });
  m.tackle(p);
  assert.ok(p.red);
  assert.equal(m.reds[1], 1);
  assert.equal(m.cards[1], 0);
}
console.log('手球、红牌、门框反弹、人墙与换人通过');
