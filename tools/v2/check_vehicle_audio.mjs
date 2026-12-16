import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate as flush} from 'node:timers/promises';
import {installFieldAudio, makeVehicleAudio} from '../../v2/vehicle_audio.js';

// 走正式调音台和声场逻辑，拦截 Web Audio 输出，不向扬声器播放。
const button = new EventTarget(), win = new EventTarget(), prefs = new Map();
Object.assign(button, {classList: {toggle() {}}, setAttribute() {}});
globalThis.document = Object.assign(new EventTarget(), {
  hidden: false, documentElement: {dataset: {}}, body: {appendChild() {}},
  getElementById: id => id === 'snd' ? button : null,
  createElement: () => ({style: {}, append() {}, querySelector: () => ({}), lastChild: {}}),
});
globalThis.localStorage = {getItem: key => prefs.get(key), setItem: (k,v) => prefs.set(k,v)};
globalThis.addEventListener = win.addEventListener.bind(win);
globalThis.dispatchEvent = win.dispatchEvent.bind(win);
globalThis.navigator ??= {};
const emit = (target, name) => target.dispatchEvent(new Event(name));

const loads = [], started = [];
globalThis.fetch = async url => {
  const bytes = readFileSync(new URL('../../v2/' + url, import.meta.url));
  const clip = url.split('/').pop();
  loads.push(clip);
  return {ok: true, arrayBuffer: () => ({clip, bytes})};
};
let contexts = 0;
function node(...params) {
  const output = {connect(next) {this.next = next; return next;}};
  for (const key of params) output[key] = {value: 0, setTargetAtTime(v) {this.value = v;}};
  return output;
}
class AudioContext {
  constructor() {contexts++; this.currentTime = 0; this.destination = {}; this.state = 'suspended';}
  createGain() {return node('gain');}
  createAnalyser() {return {...node(), getFloatTimeDomainData() {}};}
  createDynamicsCompressor() {return node('threshold','knee','ratio','attack','release');}
  createBiquadFilter() {return node('Q','frequency');}
  createStereoPanner() {return node('pan');}
  createOscillator() {assert.fail('不得启用旧合成引擎');}
  async decodeAudioData({clip, bytes}) {
    assert.equal(bytes.toString('ascii',0,4),'OggS',clip);
    return {clip, duration: 1};
  }
  createBufferSource() {
    return {...node('playbackRate'), start() {started.push(this);}, stop(at) {this.stopAt = at;}};
  }
  async resume() {this.state = 'running';}
  async suspend() {this.state = 'suspended';}
}
globalThis.window = Object.assign(win,{AudioContext});
const drive = {vehicle:'bike', carModelId:'lambo', S:{on:true,v:10}};
const ctx = {drive, getMode: () => 'drive', onFrame: []};
const audio = makeVehicleAudio(ctx,drive), field = installFieldAudio(ctx);
const tick = () => ctx.onFrame.forEach(f => f(.2));
const motorSources = () => started.filter(s => s.buffer.clip === 'motor.ogg');
assert.equal(makeVehicleAudio(ctx,drive),audio);
assert.equal(contexts,0,'用户操作前不创建音频上下文');
emit(win,'keydown');
await flush();
assert.equal(contexts,1);
assert.deepEqual(audio.state().loops,['street'],'骑电动车保留路噪，不继承车库中跑车的引擎声');
assert(!loads.includes('motor.ogg'));
assert(started.some(s => s.loop && s.buffer.clip === 'street.ogg'));

drive.vehicle = 'car';
drive.S.v = 0;
tick();
await flush();
const motor = motorSources()[0];
assert.equal(audio.state().type,'recording');
assert(motor.loop);
assert.equal(motor.next.next, field.bus('ride'));
assert.equal(motor.playbackRate.value,.9);
assert.equal(motor.next.gain.value,.23);
// 取代旧转速和振荡频率断言。测试倒车、怠速、速度变化及高速限幅。
for (let v = -100; v <= 100; v += .5) {
  drive.S.v = v;
  tick();
  const s = audio.state(), speed = Math.min(1,Math.abs(v)/29);
  assert.equal(s.speed,v);
  assert(Math.abs(motor.playbackRate.value - (.9+.43*speed)) < 1e-9);
  assert(Math.abs(motor.next.gain.value - (.23+.26*speed)) < 1e-9);
  assert.equal(s.mix.motor.level,motor.next.gain.value);
}
drive.carModelId = 'evmini';
drive.S.v = 0;
emit(win,'keydown');
tick();
assert.equal(motor.playbackRate.value,.9,'实录按车速变调，按键本身不拉高转速');
assert.equal(motorSources().length,1,'换车不叠加引擎录音');
assert.equal(contexts,1);
drive.S.on = false;
tick();
assert(!audio.state().loops.includes('motor'));
assert.equal(motor.next.gain.value,0);
assert(motor.stopAt > 0,'熄火应淡出并停止旧声源');
drive.S.on = true;
tick();
await flush();
assert.equal(motorSources().length,2);
assert.equal(loads.filter(k => k === 'motor.ogg').length,1,'重新启动复用缓存');

function sound(live) {
  const s = audio.state();
  assert.equal(s.context,live?'running':'suspended');
  assert.equal(s.gain,live ? .84 : 0);
  assert.equal(!!field.context(),live);
}
emit(button,'click');
emit(win,'keydown');
sound(false);
assert.equal(prefs.get('xm.citySound'),'0');
emit(button,'click');
sound(true);
assert.equal(prefs.get('xm.citySound'),'1');
document.hidden = true;
emit(document,'visibilitychange');
emit(win,'keydown');
sound(false);
document.hidden = false;
emit(document,'visibilitychange');
sound(true);
emit(win,'pagehide');
assert.equal(audio.state().context,'suspended');
assert.equal(audio.state().gain,0);
emit(win,'pageshow');
sound(true);
assert.equal(contexts,1,'页面恢复后继续使用共享上下文');
assert.equal(motorSources().length,2,'切换页面和静音均不重复启动声源');
console.log(JSON.stringify({speedSamples:401,contexts,recording:true,bikeNoEngine:true,restart:true,mute:true,visibility:true,pageResume:true}));
