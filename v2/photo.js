// 拍照模式（外包任务书 2 · 2026-12-03）：按 K 进/退出；1–4 切滤镜；滚轮远近；空格拍照
//   照片存 IndexedDB（库 xm_photos，最多 60 张，超了删最旧的）；手机「相册」App 读同一份库
//   对外：ctx.photo = {on, open, close, toggle, all, get, del, count, ready, EVT}
//   发事件 ctx.emit('photo', {where, filter})（以后成就「邮轮摄影师」用）
const DB = 'xm_photos', STORE = 'photos', MAX = 60;
// 滤镜：name 显示用，css 同时加在画布和照片上
const FILTERS = [
  {k: 'none', n: '原图', css: ''},
  {k: 'warm', n: '暖阳', css: 'sepia(.25) saturate(1.2)'},
  {k: 'film', n: '胶片', css: 'contrast(1.1) saturate(.9) sepia(.15)'},
  {k: 'mono', n: '黑白', css: 'grayscale(1)'},
];
// 进拍照时藏起来的 HUD（退出按原值还原；原来就藏着的不会变显示）
const HUD = ['#brand', '#where', '#bar', '#help', '#cross', '#speed', '#credit', '#toast', '#hudR', '#qtrack', '#mini', '#gphone', '#xphbg', '#gshop'];

// ---------- IndexedDB ----------
let dbP = null;
function db() {
  if (dbP) return dbP;
  dbP = new Promise((res, rej) => {
    let r; try {r = indexedDB.open(DB, 1);} catch (e) {rej(e); return;}
    r.onupgradeneeded = () => {const d = r.result; if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, {keyPath: 'id', autoIncrement: true});};
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbP;
}
function req(r) {return new Promise((res, rej) => {r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);});}
async function dbAll() {try {const d = await db(); return await req(d.transaction(STORE, 'readonly').objectStore(STORE).getAll());} catch (e) {return [];}}
async function dbPut(rec) {const d = await db(); return req(d.transaction(STORE, 'readwrite').objectStore(STORE).add(rec));}
async function dbDel(id) {const d = await db(); return req(d.transaction(STORE, 'readwrite').objectStore(STORE).delete(id));}
async function dbTrim() {   // 超过 MAX 张就删最旧的（id 自增，id 小 = 旧）
  const a = await dbAll(); if (a.length <= MAX) return;
  a.sort((x, y) => x.id - y.id);
  for (let k = 0; k < a.length - MAX; k++) await dbDel(a[k].id);
}

// ---------- 声音：WebAudio 合成一声「咔嚓」 ----------
let ac = null;
function shutter() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const t = ac.currentTime;
    // 第一下：短促的噪声（快门帘）
    const buf = ac.createBuffer(1, ac.sampleRate * .05, ac.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 3);
    const src = ac.createBufferSource(); src.buffer = buf;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 1.2;
    const g1 = ac.createGain(); g1.gain.setValueAtTime(.5, t); g1.gain.exponentialRampToValueAtTime(.001, t + .05);
    src.connect(bp); bp.connect(g1); g1.connect(ac.destination); src.start(t);
    // 第二下：闷一点的回弹
    const o = ac.createOscillator(), g2 = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(210, t + .045); o.frequency.exponentialRampToValueAtTime(120, t + .12);
    g2.gain.setValueAtTime(.16, t + .045); g2.gain.exponentialRampToValueAtTime(.001, t + .14);
    o.connect(g2); g2.connect(ac.destination); o.start(t + .045); o.stop(t + .16);
  } catch (e) {}
}

export function makePhoto(ctx) {
  const P = {
    on: false, ready: false, thumbs: [],      // 最近拍的照片（方便别处用）
    open, close, toggle: () => (P.on ? close() : open()), all: dbAll, get: id => dbAll().then(a => a.find(x => x.id === id)), del: dbDel, count: () => dbAll().then(a => a.length),
    FILTERS, MAX, db,   // 给手机相册用
  };
  ctx.photo = P;

  // ---------- 界面 ----------
  let frameEl = null, tipEl = null, flashEl = null, thumbEl = null, cv = null;
  let fi = 0, camBack = null, cvFilter0 = '', hudSaved = [];

  function build() {
    if (frameEl) return;
    frameEl = document.createElement('div'); frameEl.id = 'xph'; frameEl.style.display = 'none';
    frameEl.innerHTML = '<i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>'
      + '<div class="ft"><span class="k">空格</span> 拍照 · <span class="k">1–4</span> 滤镜 · <span class="k">滚轮</span> 远近 · <span class="k">K / Esc</span> 退出</div>'
      + '<div class="fl"><b></b><span></span></div>';
    document.body.appendChild(frameEl);
    flashEl = document.createElement('div'); flashEl.id = 'xphflash'; document.body.appendChild(flashEl);
    thumbEl = document.createElement('div'); thumbEl.id = 'xphthumb'; document.body.appendChild(thumbEl);
  }
  function setFl() {if (!frameEl) return; const f = FILTERS[fi]; frameEl.querySelector('.fl b').textContent = f.n; frameEl.querySelector('.fl span').textContent = '点击画面可锁定鼠标转头';}

  // ---------- 滤镜：原调色 + 拍照滤镜叠在一起（退出还原） ----------
  function baseFilter() {return cv ? cvFilter0 : '';}
  function applyFilter() {
    if (!cv) return;
    const f = FILTERS[fi].css, b = baseFilter();
    cv.style.filter = [b, f].filter(Boolean).join(' ');
  }

  // ---------- 相机：借 __v2 切到 fly（OrbitControls 能转能滚轮缩放），但位置不跳 ----------
  function camOn() {
    const V = window.__v2; if (!V || !V.camera || !V.controls) return;
    const c = V.camera, k = V.controls;
    camBack = {mode: V.ctx && V.ctx.getMode ? V.ctx.getMode() : 'fly', pos: c.position.clone(), tgt: k.target.clone(), fov: c.fov, min: k.minDistance, max: k.maxDistance};
    if (camBack.mode !== 'fly') {
      V.setMode('fly');                       // 会重置相机，下面马上拉回来
      c.position.copy(camBack.pos);
      const dir = new (c.position.constructor)(); c.getWorldDirection(dir);
      if (!dir.lengthSq()) dir.set(0, -.2, -1);
      k.target.copy(camBack.pos).add(dir.multiplyScalar(90));
      k.update();
    }
    k.enabled = true;
    k.minDistance = 12; k.maxDistance = 2600;   // 「现有相机允许的范围」里稍微放近一点，方便拍特写
  }
  function camOff() {
    const V = window.__v2; if (!V || !camBack) return;
    const c = V.camera, k = V.controls;
    const pos = c.position.clone(), tgt = k.target.clone();
    k.minDistance = camBack.min; k.maxDistance = camBack.max;
    if (camBack.mode !== 'fly' && V.setMode) {
      // 切回走/开车模式时 main.js 会按 controls.target 重新落人（walkAt），先把玩家位置记下来，切完还原，免得被传送
      const P0 = V.P || ctx.__P, save = P0 ? {x: P0.x, z: P0.z, y: P0.y, yaw: P0.yaw, pitch: P0.pitch} : null;
      V.setMode(camBack.mode);
      if (save && P0) {P0.x = save.x; P0.z = save.z; P0.y = save.y; P0.yaw = save.yaw; if (save.pitch !== undefined) P0.pitch = save.pitch;}
    }
    c.position.copy(pos); k.target.copy(tgt); k.update();
    if (camBack.fov) {c.fov = camBack.fov; c.updateProjectionMatrix();}
    camBack = null;
  }

  // ---------- 进 / 出 ----------
  function open() {
    if (P.on) return;
    if (busy()) {toast('现在不能拍照', '开车、坐地铁或手机打开的时候'); return;}
    build();
    cv = document.querySelector('canvas'); if (!cv) return;
    P.on = true;
    cvFilter0 = cv.style.filter || '';
    // 藏 HUD（记原值）
    hudSaved = [];
    for (const sel of HUD) {const el = document.querySelector(sel); if (!el) continue; hudSaved.push([el, el.style.visibility, el.style.display]); el.style.visibility = 'hidden';}
    frameEl.style.display = 'block';
    fi = 0; setFl(); applyFilter(); camOn();
  }
  function close() {
    if (!P.on) return;
    P.on = false;
    for (const [el, v, d] of hudSaved) {el.style.visibility = v; el.style.display = d;}
    hudSaved = [];
    if (frameEl) frameEl.style.display = 'none';
    if (thumbEl) thumbEl.classList.remove('on');
    if (cv) cv.style.filter = cvFilter0;
    camOff();
    document.exitPointerLock && document.exitPointerLock();
  }
  function busy() {
    const V = window.__v2, m = V && V.ctx && V.ctx.getMode ? V.ctx.getMode() : null;
    if (m === 'drive' || m === 'bike') return true;              // 开车 / 骑车
    if (ctx.phoneUI && ctx.phoneUI.open) return true;            // 手机开着
    if (ctx.metroRide && ctx.metroRide.R && ctx.metroRide.R.aboard) return true;   // 坐地铁
    if (ctx.cutscene) return true;                               // 过场
    return false;
  }

  // ---------- 拍照 ----------
  async function shoot() {
    if (!P.on || !cv) return;
    // 拍的就是画布当前画面；万一尺寸对不上先同步一下（照 __v2.snap 的做法）
    const f = FILTERS[fi];
    const sw = cv.width, sh = cv.height; if (!sw || !sh) return;
    const w = 1280, h = Math.max(1, Math.round(sh / sw * 1280));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const filt = [baseFilter(), f.css].filter(Boolean).join(' ');
    if (filt) g.filter = filt;
    try {g.drawImage(cv, 0, 0, w, h);} catch (e) {return;}
    let data = '';
    try {data = c.toDataURL('image/jpeg', .85);} catch (e) {return;}
    if (!data || data.length < 200) return;
    // 闪光 + 咔嚓
    if (flashEl) {flashEl.classList.remove('on'); void flashEl.offsetWidth; flashEl.classList.add('on');}
    shutter();
    // 地名、时间
    let where = '厦门';
    try {
      const V = window.__v2, c0 = V && V.camera;
      if (ctx.whereAmI) {const p = V && V.P; where = ctx.whereAmI(p ? p.x : (c0 ? c0.position.x : 0), p ? p.z : (c0 ? c0.position.z : 0)) || '厦门';}
    } catch (e) {}
    const now = Date.now();
    let gameTime = '';
    try {const G = ctx.game && ctx.game.S; if (G && G.day != null) gameTime = '第 ' + (G.day + 1) + ' 天';} catch (e) {}
    const rec = {time: now, gameTime, where, filter: f.k, data};
    try {await dbPut(rec); await dbTrim();} catch (e) {console.error('照片存库', e);}
    // 右下角小缩略图，约 2 秒
    if (thumbEl) {thumbEl.innerHTML = '<img src="' + data + '" alt="">'; thumbEl.classList.add('on'); clearTimeout(thumbEl._t); thumbEl._t = setTimeout(() => thumbEl.classList.remove('on'), 2000);}
    try {ctx.emit && ctx.emit('photo', {where, filter: f.k});} catch (e) {}
  }

  // ---------- 键盘 / 滚轮 / 点击锁鼠标 ----------
  addEventListener('keydown', e => {
    if (e.code === 'KeyK' && !e.repeat && !/^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) {
      if (!P.on) {if (!busy()) {e.preventDefault(); e.stopImmediatePropagation(); open();}}
      else {e.preventDefault(); e.stopImmediatePropagation(); close();}
      return;
    }
    if (!P.on) return;
    if (e.code === 'Escape' || e.code === 'KeyK') {e.preventDefault(); e.stopImmediatePropagation(); close();}
    else if (e.code === 'Space') {e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) shoot();}
    else if (/^Digit[1-4]$/.test(e.code)) {e.preventDefault(); e.stopImmediatePropagation(); fi = +e.code.slice(5) - 1; setFl(); applyFilter();}
  }, true);
  // 滚轮：fly 模式下 main.js 自己的 wheel 会处理远近；这里只在非 fly 兜底（拍照期间相机在 fly，一般用不到）
  addEventListener('wheel', e => {if (P.on && window.__v2 && !(window.__v2.controls && window.__v2.controls.enabled)) e.preventDefault();}, {passive: false});
  // 点画面锁鼠标：和步行一样，能锁就锁，锁不上按住拖动转头（OrbitControls 自己也有）
  addEventListener('click', e => {if (!P.on) return; const V = window.__v2; if (V && V.camera && e.target === cv) {try {const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => {});} catch (er) {}}});

  // 库就绪标记
  db().then(() => {P.ready = true;}).catch(() => {});
  return P;
}
