import {audioOut} from './sound_desk.js?v=1012';
import {makeDrone} from './drone.js?v=1012';
import {makePostcards} from './postcards.js?v=1012';
// 拍照模式（外包任务书 2 · 2026-12-03；任务书 9 收尾：连弹窗一起藏、相册缩略图、G 九宫格）
//   按 K 进/退出；1–4 切滤镜；G 九宫格；滚轮远近；空格拍照
//   照片存 IndexedDB（库 xm_photos，最多 60 张，超了删最旧的）；手机「相册」App 读同一份库
//   库版本 2：原图还在 photos store；另开一个 thumbs store，只放宽 320 的缩略图和地名、时间、滤镜
//   相册网格只读缩略图，点开大图时才读那一张原图；旧照片没有缩略图，打开相册时自动补做
//   对外：ctx.photo = {on, open, close, toggle, all, get, del, count, album, ensureThumbs, ready, FILTERS, MAX, db}
//   发事件 ctx.emit('photo', {where, filter})（成就「随手拍」等用）
const DB = 'xm_photos', STORE = 'photos', TSTORE = 'thumbs', DBV = 2, MAX = 60;
const THUMB_W = 320, THUMB_Q = .75;   // 缩略图宽 320、JPEG 质量 0.75（任务书 9）
// 滤镜：name 显示用，css 同时加在画布和照片上
const FILTERS = [
  {k: 'none', n: '原图', css: ''},
  {k: 'warm', n: '暖阳', css: 'sepia(.25) saturate(1.2)'},
  {k: 'film', n: '胶片', css: 'contrast(1.1) saturate(.9) sepia(.15)'},
  {k: 'mono', n: '黑白', css: 'grayscale(1)'},
];
// 进拍照时藏起来的 HUD（退出按原值还原；原来就藏着的不会变显示）
//   任务书 9 补的十样（都逐个查过）：
//   #gstamp 盖章弹窗、#qdone 任务完成横幅、#gday「新的一天」、#gprompt「按 F」互动提示、#qarrow 任务指路箭头、
//   #xmtut 新手教学卡、#xtip 一次性小提示、#xent 入口引导、#gtk 轮渡/索道售票窗口、#gst 体力条（在 #hudR 里，加一道保险）
const HUD = ['#brand', '#where', '#bar', '#help', '#cross', '#speed', '#credit', '#toast', '#hudR', '#qtrack', '#mini', '#gphone', '#xphbg', '#gshop',
  '#gstamp', '#qdone', '#gday', '#gprompt', '#qarrow', '#xmtut', '#xtip', '#xent', '#gtk', '#gst'];

// ---------- IndexedDB（版本 2：原图 photos store 不动，只多一个 thumbs） ----------
let dbP = null;
function db() {
  if (dbP) return dbP;
  dbP = new Promise((res, rej) => {
    let r; try {r = indexedDB.open(DB, DBV);} catch (e) {rej(e); return;}
    r.onupgradeneeded = () => {   // 从版本 1 升级：photos 已经有了，只新建 thumbs（原图一张都不动）
      const d = r.result;
      if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, {keyPath: 'id', autoIncrement: true});
      if (!d.objectStoreNames.contains(TSTORE)) d.createObjectStore(TSTORE, {keyPath: 'id'});
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbP;
}
function req(r) {return new Promise((res, rej) => {r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);});}
async function dbAll() {try {const d = await db(); return await req(d.transaction(STORE, 'readonly').objectStore(STORE).getAll());} catch (e) {return [];}}
async function dbGet(id) {try {const d = await db(); return await req(d.transaction(STORE, 'readonly').objectStore(STORE).get(id));} catch (e) {return null;}}
async function dbPut(rec) {const d = await db(); return new Promise((resolve,reject)=>{const tx=d.transaction(STORE,'readwrite');let id;const r=tx.objectStore(STORE).add(rec);r.onsuccess=()=>{id=r.result;};tx.oncomplete=()=>resolve(id);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
async function dbKeys() {try {const d = await db(); return await req(d.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys());} catch (e) {return [];}}
async function thAll() {try {const d = await db(); return await req(d.transaction(TSTORE, 'readonly').objectStore(TSTORE).getAll());} catch (e) {return [];}}
async function thPut(t) {const d = await db(); return req(d.transaction(TSTORE, 'readwrite').objectStore(TSTORE).put(t));}
// 删一张照片：原图和缩略图一起删（任务书 9 验收 5）
async function delBoth(id) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction([STORE, TSTORE], 'readwrite');
    t.objectStore(STORE).delete(id); t.objectStore(TSTORE).delete(id);
    t.oncomplete = () => res(); t.onerror = () => rej(t.error);
  });
}
async function dbTrim() {   // 超过 MAX 张就删最旧的（id 自增，id 小 = 旧）；原图、缩略图一起删
  const ks = (await dbKeys()).sort((a, b) => a - b);
  if (ks.length <= MAX) return;
  const d = await db();
  const t = d.transaction([STORE, TSTORE], 'readwrite');
  for (let k = 0; k < ks.length - MAX; k++) {t.objectStore(STORE).delete(ks[k]); t.objectStore(TSTORE).delete(ks[k]);}
  await new Promise((res, rej) => {t.oncomplete = () => res(); t.onerror = () => rej(t.error);});
}

// ---------- 缩略图 ----------
function thumbMake(src, sw, sh) {   // 从画布/图片缩到宽 320，返回 JPEG dataURL
  try {
    const w = THUMB_W, h = Math.max(1, Math.round(sh / Math.max(1, sw) * w));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(src, 0, 0, w, h);
    return c.toDataURL('image/jpeg', THUMB_Q);
  } catch (e) {return '';}
}
function thumbFromData(data) {   // 旧照片只有原图 dataURL：解出来再缩
  return new Promise(res => {
    if (!data) return res('');
    const im = new Image();
    im.onload = () => res(thumbMake(im, im.naturalWidth || 1280, im.naturalHeight || 960));
    im.onerror = () => res('');
    im.src = data;
  });
}
// 相册网格用：每张照片的 id + 缩略图记录（旧照片还没缩略图时 data 为空，ensureThumbs 会补）
async function album() {
  const [ks, ts] = await Promise.all([dbKeys(), thAll()]);
  const m = new Map(ts.map(t => [t.id, t]));
  return ks.sort((a, b) => b - a).map(id => m.get(id) || {id, data: '', where: '', time: 0, filter: ''});
}
// 旧照片补做缩略图：打开相册时调；补几张算几张，返回补了几张（有失败的不算，下次再补）
let fillP = null;
function ensureThumbs() {
  if (!fillP) fillP = doEnsure().finally(() => {fillP = null;});
  return fillP;
}
async function doEnsure() {
  let ks = [], ts = [];
  try {[ks, ts] = await Promise.all([dbKeys(), thAll()]);} catch (e) {return 0;}
  const have = new Set(ts.map(t => t.id));
  const miss = ks.filter(k => !have.has(k)).sort((a, b) => a - b);
  let n = 0;
  for (const id of miss) {
    const rec = await dbGet(id); if (!rec || !rec.data) continue;
    const data = await thumbFromData(rec.data); if (!data) continue;
    try {await thPut({id, data, where: rec.where || '厦门', time: rec.time || 0, filter: rec.filter || 'none'}); n++;} catch (e) {}
  }
  return n;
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
    src.connect(bp); bp.connect(g1); g1.connect(audioOut(ac,'ui')); src.start(t);
    // 第二下：闷一点的回弹
    const o = ac.createOscillator(), g2 = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(210, t + .045); o.frequency.exponentialRampToValueAtTime(120, t + .12);
    g2.gain.setValueAtTime(.16, t + .045); g2.gain.exponentialRampToValueAtTime(.001, t + .14);
    o.connect(g2); g2.connect(audioOut(ac,'ui')); o.start(t + .045); o.stop(t + .16);
  } catch (e) {}
}

export function makePhoto(ctx) {
  const P = {
    on: false, ready: false, thumbs: [],      // 最近拍的照片（方便别处用）
    open, close, toggle: () => (P.on ? close() : open()), all: dbAll, get: id => dbGet(id), del: id => delBoth(id),
    count: () => dbKeys().then(a => a.length), album, ensureThumbs,
    FILTERS, MAX, db,   // 给手机相册用
  };
  ctx.photo = P;
  const postcards = makePostcards(ctx);
  let shooting = false;

  // ---------- 界面 ----------
  let frameEl = null, tipEl = null, flashEl = null, thumbEl = null, cv = null;
  let fi = 0, camBack = null, cvFilter0 = '', hudSaved = [];
  let gridOn = false;   // 九宫格辅助线开着没有（拍照模式里按 G 开关）

  function build() {
    if (frameEl) return;
    frameEl = document.createElement('div'); frameEl.id = 'xph'; frameEl.style.display = 'none';
    frameEl.innerHTML = '<i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>'
      + '<div class="gx"><i></i><i></i><i></i><i></i></div>'   // 九宫格：两横两竖，纯 DOM 覆盖层，拍不到照片里
      + '<div class="ft"><span class="k">空格</span> 拍照 · <span class="k">1–4</span> 滤镜 · <span class="k">G</span> 九宫格 · <span class="k">滚轮</span> 远近 · <button type="button" style="pointer-events:auto;color:#ffc483;border:none;background:none;font:inherit;cursor:pointer">O 无人机</button> · <span class="k">K / Esc</span> 退出</div>'
      + '<div class="fl"><b></b><span></span></div>';
    frameEl.querySelector('.ft button').onclick = toggleDrone;
    document.body.appendChild(frameEl);
    flashEl = document.createElement('div'); flashEl.id = 'xphflash'; document.body.appendChild(flashEl);
    thumbEl = document.createElement('div'); thumbEl.id = 'xphthumb'; document.body.appendChild(thumbEl);
  }
  function setFl() {if (!frameEl) return; const f = FILTERS[fi]; frameEl.querySelector('.fl b').textContent = f.n; frameEl.querySelector('.fl span').textContent = '点击画面可锁定鼠标转头';}
  function setGrid() {if (!frameEl) return; const g = frameEl.querySelector('.gx'); if (g) g.classList.toggle('on', gridOn);}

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
    // 旅拍保留玩家脚下的位置和视线，避免俯瞰相机在海面上自动校正高度。
    P.handheld=!!(ctx.action?.cameraSite||ctx.work?.framing?.());
    cvFilter0 = cv.style.filter || '';
    // 藏 HUD（记原值）；body 再加 .xphoto：拍照期间新冒出来的弹窗（待会盖的章、任务完成）也一直藏住
    document.body.classList.add('xphoto');
    hudSaved = [];
    for (const sel of HUD) {const el = document.querySelector(sel); if (!el) continue; hudSaved.push([el, el.style.visibility, el.style.display]); el.style.visibility = 'hidden';}
    frameEl.style.display = 'block';
    setGrid();
    fi = 0; setFl(); applyFilter();
    frameEl.querySelector('.ft').style.display=P.handheld?'none':'';
    if(!P.handheld)camOn();
  }
  function close() {
    if (!P.on) return;
    P.drone?.stop();
    P.on = false;
    document.body.classList.remove('xphoto');
    for (const [el, v, d] of hudSaved) {el.style.visibility = v; el.style.display = d;}
    hudSaved = [];
    if (frameEl) frameEl.style.display = 'none';
    if (thumbEl) thumbEl.classList.remove('on');
    if (cv) cv.style.filter = cvFilter0;
    if(!P.handheld)camOff();
    P.handheld=false;
    if(ctx.action?.cameraSite)ctx.action.exit();
    document.exitPointerLock && document.exitPointerLock();
  }
  function busy() {
    const V = window.__v2, m = V && V.ctx && V.ctx.getMode ? V.ctx.getMode() : null;
    if (m === 'drive' || m === 'bike') return true;              // 开车 / 骑车
    if (ctx.phoneUI && ctx.phoneUI.open) return true;            // 手机开着
    if (ctx.metroRide && ctx.metroRide.R && ctx.metroRide.R.aboard) return true;   // 坐地铁
    if (ctx.cutscene&&!ctx.action?.cameraSite) return true;                               // 过场
    return false;
  }

  // ---------- 拍照 ----------
  async function shoot() {if (shooting) return; shooting = true; try {await shoot0();} finally {shooting = false;}}
  async function shoot0() {
    if (!P.on || !cv) return;
    const accepted=P.handheld&&!ctx.action?.cameraSite?ctx.work?.shotOK?.():undefined;
    try {window.__v2?.draw?.();} catch (e) {console.warn('拍照重绘', e);}
    // 拍的就是画布当前画面；万一尺寸对不上先同步一下（照 __v2.snap 的做法）
    const f = FILTERS[fi];
    const sw = cv.width, sh = cv.height; if (!sw || !sh) return;
    const w = Math.min(sw,2560), h = Math.max(1, Math.round(sh / sw * w));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const filt = [baseFilter(), f.css].filter(Boolean).join(' ');
    if (filt) g.filter = filt;
    try {g.drawImage(cv, 0, 0, w, h);} catch (e) {return;}
    let data = '';
    try {data = c.toDataURL('image/jpeg', .94);} catch (e) {return;}
    if (!data || data.length < 200) return;
    let site = null; try {site = postcards.capture(ctx.camera || window.__v2?.camera);} catch (e) {console.warn('明信片取景暂不可用', e);}   // 和图像同一帧固定取景，存库期间转头不会改变结果。
    const tdata = thumbMake(c, w, h);   // 缩略图直接从这张画布缩，不用再解一遍 JPEG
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
    where=ctx.action?.cameraSite||where;
    const rec = {time: now, gameTime, where, filter: f.k, data};
    const day = Math.floor((ctx.game?.clock?.() || 0) / 1440);
    let photoId;
    try {
      const id = await dbPut(rec); photoId = id;
      if (tdata) {try {await thPut({id, data: tdata, where, time: now, filter: f.k});} catch (e) {}}   // 缩略图：网格只读它
      await dbTrim();
    } catch (e) {console.error('照片存库', e); toast('照片没有保存成功', '请检查浏览器存储空间后重拍'); return;}
    // 右下角小缩略图，约 2 秒（用缩略图显示，省内存）
    if (thumbEl) {thumbEl.innerHTML = '<img src="' + (tdata || data) + '" alt="">'; thumbEl.classList.add('on'); clearTimeout(thumbEl._t); thumbEl._t = setTimeout(() => thumbEl.classList.remove('on'), 2000);}
    try {ctx.emit && ctx.emit('photo', {where, filter: f.k, id: photoId, accepted});} catch (e) {}
    try {await postcards.collect(site, {...rec, id: photoId, day, thumb: tdata});} catch (e) {console.error('明信片存库', e);toast('明信片未保存', '原照片已在相册，请稍后重拍');}
  }

  function toggleDrone() {
    if (P.drone?.active) {close(); return;}
    if (!P.on && busy()) return;
    const V = window.__v2;
    if (!V || ctx.indoor?.state?.().on || ctx._cable?.ride || ctx.heliTour?.busy?.()) {
      toast('无人机需要在室外起飞'); return;
    }
    if (!P.on) open();
    if (!P.on || !camBack) return;
    const walk = camBack.mode === 'walk', point = walk ? V.P : camBack.tgt;
    const heading = walk ? Math.PI - V.P.yaw : Math.atan2(point.x - camBack.pos.x,camBack.pos.z - point.z);
    P.drone ??= makeDrone(ctx,frameEl,close,shoot);
    P.drone.start(walk ? point : {x:point.x,z:point.z,y:ctx.ground(point.x,point.z)},heading);
  }
  // ---------- 键盘 / 滚轮 / 点击锁鼠标 ----------
  addEventListener('keydown', e => {
    if (P.drone?.input(e)) return;
    if(P.handheld&&['KeyO','KeyV','KeyF'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();return;}
    if (e.code === 'KeyO' && !(e.ctrlKey || e.altKey || e.metaKey || e.target?.isContentEditable || /^(INPUT|TEXTAREA)$/.test(e.target?.tagName))) {
      if (P.on || !busy()) {e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) toggleDrone();}
      return;
    }
    if (e.code === 'KeyK' && !e.repeat && !/^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) {
      if (!P.on) {if (!busy()) {e.preventDefault(); e.stopImmediatePropagation(); open();}}
      else {e.preventDefault(); e.stopImmediatePropagation(); close();}
      return;
    }
    if (!P.on) return;
    if (e.code === 'Escape' || (e.code === 'KeyK' && !e.repeat)) {e.preventDefault(); e.stopImmediatePropagation(); close();}
    else if (e.code === 'Space') {e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) shoot();}
    else if (e.code === 'KeyG') {e.preventDefault(); e.stopImmediatePropagation(); gridOn = !gridOn; setGrid();}   // 拍照模式里 G 只管九宫格（平时 G 是导览，退出后照旧）
    else if (/^Digit[1-4]$/.test(e.code)) {e.preventDefault(); e.stopImmediatePropagation(); fi = +e.code.slice(5) - 1; setFl(); applyFilter();}
  }, true);
  // 滚轮：fly 模式下 main.js 自己的 wheel 会处理远近；这里只在非 fly 兜底（拍照期间相机在 fly，一般用不到）
  addEventListener('wheel', e => {if (P.on && window.__v2 && !(window.__v2.controls && window.__v2.controls.enabled)) e.preventDefault();}, {passive: false});
  // 点画面锁鼠标：和步行一样，能锁就锁，锁不上按住拖动转头（OrbitControls 自己也有）
  addEventListener('click', e => {if (!P.on) return; const V = window.__v2; if (!P.drone?.active && V && V.camera && e.target === cv) {try {const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => {});} catch (er) {}}});

  // 库就绪标记
  db().then(() => {P.ready = true;}).catch(() => {});
  return P;
}

// 自动存入相册的纪念卡不挤掉已有照片。原图和缩略图同一个事务写入。
export async function savePierCard(title, day){
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=760;
 const q=canvas.getContext('2d');
 const rect=(x,y,w,h,c)=>{q.fillStyle=c;q.fillRect(x,y,w,h)};
 const label=(s,x,y,size,c)=>{q.fillStyle=c;q.font='700 '+size+'px system-ui';q.fillText(s,x,y,1050)};
 rect(0,0,1200,760,'#fff6e4');
 const sky=q.createLinearGradient(0,38,0,460);sky.addColorStop(0,'#82c6d4');sky.addColorStop(1,'#ffe6bb');
 rect(38,38,1124,422,sky);
 q.fillStyle='#ffdb8a';q.beginPath();q.arc(953,201,91,0,Math.PI*2);q.fill();
 for(let i=0;i<35;i++){
   const x=38+i*32,h=64+Math.sin(i*.6)*24+Math.cos(i*1.7)*20;
   rect(x,363-h,32,h,'#76999a');rect(x+2,363-h,19,3,'#edc294');
 }
 rect(38,362,1124,98,'#267c8b');
 for(let k=0;k<18;k++)rect(73+(k*177)%988,374+k%5*16,27+k%6*11,3,'#85c0be');
 // 鹭江上的白色双层轮渡
 rect(330,270,468,70,'#fff5d9');rect(547,224,193,47,'#fff5d9');
 rect(532,218,223,8,'#143c51');rect(315,266,498,9,'#143c51');
 rect(594,167,5,51,'#143c51');rect(599,169,48,24,'#e06f3c');
 for(let j=0;j<10;j++)rect(347+45*j,286,34,34,'#245365');
 for(let j=0;j<4;j++)rect(558+44*j,232,35,25,'#245365');
 q.beginPath();q.moveTo(277,337);q.lineTo(895,337);q.lineTo(830,390);q.lineTo(315,390);q.fillStyle='#193e51';q.fill();
 rect(317,349,516,7,'#f4a261');
 label('厦门  /  鹭江道',84,116,33,'#163c4a');
 label('轮渡码头',78,590,84,'#143949');label(title,82,676,36,'#36636b');
 q.save();q.translate(1012,589);q.rotate(-.2);
 for(const r of [91,102]){q.beginPath();q.arc(0,0,r,0,Math.PI*2);q.strokeStyle='#c45132';q.lineWidth=5;q.stroke()}
 q.textAlign='center';label('初  访',0,-5,38,'#c45132');label('第 '+day+' 天',0,39,24,'#c45132');q.restore();
 const where='厦门轮渡码头 · 初访路线',time=Date.now(), filter='none';
 const rec={time,where,filter,gameTime:'第 '+day+' 天',data:canvas.toDataURL('image/jpeg',.91)};
 const thumb=thumbMake(canvas,1200,760),d=await db();
 return new Promise((resolve,reject)=>{
  const tx=d.transaction([STORE,TSTORE],'readwrite'),photos=tx.objectStore(STORE),thumbs=tx.objectStore(TSTORE);
  let ok=false;
  const count=photos.count();
  count.onsuccess=()=>{
   if(count.result>=MAX)return;
   const check=thumbs.getAll();
   check.onsuccess=()=>{
    if(check.result.some(t=>t.where===where)){ok=true;return}
    const r=photos.add(rec);
    r.onsuccess=()=>{thumbs.put({id:r.result,where,time,filter,data:thumb});ok=true};
   }
  };
  tx.oncomplete=()=>resolve(ok);tx.onabort=()=>reject(tx.error);
 });
}
