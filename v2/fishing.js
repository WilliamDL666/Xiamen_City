import {BAITS, RODS, makeFishGear} from './fishgear.js?v=1012';
import {makeFishCook} from './fishcook.js?v=1012';
// ---------- P1 海边钓鱼（任务书 40 · P1）----------
// 三个钓点（照厦门实景）：鹭江道轮渡码头旁护栏边、演武大桥观景平台、海上世界码头。
// 玩法：站在钓点 3 米内按 F → 按住鼠标蓄力、松开抛竿 → 浮漂下沉时点一下钩住 → 收线张力条（按住增张力、松开减，鱼会左右窜）
// 鱼：10 种厦门常见真实海鱼，分普通 / 少见 / 稀有；不同钓点、不同时段出的鱼不一样；偶尔钓上垃圾。
// 钓上来：卖钱 / 带回家做清蒸鱼 / 放生；图鉴记「钓过几只、最大尺寸」（localStorage xm.fish）；发事件 fish_catch。
// 表现：钓点摆一套渔具（鱼桶 + 竿架），浮漂是水面上一个小红球；界面用 DOM + Canvas 2D 覆盖层，不改 3D 场景其它东西。
// 对外：ctx.fishing = {open(spotId), close(), spots, dex(), gear, sellAll()}；其它系统按 ctx.fishing.busy() 判占用。

export async function makeFishing(ctx) {
  const { THREE, scene } = ctx;
  const PI = Math.PI;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => { try { ctx.emit && ctx.emit(e, v); } catch (err) {} };
  const clock = () => (ctx.game && ctx.game.clock ? ctx.game.clock() : 0);
  const mday = () => ((clock() % 1440) + 1440) % 1440;
  const walkMode = () => !ctx.getMode || ctx.getMode() === 'walk';
  const LS = 'xm.fish', DB = (() => { try { return Object.assign({ cat: {}, money: 0 }, JSON.parse(localStorage.getItem(LS)) || {}); } catch (e) { return { cat: {}, money: 0 }; } })();
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(DB)); } catch (e) {} };

  // ===== 鱼表（厦门近海 / 内湾常见，尺寸用真实体长区间，厘米）=====
  // rar: 0 普通 / 1 少见 / 2 稀有；hp 收线难度（越大越爱窜）；spots 哪些钓点出；hours 出没时段（游戏分钟，空 = 全天）
  const FISH = [
    { id: 'huangqi', n: '黄鳍鲷', rar: 0, hp: 1.0, sz: [18, 38], price: 26, spots: ['lujiang', 'seaworld', 'yanwu'], hours: [] },
    { id: 'heidiao', n: '黑鲷', rar: 0, hp: 1.15, sz: [20, 42], price: 32, spots: ['lujiang', 'yanwu'], hours: [[300, 660], [1020, 1320]] },
    { id: 'luyu', n: '鲈鱼', rar: 0, hp: 1.25, sz: [25, 55], price: 38, spots: ['lujiang', 'yanwu'], hours: [[300, 540], [1020, 1380]] },
    { id: 'xiaohuangyu', n: '小黄鱼', rar: 0, hp: .85, sz: [12, 24], price: 18, spots: ['seaworld', 'lujiang', 'yanwu'], hours: [] },
    { id: 'majiao', n: '马鲛', rar: 1, hp: 1.5, sz: [40, 90], price: 66, spots: ['yanwu', 'seaworld'], hours: [[300, 600], [900, 1200]] },
    { id: 'shiban', n: '石斑', rar: 1, hp: 1.7, sz: [30, 70], price: 88, spots: ['yanwu'], hours: [] },
    { id: 'daiyu', n: '带鱼', rar: 1, hp: 1.2, sz: [50, 120], price: 45, spots: ['yanwu', 'seaworld'], hours: [[1080, 1440], [0, 300]] },
    { id: 'huyu', n: '虎鱼', rar: 2, hp: 2.0, sz: [25, 50], price: 130, spots: ['yanwu'], hours: [[1140, 1380]] },
    { id: 'zhendiao', n: '真鲷', rar: 2, hp: 1.9, sz: [28, 60], price: 120, spots: ['seaworld'], hours: [[300, 540]] },
    { id: 'jingu', n: '金鼓鱼', rar: 2, hp: 1.6, sz: [16, 30], price: 96, spots: ['lujiang'], hours: [] },
  ];
  const TRASH = [{ n: '一只拖鞋', price: 1, img: 'trash_slipper' }, { n: '一个塑料瓶', price: 1, img: 'trash_bottle' }, { n: '一团海草', price: 1, img: 'trash_seaweed' }, { n: '一个旧鱼钩', price: 2, img: 'trash_hook' }];
  const PIC = k => `../assets/ui/fish/${k}.webp`;   // 总策划 12-07：鱼和垃圾的图鉴插画（外包任务书 41 第 3 节）

  const gear = makeFishGear(ctx, DB, save);
  makeFishCook(ctx, FISH);

  // ===== 三个钓点（坐标来自游戏里的 spot / 码头数据，往海一侧偏 2.5 米）=====
  // 坐标 2026-12-06 按总策划验收意见改：每个钓点离其他「按 F」交互点 25 米以上（原来鹭江道钓点在轮渡码头栈桥里，和「按 F 买船票」抢键）
  const SPOTS = [
    { id: 'lujiang', n: '鹭江道 · 轮渡码头往南海边护栏', x: -2245, z: -1638.4, dx: 0, dz: 0, yaw: -Math.PI / 2 },   // 离轮渡售票点 72 米
    { id: 'yanwu', n: '演武大桥 · 观景平台', x: -331, z: 837, dx: 0, dz: 0, yaw: 1.29 },                        // 离演武大桥 spot 42 米
    { id: 'seaworld', n: '海上世界 · 码头往南岸边', x: -1998, z: -5405, dx: 0, dz: 0, yaw: -Math.PI / 2 },      // 离游艇码头栈桥约 61 米
  ];
  for (const s of SPOTS) {
    s.px = s.x; s.pz = s.z; s.gy = ctx.ground ? ctx.ground(s.px, s.pz) : 0;
    // 位置固定（手写坐标已验证），朝向自动找海：16 个方向各探 20 米，取地面最低（水）的那个
    if (ctx.ground) {
      let by = s.yaw, bd = 1e9;
      for (let a = 0; a < 16; a++) {
        const yaw = a / 16 * Math.PI * 2, g = ctx.ground(s.px + Math.sin(yaw) * 20, s.pz + Math.cos(yaw) * 20);
        if (g < bd) { bd = g; by = yaw; }
      }
      if (bd < -.3) s.yaw = by;
    }
  }

  // ===== 钓点实物：鱼桶 + 竿架（简单玩具风模型，一次性摆好）=====
  const mats = new Map();
  const M = c => { let m = mats.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: .65 }); m.userData.toy = true; mats.set(c, m); } return m; };
  const box = (g, w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const cyl = (g, r, h, x, y, z, c, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  for (const s of SPOTS) {
    const g = new THREE.Group(); g.position.set(s.px, s.gy, s.pz); g.rotation.y = s.yaw;
    cyl(g, .19, .42, 0, .21, 0, '#3f7fbf', 12);          // 蓝色鱼桶
    cyl(g, .2, .05, 0, .43, 0, '#dfe8ef', 12);           // 桶沿
    box(g, .04, .8, .04, .34, .4, 0, '#c9a06a');         // 竿架立柱
    const rod = box(g, .025, 1.5, .025, .42, .95, .06, '#2f3a42'); rod.rotation.z = -.22;   // 竿
    box(g, .18, .1, .18, -.34, .05, .1, '#8a6a45');      // 小凳
    g.userData.noFarCull = true; scene.add(g);
    if (ctx.spots && !ctx.spots.some(q => q.name === '钓鱼 · ' + s.n.split(' · ')[0])) ctx.spots.push({ name: '钓鱼 · ' + s.n, sub: '海边钓鱼：站到鱼桶边按 F 开钓', x: s.px, z: s.pz, yaw: s.yaw });
  }

  // ===== 浮漂：水面上的小红球（抛竿后出现）=====
  const bobMat = new THREE.MeshStandardMaterial({ color: '#e8503a', roughness: .5 }); bobMat.userData.toy = true;
  const bobber = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 9), bobMat); bobber.visible = false; bobber.userData.noFarCull = true; scene.add(bobber);

  // ===== 鱼竿 + 鱼线（手里一根短竿，线从竿梢垂到浮漂；不是一根黑线从屏幕底下通到天上）=====
  const rodG = new THREE.Group();
  const rodMat = new THREE.MeshStandardMaterial({ color: '#3a2f28', roughness: .55 }); rodMat.userData.toy = true;
  const rodBody = new THREE.Mesh(new THREE.CylinderGeometry(.018, .03, 1.7, 8), rodMat); rodBody.position.y = .85; rodG.add(rodBody);
  const rodHandle = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, .26, 8), M('#7a5a34')); rodHandle.position.y = .1; rodG.add(rodHandle);
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .05, 10), M('#c9c9c4')); reel.rotation.x = Math.PI / 2; reel.position.set(.02, .22, .03); rodG.add(reel);
  rodG.userData.noFarCull = true; rodG.visible = false; scene.add(rodG);
  const tipObj = new THREE.Object3D(); tipObj.position.set(0, 1.7, 0); rodG.add(tipObj);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const fishLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#eae6dc', transparent: true, opacity: .9 }));
  fishLine.visible = false; fishLine.userData.noFarCull = true; scene.add(fishLine);
  const tmpV = new THREE.Vector3();

  // ===== 界面 =====
  const st = document.createElement('style');
  st.textContent = `#xfsh{position:fixed;inset:0;z-index:31;pointer-events:none;font:14px "Microsoft YaHei",sans-serif;display:none}
#xfsh .btm{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);width:min(440px,88vw)}
#xfsh .card{background:var(--ui-cream,#fff8ec);border:2px solid var(--ui-rim,#f3dfc2);border-radius:var(--ui-r,20px);box-shadow:var(--ui-shadow,0 4px 0 #e6c9a2,0 10px 22px rgba(0,0,0,.18));padding:12px 18px 10px;color:var(--ui-ink,#2b3242);font-family:var(--ui-font,"Microsoft YaHei",sans-serif)}
#xfsh .hd{display:flex;align-items:center;gap:10px;margin-bottom:10px}
#xfsh .hd .lb{font-size:16px;font-weight:900;letter-spacing:.5px}#xfsh .hd .val{margin-left:auto;font-size:15px;font-weight:900;color:var(--ui-orange-d,#e8612d);font-variant-numeric:tabular-nums}
#xfsh .hd button{border:0;border-radius:99px;padding:4px 12px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;background:var(--ui-cream2,#fff2de);color:var(--ui-dim,#7d7466);box-shadow:inset 0 0 0 1.5px var(--ui-rim,#f3dfc2);pointer-events:auto}
#xfsh .md{display:none}#xfsh[data-m=charge] .m-charge,#xfsh[data-m=wait] .m-wait,#xfsh[data-m=hook] .m-hook,#xfsh[data-m=reel] .m-reel{display:block}
#xfsh .trk{position:relative;height:16px;border-radius:99px;background:var(--ui-track,#f0e2cc);box-shadow:inset 0 2px 0 rgba(120,90,50,.1);overflow:hidden}
#xfsh .trk .fill{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:99px;background:linear-gradient(90deg,var(--ui-yellow,#ffc93c),var(--ui-orange,#ff7a45));box-shadow:inset 0 3px 0 rgba(255,255,255,.35)}
#xfsh .trk s{position:absolute;top:4px;bottom:4px;width:2px;margin-left:-1px;border-radius:1px;background:rgba(255,255,255,.75)}
#xfsh .sc{display:flex;justify-content:space-between;margin-top:4px;font-size:11px;color:var(--ui-dim,#7d7466)}
#xfsh .bob{position:relative;height:34px}#xfsh .bob i{position:absolute;left:50%;top:6px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:linear-gradient(#f2665a 50%,#fff 50%);box-shadow:0 0 0 2px #fff,0 2px 4px rgba(0,0,0,.2);animation:xfBob 1.4s ease-in-out infinite}
#xfsh .bob b{position:absolute;left:50%;top:22px;width:44px;height:10px;margin-left:-22px;border-radius:50%;border:2px solid var(--ui-sky,#4fb3f2);opacity:0;animation:xfRip 1.4s ease-out infinite}
@keyframes xfBob{50%{transform:translateY(4px)}}@keyframes xfRip{0%{transform:scale(.4);opacity:.8}100%{transform:scale(1.3);opacity:0}}
#xfsh[data-m=hook] .card{border-color:var(--ui-orange,#ff7a45);animation:xfPulse .5s ease-in-out infinite alternate}@keyframes xfPulse{to{transform:scale(1.03)}}
#xfsh[data-m=hook] .hd .lb{color:var(--ui-orange-d,#e8612d)}#xfsh .m-hook .fill{background:linear-gradient(90deg,var(--ui-coral,#f2665a),var(--ui-orange,#ff7a45))}
#xfsh .ten{position:relative;height:18px;margin-top:30px}#xfsh .ten .zs{position:absolute;inset:0;border-radius:99px;overflow:hidden;display:flex;box-shadow:inset 0 2px 0 rgba(120,90,50,.1)}
#xfsh .ten .zs i{display:block;height:100%}#xfsh .ten .lo{width:28%;background:#cfe6fb}#xfsh .ten .ok{width:54%;background:#c4efd9}#xfsh .ten .hi{width:18%;background:#ffd3c8}
#xfsh .ten .ndl{position:absolute;top:-5px;bottom:-5px;width:8px;margin-left:-4px;border-radius:4px;background:var(--ui-mint,#21b38e);box-shadow:0 0 0 2px #fff,0 2px 5px rgba(0,0,0,.25)}
#xfsh .ten .ndl.lo{background:var(--ui-sky,#4fb3f2)}#xfsh .ten .ndl.hi{background:var(--ui-coral,#f2665a)}
#xfsh .ten .fish{position:absolute;top:-23px;width:28px;height:16px;margin-left:-14px;transition:transform .2s;z-index:1}#xfsh .ten .fish svg{display:block;width:28px;height:16px}
#xfsh .zl{position:relative;height:16px;margin-top:5px;font-size:11px;color:var(--ui-dim,#7d7466)}#xfsh .zl span{position:absolute;transform:translateX(-50%)}
#xfsh .pgw{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;font-weight:800;color:var(--ui-dim,#7d7466)}#xfsh .pgw .trk{flex:1;height:10px}#xfsh .pgw .fill{background:linear-gradient(90deg,var(--ui-mint2,#3fd0a6),var(--ui-mint,#21b38e))}
#xfsh .tip{text-align:center;margin-top:9px;color:var(--ui-dim,#7d7466);font-size:12.5px}
#xfsh .rs{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:auto;width:min(340px,86vw);padding:18px 20px;border-radius:18px;background:linear-gradient(180deg,#fffdf6,#ffe9c4);color:#3a2a20;box-shadow:0 18px 50px rgba(0,0,0,.35);text-align:center;display:none}
#xfsh .rs b{font-size:19px}#xfsh .rs .sz{color:#8a6a50;margin:6px 0 12px}
#xfsh .rs button{border:0;border-radius:12px;padding:10px 16px;margin:0 6px;font:inherit;font-weight:800;cursor:pointer;background:#e8612d;color:#fff}
#xfsh .rs button.g{background:#efe0c4;color:#7a5a34}
#xfsh .dex{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:auto;width:min(520px,92vw);max-height:80vh;overflow:auto;padding:16px 18px;border-radius:18px;background:rgba(255,251,242,.98);color:#3a2a20;box-shadow:0 18px 50px rgba(0,0,0,.4);display:none}
#xfsh .dex h3{margin:0 0 10px;font-size:18px}#xfsh .dex .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}#xfsh .dex .it{padding:6px 8px 8px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #f3dfc2;font-size:13px;text-align:center}
#xfsh .dex .it img{display:block;width:100%;aspect-ratio:2/1;object-fit:contain}#xfsh .dex .it.off img{filter:brightness(0);opacity:.18}#xfsh .dex .it small{display:block;color:#8a6a50;font-size:11.5px;margin-top:2px}
#xfsh .rs .pic{display:block;width:78%;aspect-ratio:2/1;object-fit:contain;margin:-6px auto 4px;filter:drop-shadow(0 4px 6px rgba(80,50,20,.2))}
#xfsh .dex .it.off{color:#b9aea0}#xfsh .dex .it .r{font-size:11px;padding:1px 7px;border-radius:8px;margin-left:6px}
#xfsh .dex .it .r.r0{background:#e4f5ea;color:#2f7a55}#xfsh .dex .it .r.r1{background:#fff2d6;color:#9a6a10}#xfsh .dex .it .r.r2{background:#ffe0e8;color:#a02a4a}
#xfsh .dex .ft{margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:13px}`;
  document.head.appendChild(st);
  const ui = document.createElement('div'); ui.id = 'xfsh';
  // 总策划 12-07：底部条原来是画布，界面隐藏时量到 0 宽，画布只有 220 像素被拉伸到 420，字和条都糊；改成网页元素，照游戏奶白橙色卡片
  const FISH_SVG = '<svg viewBox="0 0 28 16"><path d="M2 8c4-6 13-7 19 0-6 7-15 6-19 0z" fill="#ffb347" stroke="#c9772a" stroke-width="1.2"/><path d="M20 8l7-5v10z" fill="#ff9a4d" stroke="#c9772a" stroke-width="1.2" stroke-linejoin="round"/><circle cx="6.5" cy="7" r="1.3" fill="#2b3242"/></svg>';
  ui.innerHTML = `<div class="btm"><div class="card">
<div class="hd"><span class="lb"></span><span class="val"></span><button class="dexbtn" type="button">📖 图鉴 V</button></div>
<div class="md m-charge"><div class="trk"><i class="fill"></i><s style="left:25%"></s><s style="left:50%"></s><s style="left:75%"></s></div><div class="sc"><span>近</span><span>远</span></div></div>
<div class="md m-wait"><div class="bob"><b></b><i></i></div></div>
<div class="md m-hook"><div class="trk"><i class="fill"></i></div></div>
<div class="md m-reel"><div class="ten"><div class="zs"><i class="lo"></i><i class="ok"></i><i class="hi"></i></div><em class="ndl"></em><span class="fish">${FISH_SVG}</span></div>
<div class="zl"><span style="left:14%">太松</span><span style="left:55%">刚好 · 鱼往哪窜就跟着调</span><span style="left:91%">太紧</span></div>
<div class="pgw"><span>收线</span><div class="trk"><i class="fill"></i></div></div></div>
<div class="tip"></div></div></div>
<div class="rs"></div><div class="dex"></div><div class="prep"></div>`;
  document.body.appendChild(ui);
  const btm = ui.querySelector('.btm'), lbEl = ui.querySelector('.hd .lb'), valEl = ui.querySelector('.hd .val');
  const chFill = ui.querySelector('.m-charge .fill'), hkFill = ui.querySelector('.m-hook .fill'), pgFill = ui.querySelector('.pgw .fill');
  const ndl = ui.querySelector('.ten .ndl'), fishMk = ui.querySelector('.ten .fish');
  const tipEl = ui.querySelector('.tip'), rsEl = ui.querySelector('.rs'), dexEl = ui.querySelector('.dex');
  const prepEl = ui.querySelector('.prep');
  const dexBtn = ui.querySelector('.dexbtn'); if (dexBtn) dexBtn.addEventListener('click', e => {e.stopPropagation(); openDex();});
  const setUI = on => { ui.style.display = on ? 'block' : 'none'; };
  const tip = t => { tipEl.textContent = t || ''; };

  function showPrep(msg = '') {
    const state = gear.state(), next = RODS[state.rod + 1], rod = gear.rod();
    prepEl.innerHTML = `<h3>钓点小铺 · 抛竿前准备</h3><p>${R.spot ? R.spot.n : ''} · 钱包 ¥${ctx.wallet ? Math.round(ctx.wallet.money) : 0}</p><p>首次赠送 5 份虾；鱼饵只改变偏好，地点、时段和稀有度仍然生效。</p><div class="msg" role="status">${msg}</div>
${BAITS.map(b => `<div class="bait"><div><b>${b.n} ${gear.have(b.id) ? '×' + gear.have(b.id) : '未拥有'}</b><small>${b.hint}${b.consume ? ' · 每次抛竿用一份' : ''}</small></div><div><button data-bait="${b.id}" aria-pressed="${state.bait === b.id}" ${!gear.have(b.id) ? 'disabled' : ''}>${state.bait === b.id ? '已选' : '选择'}</button><button data-buy-bait="${b.id}" ${!b.consume && gear.have(b.id) ? 'disabled' : ''}>¥${b.price} / ${b.pack}${b.consume ? '份' : '枚'}</button></div></div>`).join('')}
<div class="rod"><b>${rod.n} · 升级 ${state.rod}/2</b><p>刚好区间 ${Math.round(rod.lo * 100)}%–${Math.round(rod.hi * 100)}% · 收线速度 ${Math.round(rod.speed / RODS[0].speed * 100)}%</p>${next ? `<button data-rod-upgrade>升级${next.n} · ¥${next.price}</button>` : '<strong>两次升级已完成</strong>'}</div><div class="actions"><button data-fish-start ${gear.have(state.bait) ? '' : 'disabled'}>用${gear.bait().n}开始钓鱼</button><button data-fish-close>收起</button></div>`;
    prepEl.style.display = 'block';
  }
  prepEl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    if (b.dataset.bait) {gear.select(b.dataset.bait); showPrep();}
    else if (b.dataset.buyBait) {const r = gear.buy(b.dataset.buyBait); showPrep(r.msg);}
    else if (b.hasAttribute('data-rod-upgrade')) {const r = gear.upgrade(); showPrep(r.msg);}
    else if (b.hasAttribute('data-fish-start')) {if (!gear.have(gear.state().bait)) return; prepEl.style.display = 'none'; btm.style.visibility = ''; R.st = 'charge'; R.t = 0; drawBar();}
    else if (b.hasAttribute('data-fish-close')) close();
  });
  const gearStyle = document.createElement('style'); gearStyle.textContent = `
#xfsh .dex{z-index:2}#xfsh .prep{display:none;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,94vw);max-height:90dvh;overflow:auto;pointer-events:auto;box-sizing:border-box;background:var(--ui-cream);color:var(--ui-ink);padding:18px;border:2px solid var(--ui-rim2);border-radius:20px;box-shadow:var(--ui-shadow)}#xfsh .prep h3{margin:0 0 8px;font-size:20px}#xfsh .prep p{font-size:12px;line-height:1.5;color:var(--ui-text2);margin:6px 0}#xfsh .prep .bait{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--line2)}#xfsh .bait>div{min-width:0}#xfsh .bait small{display:block;font-size:12px;line-height:1.5;color:var(--ui-text2)}#xfsh .bait>div:last-child{display:flex;align-items:center;gap:6px;flex-shrink:0}#xfsh .prep button{min-height:40px;border:2px solid var(--ui-rim2);border-radius:12px;background:var(--ui-cream2);color:var(--ui-ink);font:inherit;font-size:12px;padding:6px 10px;cursor:pointer}#xfsh .prep button[aria-pressed=true]{border-color:var(--ui-mint);font-weight:900}#xfsh .prep button:disabled{opacity:.55;cursor:default}#xfsh .prep .rod{padding:12px 0}#xfsh .prep .actions{display:flex;justify-content:space-between;gap:8px}#xfsh .prep [data-fish-start]{background:var(--ui-orange);font-weight:800}#xfsh .prep .msg{color:var(--ui-orange-t);font-size:13px;min-height:18px}#xfsh .prep button:focus-visible{outline:3px solid var(--ui-sky);outline-offset:2px}#xfsh .rs button{min-height:40px;margin:4px} @media(max-width:480px){#xfsh .bait{flex-direction:column}#xfsh .btm{bottom:90px}} @media(prefers-reduced-motion:reduce){#xfsh *{animation:none!important}}`;
  document.head.appendChild(gearStyle);

  // ===== 状态机 =====
  // idle 待机 → charge 蓄力 → fly 抛竿飞行 → wait 等咬钩 → hook 咬钩窗口 → reel 收线 → result
  const R = { st: 'idle', spot: null, power: 0, chargeUp: false, t: 0, biteT: 0, biteWin: 0, hooked: false,
    dist: 0, pos: [0, 0], fish: null, tension: .5, slack: 0, hold: false, fishX: .5, fishV: 0, duration: 0, elapsed: 0, caught: null, hover: 0 };
  let nearSpot = null;
  const nearCheck = () => {
    const P = ctx.__P; nearSpot = null; if (!P || !walkMode()) return;
    for (const s of SPOTS) if (Math.hypot(P.x - s.px, P.z - s.pz) < 5.5 && Math.abs(P.y - s.gy) < 3) { nearSpot = s; break; }   // 5.5 米：传送落点会被护栏/碰撞推开一点，得留余量
  };

  // 选鱼：地点 + 时段 + 稀有度权重
  function rollFish(spotId) {
    const m = mday();
    const pool = FISH.filter(f => f.spots.includes(spotId) && (!f.hours.length || f.hours.some(([a, b]) => a <= b ? (m >= a && m < b) : (m >= a || m < b))));
    const w = pool.map(f => gear.weight(f));
    const sum = w.reduce((a, b) => a + b, 0); let r = Math.random() * sum;
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1] || FISH[0];
  }
  const sizeOf = f => f && f.sz ? Math.round((f.sz[0] + Math.random() * (f.sz[1] - f.sz[0])) * 10) / 10 : 20;

  // 抛竿落点（游戏世界坐标，就在钓点前方 4~14 米的海面上）
  function castPoint() {
    const s = R.spot, far = 8 + R.power * 12;
    const ax = Math.sin(s.yaw), az = Math.cos(s.yaw);     // 面朝海
    return [s.px + ax * far + (Math.random() - .5) * 2, s.pz + az * far + (Math.random() - .5) * 2];
  }

  function open(spotId) {
    const s = SPOTS.find(q => q.id === spotId) || nearSpot; if (!s) return false;
    if (ctx.fishing.busy() || (ctx.fishCook && ctx.fishCook.busy())) return false;
    {const w = ctx.weather && ctx.weather.closed && ctx.weather.closed('fish'); if (w) {toast('先别钓了', w); return false;}}   // 地编 天气：暴雨海边危险
    R.st = 'prep'; R.hold = false; R.spot = s; R.power = 0; R.chargeUp = false; R.t = 0; R.hooked = false; R.fish = null; R.caught = null;
    setUI(true); btm.style.visibility = 'hidden'; showPrep(); rsEl.style.display = 'none'; dexEl.style.display = 'none'; tip('按住鼠标或空格蓄力，松开抛竿 · Esc 收起');
    if (document.pointerLockElement) document.exitPointerLock();
    if (window.xmUI && xmUI.hold) xmUI.hold('fishing');
    return true;
  }
  // 总策划 12-07：一条处理完接着钓下一竿（原来直接收起，每条都要重新按 F）
  function again() {const s = R.spot; if (!s) return close(); R.st = 'idle'; open(s.id);}
  function close() {
    R.st = 'idle'; R.spot = null; R.chargeUp = false; R.hooked = false;
    prepEl.style.display = 'none'; bobber.visible = false; rodG.visible = false; fishLine.visible = false; setUI(false); rsEl.style.display = 'none'; dexEl.style.display = 'none';
    if (window.xmUI && xmUI.release) xmUI.release('fishing');
  }
  const busy = () => R.st !== 'idle';

  // ===== 输入：鼠标按住蓄力/收线，点击钩鱼 =====
  const onDown = e => {
    if (e.button != null && e.button !== 0) return;
    if (!busy()) return;
    if (R.st === 'prep' || rsEl.style.display !== 'none' || dexEl.style.display !== 'none') return;
    if (e.target && e.target.closest && e.target.closest('#xfsh button,#xfsh .prep,#xfsh .rs,#xfsh .dex')) return;
    e.preventDefault(); e.stopPropagation();
    if (R.st === 'charge') { R.chargeUp = true; return; }
    if (R.st === 'hook') { R.hooked = true; R.st = 'reel'; R.tension = .5; R.elapsed = 0; R.progress = 0; tip('收线：按住鼠标加张力、松开减张力，让鱼保持在中间'); return; }
    if (R.st === 'reel') { R.hold = true; return; }
  };
  const onUp = e => {
    if (!busy()) return;
    if (R.st === 'charge' && R.chargeUp) {
      R.chargeUp = false; if (!gear.cast()) {R.st = 'prep'; btm.style.visibility = 'hidden'; showPrep('鱼饵用完了，补充后再抛竿'); return;} R.st = 'fly'; R.t = 0;
      const pt = castPoint(); R.pos = pt; R.dist = 8 + R.power * 12;
      bobber.position.set(pt[0], ctx.ground ? Math.max(0.05, ctx.ground(pt[0], pt[1])) : .05, pt[1]); bobber.visible = true;
      R.biteT = 1.6 + Math.random() * 3.4;   // 抛出去后 1.6~5 秒咬钩
      tip('盯着浮漂……');
      return;
    }
    if (R.st === 'reel') R.hold = false;
  };
  addEventListener('mousedown', onDown, true);
  addEventListener('mouseup', onUp, true);
  addEventListener('keydown', e => {
    if (!busy()) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); return; }
    if (e.code === 'Space' && !e.repeat) {e.stopImmediatePropagation(); e.preventDefault(); onDown(e); return;}
    if (e.code === 'KeyV') { e.stopImmediatePropagation(); e.preventDefault(); openDex(); }   // 只在钓鱼界面里能开图鉴（全局 V 已去掉，不和开船切视角抢键）
  }, true);

  addEventListener('keyup', e => {if (busy() && e.code === 'Space') {e.stopImmediatePropagation(); e.preventDefault(); onUp(e);}}, true);
  addEventListener('blur', () => {R.hold = false; R.chargeUp = false;});

  // ===== F 交互（抢在其它系统前面）=====
  (ctx.fTake = ctx.fTake || []).push(() => !!nearSpot && !busy());
  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || e.repeat || ctx.work?.claimsF?.() || busy() || !nearSpot || !walkMode()) return;
    e.stopImmediatePropagation(); e.preventDefault(); open(nearSpot.id);
  }, true);

  // ===== 每帧 =====
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(.05, dt || 0);
    if (dexEl.style.display === 'block') return;   // 图鉴打开时暂停钓鱼推进（看鱼的时候鱼不会跑）。注意：初始内联样式是空串，不能写 !== 'none' 否则每帧都 return
    // 鱼竿：拿在手里（玩家右前方），鱼竿朝前上方；鱼线从竿梢连到浮漂
    {const P = ctx.__P;
      if (busy() && P) {
        const yaw = P.yaw || 0, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);   // 总策划 12-07：镜头正前方是 (sin, cos)，右手边是 (−cos, sin)；原来右手边算反，竿子跑到左后方，第一人称看不见
        rodG.position.set(P.x + rx * .2 + fx * .6, P.y + 1.0, P.z + rz * .2 + fz * .6);
        rodG.rotation.set(.95, yaw, -.08, 'YXZ');   // 往正前上方斜伸
        rodG.visible = true;
        tipObj.getWorldPosition(tmpV);
        if (bobber.visible) {
          lineGeo.attributes.position.setXYZ(0, tmpV.x, tmpV.y, tmpV.z);
          lineGeo.attributes.position.setXYZ(1, bobber.position.x, bobber.position.y + .05, bobber.position.z);
          lineGeo.attributes.position.needsUpdate = true; lineGeo.computeBoundingSphere();
          fishLine.visible = true;
        } else fishLine.visible = false;
      } else {rodG.visible = false; fishLine.visible = false;}
    }
    look -= dt;
    if (look <= 0) { look = .2; nearCheck(); if (!busy() && nearSpot) showPrompt(); else if (!busy()) showPrompt(''); }
    if (!busy()) return;

    // 蓄力：来回涨（0→1→0），松开时取当前值
    if (R.st === 'charge') {
      R.t += dt; const ph = (R.t * .9) % 2; R.power = ph < 1 ? ph : 2 - ph;
      tip(R.chargeUp ? `蓄力 ${Math.round(R.power * 100)}% · 松开抛竿` : `${gear.bait().n} · ${gear.rod().n} · 按住鼠标或空格蓄力，松开抛竿`);
    } else if (R.st === 'fly') {
      R.t += dt; if (R.t > .45) { R.st = 'wait'; R.t = 0; }
    } else if (R.st === 'wait') {
      R.t += dt; bobber.position.y += Math.sin(R.t * 6) * .0012;
      if (R.t >= R.biteT) { R.st = 'hook'; R.biteWin = .85; R.t = 0; R.fish = rollFish(R.spot.id); tip('咬钩了！快点一下鼠标！'); }   // 咬钩这一刻定鱼（原来没定，收线满了 sizeOf(null) 崩）
    } else if (R.st === 'hook') {
      R.t += dt; R.biteWin -= dt; bobber.position.y = Math.max(-.1, bobber.position.y - dt * .9);
      if (R.biteWin <= 0) { R.st = 'result'; R.caught = { trash: true, n: '鱼跑了', price: 0 }; showResult(); }
    } else if (R.st === 'reel') {
      R.elapsed += dt;
      // 鱼左右窜：目标位置在 0~1 之间随机游走，越稀有越猛
      const f = R.fish || { hp: 1 };
      R.fishV += (Math.random() - .5) * f.hp * 1.8 * dt * 10 - R.fishX * .25 * f.hp * dt;
      R.fishV = Math.max(-1.2, Math.min(1.2, R.fishV));
      R.fishX = Math.max(.06, Math.min(.94, R.fishX + R.fishV * dt));
      // 张力：按住往上涨、松开往下掉；鱼在右侧时涨得快（拉扯）
      const pull = R.hold ? 1.0 : -.7;
      R.tension += (pull + (R.fishX - .5) * .2 * f.hp) * dt;
      R.tension = Math.max(0, Math.min(1, R.tension));
      // 爆线 / 松脱
      if (R.tension >= .995) { R.st = 'result'; R.caught = { trash: true, n: '线断了，鱼跑了', price: 0 }; showResult(); }
      else if (R.tension <= .005) { R.st = 'result'; R.caught = { trash: true, n: '线太松，鱼跑了', price: 0 }; showResult(); }
      // 收线进度：张力在绿区（0.35~0.75）时进度涨
      const good = R.tension > gear.rod().lo && R.tension < gear.rod().hi;
      R.progress = (R.progress || 0) + (good ? dt * gear.rod().speed / Math.sqrt((R.fish && R.fish.hp) || 1) : -dt * .08);   // 总策划 12-07：原来 1.4 秒就收完，改成 3～4 秒（越有劲的鱼越久）
      R.progress = Math.max(0, Math.min(1, R.progress));
      if (R.progress >= 1) {
        const f2 = R.fish || rollFish(R.spot.id), sz = sizeOf(f2);
        R.st = 'result';
        if (Math.random() < .12 && f2.rar === 0) { const tr = TRASH[Math.floor(Math.random() * TRASH.length)]; R.caught = { trash: true, n: tr.n, price: tr.price, img: tr.img }; }
        else R.caught = { trash: false, f: f2, n: f2.n, size: sz, price: Math.max(1, (f2.price * (sz / f2.sz[1]) + f2.price * .2) * (ctx.trade?.fishK(f2.id) ?? 1)) };   // 交易行（地编 12-17）：跟鲜鱼行情，同一种鱼当天卖得越多越便宜
        showResult();
      }
    }
    // 画界面
    drawBar();
  });

  // ===== 底部条（网页元素，每帧只改宽度和位置） =====
  let lastM = '';
  const pct = v => (Math.max(0, Math.min(1, v)) * 100).toFixed(1) + '%';
  function drawBar() {
    const m = R.st === 'charge' || R.st === 'wait' || R.st === 'hook' || R.st === 'reel' ? R.st : 'idle';
    if (m !== lastM) { lastM = m; ui.dataset.m = m; lbEl.textContent = { idle: '🎣 准备抛竿', charge: '🎣 抛竿蓄力', wait: '🎣 等浮漂下沉', hook: '🐟 咬钩了！快点一下', reel: '🐟 收线' }[m]; valEl.textContent = ''; }
    if (m === 'charge') { chFill.style.width = pct(R.power); valEl.textContent = Math.round(R.power * 100) + '%'; }
    else if (m === 'hook') hkFill.style.width = pct((R.biteWin || 0) / .85);
    else if (m === 'reel') {
      const t = R.tension, p = R.progress || 0;
      ui.querySelector('.ten .lo').style.width = pct(gear.rod().lo); ui.querySelector('.ten .ok').style.width = pct(gear.rod().hi - gear.rod().lo); ui.querySelector('.ten .hi').style.width = pct(1 - gear.rod().hi);
      ndl.style.left = pct(t); ndl.className = 'ndl' + (t < gear.rod().lo ? ' lo' : t > gear.rod().hi ? ' hi' : '');
      fishMk.style.left = pct(R.fishX || .5); fishMk.style.transform = (R.fishV || 0) > 0 ? 'scaleX(-1)' : '';
      pgFill.style.width = pct(p); valEl.textContent = Math.round(p * 100) + '%';
    }
  }

  // ===== 结果 =====
  function showResult() {
    const c = R.caught || {};
    bobber.visible = false;
    if (!c.trash && c.f) {
      const rec = DB.cat[c.f.id] || (DB.cat[c.f.id] = { n: 0, max: 0 });
      rec.n++; rec.max = Math.max(rec.max, c.size);
      save();
      emit('fish_catch', { id: c.f.id, name: c.f.n, size: c.size, rar: c.f.rar, spot: R.spot && R.spot.id });
      rsEl.innerHTML = `<img class="pic" src="${PIC('fish_' + c.f.id)}" alt=""><b>钓到 ${c.n}！</b><div class="sz">${c.size} 厘米 · ${['普通', '少见', '稀有'][c.f.rar]} · 约值 ¥${Math.round(c.price)}</div>
<div><button class="sell">卖钱 ¥${Math.round(c.price)}</button><button class="take">带走做饭</button><button class="keep g">放生</button></div>`;
      for (const [selector, mode, title] of [['.sell', 'sell', `卖了 ¥${Math.round(c.price)}`], ['.take', 'take', '放进背包了'], ['.keep', 'release', '放生了']]) rsEl.querySelector(selector).onclick = () => {
        if (!gear.settle(c, mode)) return;
        toast(title, mode === 'take' ? c.n + ' · 回帝景苑厨房做清蒸鱼' : c.n);
        if(mode==='sell')emit('shift_fish',{spot:R.spot?.id,rare:c.f.rar});
        if(busy())again();
      };
    } else {
      rsEl.innerHTML = `${c.img ? `<img class="pic" src="${PIC(c.img)}" alt="">` : ''}<b>${c.n || '什么也没钓到'}</b><div class="sz">${c.img ? '钓上来一堆垃圾，顺手带走扔掉' : '换个时机再来试试'}</div><div><button class="keep">好的</button></div>`;
      rsEl.querySelector('.keep').onclick = () => again();
    }
    rsEl.style.display = 'block'; tip(''); btm.style.visibility = 'hidden';   // 总策划 12-07：结果弹窗下面不再压着一块空的深色条
  }

  // ===== 图鉴 =====
  function openDex() {
    const rows = FISH.map(f => {
      const rec = DB.cat[f.id];
      const rar = ['普通', '少见', '稀有'][f.rar];
      return `<div class="it ${rec ? '' : 'off'}"><img src="${PIC('fish_' + f.id)}" alt=""><div><b>${rec ? f.n : '？？？'}</b><span class="r r${f.rar}">${rar}</span></div>
<small>${rec ? `钓过 ${rec.n} 只 · 最大 ${rec.max} 厘米` : '还没钓到'}</small></div>`;
    }).join('');
    const got = FISH.filter(f => DB.cat[f.id]).length;
    dexEl.innerHTML = `<h3>🎣 钓鱼图鉴 ${got}/${FISH.length}</h3><div class="grid">${rows}</div>
<div class="ft"><span>卖鱼累计 ¥${Math.round(DB.money)}</span><span><button class="g" id="xdex-close" style="border:0;border-radius:10px;padding:6px 14px;font:inherit;font-weight:700;cursor:pointer;background:#efe0c4;color:#7a5a34">关闭</button></span></div>`;
    dexEl.style.display = 'block';
    dexEl.querySelector('#xdex-close').onclick = () => { dexEl.style.display = 'none'; };
  }

  // 提示条（复用 xprompt 风格）
  const pr = document.createElement('div'); pr.className = 'panel xfish-prompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>';
  pr.style.cssText = 'position:fixed;left:50%;bottom:290px;transform:translateX(-50%);z-index:29;display:none;padding:8px 16px;border-radius:14px;background:rgba(255,250,240,.95);font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 6px 18px rgba(0,0,0,.18);align-items:center;gap:8px';
  document.body.appendChild(pr);
  let prK = '';
  function showPrompt(t) {
    const k = t || '';
    if (k === prK) return; prK = k;
    if (!t) { pr.style.display = 'none'; return; }
    pr.style.display = 'flex'; pr.querySelector('span').textContent = '海边钓鱼';
    pr.querySelector('small').textContent = t;
  }
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    if (busy()||ctx.work?.claimsF?.()) { showPrompt(''); return; }
    if (nearSpot) showPrompt(`${nearSpot.n} · 按 F 开钓`);
    else if (R.dexHold) return;
  });

  // （全局 V 键已去掉：会和开船、游艇切视角抢键；图鉴只在钓鱼界面里按 V 或点按钮打开）

  // 图鉴里也记一条图鉴入口到「收藏」类 spot 提示（不强求）
  return ctx.fishing = {
    open, close, busy, gear, spots: SPOTS, dex: () => JSON.parse(JSON.stringify(DB)),
    sellAll: () => 0,
    list: () => FISH.map(f => ({ id: f.id, n: f.n, rar: f.rar })),
  };
}
