import {book} from './style_book.js?v=1012';
import {wearIcon} from './wardrobe_art.js?v=1012';
// ---------- 捏脸换装界面（单机一期）：全屏，左边转圈的小人实时预览，右边分类选项 ----------
// openCharCreate(ctx, {first}) —— first: true 是新玩家开局流程：捏脸换装 → 起名字（2～8 个字）→ 保存
// 入口：新玩家开局自动弹（avatar.js）、帝景苑衣帽间（wear.js 的 dress()）、手机「形象」App（phone_ui.js）
// 预览单独开一个小画布（avatar_parts.js 的 makeStage），关掉界面就释放；保存走 ctx.avatar.set(look) / ctx.avatar.setName(name)
import {faceStamp} from './figure_profiles.js?v=1012';
import {FACE, HAIR_COLORS10, SKINS6, WEAR, SLOT_COLOR, AV_DEFAULT, normLook, randomLook, makeStage} from './avatar_parts.js?v=1012';

const CATS = {
  face: [['face', '脸型', '🙂'], ['sculpt','精调',''], ['eyes', '眼睛', '👀'], ['brows', '眉毛', '〰️'], ['mouth', '嘴巴', '👄'], ['hairStyle', '发型', '💇'], ['hairColor', '发色', '🎨'], ['skin', '肤色', '✋'], ['body', '身材', '📏']],
  wear: [['styles','造型',''],['top', '上衣', '👕'], ['bottom', '下装', '👖'], ['shoe', '鞋子', '👟'], ['hat', '帽子', '🧢'], ['glasses', '眼镜', '👓'], ['bag', '包包', '🎒'], ['acc', '配饰', '🧣']],
};
const NAMES = ['阿鹭', '小白鹭', '鼓浪仔', '凤凰木', '沙茶面', '海蛎煎', '花生汤', '三角梅', '曾厝垵', '小渡轮', '骑楼下', '鹭岛人', '阿嬷的猫', '海风', '椰子冻', '土笋冻'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nameLen = s => Array.from(String(s || '').trim()).length;

const CSS = `
#xcc{position:fixed;inset:0;z-index:90;display:flex;gap:18px;padding:18px;box-sizing:border-box;font-family:var(--ui-font,"Microsoft YaHei",sans-serif);color:var(--ui-ink,#2b3242);
  background:radial-gradient(120% 90% at 20% 30%,#fff8ec 0%,#ffeccd 60%,#ffd9a8 100%);animation:xccIn .25s ease-out}
@keyframes xccIn{from{opacity:0;transform:scale(1.02)}to{opacity:1;transform:none}}
#xcc *{box-sizing:border-box}
#xcc button{font:inherit;cursor:pointer}
#xcc .cc-l{flex:0 0 44%;display:flex;flex-direction:column;border-radius:26px;background:linear-gradient(#fffdf6,#fff3df);border:4px solid #f3dfc2;box-shadow:0 6px 0 #e6c9a2,0 18px 40px rgba(120,70,20,.15);overflow:hidden;position:relative}
#xcc .cc-hd{padding:16px 20px 6px;display:flex;align-items:center;gap:12px}
#xcc .cc-hd h2{margin:0;font-size:24px;font-weight:900;letter-spacing:.04em}
#xcc .cc-hd small{color:var(--ui-dim,#7d7466);font-size:13px}
#xcc .cc-steps{display:flex;gap:6px;margin-left:auto}
#xcc .cc-steps i{font-style:normal;font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;background:#f0e2cc;color:#9a8a72}
#xcc .cc-steps i.on{background:#ff7a45;color:#fff}
#xcc .cc-pv{flex:1;position:relative;min-height:0;cursor:grab}
#xcc .cc-pv:active{cursor:grabbing}
#xcc .cc-pv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#xcc .cc-pv .ped{position:absolute;left:50%;bottom:7%;width:56%;height:9%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(#ffe2b8,#f6c98e);border:4px solid #f0bd7a;box-shadow:0 5px 0 #e0a35c;pointer-events:none}
#xcc .cc-nm{position:absolute;left:50%;top:12px;transform:translateX(-50%);padding:6px 16px;border-radius:999px;background:#fff;border:3px solid #f3dfc2;font-weight:900;font-size:16px;white-space:nowrap;pointer-events:none}
#xcc .cc-tip{position:absolute;left:0;right:0;bottom:10px;text-align:center;font-size:12px;color:#a08c70;pointer-events:none}
#xcc .cc-r{flex:1;display:flex;flex-direction:column;min-width:0;border-radius:26px;background:#fff8ec;border:4px solid #f3dfc2;box-shadow:0 6px 0 #e6c9a2,0 18px 40px rgba(120,70,20,.15);overflow:hidden}
#xcc .cc-grp{display:flex;gap:8px;padding:14px 16px 0}
#xcc .cc-grp button{flex:1;padding:10px;border-radius:16px;border:3px solid #f3dfc2;background:#fff;font-size:17px;font-weight:900;color:#7d7466;box-shadow:0 4px 0 #f3dfc2}
#xcc .cc-grp button.on{background:#ff7a45;border-color:#e8612d;color:#fff;box-shadow:0 4px 0 #c94f22}
#xcc .cc-x{position:absolute;right:14px;top:12px;width:40px;height:40px;border-radius:50%;border:3px solid #f3dfc2;background:#fff;font-size:18px;font-weight:900;color:#7d7466;box-shadow:0 3px 0 #f3dfc2;z-index:2}
#xcc .cc-cats{display:flex;flex-wrap:wrap;gap:7px;padding:12px 16px 8px;border-bottom:3px dashed #f3dfc2}
#xcc .cc-cats button{padding:6px 12px;border-radius:999px;border:2px solid #f0e2cc;background:#fff2de;font-size:14px;font-weight:800;color:#8a6a4a}
#xcc .cc-cats button.on{background:#2b3242;border-color:#2b3242;color:#fff}
#xcc .cc-body{flex:1;overflow:auto;padding:14px 16px}
#xcc .cc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:10px}
#xcc .cc-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 8px 9px;border-radius:16px;border:3px solid #f3dfc2;background:#fff;box-shadow:0 4px 0 #f3dfc2;transition:transform .1s}
#xcc .cc-it:hover{transform:translateY(-2px)}
#xcc .cc-it.on{border-color:#ff7a45;background:#fff2e6;box-shadow:0 4px 0 #e8612d}
#xcc .cc-it>i{font-style:normal;font-size:24px;line-height:1}
#xcc .cc-it b{font-size:14px;font-weight:800}
#xcc .cc-choice{display:flex;align-items:center;flex-direction:column;width:100%;color:inherit;gap:5px;padding:2px 0;background:none;border:0;cursor:pointer}
#xcc .cc-choice i{height:56px;font-size:26px;font-style:normal}
#xcc .cc-dots{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-top:auto;padding:3px 0}
#xcc .cc-dot{width:20px;height:20px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 2px #e6d6bc;padding:0}
#xcc .cc-dot.on{box-shadow:0 0 0 3px #ff7a45}
#xcc .cc-sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}
#xcc .cc-sw button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;border-radius:16px;border:3px solid #f3dfc2;background:#fff;box-shadow:0 4px 0 #f3dfc2;font-weight:800;font-size:13px}
#xcc .cc-sw button.on{border-color:#ff7a45;background:#fff2e6;box-shadow:0 4px 0 #e8612d}
#xcc .cc-sw span{width:40px;height:40px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px #e6d6bc}
#xcc .cc-row{display:flex;align-items:center;gap:14px;padding:14px 16px;margin-bottom:10px;border-radius:16px;background:#fff;border:3px solid #f3dfc2;box-shadow:0 4px 0 #f3dfc2}
#xcc .cc-row b{flex:0 0 64px;font-size:15px}
#xcc .cc-row input[type=range]{flex:1;accent-color:#ff7a45;height:26px}
#xcc .cc-row em{font-style:normal;color:#7d7466;font-size:13px;flex:0 0 64px;text-align:right}
#xcc .cc-sub{margin:16px 2px 8px;font-size:14px;font-weight:900;color:#8a6a4a}
#xcc .cc-tg{display:flex;gap:10px}
#xcc .cc-tg button{flex:1;display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-radius:16px;border:3px solid #f3dfc2;background:#fff;font-weight:800;box-shadow:0 4px 0 #f3dfc2}
#xcc .cc-tg button em{font-style:normal;font-size:12px;padding:3px 10px;border-radius:999px;background:#f0e2cc;color:#9a8a72}
#xcc .cc-tg button.on em{background:#21b38e;color:#fff}
#xcc .cc-name{max-width:440px;margin:26px auto 0;text-align:center}
#xcc .cc-name h3{margin:0 0 6px;font-size:22px;font-weight:900}
#xcc .cc-name p{margin:0 0 18px;color:#7d7466;font-size:14px}
#xcc .cc-name .in{display:flex;gap:10px}
#xcc .cc-name input{flex:1;min-width:0;padding:14px 16px;border-radius:16px;border:3px solid #f3dfc2;background:#fff;font:inherit;font-size:22px;font-weight:900;text-align:center;color:#2b3242;outline:none}
#xcc .cc-name input:focus{border-color:#ff7a45}
#xcc .cc-name .dice{flex:0 0 58px;border-radius:16px;border:3px solid #f3dfc2;background:#fff;font-size:24px;box-shadow:0 4px 0 #f3dfc2}
#xcc .cc-name .cnt{margin-top:10px;font-size:13px;color:#9a8a72}
#xcc .cc-name .cnt.bad{color:#f2665a;font-weight:800}
#xcc .cc-ft{display:flex;gap:10px;padding:12px 16px 16px;border-top:3px dashed #f3dfc2}
#xcc .cc-ft button{padding:13px 18px;border-radius:16px;font-size:16px;font-weight:900;border:3px solid #f3dfc2;background:#fff;color:#7d7466;box-shadow:0 4px 0 #f3dfc2}
#xcc .cc-ft button:active,#xcc .cc-it:active,#xcc .cc-grp button:active{transform:translateY(3px);box-shadow:0 1px 0 #e6c9a2}
#xcc .cc-ft .go{flex:1;background:#ff7a45;border-color:#e8612d;color:#fff;box-shadow:0 4px 0 #c94f22}
#xcc .cc-ft .go:disabled{opacity:.5;cursor:default}
#xcc .cc-ft .rd{background:#ffc93c;border-color:#e8b020;color:#5a3a10;box-shadow:0 4px 0 #c99410}
#xcc .cc-main{display:flex;flex:1 1 auto;flex-direction:column;min-height:0;overflow:hidden}
#xcc .cc-body{min-height:0}
#xcc .cc-ft{flex:none}
#xcc .cc-x + .cc-main .cc-grp{padding-right:62px}
@media (max-width:820px) and (orientation:portrait){
 #xcc{flex-direction:column;padding:8px;gap:8px}
 #xcc .cc-l{flex:0 0 35%}
 #xcc .cc-cats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
}
@media (max-width:820px),(max-height:540px){
 #xcc .cc-hd{padding:9px 12px 0}#xcc .cc-hd h2{font-size:18px}
 #xcc .cc-hd small,#xcc .cc-steps{display:none}
 #xcc .cc-nm{left:auto;right:10px;top:-25px;transform:none;border-width:2px;font-size:12px;padding:3px 7px;max-width:58%;overflow:hidden;text-overflow:ellipsis}
 #xcc .cc-tip{bottom:5px;right:10px;left:auto;font-size:10px}
 #xcc .cc-grp{padding:7px 8px 1px;gap:5px}
 #xcc .cc-grp button{padding:6px 2px;font-size:14px}
 #xcc .cc-x{top:7px;right:8px;width:34px;height:34px}
 #xcc .cc-x + .cc-main .cc-grp{padding-right:50px}
 #xcc .cc-cats{padding:9px 7px 6px;gap:5px}
 #xcc .cc-cats button{white-space:nowrap;font-size:12px;padding:4px 1px}
 #xcc .cc-grid{grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:7px}
 #xcc .cc-body{padding:9px 8px 14px}
 #xcc .cc-ft{padding:8px 9px 10px;gap:6px}
 #xcc .cc-ft button{font-size:14px;padding:8px}
}
@media (orientation:landscape) and (max-height:540px){
 #xcc{gap:8px;padding:7px}
 #xcc .cc-l{flex-basis:35%}
 #xcc .cc-cats{flex-wrap:nowrap;overflow-x:auto;flex:none}
 #xcc .cc-cats button{flex:none;padding:3px 7px}
}`;

export function openCharCreate(ctx, {first = false, onDone = null} = {}) {
  if (document.getElementById('xcc')) return;
  const THREE = ctx.THREE, A = ctx.avatar;
  let look = normLook(A ? A.get() : AV_DEFAULT);
  const orig = JSON.stringify(look);
  let name = (A && A.profile().name) || '', step = 1, grp = 'wear', cat = 'styles';
  if (!document.getElementById('xcc-css')) {const s = document.createElement('style'); s.id = 'xcc-css'; s.textContent = CSS; document.head.appendChild(s);}
  const el = document.createElement('div'); el.id = 'xcc';
  el.innerHTML = `<div class="cc-l"><div class="cc-hd"><h2>${first ? '捏一个你' : '我的形象'}</h2><small>${first ? '在厦门逛街的就是 TA' : '捏脸、换装、起名字'}</small>
${first ? '<span class="cc-steps"><i class="s1 on">① 捏脸换装</i><i class="s2">② 起名字</i></span>' : ''}</div>
<div class="cc-pv"><span class="cc-nm"></span><div class="cc-tip">按住拖动转一转</div></div></div>
<div class="cc-r" style="position:relative">${first ? '' : '<button class="cc-x" data-cc="close" title="不保存，关掉（Esc）">✕</button>'}<div class="cc-main"></div><div class="cc-ft"></div></div>`;
  document.body.appendChild(el);
  const pv = el.querySelector('.cc-pv'), main = el.querySelector('.cc-main'), ft = el.querySelector('.cc-ft'), nmTag = el.querySelector('.cc-nm');

  // ---- 预览小舞台 ----
  const stg = makeStage(THREE, {w: 400, h: 500, pedestal: true});
  pv.insertBefore(stg.renderer.domElement, pv.firstChild);
  const fit = () => {const r = pv.getBoundingClientRect(); if (r.width > 10 && r.height > 10) stg.resize(Math.round(r.width), Math.round(r.height));};
  fit(); addEventListener('resize', fit);
  let rotY = -.35, auto = true, drag = null, alive = true, lastT = performance.now(), aimK = 'full';
  stg.setLook(look); stg.holder.rotation.y = rotY;
  const aimNow = () => stg.aim(aimK, look.k, 1);
  const draw = (dt = 0) => {if (!alive) return; if (auto && !drag) rotY += dt * .45; stg.holder.rotation.y = rotY; stg.body?.userData.pose?.('idle',performance.now()/1000); stg.aim(aimK, look.k, Math.min(1, dt * 6)); stg.render();};
  const loop = t => {if (!alive) return; const dt = Math.min(.1, (t - lastT) / 1000); lastT = t; draw(dt); requestAnimationFrame(loop);};
  requestAnimationFrame(loop);
  pv.addEventListener('pointerdown', e => {drag = e.clientX; auto = false; pv.setPointerCapture && pv.setPointerCapture(e.pointerId);});
  pv.addEventListener('pointermove', e => {if (drag === null) return; rotY += (e.clientX - drag) * .012; drag = e.clientX; draw(0);});
  const up = () => {if (drag !== null) {drag = null; setTimeout(() => {if (drag === null) auto = true;}, 2500);}};
  pv.addEventListener('pointerup', up); pv.addEventListener('pointercancel', up);
  const refresh = () => {stg.setLook(look); draw(0); nmTag.textContent = name.trim() || '（还没起名字）';};

  // ---- 右边：分类和选项 ----
  const dots = (slot, k, colors) => `<span class="cc-dots">${colors.map(c => `<button class="cc-dot${look[slot] === k && look[SLOT_COLOR[slot]] === c ? ' on' : ''}" data-cc="col" data-k="${k}" data-c="${c}" style="background:${c}" title="换这个颜色"></button>`).join('')}</span>`;
  const wardrobe=book(()=>look,l=>{look=normLook(l);rotY=-.21;auto=false;refresh()},()=>keepScroll(render));
  function bodyHTML() {
    if (cat==='styles')return wardrobe.cards();
    const icon = `<img src="../assets/ui/cc/${cat}.png" alt="" width="36" height="36" style="object-fit:contain">`;
    if (cat === 'hairColor' || cat === 'skin') {const L = cat === 'skin' ? SKINS6 : HAIR_COLORS10;
      return `<div class="cc-sw">${L.map(([n, c]) => `<button class="${look[cat] === c ? 'on' : ''}" data-cc="val" data-k="${c}"><span style="background:${c}"></span>${n}</button>`).join('')}</div>`;}
    if(cat==='sculpt'){
      const marks={jaw:'下颌宽度',chin:'下巴长度',eyeSize:'眼睛大小',eyeGap:'双眼间距',eyeTilt:'眼尾角度',browY:'眉毛高度',smile:'嘴角弧度'};
      const palette=[['原色',''],['暖栗','#ac5535'],['琥珀','#c78f32'],['翡翠','#159e91'],['深海','#316bb4'],['紫藤','#7659a5']];
      return '<div class="cc-store"><strong>轮廓与五官</strong><button data-cc="neutral">重置精调</button></div>'+
        Object.entries(marks).map(([k,n])=>`<label class="cc-row"><b>${n}</b><input type="range" aria-label="${n}" min="-1" max="1" step=".02" value="${look[k]}" data-cc="rng" data-k="${k}"><em style="min-width:3em;text-align:right">${Math.round(look[k]*50)}</em></label>`).join('')+
        '<div class="cc-sub">虹膜颜色</div><div class="cc-sw">'+palette.map(([n,h])=>`<button data-cc="iris" class="${(look.iris||'')===h?'on':''}" data-k="${h}"><span style="background:radial-gradient(circle at 35% 28%,white 5%,transparent 11%),radial-gradient(#231933 25%,${h||'#6a3324'} 40%,#362236 75%)"></span>${n}</button>`).join('')+'</div>';
    }
    if (cat === 'body') {const row = (k, n, a, b, lo, hi) => `<div class="cc-row"><b>${n}</b><input type="range" min="${a}" max="${b}" step=".01" value="${look[k]}" data-cc="rng" data-k="${k}"><em>${look[k] < (a + b) / 2 - .02 ? lo : look[k] > (a + b) / 2 + .02 ? hi : '适中'}</em></div>`;
      return row('k', '身高', .9, 1.1, '矮一点', '高一点') + row('w', '胖瘦', .88, 1.15, '瘦一点', '胖一点') + `<div class="card-tip" style="color:#9a8a72;font-size:13px;margin-top:6px">拖滑条调身材；街上的车门、座位都按标准身材摆，差别不会太夸张</div>`;}
    if (CATS.wear.some(x => x[0] === cat)) {
      if (look.top==='wander' && ['shoe','bottom','bag','acc'].includes(cat))
        return '<div class="cc-store"><strong>旅行套装含背包、围巾、短裤和靴子</strong><button data-cc="split">换回单品搭配</button></div>';
      const extras=cat==='acc'?'<div class="cc-sub">可叠戴</div><div class="cc-tg">'+[['watch','腕表'],['chain','吊坠项链'],['phones','耳机']].map(([k,n])=>`<button class="${look[k]?'on':''}" data-cc="tog" data-k="${k}">${n}<em>${look[k]?'开':'关'}</em></button>`).join('')+'</div><div class="cc-sub">单品</div>':'';
      const items = Object.entries(WEAR[cat]);
      return extras+`<div class="cc-grid">${items.map(([k, o]) => {const on = (look[cat] || 'none') === k;
        return `<div class="cc-it${on ? ' on' : ''}"><button class="cc-choice" data-cc="val" data-k="${k}" aria-pressed="${on}"><i>${k === 'none' ? '—' : wearIcon(cat, k, icon)}</i><b>${esc(o.n)}</b></button>${o.c ? dots(cat, k, o.c) : ''}</div>`;}).join('')}</div>`;
    }
    const items = Object.entries(FACE[cat] || {});
    let h = `<div class="cc-grid">${items.map(([k, n]) => `<button class="cc-it${look[cat] === k ? ' on' : ''}" data-cc="val" data-k="${k}"><i>${cat==='face'?faceStamp(k):icon}</i><b>${esc(n)}</b></button>`).join('')}</div>`;
    if (cat === 'face') h += `<div class="cc-sub">小细节</div><div class="cc-tg">${[['blush', '腮红'], ['freckles', '雀斑'], ['stubble', '短胡茬']].map(([k, n]) => `<button class="${look[k] ? 'on' : ''}" data-cc="tog" data-k="${k}">${n}<em>${look[k] ? '开' : '关'}</em></button>`).join('')}</div>`;
    return h;
  }
  function nameHTML() {
    const n = nameLen(name), bad = name && (n < 2 || n > 8);
    return `<div class="cc-body"><div class="cc-name"><h3>给 TA 起个名字</h3><p>2～8 个字，会印在你的鹭岛居民证上</p>
<div class="in"><input class="nm" maxlength="16" placeholder="比如：阿鹭" value="${esc(name)}"><button class="dice" data-cc="rname" title="随机一个名字">🎲</button></div>
<div class="cnt${bad ? ' bad' : ''}">${bad ? (n < 2 ? '至少 2 个字' : '最多 8 个字') : `${n} / 8`}</div></div></div>`;
  }
  function render() {
    if (step === 2 || cat === 'name') {
      main.innerHTML = (first ? '' : `<div class="cc-grp"><button data-cc="grp" data-k="face">捏脸</button><button data-cc="grp" data-k="wear">换装</button><button class="on" data-cc="grp" data-k="name">名字</button></div>`) + nameHTML();
      const inp = main.querySelector('.nm'); inp.addEventListener('input', () => {name = inp.value; const n = nameLen(name), c = main.querySelector('.cnt'), bad = name && (n < 2 || n > 8); c.className = 'cnt' + (bad ? ' bad' : ''); c.textContent = bad ? (n < 2 ? '至少 2 个字' : '最多 8 个字') : `${n} / 8`; nmTag.textContent = name.trim() || '（还没起名字）'; footer();});
      setTimeout(() => {try {inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);} catch (e) {}}, 30);
    } else {
      main.innerHTML = `<div class="cc-grp"><button class="${grp === 'face' ? 'on' : ''}" data-cc="grp" data-k="face">捏脸</button><button class="${grp === 'wear' ? 'on' : ''}" data-cc="grp" data-k="wear">换装</button>${first ? '' : '<button data-cc="grp" data-k="name">名字</button>'}</div>
<div class="cc-cats">${CATS[grp].map(([k, n, ic]) => `<button class="${cat === k ? 'on' : ''}" data-cc="cat" data-k="${k}"><img src="../assets/ui/cc/${k==='sculpt'?'face':k}.png" width="22" height="22" style="vertical-align:middle;object-fit:contain;pointer-events:none" alt=""> ${n}</button>`).join('')}</div><div class="cc-body">${bodyHTML()}</div>`;
    }
    aimK = step === 2 || cat === 'name' ? 'full' : grp === 'face' && !['hairStyle', 'body'].includes(cat) ? 'face' : 'full';
    footer();
  }
  function footer() {
    const okName = nameLen(name) >= 2 && nameLen(name) <= 8;
    if (first && step === 1) ft.innerHTML = `<button class="rd" data-cc="rand">🎲 随机一个</button><button class="go" data-cc="next">下一步：起名字 ›</button>`;
    else if (first) ft.innerHTML = `<button data-cc="back">‹ 上一步</button><button class="go" data-cc="save" ${okName ? '' : 'disabled'}>保存，出发！</button>`;
    else ft.innerHTML = `<button class="rd" data-cc="rand">🎲 随机一个</button><button data-cc="undo">还原</button><button class="go" data-cc="save" ${!name || okName ? '' : 'disabled'}>保存</button>`;
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-cc]'); if (!b) return; e.stopPropagation();
    const a = b.dataset.cc, k = b.dataset.k;
    if(wardrobe.click(a,k))return;
    if(a==='iris'||a==='neutral'){
      if(a==='neutral')for(const field of ['jaw','chin','eyeGap','eyeSize','eyeTilt','browY','smile','iris']) look[field]=AV_DEFAULT[field];
      else look.iris=k||null;
      wardrobe.reset();keepScroll(render);refresh();return;
    }
    if(a==='split'){look.top='tee';look.topColor='#fff0d9';wardrobe.reset();render();refresh();return;}
    if(['undo','rand','val','col','tog'].includes(a))wardrobe.reset();
    if (a === 'grp') {if (k === 'name') {cat = 'name';} else {grp = k; cat = CATS[k][0][0];} render();}
    else if (a === 'cat') {cat = k; render(); main.querySelector('.cc-body').scrollTop = 0;}
    else if (a === 'val') {
      if (cat === 'hairColor' || cat === 'skin' || FACE[cat]) {
        look[cat] = k;
        if (['face','eyes','brows','mouth'].includes(cat)) look.jewel=cat==='face'&&k==='isle'?'isle':null;
      }
      else {const ck = SLOT_COLOR[cat], o = WEAR[cat][k]; look[cat] = k === 'none' ? null : k; look[ck] = o && o.c ? (o.c.includes(look[ck]) ? look[ck] : o.c[0]) : null;}   // 换了款式：原来的颜色这款没有就用它的第一个颜色
      keepScroll(render); refresh();
    }
    else if (a === 'col') {look[cat] = k; look[SLOT_COLOR[cat]] = b.dataset.c; keepScroll(render); refresh();}
    else if (a === 'tog') {if(k==='freckles'||k==='blush')look.jewel=null;look[k] = !look[k]; keepScroll(render); refresh();}
    else if (a === 'rand') {look = randomLook(); keepScroll(render); refresh();}
    else if (a === 'undo') {look = normLook(JSON.parse(orig)); name = (A && A.profile().name) || ''; render(); refresh();}
    else if (a === 'next') {step = 2; el.querySelector('.s1').classList.remove('on'); el.querySelector('.s2').classList.add('on'); render();}
    else if (a === 'back') {step = 1; el.querySelector('.s2').classList.remove('on'); el.querySelector('.s1').classList.add('on'); render();}
    else if (a === 'rname') {name = NAMES[Math.floor(Math.random() * NAMES.length)]; render(); refresh();}
    else if (a === 'save') save();
    else if (a === 'close') close(false);
  });
  el.addEventListener('input', e => {const r = e.target.closest('[data-cc="rng"]'); if (!r) return; look[r.dataset.k] = +r.value;if(cat==='sculpt'){r.nextElementSibling.textContent=Math.round(r.value*50);auto=false;rotY=0} refresh();});
  el.addEventListener('change', e => {if (e.target.closest('[data-cc="rng"]')) keepScroll(render);});
  function keepScroll(f) {const bd = main.querySelector('.cc-body'), y = bd ? bd.scrollTop : 0; f(); const nb = main.querySelector('.cc-body'); if (nb) nb.scrollTop = y;}

  // ---- 键盘：界面开着时游戏不接键（打字、数字键不会切模式）；Esc 关（开局流程不能关） ----
  const onKey = e => {
    e.stopImmediatePropagation();
    if (e.code === 'Escape' && !first) {e.preventDefault(); close(false);}
    else if (e.code === 'Enter' && e.target && e.target.classList && e.target.classList.contains('nm')) {e.preventDefault(); const s = ft.querySelector('[data-cc="save"]'); if (s && !s.disabled) save();}
  };
  addEventListener('keydown', onKey, true);
  if (document.pointerLockElement) document.exitPointerLock();
  if (window.xmUI && xmUI.hold) xmUI.hold('charcreate');
  if (ctx.panelMode) ctx.panelMode('charcreate', true);

  function save() {
    const n = name.trim();
    if (first && (nameLen(n) < 2 || nameLen(n) > 8)) return;
    if (A) {A.set(look); if (n && nameLen(n) >= 2 && nameLen(n) <= 8) A.setName(n);}
    close(true);
    if (ctx.toast) ctx.toast(first ? `欢迎来到厦门，${n}！` : '形象存好了', first ? 'WASD 走路 · V 切换第一 / 第三人称' : '骑车、上下车、运动都是这一身');
  }
  function close(ok) {
    if (!alive) return; alive = false;
    removeEventListener('keydown', onKey, true); removeEventListener('resize', fit);
    stg.dispose(); el.remove();
    if (window.xmUI && xmUI.release) xmUI.release('charcreate');
    if (ctx.panelMode) ctx.panelMode('charcreate', false);
    try {onDone && onDone(ok);} catch (e) {console.error(e);}
  }
  render(); refresh();
  return {close: () => close(false)};
}
