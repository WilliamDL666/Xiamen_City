import {levels,trim} from './sound_desk.js?v=1012';
// 影院 / 影音室 / KTV 的影音播放（玩法设计）
// · 内容表 MEDIA：只放游戏自带、开放授权（CC BY / CC0）的影片和伴奏，文件在 assets/media/，清单在 mediadata.js
// · 按需加载：点了播放才建 <video>（preload="none"），开局不加载任何影音文件
// · 贴银幕：player.texture 是 three.js 的 VideoTexture，直接当 emissiveMap 用；player.video 也可以放进 DOM 浮层
// · 声音随距离：update(dt, 距离, 在不在房间里)；走出房间自动暂停，回来接着放
// · 测试画面：内容还没下载时，用本地 canvas 生成一段带测试音的「视频」（captureStream），走的是同一套 <video> + VideoTexture 流程
export const MEDIA_DIR = '../assets/media/';
// 影片：{id, title, sub, file, dur 秒, author, license, url}；歌曲：{id, title, file, dur, author, license, url, lyrics: [[秒, '歌词'], ...]}
import {FILMS, SONGS, MEDIA_CREDITS} from './mediadata.js?v=1012';   // 内容表（用户 2026-11-30 同意下载）
export const MEDIA = {films: FILMS, songs: SONGS, credits: MEDIA_CREDITS};
export const TEST_FILM = {id: 'test', title: '测试画面', sub: '本地生成 · 20 秒', dur: 20, test: true};

export function makePlayer(THREE, opt = {}) {
  const W = opt.w || 640, H = opt.h || 360, R0 = opt.near || 4, R1 = opt.far || 14;   // R0 以内满音量，R1 以外静音
  let video = null, tex = null, item = null, autoPaused = false, ended = null, testStop = null, vol = 1, master = opt.volume ?? .8;
  // 没在放的时候银幕上显示的「待机画面」
  const idleC = document.createElement('canvas'); idleC.width = W; idleC.height = H;
  {const q = idleC.getContext('2d'); q.fillStyle = '#0c0d12'; q.fillRect(0, 0, W, H); q.fillStyle = 'rgba(255,255,255,.55)'; q.font = `bold ${Math.round(H / 12)}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.fillText(opt.idleText || '影片待机中', W / 2, H / 2);}
  const idleT = new THREE.CanvasTexture(idleC); idleT.colorSpace = THREE.SRGBColorSpace;

  function ensureVideo() {
    if (video) return video;
    video = document.createElement('video');
    Object.assign(video, {preload: 'none', playsInline: true, crossOrigin: 'anonymous', loop: false});
    video.setAttribute('playsinline', ''); video.style.display = 'none';
    video.addEventListener('ended', () => {const f = ended, it = item; item = null; if (f) f(it, false);});
    tex = new THREE.VideoTexture(video); tex.colorSpace = THREE.SRGBColorSpace;
    return video;
  }
  // 测试画面：彩条 + 跑动的圆点 + 计时，配一个每秒响一下的测试音（WebAudio → MediaStream），时长 dur 秒
  function testStream(dur) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'), t0 = performance.now();
    const bars = ['#f5f5f5', '#f2d54b', '#5fd0d8', '#5fca6a', '#d45fc8', '#e2503c', '#3f5fd8'];
    let raf = 0;
    const draw = () => {const t = (performance.now() - t0) / 1000;
      bars.forEach((b, i) => {q.fillStyle = b; q.fillRect(i * W / 7, 0, W / 7 + 1, H * .66);});
      q.fillStyle = '#14151a'; q.fillRect(0, H * .66, W, H * .34);
      q.fillStyle = '#ff7a45'; q.beginPath(); q.arc((t * 120) % W, H * .83, 14, 0, 7); q.fill();
      q.fillStyle = '#fff'; q.font = `bold ${Math.round(H / 11)}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.fillText('测试画面 · ' + Math.min(dur, t).toFixed(1) + ' / ' + dur + ' 秒', W / 2, H * .36);
      raf = requestAnimationFrame(draw);};
    draw();
    const vs = c.captureStream(30), tracks = [...vs.getVideoTracks()];
    let ac = null, osc = null, beep = 0;
    try {ac = new (window.AudioContext || window.webkitAudioContext)(); const dst = ac.createMediaStreamDestination(), g = ac.createGain(); osc = ac.createOscillator(); osc.frequency.value = 660; g.gain.value = 0; osc.connect(g); g.connect(dst); osc.start();
      beep = setInterval(() => {const n = ac.currentTime; g.gain.setValueAtTime(.2, n); g.gain.exponentialRampToValueAtTime(.001, n + .15);}, 1000);
      tracks.push(...dst.stream.getAudioTracks());} catch (e) {}
    const endT = setTimeout(() => {if (item && item.test && video) video.dispatchEvent(new Event('ended'));}, dur * 1000);
    testStop = () => {cancelAnimationFrame(raf); clearInterval(beep); clearTimeout(endT); tracks.forEach(t => t.stop()); try {osc && osc.stop(); ac && ac.close();} catch (e) {} testStop = null;};
    return new MediaStream(tracks);
  }
  const gain=()=>master*vol*levels.music*trim(item?.id);
  const applySound=()=>{if(video&&item){video.volume=gain();video.muted=document.hidden||document.documentElement.dataset.citySound==='off'}};
  const api = {
    get texture() {return item && tex ? tex : idleT;},          // 贴银幕用：在放就是视频，不在放是待机画面
    get video() {return video;},
    get item() {return item;},
    get playing() {return !!(item && video && !video.paused);},
    get time() {return video && item ? (item.test ? Math.min(item.dur, video.currentTime) : video.currentTime) : 0;},
    get duration() {return item ? (item.test ? item.dur : (video && isFinite(video.duration) ? video.duration : item.dur || 0)) : 0;},
    // 开始放：返回 Promise（浏览器不让自动出声时会失败，失败就静音再放）；onEnd(item, early) 在放完或被停掉时调用
    play(it, onEnd) {
      api.stop(true); addEventListener('xm-audiochange',applySound);document.addEventListener('visibilitychange',applySound);const v = ensureVideo(); item = it; ended = onEnd || null; autoPaused = false;
      if (it.test) {v.removeAttribute('src'); v.srcObject = testStream(it.dur || 20);}
      else {v.srcObject = null; v.src = MEDIA_DIR + it.file; v.preload = 'auto';}
      applySound(); if (!it.test) {try {v.currentTime = 0;} catch (e) {}}
      return v.play().catch(() => {v.muted = true; return v.play().catch(() => {});});
    },
    pause() {if (video && item) video.pause();},
    resume() {if (video && item) video.play().catch(() => {});},
    toggle() {if (!video || !item) return; if (video.paused) api.resume(); else api.pause();},
    seek(t) {if (video && item && !item.test) video.currentTime = Math.max(0, t);},
    setVolume(v) {master = Math.max(0, Math.min(1, v)); if (video) video.volume = gain();},
    // 停掉：quiet = 不触发 onEnd（换片时用）；否则当成「提前离场」回调
    stop(quiet) {
      removeEventListener('xm-audiochange',applySound);document.removeEventListener('visibilitychange',applySound);if (testStop) testStop();
      const f = ended, it = item; item = null; ended = null; autoPaused = false;
      if (video) {video.pause(); video.removeAttribute('src'); video.srcObject = null; try {video.load();} catch (e) {}}
      if (!quiet && f && it) f(it, true);
    },
    // 每帧：dist = 听的人离银幕多远（米）；inRoom = 还在不在影厅 / 房间里
    update(dt, dist, inRoom = true) {
      if (!video || !item) return;
      vol = dist === undefined ? 1 : Math.max(0, Math.min(1, 1 - (dist - R0) / (R1 - R0)));
      video.volume = gain();
      if (!inRoom && !video.paused) {video.pause(); autoPaused = true;}
      else if (inRoom && autoPaused) {autoPaused = false; video.play().catch(() => {});}
    },
  };
  return api;
}

// 内容表里能放的影片：有正式内容就用正式的；网址带 ?mediatest 时加一段测试画面（内容下载前跑通流程用）
// where：'mall' 商场影城 / 'home' 帝景苑影音室；不传就是全部
export function filmList(where) {
  const test = /[?&]mediatest\b/.test(location.search);
  const fl = where ? MEDIA.films.filter(f => f.where === where) : MEDIA.films;
  return test ? [...fl, TEST_FILM] : fl;
}

// ---------------- 致谢：底部致谢行追加一句，点「影音致谢」看每部片、每首曲的完整署名（CC BY 要求署名） ----------------
export function showMediaCredits() {
  let el = document.getElementById('xmcred');
  if (!el) {
    el = document.createElement('div'); el.id = 'xmcred';
    el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;width:min(720px,calc(100vw - 40px));max-height:80vh;overflow:auto;padding:18px 22px;border-radius:18px;background:var(--card,#fffdf8);color:var(--cink,#2b2a33);box-shadow:0 18px 50px rgba(30,40,70,.35);font:13px/1.8 "Microsoft YaHei",sans-serif';
    el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:17px">影音致谢</b><button style="border:0;background:var(--acc,#ff7a45);color:#fff;border-radius:999px;padding:4px 14px;font:inherit;cursor:pointer">关闭</button></div>'
      + '<div style="color:var(--cdim,#6b6a75);margin-bottom:6px">游戏里的影片和 KTV 伴奏都是开放授权作品（Creative Commons），感谢原作者。KTV 歌词为本游戏原创。</div>'
      + MEDIA.credits.map(c => `<div style="padding:4px 0;border-top:1px dashed rgba(0,0,0,.12)">${c.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</div>`).join('')
      + '<div style="margin-top:8px;color:var(--cdim,#6b6a75)">授权说明：CC BY 4.0 https://creativecommons.org/licenses/by/4.0/</div>';
    el.querySelector('button').onclick = () => {el.style.display = 'none';};
    document.body.appendChild(el);
    addEventListener('keydown', e => {if (e.code === 'Escape' && el.style.display !== 'none') el.style.display = 'none';});
  }
  el.style.display = 'block';
}
{const hook = () => {const c = document.getElementById('credit'); if (!c || c.querySelector('.xmc')) return;
  const s = document.createElement('span'); s.className = 'xmc'; s.style.cssText = 'pointer-events:auto;cursor:pointer';
  s.innerHTML = ' · 影片：Blender Foundation · 音乐：Kevin MacLeod（CC BY 4.0）· <u>影音致谢</u>'; s.onclick = showMediaCredits; c.appendChild(s);};
  if (typeof document !== 'undefined') {if (document.readyState === 'loading') addEventListener('DOMContentLoaded', hook); else hook();}}
