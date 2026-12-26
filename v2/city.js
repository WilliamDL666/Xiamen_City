import {linkChunk} from './road_links.js?v=1012';
import {zhongClear} from './zhongpark_plan.js?v=1012';
import {clearXidi} from './xidi_plan.js?v=1012';
import {clearShuzhuang} from './shuzhuang.js?v=1012';
import {northClear} from './northview_plan.js?v=1012';
import {legacyQuay,recessBank} from './harbour_plan.js?v=1012';
import {tideHeight,tidalSand,rampSand} from './tide_plan.js?v=1012';
import {oldGround} from './yanwu_plan.js?v=1012';
import {clearPearl} from './pearl_plan.js?v=1012';
import {newSportsGround,plazaTree} from './xmu_grounds.js?v=1012';
import {classicHarbour,neighbourhood,quietHours,roadLight} from './harbour_lights.js?v=1012';
import {islandLot,recede,blockTint,cornice,roofCourt} from './island_blocks.js?v=1012';
import {profile,roofline} from './roof_profiles.js?v=1012';
import {makeTypeShells} from './type_shells.js?v=1012';
import {installFlowerStreets,crownForks} from './island_bloom.js?v=1012';
import {districtCharacter} from './district_character.js?v=1012';
import {islandCanopy} from './island_canopy.js?v=1012';
import {keepRoadClear} from './curb_clear.js?v=1012';
import {HOTEL_SITES} from './kempinski_sites.js?v=1012';
import {reserveWorkPlazas} from './work_lounges.js?v=1012';
import {streetDetail} from './street_detail.js?v=1012';
import {pix, freeArray, freePix} from './freepix.js?v=1012';
import {jianyeLot,addJianye} from './jianyelu.js?v=1012';
import {paintSurface, paintLevel} from './anime.js?v=1012';
// 城市：按 256 米一块读数据，造地形（路面/人行道/绿地画进地块贴图）、楼（自动立面）、标线、斑马线、树、路灯
import {refinedStreet, archFrond, palmTexture, leafShade, treeBatch, lampBatch, lampMaterial, farWalls} from './street_finish.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeResBld} from './resbld.js?v=1012';
import {roadPaint} from './road_paint.js?v=1012';
import {fixBld, extraBld} from './city_hfix.js?v=1012';   // 地编 12-11：老小区猜高了的楼按片区改回 6～7 层
import {gpuOnly} from './perf.js?v=1012';

export async function makeCity(ctx) {
  const {THREE, scene, W, ground, cv, ctex, img, rnd, rr, pick, U, GL, TL, MAXANI} = ctx;
  reserveWorkPlazas(ctx);
  // 酒店门廊到人行道之间的铺地应早于地块的树、草簇和碰撞登记。
  // 鹭江宾馆紧挨原人行道，不跨越前方车行道重新铺设。
  // A 塔海侧人行道紧邻车道。仅清掉挡门的三棵树及其碰撞，不改行车道铺装。
  const forecourts=[{X:-692,Z:534,c:Math.SQRT1_2,s:-Math.SQRT1_2,width:10.2,depth:9.18}];
  for(const {id,door:[X,Z],a} of HOTEL_SITES){
    const [width,depth]={kempinski:[30,18],westin:[23,23],panji:[22,15],sheraton:[11,13]}[id]||[];
    if(!width)continue;
    const c=Math.cos(a),s=Math.sin(a);
    // 凯宾斯基左端人行道斜向回收，避免覆盖湖滨中路车道边缘。
    const left=id==='kempinski'?16.42:depth;
    const ring=[[-width,-1],[width,-1],[width,depth],[0,depth],[-width,left]].map(([x,z])=>[X+x*c+z*s,Z-x*s+z*c]);
    const xs=ring.map(v=>v[0]),zs=ring.map(v=>v[1]);
    ctx.plazas.push({rings:[ring],ch:'foot',clear:true,bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]});
    forecourts.push({X,Z,c,s,width,depth});
  }
  // 海侧门外的两条滨海步道共用一条落客车道。只在门前阻止沿步道刷出灌木。
  ctx.conradDrive=(x,z)=>{
    const dx=x+692,dz=z-534,v=(dz-dx)*Math.SQRT1_2;
    return v>-.24&&v<9.14&&Math.abs((dx+dz)*Math.SQRT1_2)<11.62;
  };
  const prevNoTree=ctx.noTree;
  ctx.noTree=(x,z,r)=>{
    for(const {X,Z,c,s,width,depth} of forecourts){
      if(Math.abs(x-X)+Math.abs(z-Z)>55)continue;
      const u=(x-X)*c-(z-Z)*s,v=(x-X)*s+(z-Z)*c;
      if(v> -2&&v<depth+1.6&&Math.abs(u)<width+1.2)return true;
    }
    return !!prevNoTree?.(x,z,r);
  };
  // 地形挖洞（地编 地铁）：地铁出入口楼梯口这些旋转矩形里，地形片元直接丢掉，露出下面的楼梯；metro.js 往里填（中心 x,z + 朝向 sin,cos；半宽、半长）
  // 全城登记所有洞口。每个地块仅传入相交的洞，整片海面及站前广场只检查相机附近。
  const TH = ctx.terrainHoles = {A: {value: Array.from({length: 128}, () => new THREE.Vector4())}, B: {value: Array.from({length: 128}, () => new THREE.Vector4())}, n: {value: 0}};
  TH.window = (x, z, span) => {
    let count = -1, n = 0, cx = NaN, cz = NaN;
    const A = Array.from({length: 32}, () => new THREE.Vector4()), B = A.map(a => a.clone());
    function refresh() {
      const u = span ? x : Math.round((ctx.camera?.position.x || 0) / 80) * 80 - 480;
      const v = span ? z : Math.round((ctx.camera?.position.z || 0) / 80) * 80 - 480;
      if (count === TH.n.value && u === cx && v === cz) return;
      cx = u; cz = v; count = TH.n.value; n = 0;
      for (let k = 0; k < count; k++) {
        const a = TH.A.value[k], b = TH.B.value[k], r = Math.hypot(b.x, b.y) + .25;
        if (a.x < u-r || a.y < v-r || a.x > u+(span||960)+r || a.y > v+(span||960)+r) continue;
        if (n >= A.length) break;
        A[n].copy(a); B[n++].copy(b);
      }
    }
    return {uHoleA: {get value(){refresh();return A;}}, uHoleB: {get value(){refresh();return B;}}, uHoleN: {get value(){refresh();return n;}}};
  };
  const CH = W.chunk;
  const V3 = THREE.Vector3;

  // ================= 立面贴图：颜色图（墙按楼着色）+ 遮罩图（R 墙会被染色 / G 玻璃 / B 夜里能亮的窗） =================
  // 每张贴图 = bays 个开间 × floors 层；楼的 UV 以米为单位，除以 (tw, th) 就对上开间和层
  // 每种楼型 4 套设计（别墅 3、厦大 2、寺庙 1），按楼随机分
  const CFG = {low: [4, 4, 3.3, 3.0], old: [4, 4, 3.6, 3.2], mid: [4, 4, 3.4, 3.0], res: [4, 4, 3.3, 3.0], office: [8, 4, 1.5, 3.8], villa: [3, 2, 3.6, 3.8], xmu: [3, 2, 3.8, 4.0], temple: [3, 1, 4, 5], mn: [3, 3, 3.2, 3.2]};
  const NV = {low: 4, old: 4, mid: 4, res: 4, office: 4, villa: 6, xmu: 2, temple: 1, mn: 2};   // 鼓浪屿：0-2 红砖/白券廊洋楼，3-5 照龙头路实景（粉米灰泥、花岗岩砌块、底层小店）
  // 竖直渐变：逐行填纯色（Chrome 画布渐变带抖动噪点，放大后像雪花）
  const hex = c => {const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];};
  function vgrad(g, x, y, w, h, stops) {
    const S = stops.map(([t, c]) => [t, hex(c)]);
    for (let r = 0; r < h; r += 1) {
      const t = r / Math.max(1, h); let i = 0; while (i < S.length - 2 && t > S[i + 1][0]) i++;
      const [t0, a] = S[i], [t1, b] = S[i + 1], f = Math.min(1, Math.max(0, (t - t0) / (t1 - t0 || 1)));
      g.fillStyle = `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`; g.fillRect(x, y + r, w, 1.6);
    }
  }
  const TOYF = !refinedStreet;   // 玩具风立面：干净、没有污渍和防盗网
  function facade(kind, v) {
    // 窗色、雨痕走独立序列，切换精修不改变后续城市生成的随机数。
    let detailSeed = 37 + v * 91 + kind.length * 73;
    const detailRnd = () => (detailSeed = detailSeed * 16807 % 2147483647) / 2147483647;
    const detailRange = (a, b) => a + (b - a) * detailRnd();
    const glassTones = ['#708593','#647989','#7a909c','#78756c','#77909c','#6e8491'];
    const S = 1024, k = S / 512;
    const [c, g] = cv(S, S), [m, gm] = cv(S, S);
    const [bays, floors, bw, fh] = CFG[kind], cw = S / bays, rh = S / floors;
    const MK = {w: '#ff0000', a: '#000000', g: '#00ffff', n: '#00ff00', d: '#000000'};
    const R = (x, y, w, h, col, l = 'a') => {if (col.stops) vgrad(g, x, y, w, h, col.stops); else {g.fillStyle = col; g.fillRect(x, y, w, h);} gm.fillStyle = MK[l]; gm.fillRect(x, y, w, h);};
    const tone = (x, y, w, h, col) => {if (/rgba\((0,0,0|40,35,30|55,48,40|60,20,10|90,30,20)/.test(col.replace(/ /g, ''))) col = col.replace(/,([\d.]+)\)$/, (m, a) => ',' + (parseFloat(a) * (TOYF ? .35 : .72)).toFixed(3) + ')'); g.fillStyle = col; g.fillRect(x, y, w, h);};   // 玩具风：阴影、污渍、雨痕淡到三分之一          // 只改颜色：墙上的阴影、污渍（仍然被染色）
    const glassG = () => TOYF ? ({stops: [[0, '#d2ecfc'], [.5, '#a2d2f2'], [1, '#7cb6e2']]}) : ({stops: [[0, '#aec3cf'], [.35, glassTones[Math.floor(detailRnd()*glassTones.length)]], [1, '#414e56']]});
    // 一扇窗：墙上的凹进阴影、窗框、玻璃、竖梃、窗台、窗台下雨痕
    // 玩具风窗户：圆角白框、浅天蓝玻璃（上浅下深一点）、一道斜白高光，没有防盗网和雨痕
    const rr_ = (x, y, w, h, r, col, l) => {for (const [cc, fill] of [[g, col], [gm, MK[l]]]) {cc.fillStyle = fill; cc.beginPath(); cc.roundRect(x, y, w, h, r); cc.fill();}};
    const winToy = (x, y, w, h, o = {}) => {
      const f = Math.max(5, (o.f ?? 3) * 1.6) * k, rad = Math.min(w, h) * .18;
      rr_(x - f, y - f, w + 2 * f, h + 2 * f, rad + f, '#ffffff', 'd');
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#bfe3fb'); gr.addColorStop(1, '#7fb9e6');
      for (const [cc, fill, lay] of [[g, gr, 0], [gm, MK[o.lit === false ? 'n' : 'g'], 1]]) {cc.fillStyle = fill; cc.beginPath(); cc.roundRect(x, y, w, h, rad); cc.fill();}
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, rad); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(x + w * .15, y + h); g.lineTo(x + w * .45, y); g.lineTo(x + w * .62, y); g.lineTo(x + w * .32, y + h); g.fill(); g.restore();
      const nm = o.mul ?? (w > 70 * k ? 2 : 1); g.fillStyle = '#ffffff'; for (let i = 1; i <= nm; i++) g.fillRect(x + w * i / (nm + 1) - 2 * k, y, 4 * k, h);
      if (o.shutter) {const sc = o.shutter, sw = w * .42; for (const sx of [x - f - sw - 2 * k, x + w + f + 2 * k]) rr_(sx, y - f, sw, h + 2 * f, 4 * k, sc, 'a');}
    };
    const win = (x, y, w, h, o = {}) => {
      if (TOYF) return winToy(x, y, w, h, o);
      const f = (o.f ?? 3) * k, fc = o.frame || '#c9cdd0';
      tone(x - f - 3 * k, y - f - 3 * k, w + 2 * f + 6 * k, h + 2 * f + 6 * k, 'rgba(0,0,0,.08)');
      R(x - f, y - f, w + 2 * f, h + 2 * f, fc, 'd');
      R(x, y, w, h, glassG(y, h), o.lit === false ? 'n' : 'g');
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y, w, 4 * k); g.fillRect(x, y, 3 * k, h);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + w * .1, y + 6 * k, w * .25, h * .5);
      g.fillStyle = fc; const nm = o.mul ?? (w > 70 * k ? 2 : 1); for (let i = 1; i <= nm; i++) g.fillRect(x + w * i / (nm + 1) - 1.5 * k, y, 3 * k, h);
      if (o.tr) g.fillRect(x, y + h * .28, w, 3 * k);
      if (o.sill !== false) {R(x - f - 3 * k, y + h + f, w + 2 * f + 6 * k, 4 * k, o.sillc || '#e6e4de', 'd'); tone(x - f - 3 * k, y + h + f + 4 * k, w + 2 * f + 6 * k, 5 * k, 'rgba(0,0,0,.12)');
        for (let s = 0; s < 3; s++) tone(x + detailRange(0, w), y + h + f + 9 * k, detailRange(2, 5) * k, detailRange(15, 60) * k, 'rgba(40,35,30,.06)');}
      // 老街窗台下的阴影、窗框内衬和玻璃反光烘入原图集，不增加窗户网格。
      const trim = kind==='old' || kind==='mn';
      tone(x,y+h-2*k,w,2*k,'rgba(255,252,239,.26)');
      tone(x-f,y-f,w+2*f,k,'rgba(255,251,232,.5)');
      if(trim)tone(x-f,y+h+f+4*k,w+2*f,2*k,'rgba(44,38,33,.22)');
      if (o.grille && !TOYF) {   // 防盗网（玩具风不画）
        g.strokeStyle = 'rgba(60,62,64,.9)'; g.lineWidth = 2 * k; gm.strokeStyle = '#000'; gm.lineWidth = 2 * k;
        const px = x - 8 * k, pw = w + 16 * k, py = y - 6 * k, ph = h + 14 * k;
        for (let xx = px; xx <= px + pw + .1; xx += 8 * k) {for (const cc of [g, gm]) {cc.beginPath(); cc.moveTo(xx, py); cc.lineTo(xx, py + ph); cc.stroke();}}
        for (const cc of [g, gm]) {cc.strokeRect(px, py, pw, ph); cc.beginPath(); cc.moveTo(px, py + ph * .5); cc.lineTo(px + pw, py + ph * .5); cc.stroke();}
        R(px, py + ph - 5 * k, pw, 5 * k, '#4a4c4e', 'd');
      }
      if (o.shutter) {const sc = o.shutter, sw = w * .45;
        for (const sx of [x - f - sw - 2 * k, x + w + f + 2 * k]) {R(sx, y - f, sw, h + 2 * f, sc, 'a'); g.fillStyle = 'rgba(0,0,0,.22)'; for (let yy = y; yy < y + h; yy += 5 * k) g.fillRect(sx, yy, sw, 1.5 * k);}}
    };
    const arch = (x, y, w, h, o = {}) => {   // 拱窗：白色窗套 + 半圆顶 + 拱心石
      const r = w / 2, f = 7 * k, sc = o.surround || '#efeae0';
      g.fillStyle = sc; gm.fillStyle = '#000';
      for (const cc of [g, gm]) {cc.beginPath(); cc.rect(x - f, y + r, w + 2 * f, h - r + f); cc.arc(x + r, y + r, r + f, Math.PI, 0); cc.fill();}
      gm.fillStyle = '#00ffff';
      for (const cc of [g, gm]) {cc.save(); cc.beginPath(); cc.rect(x, y + r, w, h - r); cc.arc(x + r, y + r, r, Math.PI, 0); cc.clip(); if (cc === g) vgrad(g, x - 1, y - 1, w + 2, h + 2, glassG().stops); else cc.fillRect(x - 1, y - 1, w + 2, h + 2); cc.restore();}
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y + r, 3 * k, h - r);
      g.fillStyle = sc; g.fillRect(x + r - 2 * k, y + 4 * k, 4 * k, h - 4 * k); g.fillRect(x, y + r, w, 3 * k);
      R(x + r - 6 * k, y - f - 4 * k, 12 * k, 14 * k, o.key || '#e2dccf', 'd');
      R(x - f - 4 * k, y + h + f, w + 2 * f + 8 * k, 5 * k, sc, 'd');
      if (o.shutter) {const sw = w * .45; for (const sx of [x - f - sw - 2 * k, x + w + f + 2 * k]) {R(sx, y + r, sw, h - r, o.shutter, 'a'); g.fillStyle = 'rgba(0,0,0,.25)'; for (let yy = y + r; yy < y + h; yy += 5 * k) g.fillRect(sx, yy, sw, 1.5 * k);}}
    };
    const ac = (x, y, w = cw * .17) => {R(x, y, w, w * .7, '#e4e5e2', 'd'); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + w * .35, y + w * .35, w * .24, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x, y + w * .7, w, 3 * k); R(x - 2 * k, y + w * .7, w + 4 * k, 2 * k, '#888', 'd');};
    const rail = (x, y, w, h, col = TOYF ? '#ffffff' : 'rgba(60,62,64,.9)') => {g.fillStyle = col; gm.fillStyle = '#000'; for (const cc of [g, gm]) {cc.fillRect(x, y, w, 3 * k); cc.fillRect(x, y + h - 2 * k, w, 2 * k); for (let xx = x; xx <= x + w; xx += 7 * k) cc.fillRect(xx, y, 1.6 * k, h);}};
    const tiles = (step, a) => {g.fillStyle = `rgba(0,0,0,${a})`; for (let y = 0; y < S; y += step * k) g.fillRect(0, y, S, 1); for (let x = 0; x < S; x += step * k) g.fillRect(x, 0, 1, S);};
    const stains = n => {if (TOYF) return;n=Math.round(n*.32);for (let q = 0; q < n; q++) {g.fillStyle = `rgba(${detailRnd() < .6 ? '55,48,40' : '255,255,255'},${detailRange(.02, .07)})`; g.beginPath(); g.ellipse(detailRange(0, S), detailRange(0, S), detailRange(10, 70) * k, detailRange(6, 45) * k, 0, 0, 7); g.fill();}};
    const floorLine = (y, col = 'rgba(0,0,0,.07)', h = 3) => tone(0, y, S, h * k, col);
    R(0, 0, S, S, '#ffffff', 'w');
    const F = (fn) => {for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) fn(b * cw, S - (f + 1) * rh, b, f);};
    const accent = pick(['#3f6f8f', '#2f6b5a', '#8a3b2e', '#b07a3a', '#5a6f86', '#7b8c4e', '#a24a3a', '#356c8c']);
    const D = kind + v;
    if (kind === 'low') {
      if (v === 3) tiles(5, .07); else tiles(v === 1 ? 8 : 12, .05);
      stains(40);
      F((x, y, b, f) => {
        if (D === 'low0') {const ww = cw * .46, wh = rh * .5, wx = x + (cw - ww) / 2, wy = y + rh * .2; win(wx, wy, ww, wh, {grille: rnd() < .6}); if (rnd() < .45) ac(rnd() < .5 ? wx - cw * .2 : wx + ww + 6 * k, wy + wh + 10 * k);}
        else if (D === 'low1') {const ww = cw * .3, wh = rh * .46, wy = y + rh * .2; win(x + cw * .12, wy, ww, wh, {mul: 1, grille: rnd() < .4}); win(x + cw * .58, wy, ww, wh, {mul: 1, grille: rnd() < .4}); R(x, y + rh * .74, cw, rh * .07, accent, 'a'); g.fillStyle = 'rgba(255,255,255,.18)'; for (let xx = x; xx < x + cw; xx += 6 * k) g.fillRect(xx, y + rh * .74, 1, rh * .07); if (rnd() < .35) ac(x + cw * .44, y + rh * .83);}
        else if (D === 'low2') {const ww = cw * .36, wh = rh * .42, wx = x + cw * .1, wy = y + rh * .22; win(wx, wy, ww, wh, {grille: rnd() < .5});
          if ((b + f) % 2 === 0) {R(x + cw * .54, y + rh * .1, cw * .4, rh * .78, '#2f2d2a', 'n'); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + cw * .56, y + rh * .14, cw * .1, rh * .4); rail(x + cw * .54, y + rh * .58, cw * .4, rh * .3);} else win(x + cw * .58, wy, cw * .3, wh, {});}
        else {const ww = cw * .5, wh = rh * .48, wx = x + (cw - ww) / 2, wy = y + rh * .2; win(wx, wy, ww, wh, {frame: pick(['#2f7f86', '#3a8f6e', '#c9cdd0', '#8a6b4a']), tr: true, grille: rnd() < .35}); if (rnd() < .4) ac(wx + ww + 6 * k, wy + wh * .6);}
        floorLine(y + rh - 3 * k);
      });
    } else if (kind === 'mid') {
      tiles(v === 2 ? 6 : 10, .05);
      stains(20);
      F((x, y, b, f) => {
        if (D === 'mid0') {const ww = cw * .55, wh = rh * .5, wx = x + (cw - ww) / 2, wy = y + rh * .18; win(wx, wy, ww, wh, {});
          if ((b + f) % 2 === 0) {R(x + 6 * k, y + rh * .7, cw - 12 * k, rh * .3 - 2 * k, '#e6e0d4', 'd'); tone(x + 6 * k, y + rh * .7, cw - 12 * k, 4 * k, 'rgba(0,0,0,.15)');} else if (rnd() < .5) ac(wx + ww + 5 * k, wy + wh * .55);}
        else if (D === 'mid1') {R(x, y + rh * .2, cw, rh * .45, glassG(y + rh * .2, rh * .45), 'g'); g.fillStyle = '#d0d4d6'; for (let q = 0; q <= 3; q++) g.fillRect(x + q * cw / 3 - 2 * k, y + rh * .2, 4 * k, rh * .45); R(x, y + rh * .65, cw, rh * .2, accent, 'a'); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + rh * .65, cw, 4 * k);}
        else if (D === 'mid2') {const ww = cw * .62, wh = rh * .55, wx = x + (cw - ww) / 2, wy = y + rh * .14;   // 凸窗：两侧暗、顶板亮
          tone(wx - 12 * k, wy - 10 * k, ww + 24 * k, wh + 24 * k, 'rgba(0,0,0,.12)'); win(wx, wy, ww, wh, {f: 5, mul: 2}); R(wx - 14 * k, wy - 14 * k, ww + 28 * k, 6 * k, '#f2f0ea', 'd'); R(wx - 14 * k, wy + wh + 6 * k, ww + 28 * k, 8 * k, '#f2f0ea', 'd');
          if (rnd() < .5) {R(x + cw * .02, wy + wh * .45, cw * .14, rh * .32, '#cfd2d2', 'd'); g.fillStyle = 'rgba(0,0,0,.3)'; for (let yy = wy + wh * .45; yy < wy + wh * .45 + rh * .32; yy += 4 * k) g.fillRect(x + cw * .02, yy, cw * .14, 1.5 * k);}}
        else {if (b === 1) {win(x + cw * .35, y + rh * .55, cw * .3, rh * .25, {mul: 0, lit: false});} else {const ww = cw * .55, wh = rh * .5, wx = x + (cw - ww) / 2, wy = y + rh * .18; win(wx, wy, ww, wh, {}); if (f % 2) {rail(x + 6 * k, y + rh * .72, cw - 12 * k, rh * .24, 'rgba(225,228,230,.95)');}}}
        floorLine(y + rh - 3 * k);
      });
    } else if (kind === 'res') {
      tiles(8, .045);
      F((x, y, b, f) => {
        if (D === 'res0') {const ww = cw * .62, wh = rh * .5, wx = x + (cw - ww) / 2, wy = y + rh * .2; win(wx, wy, ww, wh, {});
          if ((b + f) % 2 === 0) {R(x + 6 * k, y + rh * .7, cw - 12 * k, rh * .3 - 2 * k, '#e9ecee', 'd'); g.fillStyle = 'rgba(140,170,190,.6)'; g.fillRect(x + 10 * k, y + rh * .72, cw - 20 * k, rh * .24);} else if (rnd() < .3) ac(wx - cw * .19, wy + wh * .6);}
        else if (D === 'res1') {if (f % 2 === 0) R(x, y + rh * .72, cw, rh * .28, '#f4f4f1', 'a'); win(x + cw * .08, y + rh * .2, cw * .84, rh * .46, {mul: 3, sill: false});}
        else if (D === 'res2') {const ww = cw * .5, wh = rh * .58, wx = x + cw * .1, wy = y + rh * .12; tone(wx - 10 * k, wy - 8 * k, ww + 20 * k, wh + 20 * k, 'rgba(0,0,0,.1)'); win(wx, wy, ww, wh, {f: 5});
          R(x + cw * .68, y + rh * .3, cw * .26, rh * .45, '#d9dcdc', 'd'); g.fillStyle = 'rgba(0,0,0,.28)'; for (let yy = y + rh * .3; yy < y + rh * .75; yy += 4 * k) g.fillRect(x + cw * .68, yy, cw * .26, 1.5 * k);}
        else {if (b === 0) {R(x, y, cw * .4, rh, accent, 'a'); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, y + rh - 4 * k, cw * .4, 4 * k); win(x + cw * .5, y + rh * .2, cw * .42, rh * .5, {});} else {const ww = cw * .6, wh = rh * .5; win(x + (cw - ww) / 2, y + rh * .2, ww, wh, {}); if (f % 2) R(x + 6 * k, y + rh * .74, cw - 12 * k, rh * .24, '#eef0f1', 'd');}}
        floorLine(y + rh - 3 * k, 'rgba(0,0,0,.06)');
      });
    } else if (kind === 'office') {
      F((x, y, b, f) => {
        const tint = TOYF ? pick(['#8cc8ee', '#7dbfe8', '#9ad0f0', '#86c4e6']) : pick(['#5d7d92', '#56778c', '#6a8799', '#4f6e82', '#5e7480']);
        const gl = () => TOYF ? ({stops: [[0, '#d6eefc'], [.6, tint], [1, '#6aa8d8']]}) : ({stops: [[0, '#9fbcd0'], [.6, tint], [1, '#3b5466']]});
        if (D === 'office0') {R(x + 2 * k, y + 2 * k, cw - 4 * k, rh * .74, gl(y, rh * .74), 'g'); R(x, y + rh * .76, cw, rh * .24, '#2e3a44', 'd'); tone(x, y, 3 * k, rh, 'rgba(230,238,244,.9)'); tone(x, y + rh * .76, cw, 3 * k, 'rgba(230,238,244,.9)');}
        else if (D === 'office1') {R(x, y, cw, rh, gl(y, rh), 'g'); R(x, y + rh * .8, cw, rh * .2, '#33414c', 'd'); R(x + cw * .42, y, cw * .16, rh, '#e9edf0', 'd'); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + cw * .58, y, cw * .1, rh);}
        else if (D === 'office2') {if (b % 2 === 0) {const ww = cw * 1.5, wx = x + cw * .25; win(wx, y + rh * .2, ww, rh * .52, {frame: '#2b2f33', f: 4, mul: 2});} tone(x, y + rh - 4 * k, cw, 4 * k, 'rgba(0,0,0,.08)');}
        else {R(x, y + rh * .1, cw, rh * .55, gl(y + rh * .1, rh * .55), 'g'); R(x, y + rh * .65, cw, rh * .35, '#e8ebed', 'd'); tone(x, y + rh * .1, 2 * k, rh * .55, 'rgba(220,226,230,.9)');}
      });
    } else if (kind === 'old') {
      stains(140); g.fillStyle = 'rgba(40,35,30,.08)'; for (let q = 0; q < 40; q++) g.fillRect(rr(0, S), rr(0, S), rr(1, 3) * k, rr(20, 90) * k);
      F((x, y, b, f) => {
        const ww = cw * .42, wh = rh * .52, wx = x + (cw - ww) / 2, wy = y + rh * .18;
        if (D === 'old0') win(wx, wy, ww, wh, {frame: '#d9d2c4', shutter: pick(['#3e6b4f', '#5a7a8c', '#7a4a32', '#8f8a5a']), tr: true});
        else if (D === 'old1') arch(wx, wy - rh * .04, ww, wh + rh * .06, {surround: '#ece4d4'});
        else if (D === 'old2') {win(wx, wy, ww, wh * 1.18, {frame: '#d9d2c4', tr: true, sill: false}); if (f > 0) {R(x + cw * .12, y + rh * .7, cw * .76, 6 * k, '#e2dacb', 'd'); rail(x + cw * .14, y + rh * .58, cw * .72, rh * .12, 'rgba(45,45,45,.92)');}}
        else win(wx, wy, ww, wh, {frame: '#bfb8aa', grille: true});
        tone(0, y + rh - 6 * k, S, 6 * k, 'rgba(255,255,255,.35)'); tone(0, y + rh, S, 3 * k, 'rgba(0,0,0,.1)');
      });
    } else if (kind === 'villa') {
      if (v === 4) {   // 灰色花岗岩砌块：一行行错缝，每块深浅不同
        for (let y = 0; y < S; y += 17 * k) {const row = Math.round(y / (17 * k)); tone(0, y, S, 1.2 * k, 'rgba(0,0,0,.08)'); for (let x = (row % 2) * 21 * k + rr(-4, 4) * k; x < S; x += rr(34, 50) * k) {tone(x, y, 1.2 * k, 17 * k, 'rgba(0,0,0,.07)'); tone(x + 1.2 * k, y + 1.2 * k, 44 * k, 16 * k, rnd() < .5 ? `rgba(255,255,255,${rr(0, .05)})` : `rgba(0,0,0,${rr(0, .05)})`);}}
        for (let q = 0; q < 3000; q++) tone(rr(0, S), rr(0, S), 1.5 * k, 1.5 * k, `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rr(.03, .08)})`);   // 花岗岩的麻点
      } else if (v === 3 || v === 5) stains(90);
      else if (v !== 1) {for (let y = 0; y < S; y += 8 * k) {g.fillStyle = 'rgba(255,240,220,.2)'; g.fillRect(0, y, S, k); for (let x = (y / (8 * k)) % 2 * 12 * k; x < S; x += 24 * k) g.fillRect(x, y, k, 8 * k);}
        for (let q = 0; q < 500; q++) {g.fillStyle = `rgba(${rnd() < .5 ? '90,30,20' : '255,200,170'},${rr(.05, .14)})`; g.fillRect(rr(0, S), rr(0, S), 22 * k, 7 * k);}}
      else stains(60);
      F((x, y, b, f) => {
        const ww = cw * .38, wh = rh * .58, wx = x + (cw - ww) / 2, wy = y + rh * .14;
        if (v === 3) {win(wx - cw * .02, wy, ww * 1.05, wh * .95, {frame: '#ece6da', f: 6, tr: true, shutter: rnd() < .4 ? pick(['#6b4a32', '#3e6b4f', '#5a6f86']) : null}); R(0, y + rh - 8 * k, S, 8 * k, '#efe8da', 'a'); return;}
        if (v === 4) {arch(wx, wy, ww, wh, {surround: '#d9d3c7', key: '#cfc8ba'}); R(0, y + rh - 6 * k, S, 6 * k, '#cfc9bc', 'a'); return;}
        if (v === 5) {win(x + cw * .14, wy, cw * .28, wh, {frame: '#e9e2d4', f: 5}); win(x + cw * .58, wy, cw * .28, wh, {frame: '#e9e2d4', f: 5}); if (f > 0 && (b % 2 === 0)) rail(x + cw * .08, y + rh * .6, cw * .84, rh * .3, 'rgba(50,50,50,.9)'); R(0, y + rh - 7 * k, S, 7 * k, '#ece4d4', 'a'); return;}
        if (v === 1 && f === 0) {R(x + 6 * k, y + rh * .1, cw - 12 * k, rh * .9, '#3a332c', 'n'); g.fillStyle = '#f3efe6'; gm.fillStyle = '#ff0000'; for (const cc of [g, gm]) {cc.beginPath(); cc.rect(x, y, cw, rh * .26); cc.arc(x + cw / 2, y + rh * .26, cw / 2 - 12 * k, Math.PI, 0, true); cc.fill(); cc.fillRect(x, y, 14 * k, rh); cc.fillRect(x + cw - 14 * k, y, 14 * k, rh);} rail(x + 14 * k, y + rh * .72, cw - 28 * k, rh * .26, 'rgba(240,236,228,.95)');}
        else arch(wx, wy, ww, wh, {shutter: rnd() < .6 ? pick(['#3e6b4f', '#2f5a45', '#6b4a32']) : null});
        if (v === 2) {R(x, y, 16 * k, rh, '#efe9dd', 'a'); for (let yy = y; yy < y + rh; yy += 20 * k) tone(x, yy, 16 * k, 2 * k, 'rgba(0,0,0,.12)');}
        R(0, y + rh - 7 * k, S, 7 * k, '#f2ede2', 'a');
      });
    } else if (kind === 'xmu') {
      if (v === 0) {for (let y = 0; y < S; y += 21 * k) {tone(0, y, S, 2 * k, 'rgba(0,0,0,.08)'); for (let x = (y / (21 * k)) % 2 * 30 * k; x < S; x += 60 * k) tone(x, y, 2 * k, 21 * k, 'rgba(0,0,0,.08)');}}
      for (let q = 0; q < 900; q++) tone(rr(0, S), rr(0, S), 2 * k, 2 * k, `rgba(0,0,0,${rr(.02, .06)})`);
      F((x, y, b, f) => {
        const ww = cw * .38, wh = rh * .56, wx = x + (cw - ww) / 2, wy = y + rh * .16;
        if (v === 1) {for (let yy = y; yy < y + rh; yy += 9 * k) {R(x, yy, cw * .22, 8 * k, rnd() < .5 ? '#b5523b' : '#a8472f', 'a'); R(x + cw * .78, yy, cw * .22, 8 * k, rnd() < .5 ? '#b5523b' : '#a8472f', 'a');}}
        arch(wx, wy, ww, wh, {surround: '#f0ece2'});
        R(0, y + rh - 6 * k, S, 6 * k, '#f3efe6', 'a');
      });
    } else if (kind === 'mn') {
      // 闽南红砖（曾厝垵实景照片：牌坊两边转角楼、巷里古厝）：素面橙红砖一皮皮错缝，花岗岩窗框、每层一道石腰线；
      // v1 有的开间是镂空花砖墙（方孔格子，后面是暗的）
      for (let y = 0, r = 0; y < S; y += 6 * k, r++) {
        tone(0, y, S, 1.2 * k, 'rgba(255,245,235,.55)');                                   // 灰缝（染色后偏浅）
        for (let x = (r % 2) * 9 * k; x < S; x += 18 * k) {tone(x, y, 1.2 * k, 6 * k, 'rgba(255,245,235,.45)'); if (rnd() < .35) tone(x + 1.2 * k, y + 1.2 * k, 16.8 * k, 4.8 * k, `rgba(${rnd() < .5 ? '60,20,10' : '255,220,200'},${rr(.05, .16)})`);}
      }
      stains(50);
      F((x, y, b, f) => {
        const ww = cw * .4, wh = rh * .46, wx = x + (cw - ww) / 2, wy = y + rh * .2;
        if (v === 1 && (b + f) % 3 === 1) {                                                // 镂空花砖：一块方格子
          const px = x + cw * .16, py = y + rh * .16, pw = cw * .68, ph = rh * .6, n = 7, cs = pw / n;
          R(px - 5 * k, py - 5 * k, pw + 10 * k, ph + 10 * k, '#c9c2b2', 'd');
          for (let i = 0; i < n; i++) for (let j = 0; j < Math.round(ph / cs); j++) {R(px + i * cs + cs * .2, py + j * cs + cs * .2, cs * .6, cs * .6, '#2a1a14', 'd');}
        } else win(wx, wy, ww, wh, {frame: '#cbc5b6', f: 7, mul: 1, sillc: '#cbc5b6', grille: rnd() < .3});
        R(x, y + rh - 7 * k, cw, 7 * k, '#cdc6b6', 'd');                                    // 花岗岩腰线
        if (f === 0) R(x, y + rh - 26 * k, cw, 26 * k, '#bdb6a6', 'd');                    // 勒脚
      });
    } else {   // temple
      F((x, y, b) => {if (b === 1) {R(x + cw * .3, y + rh * .35, cw * .4, rh * .65, '#5a1f14', 'n'); R(x + cw * .3 - 4 * k, y + rh * .35 - 6 * k, cw * .4 + 8 * k, 6 * k, '#d9b25a', 'a');} else {R(x + cw * .32, y + rh * .4, cw * .36, rh * .3, '#3a1a12', 'n'); g.fillStyle = '#c9a24a'; for (let xx = x + cw * .32; xx < x + cw * .68; xx += 6 * k) g.fillRect(xx, y + rh * .4, 2 * k, rh * .3);}});
    }
    // 遮罩缩成 512 省显存
    const [m2, g2] = cv(512, 512); g2.drawImage(m, 0, 0, 512, 512);
    return {map: ctex(c), mask: ctex(m2, true, false), tw: bays * bw, th: floors * fh, cells: [bays, floors]};
  }

  // 首层店面：一张 8 家，每家 4 米宽、4.5 米高；招牌只用颜色块（不编店名）
  function shopTex() {
    const SW = 2048, SH = 288, [c, g] = cv(SW, SH), [m, gm] = cv(SW, SH);
    g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, SW, SH); gm.fillStyle = '#ff0000'; gm.fillRect(0, 0, SW, SH);
    for (let q = 0; q < 8; q++) {
      const x = q * 256, sb = pick(['#b8241c', '#1f4f8a', '#e0b030', '#2d6b3c', '#efefef', '#20262c', '#c85a1e', '#7a1d4a', '#0f6e6e', '#f2f0ea']);
      g.fillStyle = sb; g.fillRect(x + 4, 18, 248, 50); gm.fillStyle = '#0000ff'; gm.fillRect(x + 4, 18, 248, 50);
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + 4, 18, 248, 5); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 4, 63, 248, 5);
      // 招牌上一块浅色字牌位（不写字）
      if (rnd() < .7) {g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + 60, 30, 136, 26); if (sb === '#efefef' || sb === '#f2f0ea') {g.fillStyle = 'rgba(180,40,30,.85)'; g.fillRect(x + 60, 30, 136, 26);}}
      const mode = rnd();
      if (mode < .18) {   // 拉下来的卷帘门
        g.fillStyle = '#9da3a8'; g.fillRect(x + 14, 76, 228, SH - 76); gm.fillStyle = '#000'; gm.fillRect(x + 14, 76, 228, SH - 76);
        g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 76; y < SH; y += 6) g.fillRect(x + 14, y, 228, 2);
        g.fillStyle = 'rgba(60,40,30,.12)'; g.fillRect(x + 14, SH - 40, 228, 40);
      } else {
        vgrad(g, x + 14, 76, 228, SH - 76, [[0, '#7a7060'], [.5, '#544b3e'], [1, '#2c2822']]); gm.fillStyle = '#00ffff'; gm.fillRect(x + 14, 76, 228, SH - 76);
        for (let s = 0; s < 7; s++) {g.fillStyle = `rgba(${rr(150, 255) | 0},${rr(120, 220) | 0},${rr(80, 200) | 0},.35)`; g.fillRect(x + 22 + s * 31, rr(110, 170), 24, rr(40, 100));}
        g.fillStyle = 'rgba(255,240,210,.55)'; for (let s = 0; s < 3; s++) g.fillRect(x + 40 + s * 70, 82, 30, 4);
        g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x + 30, 90, 40, 150);
        g.fillStyle = '#cfd3d6'; g.fillRect(x + 126, 76, 4, SH - 76); g.fillRect(x + 14, 76, 228, 4);
        if (mode > .8) {g.fillStyle = '#2b2b2b'; g.fillRect(x + 100, 140, 56, SH - 140); gm.fillStyle = '#000'; gm.fillRect(x + 100, 140, 56, SH - 140);}   // 开着的门
      }
      g.fillStyle = '#bdb6a8'; g.fillRect(x, 0, 8, SH); g.fillRect(x, 70, 256, 6);
      g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(x, SH - 12, 256, 12);
    }
    return {map: ctex(c), mask: ctex(m, true, false), tw: 32, th: 4.5, cells: [8, 1]};
  }

  // 墙材质：贴图 × 楼的颜色（只染墙），玻璃更光滑；每格窗有自己的窗帘/明暗；墙脚脏、窗下有雨痕；夜里按窗格随机亮灯
  function wallMat(F, opt = {}) {
    const mat = new THREE.MeshStandardMaterial({map: F.map, roughness: opt.rough ?? .85, metalness: 0, envMapIntensity: opt.env ?? .6});
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, {tLight: U.tLight, uLB: U.uLB, tMask: {value: F.mask}, uNight: U.uNight, uCells: {value: new THREE.Vector2(...F.cells)}, uTW: {value: new THREE.Vector2(F.tw, F.th)},
        uGlassRough: {value: opt.gr ?? .12}, uGlassMetal: {value: opt.gm ?? .35}, uLitP: {value: opt.litp ?? .38}, uCurt: {value: opt.curt ?? .45}});
      mat.userData.shader = s;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint;attribute vec2 bh;varying vec4 vTint;varying vec2 vBH;varying float vWY;varying vec2 vWXZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=tint;vBH=bh;vec4 wq=modelMatrix*vec4(transformed,1.);vWY=wq.y;vWXZ=wq.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vTint;varying vec2 vBH;varying float vWY;varying vec2 vWXZ;uniform sampler2D tLight;uniform vec4 uLB;vec3 LM(vec3 w){vec2 q=(w.xz-uLB.xy)/uLB.zw;return texture2D(tLight,q).rgb;}uniform sampler2D tMask;uniform float uNight,uGlassRough,uGlassMetal,uLitP,uCurt;uniform vec2 uCells,uTW;vec3 gM;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hi(vec2 c,float sd){vec3 p=vec3(mod(c,vec2(251.,241.)),sd);p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);gM=texture2D(tMask,vMapUv).rgb;
diffuseColor.rgb*=mix(tx.rgb,tx.rgb*vTint.rgb,gM.r);
float SD=floor(vTint.a*997.+.5);
{vec2 cg=vMapUv*uCells;vec2 ci=floor(cg),cf=fract(cg);float h2=hi(ci,SD+3.);
 vec3 cur=mix(vec3(.86,.8,.68),mix(vec3(.72,.78,.84),vec3(.8,.62,.55),step(.7,fract(h2*5.))),step(.45,fract(h2*7.)));
 float side=fract(h2*3.);float cov=step(h2,uCurt)*(side<.5?step(cf.x,.25+side):step(.75-side+.5,cf.x))*gM.g;
 diffuseColor.rgb=mix(diffuseColor.rgb,cur*.6,cov*(1.-uNight)*.85);
 diffuseColor.rgb*=mix(1.,.72+.55*fract(h2*11.),gM.g);
 float wy=vWY-vBH.x,mx=vMapUv.x*uTW.x;
 float st=vn(vec2(mx*1.7,wy*.06+vTint.a*20.));
 float dirt=((1.-smoothstep(0.,2.2,wy))*.2+smoothstep(.6,.92,st)*.12*(1.-smoothstep(0.,1.,wy/max(vBH.y,1.)))+.06*vn(vec2(mx*.15,wy*.15+vTint.a*9.)))*.25;   /* 玩具风：墙脚脏污只留四分之一 */
 diffuseColor.rgb*=1.-dirt*gM.r;
 diffuseColor.rgb*=1.+.05*(fract(vTint.a*31.)-.5);}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,uGlassRough,gM.g);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,uGlassMetal,gM.g);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec2 cell=floor(vMapUv*uCells);float h=hi(cell,SD+500.);float on=step(h,uLitP*(.45+1.1*fract(vTint.a*7.31)))*gM.b;   /* 生图建模 夜景：每栋楼亮灯比例不一样，有疏有密 */
 vec3 lc=mix(vec3(1.,.66,.34),vec3(.78,.88,1.),step(.72,fract(h*9.1)))*mix(.45,1.15,fract(h*17.3));   /* 暖黄更暖、冷白更清楚 */
 totalEmissiveRadiance+=lc*on*uNight*1.25;   /* 原来 1.6，色调映射后暖色都冲成白 */
 totalEmissiveRadiance+=diffuseColor.rgb*LM(vec3(vWXZ.x,0.,vWXZ.y))*uNight*2.*(1.-smoothstep(0.,9.,vWY-vBH.x));
 diffuseColor.rgb*=1.-gM.g*uNight*.55;}`);
    };
    mat.customProgramCacheKey = () => 'wall2' + (opt.key || '');
    mat.userData.opt = opt;
    return mat;
  }
  const STY = W.styles;   // ['low','mid','res','office','old','villa','xmu','temple']
  const PAL = {
    // 地编（2026-12-02，用户：「我的房屋颜色要跟现实一样，不要给我粉粉绿绿的」，长期规则）：照厦门街景、卫星图的真实楼色——
    //   第二版（总策划验收：太白、像褪色）：白 + 米白压到四成左右，其余是米黄、浅土黄、浅灰褐、灰、浅砖红；新区高楼浅灰、米白瓷砖 + 蓝灰玻璃
    //   重复的项 = 权重（按楼号哈希挑）
    low: ['#ebe9e3', '#e4ddcf', '#e8e2d4', '#ddd0b4', '#d6c39c', '#cdb48a', '#c7b8a0', '#b9ab98', '#bcbab4', '#a9a7a2', '#bd8268', '#ad7660'],
    mid: ['#ecebe6', '#e4dfd4', '#e9e3d6', '#dfd2b8', '#d8c7a4', '#cfbb96', '#c9bca6', '#bdb09e', '#c4c2bc', '#b1afaa', '#b9846d', '#e0d8c8'],
    res: ['#efeee9', '#e6e1d6', '#e9e4d8', '#e1d4b9', '#d9c8a6', '#cdbb98', '#cbbfaa', '#c2c0ba', '#b3b1ab', '#bb8a73'],
    office: ['#e2e7ea', '#c9d4dc', '#b9c7d1', '#d6dcdf'],
    // 老城（中山路、思明南北路、大同路一带）：米黄、土黄灰泥、红砖为主，旧墙深浅不一；骑楼另外照实景做（landmarks.js）
    old: ['#e3d3b2', '#d8bf94', '#cdae80', '#c4a278', '#d2bc9a', '#bfa98a', '#b46c55', '#a35f48', '#9a5a46', '#c9b79c', '#b8a68c', '#ddd2bf'],
    villa: ['#b9583f', '#ad4c33', '#c56a4c', '#c97a5a', '#a9503a'],
    villaW: ['#f0e9dc', '#e9e0cc', '#efe2c8', '#e6dccf', '#f2e6d0', '#e8d4c0'],
    glyS: ['#cf9f86', '#d9b48f', '#dfc6a3', '#c7a88a', '#d6b4a2', '#c39a80', '#d2c0a2'],   // 龙头路实景：粉米、米黄、浅褐灰泥
    glyG: ['#a7a194', '#b3ab9d', '#9b968a', '#ada291'],                                   // 灰色花岗岩
    xmu: ['#dcd8cf', '#d2cdc2', '#e2ddd2'],
    temple: ['#b23c2e', '#a8362a'],
    mn: ['#b65a3c', '#ae5338', '#bf6447', '#a94f36'],                 // 闽南红砖：照片里偏橙的砖红
  };
  const MATS = {};
  for (const k of STY) {
    MATS[k] = [];
    for (let v = 0; v < NV[k]; v++) {
      const F = facade(k, v);
      const m = wallMat(F, k === 'office' ? {rough: v === 2 ? .8 : .4, gr: .06, gm: .75, env: 1.2, litp: .3, curt: .15, key: 'o'} : {litp: k === 'villa' || k === 'xmu' ? .25 : .38});
      m.userData.F = F;
      m.userData.pal = k === 'villa' ? (v === 1 ? PAL.villaW : v === 4 ? PAL.glyG : v >= 3 ? PAL.glyS : PAL.villa) : PAL[k];
      m.userData.vi = v;
      MATS[k].push(m);
    }
  }
  MATS.mn = [0, 1].map(v => {const F = facade('mn', v), m = wallMat(F, {litp: .3}); m.userData.F = F; m.userData.pal = PAL.mn; m.userData.vi = v; return m;});
  const SHOP = [0, 1, 2].map(() => {const F = shopTex(); const m = wallMat(F, {rough: .7, gr: .08, gm: .3, litp: .85, curt: 0, key: 's'}); m.userData.F = F; return m;});
  // ---- 所有立面合成一张纹理数组：一块地的墙一次画完（每个顶点记着用第几层） ----
  const LAYERS = [...Object.values(MATS).flat(), ...SHOP];
  LAYERS.forEach((m, k) => m.userData.layer = k);
  const shellOf = makeTypeShells(THREE,MATS,SHOP);
  const WALL = (() => {
    const NL = LAYERS.length, CS = 1024, MS = 512;
    let col = new Uint8Array(CS * CS * 4 * NL), msk = new Uint8Array(MS * MS * 4 * NL);
    const [cc, cg] = cv(CS, CS), [mc, mg] = cv(MS, MS);
    LAYERS.forEach((m, k) => {
      const F = m.userData.F;
      cg.clearRect(0, 0, CS, CS); cg.drawImage(F.map.image, 0, 0, CS, CS); col.set(cg.getImageData(0, 0, CS, CS).data, k * CS * CS * 4);
      mg.clearRect(0, 0, MS, MS); mg.drawImage(F.mask.image, 0, 0, MS, MS); msk.set(mg.getImageData(0, 0, MS, MS).data, k * MS * MS * 4);
    });
    const mkArr = (data, S, srgb) => {const t = new THREE.DataArrayTexture(data, S, S, NL); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = MAXANI; t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;};
    const tCol = mkArr(col, CS, true), tMsk = mkArr(msk, MS, false);
    // 地编 12-17 省内存：两张数组传进显卡后就放掉脚本里的那份（约 178 MB，?keepwall 不放）；掉线由 gl_guard.js 重新打开页面
    if (!/[?&]keepwall\b/.test(location.search)) {freeArray(tCol, '立面数组', () => {col = null;}); freeArray(tMsk, '立面数组', () => {msk = null;});}
    // 地编 12-17 省内存：原稿画布合成完就没人再看了（昼夜、沙盘都在着色器里算），只留 old[0] 的色图给 landmarks.js 补骑楼山墙；约 270 MB，?keepfacade 不放
    if (pix.on && !/[?&]keepfacade\b/.test(location.search)) {const keep = MATS.old[0].userData.F.map; let mb = 0; for (const m of LAYERS) for (const k of ['map', 'mask']) {const t = m.userData.F[k], c = t.image; if (t === keep || c.width < 2) continue; mb += c.width * c.height * 4 / 1048576; c.width = c.height = 1;}
      for (const c of [cc, mc]) c.width = c.height = 1; pix.list['立面原稿'] = Math.round(mb);}
    const O = LAYERS.map(m => m.userData.opt), Fs = LAYERS.map(m => m.userData.F);
    const arr = f => O.map(f);
    const mat = new THREE.MeshStandardMaterial({roughness: .85, metalness: 0, envMapIntensity: .8});
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, {uQuietHours:quietHours,tCol: {value: tCol}, tMsk: {value: tMsk}, tLight: U.tLight, uLB: U.uLB, uNight: U.uNight, uSand: U.uSand,
        uGR: {value: arr(o => o.gr ?? .12)}, uGM: {value: arr(o => o.gm ?? .35)}, uLitP: {value: arr(o => o.litp ?? .38)}, uCurt: {value: arr(o => o.curt ?? .45)},
        uRgh: {value: arr(o => o.rough ?? .85)}, uCells: {value: Fs.map(F => new THREE.Vector2(...F.cells))}, uTWa: {value: Fs.map(F => F.tw)}});
      const N = LAYERS.length;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint;attribute vec2 bh;attribute float lay;varying vec4 vTint;varying vec2 vBH;varying float vWY;varying vec2 vWXZ;varying vec2 vUv2;flat varying int vLay,vArea;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=tint;vBH=bh;vUv2=uv;vLay=int(mod(lay+.5,64.));vArea=int(floor((lay+.5)/64.));vec4 wq=modelMatrix*vec4(transformed,1.);vWY=wq.y;vWXZ=wq.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;
varying vec4 vTint;varying vec2 vBH;varying float vWY;varying vec2 vWXZ;varying vec2 vUv2;flat varying int vLay,vArea;uniform float uQuietHours;
uniform sampler2DArray tCol,tMsk;uniform sampler2D tLight;uniform vec4 uLB;uniform float uNight,uSand;
uniform float uGR[${N}],uGM[${N}],uLitP[${N}],uCurt[${N}],uRgh[${N}],uTWa[${N}];uniform vec2 uCells[${N}];vec3 gM;
float hi(vec2 c,float sd){vec3 p=vec3(mod(c,vec2(251.,241.)),sd);p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 LM(vec3 w){vec2 q=(w.xz-uLB.xy)/uLB.zw;return texture2D(tLight,q).rgb;}`)
        .replace('#include <map_fragment>', `vec4 tx=texture(tCol,vec3(vUv2,float(vLay)));gM=texture(tMsk,vec3(vUv2,float(vLay))).rgb;
vec2 CELLS=uCells[vLay];float TW=uTWa[vLay];
diffuseColor.rgb*=mix(tx.rgb,tx.rgb*vTint.rgb,gM.r);
{float hy=clamp((vWY-vBH.x)/max(vBH.y,1.),0.,1.);float two=step(fract(vTint.a*17.3),.45);diffuseColor.rgb*=mix(1.,mix(.88,1.03,smoothstep(.12,.2,hy)),two*gM.r)*(.96+.07*hy);}   /* 地编：一半的楼底下一段（约两成高）颜色深一点；整栋从下到上微微变亮 */
float SD=floor(vTint.a*997.+.5);
{vec2 cg=vUv2*CELLS;vec2 ci=floor(cg),cf=fract(cg);float h2=hi(ci,SD+3.);
 vec3 cur=mix(vec3(.86,.8,.68),mix(vec3(.72,.78,.84),vec3(.8,.62,.55),step(.7,fract(h2*5.))),step(.45,fract(h2*7.)));
 float side=fract(h2*3.);float cov=step(h2,uCurt[vLay])*(side<.5?step(cf.x,.25+side):step(.75-side+.5,cf.x))*gM.g;
 diffuseColor.rgb=mix(diffuseColor.rgb,cur*.6,cov*(1.-uNight)*.85);
 diffuseColor.rgb*=mix(1.,.72+.55*fract(h2*11.),gM.g);
 float wy=vWY-vBH.x,mx=vUv2.x*TW;
 float st=vn(vec2(mx*1.7,wy*.06+vTint.a*20.));
 float dirt=(1.-smoothstep(0.,2.2,wy))*.2+smoothstep(.6,.92,st)*.12*(1.-smoothstep(0.,1.,wy/max(vBH.y,1.)))+.06*vn(vec2(mx*.15,wy*.15+vTint.a*9.));
 diffuseColor.rgb*=1.-dirt*gM.r;
 diffuseColor.rgb*=1.+.05*(fract(vTint.a*31.)-.5);
 /* 沙盘模式：普通楼变成浅白体块，窗只留一点淡灰蓝 */
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.8,.79,.76),vec3(.64,.69,.73),gM.g*.5)*(.95+.05*vn(vec2(mx*.2,wy*.2))),uSand);}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(uRgh[vLay],uGR[vLay],gM.g);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(0.,uGM[vLay],gM.g);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec2 cell=floor(vUv2*CELLS);float h=hi(cell,SD+500.);float on=step(h,uLitP[vLay]*(.45+1.1*fract(vTint.a*7.31)))*gM.b;
 vec3 lc=mix(vec3(1.,.66,.34),vec3(.78,.88,1.),step(.72,fract(h*9.1)))*mix(.45,1.15,fract(h*17.3));   /* 暖黄更暖、冷白更清楚 */
 totalEmissiveRadiance+=lc*on*uNight*1.25;   /* 原来 1.6，色调映射后暖色都冲成白 */
 totalEmissiveRadiance+=diffuseColor.rgb*LM(vec3(vWXZ.x,0.,vWXZ.y))*uNight*2.*(1.-smoothstep(0.,9.,vWY-vBH.x));
 diffuseColor.rgb*=1.-gM.g*uNight*.55;}`);
    };
    mat.customProgramCacheKey = () => 'wallarr';
    mat.userData.sand = true;
    return mat;
  })();

  paintSurface(ctx, WALL, 'wall');

  // 屋顶：平屋顶是水泥（带一点油毡、水渍），坡屋顶用红瓦
  const roofFlat = (() => {
    const S = 256, [c, g] = cv(S, S);
    g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 120; k++) {g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rr(.02, .07)})`; g.fillRect(rr(0, S), rr(0, S), rr(4, 40), rr(4, 40));}
    g.strokeStyle = 'rgba(0,0,0,.07)'; for (let x = 0; x < S; x += 32) {g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(S, x); g.stroke();}
    const t = ctex(c);
    const m = new THREE.MeshStandardMaterial({map: t, roughness: .95, vertexColors: true});
    return m;
  })();
  const tileD = img('clay_roof_tiles_02'), tileN = img('clay_roof_tiles_02', 'nor', false);
  const roofTile = new THREE.MeshStandardMaterial({map: tileD, normalMap: tileN, roughness: .8, vertexColors: true});
  const clutterMat = new THREE.MeshStandardMaterial({color: '#cfccc5', roughness: .9, vertexColors: true});
  // 沙盘模式：给材质加一个「往某种浅色靠」的开关（U.uSand 0~1）；col 为空就是整体提亮成粉彩
  function sandify(m, col, amt = 1) {
    if (m.userData.sand) return; m.userData.sand = true;
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      if (prev) prev.call(m, s, r);
      // 桥面已经按沙盘开关铺色。再次声明 uSand 会使切换沙盘后的桥面编译失败。
      if (s.uniforms.uSand) return;
      s.uniforms.uSand = U.uSand;
      const f = col ? `vec3(${col})` : 'clamp(.38+diffuseColor.rgb*1.35,0.,1.)';
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSand;')
        .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,${f},uSand*${amt.toFixed(2)});`);
    };
    m.customProgramCacheKey = () => key + '|sand' + (col || '') + amt;
    m.needsUpdate = true;
  }
  ctx.sandify = sandify;
  sandify(roofFlat, '.91,.9,.87'); sandify(roofTile, '.86,.84,.8', .85); sandify(clutterMat, '.9,.9,.88');

  // ================= 地形：每块一张「地块贴图」（路面、人行道、绿地……画进 RGB 通道），着色器按权重混 PBR 贴图 =================
  const TX = {
    asph: img('asphalt_02'), pave: img('concrete_pavement'), grass: img('aerial_grass_rock'), gran: img('granite_tile_04'),
    sand: img('coast_sand_01'), base: img('herringbone_pavement'), rock: img('aerial_grass_rock'), wall: img('concrete_wall_008'),
  }; ctx.terrainTex = Object.values(TX);   // 八张底图，warmup.js 趁空闲先一张张传进显卡，免得第一块地露面时一起传
  const OLDLOOK = /[?&]oldlook/.test(location.search);   // 地编 景色第 3 项：草色往自然的黄绿拉（原来偏蓝绿、发荧光）；?oldlook 用老颜色
  const terrainPaint = paintLevel(ctx);
  const swash=ctx.swash={value:tideHeight(720)};
  (ctx.onFrame||=[]).push(dt=>{
    const t=ctx.game?.clock?.();
    if(Number.isFinite(t))swash.value+=(tideHeight(t)-swash.value)*Math.min(1,dt*1.35);
  });
  function terrainMat(s1, s2, i, j, size = CH) {
    const m = new THREE.MeshStandardMaterial({roughness: .92, metalness: 0});
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, {uTerrainPaint: terrainPaint, uSwash:swash, uShoreClock:U.uTime, tLight: U.tLight, uLB: U.uLB, tS1: {value: s1}, tS2: {value: s2}, uChunk: {value: new THREE.Vector3(i * CH, j * CH, size)}, uNight: U.uNight, uSand: U.uSand, ...TH.window(i * CH, j * CH, size)});
      for (const k in TX) s.uniforms['t_' + k] = {value: TX[k]};
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec4 uTerrainPaint;
uniform float uSwash,uShoreClock;
varying vec3 vW;uniform vec4 uHoleA[32],uHoleB[32];uniform int uHoleN;uniform sampler2D tLight;uniform vec4 uLB;vec3 LM(vec3 w){vec2 q=(w.xz-uLB.xy)/uLB.zw;return texture2D(tLight,q).rgb;}uniform sampler2D tS1,tS2,t_asph,t_pave,t_grass,t_gran,t_sand,t_base,t_rock,t_wall;uniform vec3 uChunk;uniform float uNight,uSand;float gRough;vec3 gGlow;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
vec3 T(sampler2D t,vec2 p){return texture2D(t,p).rgb;}`)
        .replace('#include <map_fragment>', `for(int i=0;i<32;i++){if(i>=uHoleN)break;vec2 d=vW.xz-uHoleA[i].xy;vec2 l=vec2(d.x*uHoleA[i].w-d.y*uHoleA[i].z,d.x*uHoleA[i].z+d.y*uHoleA[i].w);if(abs(l.x)<uHoleB[i].x&&abs(l.y)<uHoleB[i].y&&(uHoleB[i].z==0.||vW.y<uHoleB[i].z))discard;}   /* 地铁出入口：挖洞 */
{vec2 su=(vW.xz-uChunk.xy)/uChunk.z;vec3 s1=texture2D(tS1,su).rgb,s2=texture2D(tS2,su).rgb;
 vec2 p=vW.xz;float broad=n2(p*.013);float big=broad*.6+n2(p*.05)*.4;
 float a=s1.r,sw=s1.g*(1.-a),gr=s1.b*(1.-a)*(1.-sw),fo=s2.r*(1.-a)*(1.-sw),sa=s2.g*(1.-a),sp=s2.b*(1.-a);
 vec3 paving=T(t_pave,p/2.6);
 vec3 base=mix(mix(${refinedStreet?'paving':'T(t_pave,p/3.)'}*.88,T(t_wall,p/5.)*.92,.35+.3*${refinedStreet?'broad':'n2(p*.03)'}),vec3(.55,.53,.5),.22);   /* 玩具风：楼间空地浅暖灰 */
 float hill=smoothstep(28.,45.,vW.y);vec3 green=${OLDLOOK ? 'mix(T(t_grass,p/9.)*vec3(.5,1.,1.45),vec3(.075,.24,.04),.35)' : 'mix(T(t_grass,p/9.)*vec3(.62,1.,1.05),vec3(.085,.215,.045),.35)'}*mix(1.,.82,hill);   /* 玩具风：草地往饱满的亮绿靠，纹理只留一点 */   /* 贴图本身偏枯黄：拉成卫星图上厦门绿地的颜色（草坪偏亮绿，山上林下更暗） */
 // 晴空画风使用亮草色、蓝绿树影和淡青石板。道路、跑道、人行道等仍按原图层覆盖。
 float summer=uTerrainPaint.y;
 vec3 meadow=mix(vec3(.052,.24,.095),vec3(.262,.515,.071),smoothstep(.26,.73,big));
 float brush=smoothstep(.29,.72,.67*big+.33*n2(p*.48));
 green=mix(green,mix(vec3(.065,.266,.112),vec3(.249,.438,.087),brush)*mix(1.,.74,hill),.65*uTerrainPaint.x);
 green=mix(green,meadow*mix(1.,.72,hill),.55*summer);
 base=mix(base,vec3(.39,.397,.44),.432*summer);
 vec3 c=mix(base,green,max(hill,0.));
 ${tidalSand}
 c=mix(c,green*mix(.85,1.1,big),gr);
 ${ctx.alignRidge?`if(vW.y>12.){
   float canopy=smoothstep(12.,55.,vW.y);
   float grove=.62*broad+.24*n2(p*.082)+.14*n2(p*.23);
   vec3 crown=mix(vec3(.026,.113,.067),vec3(.191,.417,.073),smoothstep(.21,.76,grove));
   float cliff=smoothstep(.46,.79,1.-abs(normalize(cross(dFdx(vW),dFdy(vW))).y));
   c=mix(c,mix(crown,vec3(.437,.358,.266)*(.66+.57*big),cliff),canopy*.82);
 }`:''}
 float spw=min(1.,s2.b*2.2)*(1.-a);c=mix(c,mix(vec3(.062,.235,.09),vec3(.135,.346,.085),big)*mix(.95,1.05,n2(p*.3)),spw*step(s2.b,.75));c=mix(c,vec3(.42,.075,.05),spw*step(.75,s2.b));   /* 线性颜色：草坪深绿、跑道砖红 */
 c=mix(c,mix(T(t_gran,p/2.4)*.95,${refinedStreet?'vec3(.53,.51,.47),.11':'vec3(.7,.6,.54),.2'}),fo);
 c=mix(c,mix(paving*.95,vec3(.6,.57,.55),.15),sw);   /* 人行道：浅暖灰砖 */
 vec3 aggregate=T(t_asph,p/6.);
 vec3 as=${refinedStreet?'mix(aggregate*vec3(.44,.47,.51),vec3(.124,.136,.149),.27)*mix(.86,1.12,big)':'mix(aggregate*.55,vec3(.16,.16,.16),.25)*mix(.92,1.05,big)'};
 c=mix(c,as,a);
 c*=mix(.9,1.06,big);
 gRough=${refinedStreet?'mix(.89,clamp(.88-aggregate.g*.29,.66,.88),a)-a*uNight*.13':'mix(.95,.82,a)-a*uNight*.3'};
 gRough=mix(gRough,.485,wetBeach*(1.-sw)*(1.-fo));
 {vec3 q=mix(vec3(.6,.7,.5),vec3(.5,.64,.4),max(hill,0.));            /* 沙盘：陆地浅绿，山上深一点 */
  q=mix(q,vec3(.86,.8,.62),sa);q=mix(q,vec3(.46,.62,.38),gr);
  q=mix(q,vec3(.5,.68,.42),spw*step(s2.b,.75));q=mix(q,vec3(.85,.55,.5),spw*step(.75,s2.b));
  q=mix(q,vec3(.8,.8,.77),max(fo,sw));q=mix(q,vec3(.93,.93,.91),a);
  diffuseColor.rgb=mix(c,q*mix(.96,1.03,big),uSand);}
 gGlow=c*uNight*(.081*(a+sw+fo)+.047+LM(vW)*2.13);
 gGlow+=shoreFroth*vec3(.167,.273,.335)*(1.-.46*uNight)+wetBeach*vec3(.014,.049,.087)*(1.-.47*uNight);
 if(uTerrainPaint.w>.01){
   vec3 lamp=LM(vW);
   float pool=smoothstep(.01,.205,lamp.r);
   vec2 tile=fract(vW.xz*vec2(1.35,2.7));
   float joints=(1.-smoothstep(.015,.036,min(tile.x,tile.y)))*(1.-smoothstep(.06,.36,fwidth(tile.y)));
   float edge=clamp(1.-a-gr-fo-sa-sp,0.,1.);
   vec3 blue=vec3(.091,.127,.297)*(.52+.46*big)*(.72-.32*a);
   gGlow+=uTerrainPaint.w*(blue*c+lamp*vec3(.53,.236,.047)+pool*vec3(.09,.038,.013))*(1.-.35*edge*joints);
 }
}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=gRough;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;');
      ctx.refine?.edge(s);   // 精修段：地块贴图的软边收成清楚的线，夜里灯下是中性色（path_refine.js）
      if (ctx.refine) ctx.gnd?.shader(s, i, j, Math.round(size / CH));
    };
    m.customProgramCacheKey = () => 'terrain';
    m.userData.sand = true;
    if (ctx.wetMat) ctx.wetMat(m);   // 地编 天气：雨天地面变湿、积水（scenery.js）
    return m;
  }
  // 画地块贴图：两张画布，每个通道一类地面
  function drawSplat(c, res) {return drawSplatArea([c.d], res, c.i * CH, c.j * CH, CH);}
  // 草地往里缩 0.35 米的那块：在一张备用画布上先填满，再沿边描一道黑线抠掉边上一圈，叠回去（地块边上被切开的那几条边不描）
  const LIN = new Map();
  function lawnIn(g, rings, res, s, x0, z0) {
    if (!LIN.has(res)) LIN.set(res, cv(res, res)); const [tc, tg] = LIN.get(res), on = u => Math.abs(u / CH - Math.round(u / CH)) < 1e-4;
    tg.globalCompositeOperation = 'source-over'; tg.fillStyle = '#000'; tg.fillRect(0, 0, res, res); tg.fillStyle = '#000099';
    for (const r of rings) {tg.beginPath(); for (const ring of r) {ring.forEach(([x, z], k) => k ? tg.lineTo((x - x0) * s, (z - z0) * s) : tg.moveTo((x - x0) * s, (z - z0) * s)); tg.closePath();} tg.fill('evenodd');}
    tg.strokeStyle = '#000'; tg.lineWidth = .7 * s; tg.lineJoin = tg.lineCap = 'round'; tg.beginPath();
    for (const r of rings) for (const ring of r) for (let k = 0; k < ring.length; k++) {const [x, z] = ring[k], [u, v] = ring[(k + 1) % ring.length]; if ((x === u && on(x)) || (z === v && on(z))) continue; tg.moveTo((x - x0) * s, (z - z0) * s); tg.lineTo((u - x0) * s, (v - z0) * s);}
    tg.stroke(); g.drawImage(tc, 0, 0);
  }
  function drawSplatArea(ds, res, x0, z0, SZ) {
    const s = res / SZ;
    const mk = () => {const [cc, g] = cv(res, res); g.fillStyle = '#000'; g.fillRect(0, 0, res, res); g.globalCompositeOperation = 'lighter'; return [cc, g];};
    const [c1, g1] = mk(), [c2, g2] = mk();
    const poly = (g, rings, col, blur = 0) => {
      g.fillStyle = col;
      for (const r of rings) {g.beginPath(); for (const ring of r) {ring.forEach(([x, z], k) => k ? g.lineTo((x - x0) * s, (z - z0) * s) : g.moveTo((x - x0) * s, (z - z0) * s)); g.closePath();} g.fill('evenodd');}
    };
    for (const d of ds) {
      if (d.lawn) {if (/[?&]oldcurb\b/.test(location.search)) poly(g1, d.lawn, '#0000ff'); else {poly(g1, d.lawn, '#000066'); lawnIn(g1, d.lawn, res, s, x0, z0);}}   // 地编 12-18：草边往里 0.35 米一圈只画到 0.4，着色器把这圈画成石边（ground_fill.js）
      poly(g1, d.car, '#ff0000');
      poly(g1, d.side, '#00ff00');
      for (const k of ['park', 'grass', 'wood']) if (d.green[k]) poly(g1, d.green[k], '#0000ff');
      if (d.green.open) poly(g1, d.green.open, '#0000c8');
      poly(g2, d.foot, '#ff0000');
      if (d.green.sand) poly(g2, d.green.sand, '#00ff00');
      // 演武运动场独立绘制蓝色跑道，不让旧红色场地在弯道外露角。
      const tracks=d.green.track?.filter(r=>!(newSportsGround&&oldGround(r)) &&
        !(!/oldxc/.test(location.search)&&r[0]?.length&&r[0].every(([x,z])=>x>185&&x<370&&z>691&&z<827)));
      if (tracks?.length) {
        if(!ctx.alignRidge)poly(g2,tracks,'#0000ff');
        else{
          poly(g2,tracks,'#000080');
          // 整块田径场内侧保留草坪，跨块的闭合边不画红线。
          g2.save();g2.strokeStyle='#0000ff';g2.lineCap='round';g2.lineWidth=s*10;
          g2.beginPath();
          const border=u=>Math.abs(u/256-Math.round(u/256))<.0001;
          for(const [ring] of tracks)for(let k=0;k<ring.length;k++){
            const [x,z]=ring[k],[u,v]=ring[(k+1)%ring.length];
            if((x===u&&border(x))||(z===v&&border(z)))continue;
            g2.moveTo((x-x0)*s,(z-z0)*s);g2.lineTo((u-x0)*s,(v-z0)*s);
          }
          g2.stroke();g2.restore();
        }
      }
      if (d.green.pitch) poly(g2,d.green.pitch,'#000080');
    }
    // 地标的广场（双子塔下的花岗岩广场、鹭江道步道……）
    for (const pl of ctx.plazas) {
      if (pl.bb[2] < x0 || pl.bb[0] > x0 + SZ || pl.bb[3] < z0 || pl.bb[1] > z0 + SZ) continue;
      const g = pl.ch === 'foot' ? g2 : pl.ch === 'side' ? g1 : pl.ch === 'grass' ? g1 : g2;
      const col = {foot: '#ff0000', side: '#00ff00', grass: '#0000ff', sand: '#00ff00'}[pl.ch];
      if (pl.clear) {g1.globalCompositeOperation = 'source-over'; g2.globalCompositeOperation = 'source-over'; poly(g1, [pl.rings], '#000'); poly(g2, [pl.rings], '#000'); g1.globalCompositeOperation = 'lighter'; g2.globalCompositeOperation = 'lighter';}
      poly(g, [pl.rings], col);
    }
    // 城区湖一圈岸边按人行道铺装描边（生图建模查到：v=377 把湖外 12 米的地抬到 2 米后，这一圈贴图里什么都没画，走「楼间空地」默认色，阳光下发白、边上还是网格锯齿）；湖里那一半在水下看不见
    if (ctx.shore && ctx.shore.lakes && !/[?&]noshore/.test(location.search)) {   /* ?noshore：看改前的样子（对比截图用） */ g1.strokeStyle = '#00ff00'; g1.lineWidth = 24 * s; g1.lineJoin = 'round'; for (const [wl, rings] of ctx.shore.lakes) for (const r of rings) {let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; for (const [x, z] of r) {bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z);}
      if (bx1 < x0 - 20 || bx0 > x0 + SZ + 20 || bz1 < z0 - 20 || bz0 > z0 + SZ + 20) continue; g1.beginPath(); r.forEach(([x, z], k) => k ? g1.lineTo((x - x0) * s, (z - z0) * s) : g1.moveTo((x - x0) * s, (z - z0) * s)); g1.closePath(); g1.stroke();}}
    ctx.refine?.splat(g1, g2, s, x0, z0, SZ);
    const t1 = ctex(c1, false, false), t2 = ctex(c2, false, false);
    for (const t of [t1, t2]) {t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;}
    freePix(t1, '地块地面'); freePix(t2, '地块地面');
    return [t1, t2];
  }
  function terrainGeo(i, j, n) {const it = terrainGeoGen(i, j, n); let r; while (!(r = it.next()).done); return r.value;}
  // 地编 12-18（总策划：地形高清那一下几十毫秒）：慢的是逐点取地面高度（贴图是画布在显卡上画，只占 1 毫秒），所以每算 256 个点停一下，可以分几帧算完
  function* terrainGeoGen(i, j, n) {
    if (ctx.refine?.fine(i, j, CH)) n *= 2;
    const g = new THREE.PlaneGeometry(CH, CH, n, n);
    g.rotateX(-Math.PI / 2);
    g.translate(i * CH + CH / 2, 0, j * CH + CH / 2);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {if ((k & 255) === 255) yield; const x = p.getX(k), z = p.getZ(k); let y = ground(x, z); if (ctx.groundCap) {const c = ctx.groundCap(x, z); if (c !== null && y > c) y = c;} p.setY(k, y);}   // 室内（商场）里地形不许冒出地板
    // 北界图块的边缘与岛北地面齐缝，避免原地形和新地面叠画。
    if(ctx.north&&j===-32)for(let k=0;k<p.count;k++)if(p.getZ(k)<-7960){p.setZ(k,-7960);p.setY(k,ground(p.getX(k),-7960));}
    yield; rampSand(p,ground,n,CH/n); yield;
    if(W.lmk?.shapowei&&n>=32&&i>=-5&&i<=-3&&j>=0&&j<=1)recessBank(p,W.lmk.shapowei.ring);
    if(ctx.refine)for(let k=0;k<p.count;k++){if ((k & 511) === 511) yield; const y=ctx.refine.sink(p.getX(k),p.getZ(k));if(y!==null)p.setY(k,Math.min(y,p.getY(k)));}
    yield; g.computeVertexNormals();
    // 水下的陡壁不应压黑岸线。只修正向海边缘的法线，陆地坡面照常受光。
    const normal=g.attributes.normal;
    for(let k=0;k<p.count;k++)if(p.getY(k)===Math.fround(-.171))normal.setXYZ(k,0,1,0);
    return g;
  }

  // ================= 楼 =================
  // 龙头路（鼓浪屿商业街）的线段：附近的楼换成照片里那种灰泥/花岗岩店屋
  const LTS = []; for (const [n, p] of W.names) if (n === '龙头路') for (let q = 1; q < p.length; q++) LTS.push([p[q - 1], p[q]]);
  const distLT = (x, z) => {let d = 1e9; for (const [[ax, az], [bx, bz]] of LTS) {const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(ax + vx * t - x, az + vz * t - z));} return d;};
  const nearLT = (x, z) => LTS.some(([[ax, az], [bx, bz]]) => {const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(ax + vx * t - x, az + vz * t - z) < 70;});
  const hsh = (x, z) => {const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s);};
  const tmpC = new THREE.Color();
  // 生图建模：近处的普通居民楼换成 Blender 模型（resbld.js）；鼓浪屿龙头路两边的店屋照实景另做，不换
  const RB = makeResBld(ctx, {STY, ground, skip: bd => (bd.__kind && jianyeLot(bd)) || STY[bd.s] === 'villa' && nearLT(bd.p[0][0], bd.p[0][1])});
  // 远处沿用同栋楼的立面图层，不做店面、线脚、女儿墙和散件。
  const hslB = {h: 0, s: 0, l: 0};
  // 样板楼保持原占地和碰撞。近景切换时仍可展示同一位置的旧楼，远景沿用城市场景批次。
  const replaceJianye=!new URLSearchParams(location.search).has('oldnight');
  const detail=streetDetail(ctx);
  districtCharacter(ctx);
  const newBlocks=!classicHarbour&&!new URLSearchParams(location.search).has('oldblocks');
  const lotCache=new WeakMap();
  function design(bd){
    let lot=lotCache.get(bd);
    if(lot===undefined)lotCache.set(bd,lot=islandLot(bd,STY[bd.s])||null);
    return lot;
  }
  function buildBuildings(list, far = false, original = false, faces = null) {
    const models=[], made = [];
    const buckets = new Map();     // 材质 → {pos, nrm, uv, tint}
    const B = mat => {let b = buckets.get(mat); if (!b) {b = {pos: [], nrm: [], uv: [], tint: [], col: [], bh: [], lay: []}; buckets.set(mat, b);} return b;};
    // 低 6 位是原纹理层，高位是所属街区，沿用近远景的同一浮点属性。
    let LAY = 0, zone = 0;
    let BH = [0, 10];
    const terraces=newBlocks&&!original;
    let more=0;
    if(terraces&&far&&refinedStreet)for(const bd of list)if(design(bd)?.step)more+=bd.p.length;
    const packed = far && refinedStreet ? farWalls(THREE, list, more) : null;
    const quad = (b, ax, az, bx, bz, y0, y1, u0, u1, v0, v1, nx, nz, tint) => {
      const layer = LAY + zone*64;
      if (packed) return packed.quad(ax,az,bx,bz,y0,y1,u0,u1,v0,v1,nx,nz,tint,BH,layer);
      if (refinedStreet) {
        // 同一面墙的两片三角形共享对角线。相邻墙面仍分开，保留各自的法线、楼高和 UV。
        b.pos.push(ax, y0, az, bx, y1, bz, bx, y0, bz, ax, y1, az);
        b.uv.push(u0, v0, u1, v1, u1, v0, u0, v1);
        for (let k = 0; k < 4; k++) {
          b.nrm.push(nx, 0, nz); b.tint.push(tint[0], tint[1], tint[2], tint[3]);
          b.bh.push(BH[0], BH[1]); b.lay.push(layer);
        }
        return;
      }
      b.pos.push(ax, y0, az, bx, y1, bz, bx, y0, bz, ax, y0, az, ax, y1, az, bx, y1, bz);
      for (let k = 0; k < 6; k++) {b.nrm.push(nx, 0, nz); b.tint.push(...tint); b.bh.push(BH[0], BH[1]); b.lay.push(layer);}
      b.uv.push(u0, v0, u1, v1, u1, v0, u0, v0, u0, v1, u1, v1);
    };
    for (const bd of list) {
      if (!far && !original && replaceJianye && jianyeLot(bd)) {
        models.push(...addJianye(ctx,bd,buildBuildings([bd],false,true)));
        continue;
      }
      const st = STY[bd.s], vs = MATS[st], ki = bd.k;
      zone=neighbourhood(bd.p[0][0],bd.p[0][1]);
      // 已分类楼在远块和未匹配模型时共用同款立面。地标、手工楼和旧开关沿用原路。
      const shell = bd.__kind && !original && !bd.hl && !bd.rb && !bd.pr && (!bd.r || st==='villa') && st!=='xmu' && st!=='temple'
        && !jianyeLot(bd) && !(st==='villa' && nearLT(bd.p[0][0],bd.p[0][1])) ? shellOf(bd) : null;
      const vsel = st === 'villa' ? (nearLT(bd.p[0][0], bd.p[0][1]) ? 3 + Math.floor(ki * 997) % 3 : Math.floor(ki * 997) % vs.length) : Math.floor((bd.__row??ki) * 997) % vs.length;
      const mat = shell ? shell.mat : far && classicHarbour ? (st === 'office' ? MATS.office[0] : st === 'villa' ? MATS.villa[nearLT(bd.p[0][0], bd.p[0][1]) ? 3 : 0] : st === 'xmu' ? MATS[st][0] : MATS.mid[0]) : bd.rb ? MATS.mn[ki * 13 % 1 < .5 ? 0 : 1] : vs[vsel];
      const F = shell || mat.userData.F;
      if (shell) tmpC.set(shell.color);
      else {
        const pal = mat.userData.pal; tmpC.set(pal[Math.floor((bd.__row??ki) * 7919) % pal.length]);
        // 地编（2026-12-02）：不再给墙色提饱和度（原来 ×1.3 做糖果色）；用户要写实楼色
        //   老城一片（中山路、思明南北路、大同路，约 x −2350~−900、z −2450~−950）：不管楼型，普通楼一半改用老城灰泥 / 红砖色（远看那批也一样）
        if (st !== 'office' && st !== 'villa' && st !== 'xmu' && st !== 'temple' && !bd.rb) {const [bx, bz] = bd.p[0]; if (bx > -2350 && bx < -900 && bz > -2450 && bz < -950 && hsh(ki, 5.7) < .6) tmpC.set(PAL.old[Math.floor(hsh(ki, 8.3) * PAL.old.length)]);}
        // 每栋楼颜色再抖一点
        // 画面整体偏亮（曝光、天光、雾、画布滤镜），实景色直接用会洗成一片白：有颜色的（米黄、土黄、灰褐、砖红）补一点饱和、压一点亮度，白和灰不动
        if (st !== 'office' && st !== 'xmu') {tmpC.getHSL(hslB); if (hslB.s > .06) tmpC.setHSL(hslB.h, Math.min(.72, hslB.s * (far ? 2.1 : 1.55) + .04), hslB.l * (far ? .82 : .9)); else if (far) tmpC.multiplyScalar(.9);}   // 远处合块再浓一点（隔着雾、贴图缩小后窗格的白会冲淡墙色）
      }
      const jit = .87 + hsh(ki, 3.1) * .17;   // 地编：相邻楼明暗拉开一点（原来 .94~1.04）
      const tint = [tmpC.r * jit, tmpC.g * jit, tmpC.b * jit, ki];
      // 玩具风：近处的楼墙角削成圆弧（积木感）；原来第几条边是临街店面，换成圆角后的边号
      const lot=terraces?design(bd):null;
      if(lot&&!shell)blockTint(lot,tint);
      const step=lot?.step||0;
      const shape=(classicHarbour||step||shell?.flat) ? null : profile(bd,st,zone);
      const radius=shape?[.33,.62,1.66,.52,2.25][shape.type]:1.4;
      const FP = far ? null : filletRing(bd.p,radius), p = FP ? FP.pts : bd.p, n = p.length, h = bd.h-step;
      // 坡地上：楼底（首层地坪）按占地里最高那处地面（最多抬 10 米），墙一直往下砌到最低处地面以下，楼不会半截埋进坡里
      let gHi = bd.g, gMn = bd.g; for (const [x, z] of p) {const q = ground(x, z); gHi = Math.max(gHi, q); gMn = Math.min(gMn, q);}
      const gLo = gMn, g = bd.g + Math.min(12, Math.max(0, gHi - bd.g - .05)), dLo = g - gLo;   // 首层 = 数据里定的门前路面高；还有比它高的地面就抬到那儿（不陷）；墙砌到占地最低处以下
      const top = g + h;
      BH = [g, h];
      const fr = new Set((bd.f || []).map(k => FP ? FP.map[k] : k));
      const shopOK = !far && (shell?.flat ? shell.storefront : (st === 'low' || st === 'mid' || st === 'old' || st === 'res' || (st === 'villa' && mat.userData.vi >= 3))) && h > 6.5;
      const streetStyle=shell?.flat ? (shell.storefront||bd.__kind==='office'?'office':null) : st;
      const dressed=(streetStyle && detail?.record(faces,p,g,h,streetStyle,fr,ki)) || shell?.flat;
      const shopMat = SHOP[Math.floor(ki * 131) % SHOP.length];
      let s = (ki * 37.7) % F.tw;   // 立面起点错开，相邻楼的窗不对齐
      // 超市整层店招仅出现一次。沿用远景的一面一四边形，不在合块里增加顶点。
      const th = shell?.shop ? Math.max(1,h) : F.th;
      const b = B(WALL); LAY = mat.userData.layer;
      const canC = st === 'villa' ? [[.24, .45, .3], [.86, .68, .2], [.2, .4, .33], [.88, .74, .3]][Math.floor(ki * 53) % 4]   // 龙头路实景：黄、绿帆布遮阳篷
        : [[.22, .25, .28], [.55, .2, .16], [.18, .32, .45], [.78, .78, .76], [.25, .38, .27]][Math.floor(ki * 53) % 5];
      for (let k = 0; k < n; k++) {
        const [ax, az] = p[k], [bx, bz] = p[(k + 1) % n];
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
        if (L < .05) continue;
        const nx = dz / L, nz = -dx / L;
        if (shopOK && (fr.has(k) || (st === 'villa' && L > 3 && distLT((ax + bx) / 2 + nx * 4, (az + bz) / 2 + nz * 4) < 7))) {   // 龙头路是步行街：朝着它的墙底层都开店
          if (!dressed && st === 'villa') canopy(B(clutterMat), ax, az, bx, bz, nx, nz, g + 3.4, 1.6, canC, .6, .3); else if(!dressed) canopy(B(clutterMat), ax, az, bx, bz, nx, nz, g + 3.2, st === 'old' ? 1.0 : 1.3, canC);
          const su = shopMat.userData.F;
          LAY = shopMat.userData.layer; quad(b, ax, az, bx, bz, gLo - 1.5, g + 4.5, s / su.tw, (s + L) / su.tw, -(1.5 + dLo) / su.th, 1, nx, nz, tint);
          LAY = mat.userData.layer; quad(b, ax, az, bx, bz, g + 4.5, top, s / F.tw, (s + L) / F.tw, 0, (h - 4.5) / F.th, nx, nz, tint);
        } else {
          quad(b, ax, az, bx, bz, gLo - 1.5, top, s / F.tw, (s + L) / F.tw, -(1.5 + dLo) / th, h / th, nx, nz, tint);
        }
        s += L;
      }
      for (const hr of bd.hl || []) for (let k = 0; k < hr.length; k++) {
        const [ax, az] = hr[k], [bx, bz] = hr[(k + 1) % hr.length], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
        if (L < .05) continue;
        quad(b, ax, az, bx, bz, gLo - 1.5, top, s / F.tw, (s + L) / F.tw, -(1.5 + dLo) / th, h / th, dz / L, -dx / L, tint); s += L;
      }
      // ---- 立面细节（近处）：深一号的勒脚、住宅楼门厅雨棚 + 大门、楼梯间白色竖条、逐层阳台 ----
      if (!far && !dressed && h > 5 && !(bd.hl && bd.hl.length) && st !== 'temple' && st !== 'xmu') {
        const cb = B(clutterMat), dk = [tint[0] * .72, tint[1] * .72, tint[2] * .72];
        band(cb, p, gLo - .3, g + .75, .12, dk);                                   // 勒脚：墙根一圈深色
        // 最长的那条墙当正面
        let kl = 0, Lm = 0; for (let k = 0; k < n; k++) {const L = Math.hypot(p[(k + 1) % n][0] - p[k][0], p[(k + 1) % n][1] - p[k][1]); if (L > Lm) {Lm = L; kl = k;}}
        const [ax, az] = p[kl], [bx, bz] = p[(kl + 1) % n], ux = (bx - ax) / Lm, uz = (bz - az) / Lm, ang = Math.atan2(ux, uz) + Math.PI / 2;
        let nx = uz, nz = -ux; {let cx = 0, cz = 0; for (const q of p) {cx += q[0]; cz += q[1];} cx /= n; cz /= n; if (((ax + bx) / 2 - cx) * nx + ((az + bz) / 2 - cz) * nz < 0) {nx = -nx; nz = -nz;}}   // 外法线：轮廓绕向不一定，朝楼心的就翻过来
        const at = (t, off) => [ax + (bx - ax) * t + nx * off, az + (bz - az) * t + nz * off];
        const resi = st === 'res' || st === 'mid' || st === 'low';
        if (resi && Lm > 6 && !fr.has(kl)) {                                       // 门厅：门 + 白雨棚 + 两级台阶
          const [mx, mz] = at(.5, 0), dw = Math.min(2.4, Lm * .3);
          addG(cb, boxG, mx + nx * .04, g + 1.25, mz + nz * .04, dw, 2.5, .08, ang, [.42, .33, .26]);
          addG(cb, boxG, mx + nx * .08, g + 1.25, mz + nz * .08, dw * .06, 2.3, .06, ang, [.85, .78, .55]);
          canopy(cb, mx - ux * (dw / 2 + .6), mz - uz * (dw / 2 + .6), mx + ux * (dw / 2 + .6), mz + uz * (dw / 2 + .6), nx, nz, g + 2.9, 1.3, [.97, .96, .93]);
          addG(cb, boxG, mx + nx * .7, g + .08, mz + nz * .7, dw + 1, .16, 1.2, ang, [.8, .78, .74]);
        }
        if ((st === 'res' || st === 'mid') && h > 15 && Lm > 10) {                // 楼梯间：正面正中一道通高的白色竖条
          const [mx, mz] = at(.5, .14); addG(cb, boxG, mx, (g + .75 + top + .5) / 2, mz, 1.5, top + .5 - g - .75, .3, ang, [.97, .96, .93]);
        }
        if ((st === 'res' || st === 'mid') && h > 9 && h < 75 && Lm > 9) {        // 阳台：正面两侧逐层挑出一块白板 + 浅蓝玻璃栏板
          const fl = Math.min(22, Math.floor((h - 3) / 3)), bw = Math.min(4.2, Lm * .26), acc = [tint[0] * .78, tint[1] * .78, tint[2] * .82];
          const stacks = Lm > 16 ? [.22, .78] : [.25, .75];
          for (const t of stacks) {
            const [sx, sz] = at(t, .55);
            for (let f = 1; f <= fl; f++) {
              const y = g + f * 3;
              addG(cb, boxG, sx, y, sz, bw, .14, 1.1, ang, [.97, .96, .94]);
              const [rx, rz] = at(t, 1.06); addG(cb, boxG, rx, y + .5, rz, bw, .86, .07, ang, acc);                 // 栏板：墙色深一号，和窗、墙分得开
              addG(cb, boxG, rx, y + .96, rz, bw + .08, .08, .14, ang, [.99, .98, .96]);                              // 白扶手
            }
          }
        }
      }
      if(lot&&!far&&!shell?.flat)cornice(B(clutterMat),lot,p,g,top);
      if(step){
        // 保留首层和原门面。顶层沿占地轮廓内退，单元灯色、近远两级屋顶共用同一形状。
        const ring=recede(p,lot),crownY=top+step;
        const course=lot.office&&!shell?MATS.office[0]:mat,fx=shell||course.userData.F;
        const tint2=lot.office&&!shell?[.567,.69,.766,ki]:[.15+tint[0]*.81,.13+tint[1]*.81,.12+tint[2]*.81,ki];
        LAY=course.userData.layer;BH=[g,bd.h];
        flatRoof(B(roofFlat),p,top,[.418,.416,.373]);
        let u=0;
        for(let i=0;i<n;i++){
          const [x,z]=ring[i],[a,d]=ring[(i+1)%n],dx=a-x,dz=d-z,len=Math.hypot(dx,dz);
          if(len<.026)continue;
          quad(b,x,z,a,d,top-.031,crownY,u,(u+=len/fx.tw),0,step/fx.th,dz/len,-dx/len,tint2);
        }
        flatRoof(B(roofFlat),ring,crownY,shell?.roof||[.527,.534,.529]);
        roofCourt(B(roofFlat),lot,crownY);
        if(!far){
          const accent=lot.office?[.721,.832,.889]:[.813,.766,.668];
          band(B(clutterMat),p,top-.386,top+.087,.218,accent);
          band(B(clutterMat),ring,crownY-.3,crownY+.066,.239,accent);
          parapet(B(clutterMat),p,top,.659,[.457,.476,.477]);
        }
        continue;
      }
      // 屋顶
      // 鼓浪屿：卫星图上八成是橙红瓦坡顶（龙头路两边的店屋也是），剩下两成是平顶女儿墙
      const villaPitch = !shell?.flat && st === 'villa' && hsh(ki, 5.5) < .8;
      if(shape&&shape.type<2){
        roofline(B(roofFlat),p,top,shape,far);
        if(!far)band(B(clutterMat),p,top-.31,top,.224,[.89,.78,.641]);
      } else if (bd.r && (villaPitch || st === 'xmu' || st === 'temple' || bd.pr)) {
        hipRoof(B(roofTile), bd.r, top, bd.pr ? 'villa' : st, ki);     // bd.pr：白城教工宿舍那片的橙红瓦四坡顶
        // 坡屋顶下面也封一个平顶，免得从缝里看穿
        flatRoof(B(roofFlat), p, top - .05, [.75, .73, .7]);
      } else if ((villaPitch || bd.pr) && !(bd.hl && bd.hl.length) && insetRoof(B(roofTile), p, top, ki)) {   // 不是方的（L 形等）：沿轮廓往里收的四坡顶
        flatRoof(B(roofFlat), p, top - .05, [.75, .73, .7]);
      } else {
        // 地编（2026-12-02，楼色照现实第二版）：平屋顶原来是墙色浅一号（俯瞰一片白）；改成墙色和水泥灰各半、深浅不一，两成是深一点的旧水泥 / 防水层
        const c = (hsh(ki, 4.4) < .2 ? .68 : .8) + hsh(ki, 9.7) * .16;
        flatRoof(B(roofFlat), p, top, shell?.roof||[c * (tint[0] * .55 + .3), c * (tint[1] * .55 + .3), c * (tint[2] * .55 + .29)], bd.hl);
        if(shape)roofline(B(roofFlat),p,top,shape,far);
        // 女儿墙：屋顶外沿一圈 0.9 米高的矮墙（外面贴同一张立面，里面是水泥）
        const pc = [tint[0] * .92, tint[1] * .92, tint[2] * .92];
        // 高层住宅、写字楼：屋顶一圈高出来的「帽子」（框架/装饰墙），颜色比墙浅
        if (far) {}
        else if(shape)parapet(B(clutterMat),p,top,shape.type===3?1.6:.94,pc);
        else if ((st === 'res' || st === 'office') && h > 40) parapet(B(clutterMat), p, top, 3.2 + hsh(ki, 4.4) * 2.5, st === 'office' ? [.82, .85, .88] : [Math.min(1, pc[0] * 1.08), Math.min(1, pc[1] * 1.08), Math.min(1, pc[2] * 1.08)]);
        else if (st !== 'office') parapet(B(clutterMat), p, top, .9, pc);
        if (!far) for (const hr of bd.hl || []) parapet(B(clutterMat), hr, top, .9, pc);
        // 檐口线脚：屋顶下面一圈挑出来的白色线条；老房子和中层楼多一道腰线
        if (!far && st !== 'office') band(B(clutterMat), p, top - .75, top + .05, .38, [.98, .97, .95]);   // 玩具风：屋顶一圈厚实的白色帽檐
        if (!far && (st === 'old' || st === 'low' || st === 'mid') && h > 9) band(B(clutterMat), p, g + 4.4, g + 4.75, .18, [.9, .89, .86]);
        if (!far && st === 'office' && h > 20) band(B(clutterMat), p, g + 5.5, g + 6.1, .5, [.85, .87, .88]);
        if (!shape && !far && st !== 'office' && h > 5) clutter(B(clutterMat), bd, top, ki);
      }
    }
    const out = models;
    for (const [mat, b] of buckets) {
      const geo = new THREE.BufferGeometry();
      const packedWall = mat === WALL && packed;
      if (packedWall) {
        if (!packed.finish(geo)) continue;
      } else {
        if (!b.pos.length) continue;
        geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
        if (b.nrm.length) geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3)); else geo.computeVertexNormals();
        if (b.uv.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
        if (b.tint.length) {geo.setAttribute('tint', new THREE.Float32BufferAttribute(b.tint, 4)); geo.setAttribute('bh', new THREE.Float32BufferAttribute(b.bh, 2)); geo.setAttribute('lay', new THREE.Float32BufferAttribute(b.lay, 1));}
        if (b.col.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      }
      if (refinedStreet && mat === WALL) {
        const n = geo.attributes.position.count;
        const index = n < 65536 ? new Uint16Array(n / 4 * 6) : new Uint32Array(n / 4 * 6);
        for (let v = 0, i = 0; v < n; v += 4) {
          index[i++] = v; index[i++] = v + 1; index[i++] = v + 2;
          index[i++] = v; index[i++] = v + 3; index[i++] = v + 1;
        }
        geo.setIndex(new THREE.BufferAttribute(index, 1));
      }
      const mesh = gpuOnly(new THREE.Mesh(geo, mat));   // 地编 12-18（减内存）：楼块顶点传进显卡后内存不留；藏楼、换精度都是从 c.d 重建，不读这些顶点（?oldgpuonly 退回）
      mesh.castShadow = mesh.receiveShadow = true;
      out.push(mesh); made.push(mesh);
    }
    // 地编 12-18（总策划：明信片隔着楼也能拍成）：楼块只留显存以后射线没法查三角形，改成查这批楼的外框盒子（c.d 的轮廓 + 地面 + 楼高）。
    // 只挂在这批的第一个网格上（同一批楼，查一次就够），找到最近的一个盒子就算挡住
    if (made.length && made[0].raycast !== THREE.Mesh.prototype.raycast) {
      const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
      const boxes = list.map(bd => {const bx = new THREE.Box3(); for (const [x, z] of bd.p) {bx.expandByPoint(tv.set(x, bd.g || 0, z)); bx.expandByPoint(tv.set(x, (bd.g || 0) + (bd.h || 0), z));} return bx;}).filter(bx => !bx.isEmpty());
      const all = new THREE.Box3(); for (const bx of boxes) all.union(bx);
      made[0].raycast = function (rc, hits) {const r = rc.ray; if (!r.intersectsBox(all)) return; let best = null, bd = Infinity;
        for (const bx of boxes) {const p = r.intersectBox(bx, tv2); if (p) {const d = p.distanceTo(r.origin); if (d < bd && d >= rc.near && d <= rc.far) {bd = d; best = p.clone();}}}
        if (best) hits.push({distance: bd, point: best, object: this, face: null});};
    }
    return out;
  }
  // 多边形每个角削成圆弧：半径按楼型选择，不超过两边各自的 30%；几乎是直线的角不削。map[原边号] = 新多边形里那条直边的编号
  function filletRing(P,radius=1.4) {
    const n = P.length, pts = [], map = [], starts = [];
    for (let i = 0; i < n; i++) {
      const A = P[(i + n - 1) % n], Bv = P[i], C = P[(i + 1) % n];
      const ax = A[0] - Bv[0], az = A[1] - Bv[1], cx = C[0] - Bv[0], cz = C[1] - Bv[1], la = Math.hypot(ax, az), lc = Math.hypot(cx, cz);
      starts.push(pts.length);
      if (la < .2 || lc < .2) {pts.push(Bv); continue;}
      const cos = (ax * cx + az * cz) / (la * lc);
      const r = Math.min(radius, la * .3, lc * .3);
      if (cos < -.94 || r < .25) {pts.push(Bv); continue;}                            // 几乎是直线、或者边太短：不削
      const p1 = [Bv[0] + ax / la * r, Bv[1] + az / la * r], p2 = [Bv[0] + cx / lc * r, Bv[1] + cz / lc * r], SEG = 4;
      for (let k = 0; k <= SEG; k++) {const t = k / SEG, u = 1 - t; pts.push([u * u * p1[0] + 2 * u * t * Bv[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * Bv[1] + t * t * p2[1]]);}
    }
    for (let i = 0; i < n; i++) map[i] = (starts[(i + 1) % n] - 1 + pts.length) % pts.length;   // 第 i 个角的最后一点 → 第 i+1 个角的第一点，就是原来的第 i 条边
    return {pts, map};
  }
  function flatRoof(b, p, y, col, hl = []) {
    const contour = p.map(([x, z]) => new THREE.Vector2(x, z));
    const holes = (hl || []).map(r => r.map(([x, z]) => new THREE.Vector2(x, z)));
    const all = [...p, ...(hl || []).flat()];
    let tris;
    try {tris = THREE.ShapeUtils.triangulateShape(contour, holes);} catch (e) {return;}
    for (const t of tris) {
      const [a, c, d] = t.map(k => all[k]);
      // 朝上：(c-a)×(d-a) 的 y 分量要 > 0
      const cr = (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]);
      const ord = cr > 0 ? [a, c, d] : [a, d, c];
      for (const q of ord) {b.pos.push(q[0], y, q[1]); b.uv.push(q[0] / 8, q[1] / 8); b.col.push(...col); b.nrm.push(0, 1, 0);}
    }
  }
  // 一圈挑出来的线脚：外面、顶面、底面
  function band(b, p, y0, y1, d, col) {
    const n = p.length, q = offRing(p, d);
    const push = (pts, nn) => {for (const v of pts) {b.pos.push(...v); b.nrm.push(...nn); b.uv.push(0, 0); b.col.push(...col);}};
    for (let k = 0; k < n; k++) {
      const a = p[k], c = p[(k + 1) % n], A = q[k], C = q[(k + 1) % n], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
      if (L < .05) continue;
      const nx = dz / L, nz = -dx / L;
      push([[A[0], y0, A[1]], [C[0], y1, C[1]], [C[0], y0, C[1]], [A[0], y0, A[1]], [A[0], y1, A[1]], [C[0], y1, C[1]]], [nx, 0, nz]);
      push([[a[0], y1, a[1]], [C[0], y1, C[1]], [A[0], y1, A[1]], [a[0], y1, a[1]], [c[0], y1, c[1]], [C[0], y1, C[1]]], [0, 1, 0]);
      push([[a[0], y0, a[1]], [A[0], y0, A[1]], [C[0], y0, C[1]], [a[0], y0, a[1]], [C[0], y0, C[1]], [c[0], y0, c[1]]], [0, -1, 0]);
    }
  }
  function offRing(p, d) {
    const n = p.length, out = [];
    for (let k = 0; k < n; k++) {
      const a = p[(k - 1 + n) % n], c = p[k], e = p[(k + 1) % n];
      const l1 = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, l2 = Math.hypot(e[0] - c[0], e[1] - c[1]) || 1;
      const n1 = [(c[1] - a[1]) / l1, -(c[0] - a[0]) / l1], n2 = [(e[1] - c[1]) / l2, -(e[0] - c[0]) / l2];
      let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
      const cosA = Math.max(.35, mx * n2[0] + mz * n2[1]);
      out.push([c[0] + mx * d / cosA, c[1] + mz * d / cosA]);
    }
    return out;
  }
  // 店门口的雨棚：从墙上挑出去一块薄板
  // sl：外沿往下斜多少（帆布遮阳篷），fl：前沿垂下的帘边高
  function canopy(b, ax, az, bx, bz, nx, nz, y, d, col, sl = 0, fl = 0) {
    const t = .18, A = [ax + nx * d, az + nz * d], C = [bx + nx * d, bz + nz * d];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ux = dx / L * .3, uz = dz / L * .3;
    const a = [ax + ux, az + uz], c = [bx - ux, bz - uz], A2 = [A[0] + ux, A[1] + uz], C2 = [C[0] - ux, C[1] - uz];
    const push = (pts, nn, cc = col) => {for (const v of pts) {b.pos.push(...v); b.nrm.push(...nn); b.uv.push(0, 0); b.col.push(...cc);}};
    const yo = y - sl;
    push([[a[0], y + t, a[1]], [C2[0], yo + t, C2[1]], [A2[0], yo + t, A2[1]], [a[0], y + t, a[1]], [c[0], y + t, c[1]], [C2[0], yo + t, C2[1]]], sl ? [nx * .45, .89, nz * .45] : [0, 1, 0]);
    push([[a[0], y, a[1]], [A2[0], yo, A2[1]], [C2[0], yo, C2[1]], [a[0], y, a[1]], [C2[0], yo, C2[1]], [c[0], y, c[1]]], [0, -1, 0], [col[0] * .6, col[1] * .6, col[2] * .6]);
    push([[A2[0], yo - fl, A2[1]], [C2[0], yo + t, C2[1]], [C2[0], yo - fl, C2[1]], [A2[0], yo - fl, A2[1]], [A2[0], yo + t, A2[1]], [C2[0], yo + t, C2[1]]], [nx, 0, nz], [col[0] * .9, col[1] * .9, col[2] * .9]);
  }
  function parapet(b, p, top, hh, wc = [.86, .84, .8]) {
    const n = p.length;
    for (let k = 0; k < n; k++) {
      const [ax, az] = p[k], [bx, bz] = p[(k + 1) % n], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
      if (L < .05) continue;
      const nx = dz / L, nz = -dx / L, ix = -nx * .25, iz = -nz * .25;
      // 外面一圈（接着墙往上）、顶面、里面
      const push = (pts, nn, c) => {for (const q of pts) {b.pos.push(...q); b.nrm.push(...nn); b.uv.push(0, 0); b.col.push(...c);}};
      push([[ax, top, az], [bx, top + hh, bz], [bx, top, bz], [ax, top, az], [ax, top + hh, az], [bx, top + hh, bz]], [nx, 0, nz], wc);
      push([[ax + ix, top + hh, az + iz], [bx, top + hh, bz], [ax, top + hh, az], [ax + ix, top + hh, az + iz], [bx + ix, top + hh, bz + iz], [bx, top + hh, bz]], [0, 1, 0], [.8, .79, .76]);
      push([[bx + ix, top, bz + iz], [ax + ix, top + hh, az + iz], [ax + ix, top, az + iz], [bx + ix, top, bz + iz], [bx + ix, top + hh, bz + iz], [ax + ix, top + hh, az + iz]], [-nx, 0, -nz], [.7, .69, .66]);
    }
  }
  // 屋顶杂物：楼梯间、水箱（不锈钢圆罐）、太阳能
  const boxG = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), cylG = new THREE.CylinderGeometry(.5, .5, 1, 12).toNonIndexed();
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
  function addG(b, geo, x, y, z, sx, sy, sz, ry, col) {
    tmpM.compose(new V3(x, y, z), tmpQ.setFromEuler(tmpE.set(0, ry, 0)), new V3(sx, sy, sz));
    const pp = geo.attributes.position, nn = geo.attributes.normal, v = new V3(), w = new V3(), nm = new THREE.Matrix3().getNormalMatrix(tmpM);
    for (let k = 0; k < pp.count; k++) {v.fromBufferAttribute(pp, k).applyMatrix4(tmpM); w.fromBufferAttribute(nn, k).applyMatrix3(nm).normalize(); b.pos.push(v.x, v.y, v.z); b.nrm.push(w.x, w.y, w.z); b.uv.push(0, 0); b.col.push(...col);}
  }
  function pipIn(p, x, z) {let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c;} return c;}
  function clutter(b, bd, top, ki) {
    const p = bd.p;
    let cx = 0, cz = 0; for (const q of p) {cx += q[0]; cz += q[1];} cx /= p.length; cz /= p.length;
    const [ax, az] = p[0], [bx, bz] = p[1], ang = Math.atan2(bx - ax, bz - az);
    let r = 0;
    for (const q of p) r = Math.max(r, Math.hypot(q[0] - cx, q[1] - cz));
    const n = Math.min(5, 1 + Math.floor(r / 9));
    for (let k = 0; k < n; k++) {
      const hk = hsh(ki * 13 + k, k * 7.7);
      const x = cx + (hsh(ki + k, 1.3) - .5) * r * .9, z = cz + (hsh(ki + k, 2.7) - .5) * r * .9;
      if (!pipIn(p, x, z) || !pipIn(p, x + 2, z) || !pipIn(p, x - 2, z) || !pipIn(p, x, z + 2) || !pipIn(p, x, z - 2)) continue;
      if (k === 0 && bd.h > 12) addG(b, boxG, x, top + 1.5, z, 3.2, 3, 4.2, ang, [.86, .84, .79]);           // 楼梯间
      else if (hk < .5) {addG(b, cylG, x, top + .9, z, 1.6, 1.8, 1.6, 0, [.92, .93, .94]); addG(b, boxG, x, top + .2, z, 2, .4, 2, ang, [.5, .5, .5]);}  // 不锈钢水箱
      else if (hk < .75) addG(b, boxG, x, top + .45, z, 1.1, .9, .7, ang, [.9, .9, .88]);                   // 空调外机
      else addG(b, boxG, x, top + .8, z, 3, .08, 1.6, ang, [.25, .3, .38]);                              // 太阳能板
    }
  }
  // 鼓浪屿瓦色：卫星图上是橙红、砖红、褐红深浅不一
  const villaTile = ki => {const k = Math.floor(ki * 4513) % 5, j = .9 + hsh(ki, 6.6) * .14; return [[1, .82, .72], [1, .74, .62], [.92, .7, .6], [1, .86, .76], [.85, .66, .58]][k].map(v => Math.min(1.05, v * j));};
  // 任意轮廓的四坡顶：外圈挑檐、往里收 d 米升高、中间一块平顶
  function insetRoof(b, p, y0, ki) {
    const n = p.length; if (n < 3 || n > 40) return false;
    let A = 0, per = 0; for (let k = 0; k < n; k++) {const [ax, az] = p[k], [bx, bz] = p[(k + 1) % n]; A += ax * bz - bx * az; per += Math.hypot(bx - ax, bz - az);}
    A = Math.abs(A) / 2; if (A < 20) return false;
    const off = d => {   // 每个角点按两条边的内法线斜接偏移 d（d<0 往外）
      const o = [];
      for (let k = 0; k < n; k++) {
        const [px_, pz_] = p[(k + n - 1) % n], [cx_, cz_] = p[k], [qx, qz] = p[(k + 1) % n];
        let l1 = Math.hypot(cx_ - px_, cz_ - pz_) || 1, l2 = Math.hypot(qx - cx_, qz - cz_) || 1;
        const n1 = [-(cz_ - pz_) / l1, (cx_ - px_) / l1], n2 = [-(qz - cz_) / l2, (qx - cx_) / l2];   // 内法线（外法线是 (dz,-dx)）
        const dt = 1 + n1[0] * n2[0] + n1[1] * n2[1]; if (dt < .25) return null;
        o.push([cx_ + (n1[0] + n2[0]) / dt * d, cz_ + (n1[1] + n2[1]) / dt * d]);
      }
      return o;
    };
    const sArea = r => {let s = 0; for (let k = 0; k < r.length; k++) s += r[k][0] * r[(k + 1) % r.length][1] - r[(k + 1) % r.length][0] * r[k][1]; return s / 2;};
    const sA = sArea(p);
    let d = Math.min(3.2, A / per * .85), inn = null;
    for (let t = 0; t < 3 && !inn; t++, d *= .6) {
      const q = off(d); if (!q) return false;
      // 往里收以后面积要同号、不能太小，每条边也不能翻过来（窄的地方收过头）
      let ok = Math.sign(sArea(q)) === Math.sign(sA) && Math.abs(sArea(q)) > A * .12;
      for (let k = 0; ok && k < n; k++) {const ex = p[(k + 1) % n][0] - p[k][0], ez = p[(k + 1) % n][1] - p[k][1], fx = q[(k + 1) % n][0] - q[k][0], fz = q[(k + 1) % n][1] - q[k][1]; if (ex * fx + ez * fz < 0) ok = false;}
      if (ok) inn = q;
    }
    d /= .6;   // 循环出来多乘了一次
    if (!inn || d < .8) return false;
    const out = off(-.5); if (!out) return false;
    const rh = d * .62 + .5 * .62, col = villaTile(ki), yo = y0 - .5 * .62 + .3;
    const rt = (a, c, e) => roofTri(b, a, c, e, col);
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % n, a = [out[k][0], yo, out[k][1]], c = [out[k2][0], yo, out[k2][1]], e = [inn[k2][0], y0 + rh - .5 * .62 + .3, inn[k2][1]], f = [inn[k][0], y0 + rh - .5 * .62 + .3, inn[k][1]];
      rt(a, c, e); rt(a, e, f);
      // 屋檐底面
      for (const q of [a, [p[k2][0], yo, p[k2][1]], c, a, [p[k][0], yo, p[k][1]], [p[k2][0], yo, p[k2][1]]]) {b.pos.push(q[0], q[1] - .02, q[2]); b.nrm.push(0, -1, 0); b.uv.push(0, 0); b.col.push(.5, .4, .35);}
    }
    // 中间平顶
    let tris; try {tris = THREE.ShapeUtils.triangulateShape(inn.map(([x, z]) => new THREE.Vector2(x, z)), []);} catch (e) {tris = [];}
    const yt = y0 + rh - .5 * .62 + .3;
    for (const t of tris) rt(...t.map(k => [inn[k][0], yt, inn[k][1]]));
    return true;
  }
  function roofTri(b, a, c, d, col) {
    const ab = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], ad = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = ab[1] * ad[2] - ab[2] * ad[1], ny = ab[2] * ad[0] - ab[0] * ad[2], nz = ab[0] * ad[1] - ab[1] * ad[0];
    if (ny < 0) {[c, d] = [d, c]; nx = -nx; ny = -ny; nz = -nz;}
    const l = Math.hypot(nx, ny, nz) || 1;
    if (l < 1e-6) return;
    const sx = nx / l, sz = nz / l, sl = Math.hypot(sx, sz), tx = sl > 1e-3 ? -sz / sl : 1, tz = sl > 1e-3 ? sx / sl : 0, gx = sl > 1e-3 ? sx / sl : 0, gz = sl > 1e-3 ? sz / sl : 1;
    for (const q of [a, c, d]) {b.pos.push(...q); b.nrm.push(nx / l, ny / l, nz / l); b.uv.push((q[0] * tx + q[2] * tz) / 2.5, (q[1] * 1.6 - (q[0] * gx + q[2] * gz)) / 2.5); b.col.push(...col);}
  }
  function hipRoof(b, r, y0, st, ki) {
    let [cx, cz, L, Wd, ang] = r;
    const isT = st === 'temple', ov = isT ? 1.0 : .6;
    let ux = Math.cos(ang), uz = Math.sin(ang);
    if (Wd > L) {[L, Wd] = [Wd, L]; [ux, uz] = [-uz, ux];}
    const vx = -uz, vz = ux;
    const hl = L / 2 + ov, hw = Wd / 2 + ov, rh = Math.min(8, Wd * (st === 'temple' ? .45 : .34)), rl = Math.max(0, hl - hw);
    const P = (a, c, y) => [cx + ux * a + vx * c, y, cz + uz * a + vz * c];
    const y00 = y0; if (isT) y0 += 2.2;                 // 寺庙：重檐，上檐抬高 2.2 米，下面一圈下檐 + 一段红墙
    const lift = isT ? .75 : 0;                          // 寺庙屋檐四角起翘
    const e = [P(-hl, -hw, y0 + lift), P(hl, -hw, y0 + lift), P(hl, hw, y0 + lift), P(-hl, hw, y0 + lift)], r0 = P(-rl, 0, y0 + rh), r1 = P(rl, 0, y0 + rh);
    const col = st === 'xmu' ? [.95, .62, .5] : st === 'temple' ? [1.2, 1.7, .7] : villaTile(ki);   // 寺庙：金黄琉璃瓦（瓦贴图偏红，绿通道要拉高）
    const tri = (a, c, d) => {
      const ab = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], ad = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      let nx = ab[1] * ad[2] - ab[2] * ad[1], ny = ab[2] * ad[0] - ab[0] * ad[2], nz = ab[0] * ad[1] - ab[1] * ad[0];
      if (ny < 0) {[c, d] = [d, c]; nx = -nx; ny = -ny; nz = -nz;}
      const l = Math.hypot(nx, ny, nz) || 1;
      // 瓦的方向顺着坡：u 沿屋檐，v 沿坡
      const sx = nx / l, sz = nz / l, sl = Math.hypot(sx, sz) || 1, tx = -sz / sl, tz = sx / sl;
      for (const q of [a, c, d]) {b.pos.push(...q); b.nrm.push(nx / l, ny / l, nz / l); b.uv.push((q[0] * tx + q[2] * tz) / 2.5, (q[1] * 1.6 - (q[0] * sx + q[2] * sz) / sl) / 2.5); b.col.push(...col);}
    };
    if (isT) {                                    // 寺庙：檐口中点不抬、四角起翘，屋面拆成几片显出弧度
      const m01 = P(0, -hw, y0), m23 = P(0, hw, y0), m12 = P(hl, 0, y0), m30 = P(-hl, 0, y0);
      tri(e[0], m01, r0); tri(m01, r1, r0); tri(m01, e[1], r1);
      tri(e[2], m23, r1); tri(m23, r0, r1); tri(m23, e[3], r0);
      tri(e[1], m12, r1); tri(m12, e[2], r1); tri(e[3], m30, r0); tri(m30, e[0], r0);
    } else {
    tri(e[0], e[1], r1); tri(e[0], r1, r0);       // 长边两坡
    tri(e[2], e[3], r0); tri(e[2], r0, r1);
    tri(e[1], e[2], r1); tri(e[3], e[0], r0);     // 两头的三角坡
    }
    // 屋檐底面
    for (const [a, c, d] of [[e[0], e[2], e[1]], [e[0], e[3], e[2]]]) for (const q of [a, c, d]) {b.pos.push(q[0], q[1] - .02, q[2]); b.nrm.push(0, -1, 0); b.uv.push(0, 0); b.col.push(.5, .4, .35);}
    if (isT) {
      const push = (q, n, c) => {b.pos.push(...q); b.nrm.push(...n); b.uv.push((q[0] + q[2]) / 2.5, q[1] / 2.5); b.col.push(...c);};
      const cl = [.95, .62, .3];
      // 下檐：外沿比墙伸出 2.4 米、四角起翘，往里斜上到墙线
      const H0 = L / 2 + 2.4, W0 = Wd / 2 + 2.4, Hi = L / 2 - .2, Wi = Wd / 2 - .2, yl = y00 - .2, yh = y00 + 1.0;
      const o = [P(-H0, -W0, yl + .6), P(H0, -W0, yl + .6), P(H0, W0, yl + .6), P(-H0, W0, yl + .6)], im = [P(-Hi, -Wi, yh), P(Hi, -Wi, yh), P(Hi, Wi, yh), P(-Hi, Wi, yh)];
      for (let q = 0; q < 4; q++) {const a = o[q], c = o[(q + 1) % 4], d = im[(q + 1) % 4], f2 = im[q], mo = [(a[0] + c[0]) / 2, yl, (a[2] + c[2]) / 2], mi = [(d[0] + f2[0]) / 2, yh, (d[2] + f2[2]) / 2]; tri(a, mo, mi); tri(a, mi, f2); tri(mo, c, d); tri(mo, d, mi);}
      // 两层檐之间一圈红墙（法线朝外）
      const wc = [.72, .24, .2];
      for (let q = 0; q < 4; q++) {const a = im[q], c = im[(q + 1) % 4], mx = (a[0] + c[0]) / 2 - cx, mz = (a[2] + c[2]) / 2 - cz, ml = Math.hypot(mx, mz) || 1, n = [mx / ml, 0, mz / ml];
        const A = a, B_ = c, C = [c[0], y0 + .1, c[2]], D = [a[0], y0 + .1, a[2]]; for (const t of [A, B_, C, A, C, D]) push(t, n, wc);}
      // 正脊：一道脊 + 两头燕尾往外往上翘
      const rc = [.95, .78, .35], rb = [ux, uz];
      for (const [p0, sg] of [[r0, -1], [r1, 1]]) {
        const tip = [p0[0] + rb[0] * sg * 2.2, p0[1] + 1.5, p0[2] + rb[1] * sg * 2.2], low = [p0[0] - rb[0] * sg * .8, p0[1] + .15, p0[2] - rb[1] * sg * .8], up = [p0[0], p0[1] + .7, p0[2]];
        for (const n of [[vx, 0, vz], [-vx, 0, -vz]]) for (const t of [low, tip, up]) push(t, n, rc);
      }
      {const a = [r0[0], r0[1] + .05, r0[2]], c = [r1[0], r1[1] + .05, r1[2]], a2 = [r0[0], r0[1] + .6, r0[2]], c2 = [r1[0], r1[1] + .6, r1[2]];
        for (const n of [[vx, 0, vz], [-vx, 0, -vz]]) for (const t of [a, c, c2, a, c2, a2]) push(t, n, rc);}
    }
  }

  // ================= 标线、斑马线 =================
  // 地编 12-03（用户：「斑马线的质感很差，要像现实的一样」）：标线、斑马线用一张路面漆贴图（2×2 米一格、四方连续）——
  //   漆面米白、细颗粒深浅不匀，压着车轮的灰印子，零星黑点是透出来的沥青骨料，再有一些剥落的小坑（贴图透明，alphaTest 镂空，露出底下的路面）；
  //   哑光；不走玩具风统一处理（toyfy 会把贴图模糊掉、提亮成一片白）。黄线照样乘顶点色
  const paintTex = (() => {
    const S = 256, [c, g] = cv(S, S), R = Math.random;
    g.fillStyle = 'rgb(238,237,231)'; g.fillRect(0, 0, S, S);
    const wrap = (f) => {for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy);};
    for (let i = 0; i < 46; i++) {const x = R() * S, y = R() * S, rx = 8 + R() * 30, ry = 4 + R() * 14, a = R() * 3.14, al = .04 + R() * .08;   // 车轮压出来的灰印子
      wrap((ox, oy) => {g.fillStyle = `rgba(120,118,110,${al})`; g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, a, 0, 7); g.fill();});}
    for (let i = 0; i < 1800; i++) {const x = R() * S, y = R() * S, r = .5 + R() * 1.1, al = .25 + R() * .5;                          // 透出来的骨料黑点
      g.fillStyle = `rgba(60,60,58,${al})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();}
    const id = g.getImageData(0, 0, S, S), D = id.data;                                                                       // 漆面细颗粒
    for (let i = 0; i < D.length; i += 4) {const n = (R() - .5) * 18; D[i] += n; D[i + 1] += n; D[i + 2] += n;}
    g.putImageData(id, 0, 0);
    g.globalCompositeOperation = 'destination-out';                                                                         // 剥落的小坑：镂空
    for (let i = 0; i < 70; i++) {const x = R() * S, y = R() * S, n = 2 + Math.floor(R() * 4);
      for (let k = 0; k < n; k++) {const bx = x + (R() - .5) * 7, by = y + (R() - .5) * 7, r = .8 + R() * 2.4; wrap((ox, oy) => {g.beginPath(); g.arc(bx + ox, by + oy, r, 0, 7); g.fill();});}}
    g.globalCompositeOperation = 'source-over';
    const t = ctex(c); t.anisotropy = MAXANI; return t;
  })();
  const lineMat = new THREE.MeshStandardMaterial({color: '#ffffff', map: paintTex, alphaTest: .5, roughness: .86, metalness: 0, vertexColors: true});
  lineMat.userData.noToy = true;
  // 反光标线在暗处仍有细微的暖白回光，保留白漆本身的磨损和黄线颜色。
  if (refinedStreet) {
    lineMat.onBeforeCompile = sh => {
      sh.uniforms.uNight = U.uNight;
      if (ctx.refine) return ctx.refine.paint(sh, U);   // 精修段灯下的白线跟着亮
      sh.fragmentShader = 'uniform float uNight;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uNight*vec3(.086,.081,.071);');
    };
    lineMat.customProgramCacheKey=()=>'roadPaintNight';
  }
  function buildMarks(d, key) {
    const pos = [], col = [], uv = [];
    const strip = (pts, w, dash, c) => {
      // 每 3 米取一个点，贴着地形
      const P = [];
      for (let k = 0; k < pts.length - 1; k++) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 3));
        for (let s = 0; s < n; s++) P.push([ax + (bx - ax) * s / n, az + (bz - az) * s / n]);
      }
      P.push(pts[pts.length - 1]);
      // 地编 2026-12-10 路面返修：虚线节奏在地块边界接上（原来每段从 0 起算：一条线被地块边界切成几段，每段重新起头，块边上虚线错开、冒出半截）
      //   切点落在地块边界上的，相位 = 切点坐标 (x + z) 模 9：边界两边的两段在同一点取同一个相位，一定接得上；两头都在边界上（穿过整块）的，
      //   虚线周期微调（sc，30 米以上的段最多差几个百分点）让两头都对上；都不在边界上的，按起点在第一段方向上的投影起算
      let acc = 0, ph0 = 0, sc = 1;
      if (dash) {
        const onB = q => Math.abs(q[0] - Math.round(q[0] / CH) * CH) < .03 || Math.abs(q[1] - Math.round(q[1] / CH) * CH) < .03, fB = q => ((q[0] + q[1]) % 9 + 9) % 9;
        let L = 0; for (let k = 0; k + 1 < pts.length; k++) L += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
        const s = pts[0], e = pts[pts.length - 1], bs = onB(s), be = onB(e);
        if (bs && be && L > 30) {const d = ((fB(e) - fB(s)) % 9 + 9) % 9, N = Math.max(1, Math.round((L - d) / 9)); ph0 = fB(s); sc = (d + 9 * N) / L;}
        else if (bs) ph0 = fB(s);
        else if (be) ph0 = ((fB(e) - L) % 9 + 9) % 9;
        else {let k = 0; while (k < pts.length - 2 && Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]) < .5) k++; const dx = pts[k + 1][0] - pts[k][0], dz = pts[k + 1][1] - pts[k][1], l = Math.hypot(dx, dz) || 1; ph0 = (((s[0] * dx + s[1] * dz) / l) % 9 + 9) % 9;}
      }
      const vo = (Math.abs(pts[0][0] * 12.9898 + pts[0][1] * 78.233) % 1);   // 每条线贴图错开一点，不至于条条一样
      for (let k = 0; k < P.length - 1; k++) {
        const [ax, az] = P[k], [bx, bz] = P[k + 1], L = Math.hypot(bx - ax, bz - az);
        if (L < .01) continue;
        const nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2;
        let s0 = 0;
        while (s0 < L) {
          let s1 = L;
          if (dash) {const ph = (ph0 + (acc + s0) * sc) % 9; if (ph >= 3) {s0 += (9 - ph) / sc; continue;} s1 = Math.min(L, s0 + (3 - ph) / sc);}
          const x0 = ax + (bx - ax) * s0 / L, z0 = az + (bz - az) * s0 / L, x1 = ax + (bx - ax) * s1 / L, z1 = az + (bz - az) * s1 / L;
          const y0 = ground(x0, z0) + .05, y1 = ground(x1, z1) + .05;
          pos.push(x0 - nx, y0, z0 - nz, x1 + nx, y1, z1 + nz, x1 - nx, y1, z1 - nz, x0 - nx, y0, z0 - nz, x0 + nx, y0, z0 + nz, x1 + nx, y1, z1 + nz);
          for (let q = 0; q < 6; q++) col.push(...c);
          {const u0 = (acc + s0) / 2, u1 = (acc + s1) / 2, v1 = w / 2 + vo; uv.push(u0, vo, u1, v1, u1, vo, u0, vo, u0, v1, u1, v1);}   // 贴图 2 米一格
          s0 = s1 + .001;
        }
        acc += L;
      }
    };
    const WH = [.95, .95, .92];   // 漆白：略带暖灰，不是纯白
    const fix = /oldpaint/.test(location.search) ? null : roadPaint[key];
    for (const type of ['y','d','e']) {
      const lines=d.mk[type]||[], color=type==='y'?[.95,.74,.22]:WH;
      for (let i=0;i<lines.length;i++) {
        const l=lines[i], r=fix?.[type]?.[i];
        const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
        if (r&&eq(l[0],r[0])&&eq(l.at(-1),r[1])) {
          for(const p of r[2])strip(p,.15,type==='d',color);
        } else strip(l,.15,type==='d',color);
      }
    }
    for (const l of d.mk.s || []) strip(l, .4, false, WH);   // 地编 12-03：停止线（0.4 米白实线，只画进口那半幅）
    // 斑马线：横穿马路一道道白条。地编 12-03 地面道路标准化：条宽 0.45 米、缝 0.6 米，条长 = 斑马线长（d.z 第 5 项，主干道 5 米、次干道 4 米、小路 3 米），
    //   整组在车行道宽度里居中；四个角各自贴地（原来只按条中心取一个高度，路面有横坡时半截沉到路面下，看着发灰）
    for (const zz of d.z || []) {
      const [x, z, a, w] = zz, hl = (zz[4] || 4) / 2, ux = Math.sin(a), uz = Math.cos(a), vx = uz, vz = -ux;
      const n = Math.max(1, Math.floor((w - .6 + .6) / 1.05)), s0 = -(n * 1.05 - .6) / 2;
      for (let k = 0; k < n; k++) {
        const s = s0 + k * 1.05 + .225;
        const q = (a_, b_) => {const px = x + ux * a_ + vx * (s + b_), pz = z + uz * a_ + vz * (s + b_); return [px, ground(px, pz) + .055, pz];};
        const A = q(-hl, -.225), B = q(hl, -.225), C = q(hl, .225), D = q(-hl, .225);
        pos.push(...A, ...C, ...B, ...A, ...D, ...C);
        for (let k2 = 0; k2 < 6; k2++) col.push(...WH);
        const uo = (x * .37 + k * .731) % 1, vo2 = (z * .53 + k * .419) % 1, ua = (-hl) / 2 + uo, ub = hl / 2 + uo, va = vo2, vb = vo2 + .225;   // 条纹顺着长度方向走贴图，每条错开
        uv.push(ua, va, ub, vb, ub, va, ua, va, ua, vb, ub, vb);
      }
    }
    // 导向箭头（地编 12-03）：停止线外 6 米、每条进口车道一个。[x, z, 车头朝向, 种类 0 直行 / 1 左转 / 2 直右 / 3 直左]；箭头长 6 米
    for (const [x, z, a, t] of d.ar || []) {
      const fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx;   // 前、右（世界坐标 z 朝南）
      const tri = (P) => {for (const [f, r] of P) {const px = x + fx * f + rx * r, pz = z + fz * f + rz * r; pos.push(px, ground(px, pz) + .055, pz); col.push(...WH); uv.push(px / 2, pz / 2);}};
      const rect = (f0, f1, r0, r1) => tri([[f0, r0], [f1, r1], [f1, r0], [f0, r0], [f0, r1], [f1, r1]]);
      const head = (f, r, dx, dr) => tri([[f + dx * 1.6, r + dr * 1.6], [f - dr * .6, r + dx * .6], [f + dr * .6, r - dx * .6]]);   // 朝 (dx, dr) 的三角箭头
      if (t !== 1) {rect(-3, 1.4, -.1, .1); head(1.4, 0, 1, 0);}
      if (t === 1) {rect(-3, 0, -.1, .1); rect(-.2, 0, -.1, -1.3); head(-.1, -1.3, 0, -1);}
      if (t === 3) {rect(-1.2, -1, -.1, -1.1); head(-1.1, -1.1, 0, -1);}
      if (t === 2) {rect(-1.2, -1, .1, 1.1); head(-1.1, 1.1, 0, 1);}
    }
    if (!pos.length) return null;
    // 顶点顺序不保证都朝上：法线直接给向上，双面画
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const nn = new Float32Array(pos.length); for (let k = 1; k < nn.length; k += 3) nn[k] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    const m = new THREE.Mesh(g, lineMat);
    m.receiveShadow = true;
    return m;
  }
  lineMat.side = THREE.DoubleSide;
  ctx.roadLineMaterial = lineMat;

  // ================= 树、路灯 =================
  // 玩具风树（宣传图）：圆滚滚的树冠球 + 短粗树干。三种：大圆球、三球一簇、高椭圆
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => {const g = new THREE.IcosahedronGeometry(r, refinedStreet ? 1 : 2); g.scale(sx, sy, sz); g.translate(x, y, z); g.deleteAttribute('uv'); return g;};
  const trunk = (h, r0, r1) => {const t = new THREE.CylinderGeometry(r1, r0, h, 9); t.translate(0, h / 2, 0); t.deleteAttribute('uv'); return t;};
  const TREEV = [
    {leaf: mergeGeometries([ball(2.5, 0, 5.4, 0, 1, .92, 1), ball(1.4, 1.6, 4.4, .6), ball(1.3, -1.4, 4.6, -.8)]), bark: trunk(4.2, .34, .24)},
    {leaf: mergeGeometries([ball(1.9, 0, 6.2, 0), ball(1.7, 1.5, 4.9, .3), ball(1.7, -1.3, 5.0, .9), ball(1.6, .2, 4.8, -1.5)]), bark: trunk(4.6, .3, .2)},
    {leaf: mergeGeometries([ball(1.9, 0, 6.0, 0, 1, 1.55, 1), ball(1.2, 0, 3.9, 0)]), bark: trunk(3.6, .28, .2)},
  ];
  if(refinedStreet){
    // 用四枚低模小冠分散球形边沿，等量替换一个大冠，仍共用原来的街树材质。
    const tree=TREEV[1];tree.bark.dispose();tree.leaf.dispose();
    const cluster=(r,x,y,z)=>{const g=new THREE.IcosahedronGeometry(r,0);g.scale(1,.79,1);g.translate(x,y,z);g.deleteAttribute('uv');return g;};
    tree.bark=crownForks(THREE,mergeGeometries);
    tree.leaf=mergeGeometries([ball(2.03,.15,6.13,-.19,1.03,.87),ball(1.66,1.47,4.99,.31,1,.81),
      ball(1.74,-1.31,5.07,.94,1,.85),cluster(1.69,.041,4.87,-1.61),
      cluster(1.12,-1.77,5.61,-.46),cluster(1.07,.48,4.79,1.61),cluster(.987,1.87,5.76,-.91)]);
  }
  if(refinedStreet)for(const v of TREEV)leafShade(THREE,v.leaf,3,5.1,.107);
  if(refinedStreet&&!/[?&]oldcanopy\b/.test(location.search))islandCanopy(THREE,mergeGeometries,TREEV);
  const leafMat = new THREE.MeshStandardMaterial({roughness: refinedStreet ? .8 : .72,vertexColors:refinedStreet,color:refinedStreet?'#588349':'#3a962a'});   // 玩具风：哑光亮绿，没有树叶贴图
  const barkMat = new THREE.MeshStandardMaterial({color: '#6a5442', roughness: .85});
  // 椰子树（鹭江道、演武路）
  function frond(k,far){
    const l=new THREE.PlaneGeometry(far?1.85:1.74,5,far?1:2,far?2:4);
    l.translate(0,2.5,0);
    archFrond(l,k,far);
    l.rotateY(k*Math.PI*2/(far?6:9)+(far?0:rr(-.2,.2)));l.translate(1.2,9,0);
    return l;
  }
  function palmGeo() {
    const t = new THREE.CylinderGeometry(.18, .32, 9, 6, 6); t.translate(0, 4.5, 0);
    const p = t.attributes.position; for (let i = 0; i < p.count; i++) {const y = p.getY(i); p.setX(i, p.getX(i) + .015 * y * y);} t.computeVertexNormals();
    const ls = []; for (let k = 0; k < 9; k++) {if(refinedStreet){ls.push(frond(k,false));continue;}const l = new THREE.PlaneGeometry(1.7, 5, 2, 5); l.translate(0, 2.5, 0); l.rotateX(Math.PI / 2 - .35); const q = l.attributes.position; for (let i = 0; i < q.count; i++) {const z = q.getZ(i); q.setY(i, q.getY(i) - .09 * z * z);} l.rotateY(k * Math.PI * 2 / 9 + rr(-.2, .2)); l.translate(1.2, 9, 0); ls.push(l);}
    const f = mergeGeometries(ls); f.computeVertexNormals(); return {bark: t, leaf: f};
  }
  TREEV.push(palmGeo());
  const palmLeaf = new THREE.MeshStandardMaterial({color: '#4fae32', side: THREE.DoubleSide, roughness: .7});
  const nearPalm=refinedStreet?new THREE.MeshStandardMaterial({map:palmTexture(cv,ctex),alphaTest:.34,side:THREE.DoubleSide,roughness:.8}):palmLeaf;
  if(refinedStreet){palmLeaf.color.set('#567948');barkMat.color.set('#695442');barkMat.userData.noToy=nearPalm.userData.noToy=true;}
  // 远处的树：一个低面数的树冠球 + 树干
  const farTree = (() => {const c = new THREE.IcosahedronGeometry(2.6, refinedStreet?0:1); c.scale(1, .92, 1); c.translate(0, 5.4, 0); const t = new THREE.CylinderGeometry(.22, .3, 4, 5); t.translate(0, 2, 0); return {leaf: c, bark: t};})();
  if(refinedStreet)leafShade(THREE,farTree.leaf,3,5,.04);
  const farLeafMat = new THREE.MeshStandardMaterial({vertexColors:refinedStreet,color:refinedStreet?'#587f48':'#3a962a',roughness:.8});
  if(refinedStreet){
    sandify(nearPalm,'.25,.48,.18',.5);
    for(const m of [leafMat,farLeafMat,palmLeaf,nearPalm]){
      m.userData.liveLeaf=true;
      const before=m.onBeforeCompile;
      m.onBeforeCompile=(sh,r)=>{before.call(m,sh,r);sh.uniforms.uCanopyNight=U.uNight;
        sh.fragmentShader='uniform float uCanopyNight;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uCanopyNight*vec3(.055,.081,.098);');};
    }
  }
  paintSurface(ctx, roofFlat, 'terrace');
  for (const m of [roofTile, clutterMat]) paintSurface(ctx, m, 'roof');
  for (const m of [leafMat, farLeafMat, palmLeaf, nearPalm]) paintSurface(ctx, m, 'canopy');
  // 地编 降绘制：远处（200~1000 米）的椰子树用低面数版（原来远处也用近处那棵，约 1000 面一棵、四五千棵 → 一百多万面）：5 棱弯树干 + 6 片两段的叶子，约 50 面
  const farPalm = (() => {const t = new THREE.CylinderGeometry(.18, .32, 9, 5, 3); t.translate(0, 4.5, 0); const p = t.attributes.position; for (let i = 0; i < p.count; i++) {const y = p.getY(i); p.setX(i, p.getX(i) + .015 * y * y);} t.computeVertexNormals();
    const ls = []; for (let k = 0; k < 6; k++) {if(refinedStreet){ls.push(frond(k,true));continue;}const l = new THREE.PlaneGeometry(1.9, 5, 1, 2); l.translate(0, 2.5, 0); l.rotateX(Math.PI / 2 - .35); const q = l.attributes.position; for (let i = 0; i < q.count; i++) {const z = q.getZ(i); q.setY(i, q.getY(i) - .09 * z * z);} l.rotateY(k / 6 * Math.PI * 2); l.translate(1.2, 9, 0); ls.push(l);}
    const f = mergeGeometries(ls); f.computeVertexNormals(); return {bark: t, leaf: f};})();
  sandify(leafMat, '.22,.44,.15', .6); sandify(farLeafMat, '.22,.44,.15', .6); sandify(palmLeaf, '.25,.48,.18', .5);   // 沙盘里的树：清新的中绿
  if (refinedStreet) {
    for (const v of TREEV.slice(0,3)) v.combined = treeBatch(THREE, mergeGeometries, v, barkMat.color, leafMat.color);
    farTree.combined = treeBatch(THREE, mergeGeometries, farTree, barkMat.color, farLeafMat.color);
  }
  // 路灯：灰色灯杆 + 弯臂 + 灯头（夜里亮）
  // 玩具风路灯（宣传图）：圆润的白灯杆、底下一个圆座、顶上弯出去一个圆灯罩
  const lampGeo = (() => {
    const pole = new THREE.CylinderGeometry(.11, .15, 8.6, refinedStreet ? 8 : 14); pole.translate(0, 4.3, 0);
    const base = new THREE.CylinderGeometry(.3, .36, .5, refinedStreet ? 10 : 16); base.translate(0, .25, 0);
    const knob = new THREE.SphereGeometry(.17, refinedStreet ? 8 : 14, refinedStreet ? 5 : 10); knob.translate(0, 8.65, 0);
    const arm = new THREE.CylinderGeometry(.07, .07, 1.9, refinedStreet ? 6 : 10); arm.rotateZ(Math.PI / 2); arm.translate(.95, 8.7, 0);
    const cap = new THREE.SphereGeometry(.42, refinedStreet ? 12 : 18, refinedStreet ? 6 : 10, 0, Math.PI * 2, 0, Math.PI / 2); cap.translate(1.95, 8.62, 0);
    return mergeGeometries([pole, base, knob, arm, cap].map(g => {g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g;}));
  })();
  const headGeo = new THREE.SphereGeometry(.34, refinedStreet ? 12 : 16, refinedStreet ? 5 : 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); headGeo.translate(1.95, 8.64, 0);   // 灯罩底下发光的半球
  // 地编 降绘制：远处（200~1000 米）的路灯低面数版——原来远处也用近处那盏（灯杆 + 灯头约 1000 面、一千多盏 → 一百多万面）：5 棱灯杆 + 方臂 + 小灯罩，约 50 面
  const farLampGeo = (() => {const pole = new THREE.CylinderGeometry(.11, .15, 8.6, 5); pole.translate(0, 4.3, 0); const arm = new THREE.BoxGeometry(1.9, .12, .12); arm.translate(.95, 8.7, 0); const cap = new THREE.CylinderGeometry(.2, .42, .22, 6); cap.translate(1.95, 8.73, 0);
    return mergeGeometries([pole, arm, cap].map(g => {g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g;}));})();
  const farHeadGeo = new THREE.CylinderGeometry(.34, .2, .12, 6); farHeadGeo.translate(1.95, 8.56, 0);
  const lampMat = new THREE.MeshStandardMaterial({color: '#f3f1ea', metalness: 0, roughness: .5});
  const headMat = new THREE.MeshStandardMaterial({color: '#fff6dc', emissive: '#ffd9a0', emissiveIntensity: 0, roughness: .3});
  ctx.onTod.push(t => {headMat.emissiveIntensity = t.night * 3;});
  const streetLamp = refinedStreet ? lampMaterial(THREE, U.uNight) : null;
  const lampNear = refinedStreet ? lampBatch(THREE, mergeGeometries, lampGeo, headGeo) : lampGeo;
  const lampFar = refinedStreet ? lampBatch(THREE, mergeGeometries, farLampGeo, farHeadGeo) : farLampGeo;
  const tmpO = new THREE.Object3D();
  const treeKind = t => t[2] === 3 ? 3 : t[2] === 1 ? 1 : t[2] === 2 ? (Math.floor(hsh(t[0], t[1]) * 3)) : (hsh(t[0], t[1]) < .5 ? 0 : 2);
  const blossom=refinedStreet&&!/[?&]oldflowers\b/.test(location.search) ? installFlowerStreets(ctx,[leafMat,farLeafMat]) : null;
  function buildTrees(d, near) {const it = buildTreesGen(d, near); let r; while (!(r = it.next()).done); return r.value;}
  // 地编 12-18：可以分几帧做的版本（远处树合块用），每处理 256 棵树停一下
  function* buildTreesGen(d, near) {
    const batchFar = refinedStreet && !near;
    const out = [];
    const byT = [[], [], [], []];
    let nY = 0;
    for (const t of d.t || []) {
      if ((++nY & 255) === 0) yield;
      if (plazaTree(t[0],t[1]) || (ctx.noTree && ctx.noTree(t[0], t[1], t[3] * (t[2] === 0 ? 1.1 : 1)))) continue;   // 室内（商场里）、桥面投影外扩 3 米 + 树冠半径内不长树（第三个参数：树的缩放）
      // 类型：0 林地，1 行道树，2 公园，3 椰子
      const ty = treeKind(t);
      // 远景三类阔叶树共用同一套几何和材质，合批后仍按原种类缩放。
      byT[batchFar && ty !== 3 ? 0 : ty].push(t);
    }
    for (let ty = 0; ty < 4; ty++) {const arr = byT[ty];
      if (!arr.length) continue;
      const V = near ? TREEV[ty] : (ty === 3 ? farPalm : farTree);
      const lm = ty === 3 ? (near?nearPalm:palmLeaf) : near ? leafMat : farLeafMat;
      const im1 = V.combined ? null : new THREE.InstancedMesh(V.bark, barkMat, arr.length);
      const im2 = new THREE.InstancedMesh(V.combined || V.leaf, lm, arr.length);
      if(near){
        const crowns=ctx.treeCrowns??=new Set();crowns.add(im2);
        im2.addEventListener('removed',()=>crowns.delete(im2));
      }
      for (let k = 0; k < arr.length; k++) {const t = arr[k];
        if ((++nY & 255) === 0) yield;
        tmpO.position.set(t[0], ground(t[0], t[1]) - .1, t[1]); tmpO.rotation.set(0, hsh(t[1], t[0]) * 6.28, 0); const s = t[3] * ((batchFar ? treeKind(t) : ty) === 0 ? 1.1 : 1); tmpO.scale.set(s, s, s); tmpO.updateMatrix();
        im1?.setMatrixAt(k, tmpO.matrix); im2.setMatrixAt(k, tmpO.matrix);
        const c = new THREE.Color().setHSL(.25 + hsh(t[0], 5) * .07, .35 + hsh(t[1], 3) * .2, .75 + hsh(t[0], t[1]) * .25);
        if(blossom&&ty!==3)c.b+=2*blossom(t,hsh(t[1]+43,t[0]));
        im2.setColorAt(k, c);
      }
      if (im1) {im1.castShadow = im1.userData.tree = true; out.push(im1);}
      im2.castShadow = im2.receiveShadow = im2.userData.tree = true;
      out.push(im2);
    }
    yield;
    const LL = (d.l || []).filter(([x, z]) => !(ctx.deckOver && ctx.deckOver(x, z, 10)) && !(ctx.noProp && ctx.noProp(x, z)));   // noProp：大楼占地里（SM 等）不立路灯（生图建模 12-10）   // 头顶上的桥面离地不到 10 米：路灯（9.5 米高）会从桥面里穿出来，不画
    if (LL.length) {
      const a = new THREE.InstancedMesh(near ? lampNear : lampFar, streetLamp || lampMat, LL.length);
      const b = refinedStreet ? null : new THREE.InstancedMesh(near ? headGeo : farHeadGeo, headMat, LL.length);
      LL.forEach(([x, z, r], k) => {tmpO.position.set(x, ground(x, z), z); tmpO.rotation.set(0, r - Math.PI / 2, 0); tmpO.scale.set(1, 1, 1); tmpO.updateMatrix(); a.setMatrixAt(k, tmpO.matrix); b?.setMatrixAt(k, tmpO.matrix);});
      a.castShadow = a.userData.lamp = true; out.push(a);
      if (b) {b.userData.lamp = true; out.push(b);}
    }
    return out;
  }

  // ================= 水面（湖、池塘） =================
  // 湖：比海暗一点、偏绿，浪小，岸边按水深变浅
  const lakeMat = ctx.waterMat ? ctx.waterMat({lake: true, deep: [.02, .075, .085], shallow: [.07, .16, .13], amp: .12, foam: 0, graze: .5})   /* 生图建模 风景第 3 步：湖水从发暗的灰绿调成亮一些的蓝绿，平视倒影 0.28 → 0.5 */ : new THREE.MeshStandardMaterial({color: '#2c4f52', roughness: .05});
  // 同步海堤与桥口的裁切线，等三条栈桥定位后再铺压顶。
  ctx.finishLakeEdge=()=>import('./lake_edge.js?v=1012').then(m => m.makeLakeEdge(ctx, lakeMat)).catch(e => console.error('湖岸', e));   // 地编 12-13：湖岸石砌护岸、压顶、步道、栏杆、贴岸水线（?oldlake 关）
  function buildWater(d) {
    const geos = [];
    for (const [lvl, r] of d.water || []) {
      const [outer, ...holes] = r;
      const y = lvl < 3 ? Math.min(lvl, 1.4) : lvl;   // 整片湖统一的水位；城区湖（原水位 < 3 米）统一 1.4 米，比 2 米的岸低 0.6 米（地编 水边返修：main.js 的 ground() 按 data/shore.json 把湖外的岸抬到 2 米、湖底压到水位下）
      const sh = new THREE.Shape(outer.map(([x, z]) => new THREE.Vector2(x, -z)));
      sh.holes = holes.map(h => new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
      const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); geos.push(g);
    }
    if (!geos.length) return null;
    const m = new THREE.Mesh(mergeGeometries(geos), lakeMat); m.receiveShadow = true; return m;
  }

  // ================= 分块管理：按距离流式读数据，近处细楼、远处简模，太远就卸掉 =================
  const chunks = W.chunks.map(([i, j, n]) => ({i, j, n, d: null, cx: i * CH + CH / 2, cz: j * CH + CH / 2, lod: -1, bldLod: 0, terrain: null, near: null, trees: null, treeMode: 0, loading: false}));
  const CK = new Map(chunks.map(c => [c.i + ',' + c.j, c]));
  const QS = new URLSearchParams(location.search), LOADR = 5200, NEARB = +QS.get('nearb') || 800, UNLOADR = 6500, MDLR = 520, XMAX = +QS.get('xmax') || 200, OLDLOAD = QS.has('oldload');   // XMAX：高空远圈里最多加载几块（地编 12-11，每块远景约 0.6～0.8 MB 几何体）   // MDLR：这个圈里的块套居民楼模型（resbld.js）
  // 地编 12-18（总策划：避风坞水里种了 93 棵行道树）：树根落在水里的不种。水 = 根低于海面（海面 y=0，避风坞、海边），
  // 或者落在这个分块自己画的湖面多边形里（buildWater 同一份 d.water，岸边铺装另算）且根低于湖面。行道树、公园树、空地补的树、远处合块的树都从 d.t 来，一起管。
  // ctx.wetTree = {n, list:[[i,j,个数]], at(x,z,d)}；tools/v2/qa_wettree.js 全图扫。?oldwettree 退回
  const WETTREE_OFF = /[?&]oldwettree\b/.test(location.search), WETT = ctx.wetTree = {n: 0, list: [], at: null};
  const inRings = (rings, x, z) => {let ins = false; for (const r of rings) for (let k = 0, m = r.length - 1; k < r.length; m = k++) {const [xi, zi] = r[k], [xj, zj] = r[m]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;} return ins;};
  function wetAt(x, z, d) {
    const g = ground(x, z); if (g < -.05) return 1;
    for (const [lvl, r] of (d && d.water) || []) {const y = lvl < 3 ? Math.min(lvl, 1.4) : lvl; if (g < y - .2 && inRings(r, x, z)) return 2;}
    return 0;
  }
  WETT.at = wetAt;
  // 地编 12-18 新路铺全城：压着盲道的旧树、旧杂物挪到设施带（tools/v2/qa_tactile.mjs --fix 算的，v2/data/refine/moves.json 按地块分）；?oldpath 不挪
  // 同一组平行楼共享外立面，保留真实轮廓、每栋灯光和地图原有的门面。
  const groups=fetch('data/frontage.json?v=1012').then(r=>r.json()).catch(()=>({}));
  const MOVES = /[?&]oldpath\b/.test(location.search) ? Promise.resolve(null) : fetch('data/refine/moves.json?v=1012').then(r => r.ok ? r.json() : null).catch(() => null);
  const moveIn = (arr, l) => {if (!arr || !l) return 0; let n = 0; for (const [x0, z0, x1, z1] of l) for (const t of arr) if (Math.abs(t[0] - x0) < .06 && Math.abs(t[1] - z0) < .06) {t[0] = x1; t[1] = z1; n++; break;} return n;};
  let inflight = 0;
  async function fetchChunk(c) {
    if (c.d) return c.d;
    if (c.loading) return c.loading;
    inflight++;
    c.loading = (async () => {
      const d = await (await fetch(`data/c/${c.i}_${c.j}.json`, {cache: "no-cache"})).json();
      await RB.classify(c, d);
      const street=(await groups)[c.i+'_'+c.j];
      if(street)for(const b of d.b){
        const pair=street[b.p[0].join(',')];
        if(!pair||b.n)continue;
        if(pair[0]>=0&&!b.f?.length&&pair[0]<b.p.length)b.__front=pair[0];
        if(pair[1]!=null)b.__row=pair[1];
      }
      {const q = ctx.gnd && await ctx.gnd.load(c.i, c.j); if (q) {d.lawn = q.g; d.t = (d.t || []).concat(q.t); ctx.gnd.plant(c.i, c.j, d);}}   // 空地里该铺草的（ground_fill.js）
      ctx.alignRidge?.(d,c.i,c.j);
      if (!WETTREE_OFF && d.t && d.t.length) {const n0 = d.t.length; d.t = d.t.filter(t => !wetAt(t[0], t[1], d)); const k = n0 - d.t.length; if (k) {WETT.n += k; WETT.list.push([c.i, c.j, k]);}}   // 地编 12-18：根落在水里的树不种
      {const mv = (await MOVES)?.[c.i + '_' + c.j]; if (mv) {moveIn(d.t, mv.t); moveIn(d.fu, mv.fu);}}
      keepRoadClear(d);
      // 从街区源数据中移除压上看台、东西两片场地的树，同时取消树干碰撞。
      if((c.i===0||c.i===1)&&(c.j===2||c.j===3)&&!/[?&]oldxc\b/.test(location.search))d.t=d.t.filter(([x,z])=>!(x>162&&x<429&&z>708&&z<803));
      c.d = d;
      d.b.forEach((b, k) => fixBld(b, c.i + '_' + c.j, k));   // 地编 12-11：楼高纠正（city_hfix.js），要在碰撞、体块之前
      if (d.b.some(b => b._del)) d.b = d.b.filter(b => !b._del);
      ctx.hospital?.clearTile(d,c.i,c.j);
      clearPearl(d,c.i,c.j);
      clearXidi(d,c.i,c.j);
      if(W.lmk?.shuzhuang)clearShuzhuang(d,c.i,c.j);
      // 会展北、南馆用原红线的展厅外壳与入口碰撞代替两栋带商铺的住宅。
      if(W.lmk?.huizhan&&((c.i===33&&c.j===-12)||(c.i===34&&c.j===-13))&&!/oldexpo/.test(location.search)){
        d.b=d.b.filter(b=>b.n||!['8593.8,-2824.4','8776.7,-3262.7'].includes(b.p[0].join(',')));
      }
      northClear(d,c.i,c.j,ground);
      zhongClear(d,c.i,c.j);
      // 开元路口一栋无名楼原址重建，另存原占地，八市排摊和存档编号仍按原红线。
      if(c.i===-8&&c.j===-8)d.b=d.b.filter(b=>{
        if(b.n||b.p[0].join(',')!=='-1977.2,-1846.2')return true;
        d.marketFront=b.p;return false;
      });
      // 八卦楼南院的无名楼块换为原轮廓上的红瓦附楼，由 bagua_court 处理巷口碰撞。
      if(c.i===-11&&c.j===-4&&W.lmk?.bagua)d.b=d.b.filter(b=>b.n||b.p[0].join(',')!=='-2695,-821');
      // 植物园的无名园舍曾误套高层住宅。保留轮廓，按两至三层处理，碰撞同步。
      if((c.j===-4||c.j===-5)&&(c.i===1||c.i===2)){
        for(const b of d.b){
          if(b.n||b.h<35)continue;
          const base=b.p[0].join(',');
          if(base==='506.9,-1016.7'||base==='567.8,-1039.8'||base==='563.3,-1071.1'){
            b.s=0;b.h=base==='563.3,-1071.1'?9.74:6.64;
          }
        }
      }
      // 原始序号用于修正楼高，替换外景须在 fixBld 之后、生成碰撞之前。
      if(c.j===0&&(c.i===-4||c.i===-3)&&W.lmk?.shapowei)d.b=d.b.filter(b=>!legacyQuay(b));
      // 原冷库、厂库两处无名底图楼由 port_works 原地复建，保留民宿及住宅。
      if(c.i===-3&&(c.j===0||c.j===1))d.b=d.b.filter(b=>b.n||!['-757.4,234.1','-756.8,263.6'].includes(b.p[0].join(',')));
      // 钟鼓山南洞口：三栋自动楼块的地基穿入浅埋段。北口仅移开遮住方向标志的行道树。
      if(c.i===0&&c.j===-1)d.b=d.b.filter(b=>b.n||!['6,-122.3','28.8,-136.6','29.2,-184.6'].includes(b.p[0].join(',')));
      if(c.i===-1&&c.j===-6)d.t=d.t.filter(([x,z])=>!(x> -74&&x< -70&&z> -1300&&z< -1280));
      linkChunk(d,c.i,c.j);
      // 兴隆路 23 号院落。只替换落在场地内的五块无名建筑。
      if(c.j===-30&&(c.i===0||c.i===1))d.b=d.b.filter(b=>b.n||!['229.4,-7594.1','208.6,-7596','226.4,-7613.5','268,-7575.9','273.9,-7596.7'].includes(b.p[0].join(',')));
      {const ex = extraBld(c.i + '_' + c.j); if (ex.length) d.b.push(...ex);}   // 地编 12-11：补数据里缺的楼（建发国际、中航紫金）   // 地编 12-11：乱建清单删掉的假楼（细高柱子、压在水上的）
      // 碰撞
      for (const b of d.b) {
        let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
        for (const [x, z] of b.p) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);}
        const o = {src: b, p: b.p, hl: b.hl, bb: [x0, z0, x1, z1], y0: (b.g ?? 2) - 3, y1: (b.g ?? 2) + (b.h || 30)};   // 楼的碰撞只到楼顶（地编 高架返修）：高架从矮楼顶上跨过时，桥上的车、人不再撞到看不见的楼
        // 地编 2026-12-03：楼的占地被车行高架压着（OSM 的 BRT 车站、山坡上的楼，桥面从楼身穿过）：碰撞只算到桥底（桥面 − 1.6 米），桥上的车不被楼挡。?olddeckbld 看原来的
        if (ctx.deckYOver && !/olddeckbld/.test(location.search)) {let dmin = null; for (const [x, z] of [...b.p, [(x0 + x1) / 2, (z0 + z1) / 2]]) {const y = ctx.deckYOver(x, z); if (y !== null && (dmin === null || y < dmin)) dmin = y;}
          if (dmin !== null && dmin < o.y1) o.y1 = Math.max(o.y0 + .5, dmin - 1.6);}
        if (ctx.addColl) ctx.addColl(o); else ctx.colliders.push(o);
      }
      // 小障碍：树干、路灯杆、街具（车和人都过不去）
      if (ctx.addObs) {
        // 不长树的地方（商场里、高架底下）树干也不登记；头顶上有高架的路灯杆、街具也不登记——小障碍不分高度，不然会挡住桥面上开过去的车（地编）
        // 第 4 个参数：高度（米，玩法设计的「跳过矮障碍」按它判断能不能跳）——按 street.js 里画出来的样子：树干到树冠 6 米 × 缩放、路灯 9.5 米、路牌 3 米；
        // 垃圾桶 1.1、长椅靠背 0.95、路桩 0.95、消防栓 0.8 米（含 0.15 米路缘）
        const FH = {sign: 3.0, bin: 1.1, bench: .95, bollard: .95, hydrant: .8};
        for (const t of d.t || []) if (!plazaTree(t[0],t[1]) && !(ctx.noTree && ctx.noTree(t[0], t[1], t[3] * (t[2] === 0 ? 1.1 : 1)))) ctx.addObs(t[0], t[1], (t[2] === 3 ? .28 : .34) * Math.min(1.6, t[3] || 1), 6 * (t[3] || 1));
        for (const [x, z] of d.l || []) if (!(ctx.deckOver && ctx.deckOver(x, z)) && !(ctx.noProp && ctx.noProp(x, z))) ctx.addObs(x, z, .24, 9.5);
        for (const f of d.fu || []) if (!ctx.nearStopPole?.(f[0],f[1],f[2]) && !ctx.refine?.ours(f[0], f[1]) && !(ctx.deckOver && ctx.deckOver(f[0], f[1])) && !(ctx.noProp && ctx.noProp(f[0], f[1]))) ctx.addObs(f[0], f[1], .45, FH[f[2]] ?? 1.1);
      }
      c.water = buildWater(d); if (c.water) scene.add(c.water);
      inflight--;
      return d;
    })();
    return c.loading;
  }
  // 生图建模 12-03：藏掉被地标模型替换的城市楼块（Tripo 地标原地就是这栋楼的数据块，不藏会叠在一起）。
  //   ctx.cityHide = [{x, z, r}]：楼心落在圆里的楼不拉体块、不套居民楼模型；city.hideAt(x, z, r) 登记后把附近已经建好的地块重建
  const HIDE = ctx.cityHide = ctx.cityHide || [];
  const hiddenB = b => {if (!HIDE.length) return false; if (b.__hdN === HIDE.length) return b.__hd;
    let cx = 0, cz = 0; for (const q of b.p) {cx += q[0]; cz += q[1];} cx /= b.p.length; cz /= b.p.length;
    b.__hdN = HIDE.length; b.__hd = ctx.firstSchool?.overlaps?.(b) || HIDE.some(h => Math.hypot(cx - h.x, cz - h.z) < h.r); if (b.__hd) b.__rb = null; return b.__hd;};
  ctx.cityHidden = hiddenB;   // 生图建模 12-10：被 cityHide 藏掉的楼也不算碰撞（main.js blocked / camBlocked 认 o.src），不然地标门口会被看不见的旧楼块挡住
  function hideAt(x, z, r = 8) {HIDE.push({x, z, r});
    for (const c of chunks) if (c.d && Math.abs(c.cx - x) < W.chunk + r && Math.abs(c.cz - z) < W.chunk + r && c.d.b.some(hiddenB)) {
      if(c.bld){const l = c.bldLod, m = c.mdl; c.bldLod = -1; setBld(c, l, m);}
      // 已合批的楼也会随镜头移动重新进近景，清除受替换地块影响的旧签名。
      const b=blocks.get(Math.floor(c.i/BLK)+','+Math.floor(c.j/BLK));
      if(b&&b.sig){b.sig='';BG++;}
    }}
  function setBld(c, lod, mdl = false) {          // 0 无，1 简模，2 细模；mdl：套居民楼模型的楼不再拉体块（resbld.js 实例化画）
    mdl = !!(mdl && lod === 2 && RB.ready);
    if ((c.bldLod === lod && !!c.mdl === mdl) || !c.d) return;
    if (c.bld) for (const m of c.bld) {scene.remove(m); m.geometry.dispose();}
    const src = HIDE.length ? c.d.b.filter(b => !hiddenB(b)) : c.d.b;
    c.streetFaces=detail && lod===2 ? [] : null;
    c.bld = lod ? buildBuildings(mdl ? src.filter(b => !RB.pick(b)) : src, lod === 1,false,c.streetFaces) : null;
    detail?.changed();
    c.mdl = mdl; if (mdl) RB.add(c); else RB.remove(c);
    c.castS = undefined; if (c.bld && lod === 1) for (const m of c.bld) m.castShadow = false;   // 远处简模不投影
    if (c.bld) for (const m of c.bld) scene.add(m);
    c.bldLod = lod;
  }
  // 起步：先把起点周围读进来再开场
  async function loadAround(x, z, R, onp) {
    const list = chunks.filter(c => Math.hypot(c.cx - x, c.cz - z) < R).sort((a, b) => Math.hypot(a.cx - x, a.cz - z) - Math.hypot(b.cx - x, b.cz - z));
    let done = 0, k = 0;
    await Promise.all(Array.from({length: 6}, async () => {while (k < list.length) {const c = list[k++]; await fetchChunk(c); setBld(c, Math.hypot(c.cx - x, c.cz - z) < NEARB ? 2 : 1); onp?.(++done / list.length, done, list.length);}}));
  }
  // 地形 LOD：近处 512 像素地块贴图 + 细网格，远处 64 像素 + 粗网格
  // ms：这一次最多算几毫秒，没算完返回 false，下次接着算（旧地形一直留着，算完再换）
  function setTerrain(c, lod, ms = Infinity) {
    if (c.lod === lod) {dropGen(c); return true;}
    const res = lod === 2 ? 1024 : lod === 1 ? 256 : 64, n = lod === 2 ? 64 : lod === 1 ? 32 : 16;
    if (c.tgen?.lod !== lod) {dropGen(c); c.tgen = {lod, it: terrainGeoGen(c.i, c.j, n)};}
    const G = c.tgen;
    if (!G.geo) {const t0 = performance.now(); let r; while (!(r = G.it.next()).done) if (performance.now() - t0 > ms) return false; G.geo = r.value;}
    // 地编 12-18 第二批：换高清时两张地面贴图错开两帧传进显卡（这一帧传第一张，下一帧传第二张并换上），旧地形一直留着。缺地形的块照旧当帧换。?oldterrtex 退回
    const stag = ms !== Infinity && !/[?&]oldterrtex\b/.test(location.search) && c.terrain && ctx.renderer;
    if (stag && !G.tex) {G.tex = drawSplat(c, res); ctx.renderer.initTexture(G.tex[0]); return false;}
    if (stag) ctx.renderer.initTexture(G.tex[1]);
    c.tgen = null;
    if (c.terrain) {scene.remove(c.terrain); c.terrain.geometry.dispose(); c.terrain.material.dispose(); c.tex?.forEach(t => t.dispose());}
    c.tex = G.tex || drawSplat(c, res);
    const m = new THREE.Mesh(G.geo, terrainMat(c.tex[0], c.tex[1], c.i, c.j));
    m.receiveShadow = true;
    scene.add(m);
    c.terrain = m; c.lod = lod;
    return true;
  }
  function dropGen(c) {const G = c.tgen; if (!G) return; c.tgen = null; G.tex?.forEach(t => t.dispose()); G.geo?.dispose();}   // 没换上就作废的半成品，贴图和网格要释放
  function setDetail(c, on) {
    if (!!c.near === on) return;
    if (on) {
      c.near = [];
      const mk = buildMarks(c.d, c.i + '_' + c.j); if (mk) c.near.push(mk);
      for (const f of ctx.detailHooks || []) c.near.push(...f(c));
      for (const m of c.near) scene.add(m);
    } else {for (const m of c.near) {scene.remove(m); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose();} c.near = null;}
  }
  // 新路铺全城（path_refine.js 边走边建）：新量好的一段压着已经建好的近景细节，扔掉让它照常排队重建，旧人行道、旧路缘石才会按新路让开
  function redetail(x0, z0, x1, z1) {let n = 0; for (const c of chunks) if (c.near && c.cx + CH / 2 > x0 && c.cx - CH / 2 < x1 && c.cz + CH / 2 > z0 && c.cz - CH / 2 < z1) {n++;
    // 排队重建，新的建好再换下旧的（不先拆，远处不会闪一下空地）
    job('p' + c.i + '_' + c.j, c, 1, () => {if (!c.near || !c.d) return; const old = c.near; c.near = null; setDetail(c, true); for (const m of old) {scene.remove(m); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose();}});}
    return n;}
  function setTrees(c, mode) {   // 0 无，1 远处简模，2 近处细模
    if (c.treeMode === mode) return;
    if (c.trees) for (const m of c.trees) {scene.remove(m); m.dispose();}
    c.trees = mode ? buildTrees(c.d, mode === 2) : null;
    if (c.trees) for (const m of c.trees) scene.add(m);
    c.treeMode = mode;
    // 近景真的建好后再把这一块退出远景合批，帧预算紧时也有树。
    if(mode===2&&c.ftree){c.ftree=false; BG++;}
  }
  let busyT = 0, pendingBlock = false;
  // 以高空相机到地面的高度切换近景树，升降阈值错开，避免高度边界反复重建。
  let airborne=false;
  const byDistance=chunks.map(c=>({c,d:0}));
  // 地编 12-18（总策划：移动时卡，进新地块建块一帧几十毫秒）：建块的活先排队，每帧最多做 4 毫秒（至少做一件），近的、缺地形缺楼的先做；
  //   脚下和镜头前 150 米的块当帧做完（不会走到空地上）；按走的方向提前 2 秒的位置一起算远近，前面的先建。强制刷新（跳点、读档）照旧一次做完。?oldbuild 退回
  const OLDSHADOW = /[?&]oldshadow\b/.test(location.search), OLDBUILD = /[?&]oldbuild\b/.test(location.search), JOBS = new Map(), MV = {x: NaN, z: NaN, vx: 0, vz: 0};
  const OLDTERR = /[?&]oldterrain\b/.test(location.search);
  let FORCE = false, URG = [], BG = 0, BGdone = -1;   // BG：远处合块的成员有变动就加一，没变不重算合块（原来每次都整城对一遍签名，空跑约 5 毫秒）
  const job = (key, c, cls, fn) => {if (OLDBUILD || FORCE || cls === 0) {JOBS.delete(key); const t0 = performance.now(); fn(); prof(key[0] + '!', t0); return;} JOBS.set(key, {c, cls, fn});};
  const dropJobs = c => {const k = c.i + '_' + c.j; for (const t of 'btdrp') JOBS.delete(t + k);};
  const urgent = c => {for (const q of URG) if (Math.abs(q[0] - c.cx) < CH / 2 + 30 && Math.abs(q[1] - c.cz) < CH / 2 + 30) return true; return false;};
  function drain() {
    if (!JOBS.size) return;
    const t0 = performance.now(), L = [...JOBS];
    for (const [, j] of L) j.k = j.cls * 1e6 + (j.c ? j.c.qd || 0 : 0);
    L.sort((a, b) => a[1].k - b[1].k);
    for (const [key, j] of L) {if (performance.now() - t0 > 4) break; if (JOBS.get(key) !== j) continue; JOBS.delete(key); const t1 = performance.now(); j.fn(); prof(key[0] + (j.cls === 0 ? '!' : ''), t1);}
  }
  const prof = (k, t0) => {const P = ctx.cityProf; if (!P) return; const d = performance.now() - t0; const q = P[k] ||= [0, 0, 0]; q[0]++; q[1] += d; q[2] = Math.max(q[2], d);};   // 调试：ctx.cityProf = {} 后记每种活的次数、总时、最长
  function update(camPos, focus, dt, force = false) {
    if (!OLDBUILD) {
      if (dt > 0 && MV.x === MV.x) {const vx = (focus.x - MV.x) / dt, vz = (focus.z - MV.z) / dt, a = Math.min(1, dt * 4); if (Math.hypot(vx, vz) < 400) {MV.vx += (vx - MV.vx) * a; MV.vz += (vz - MV.vz) * a;}}
      MV.x = focus.x; MV.z = focus.z;
      if (force) {FORCE = true; for (const [, j] of [...JOBS]) j.fn(); JOBS.clear(); FORCE = false;} else drain();
    }
    busyT -= dt;
    if (busyT > 0 && !force) {
      // 两个远景合块分帧建，避免同帧上传两片城区。强制刷新时仍一次处理完。
      if (pendingBlock && OLDBUILD) {updateBlocks(1); pendingBlock = false;}
      return;
    }
    pendingBlock = false;
    busyT = .25;
    FORCE = force;
    let PF = null;
    if (!OLDBUILD) {   // 镜头前 150 米：走得快用走的方向，否则用镜头朝向；提前加载点：按速度往前 2 秒（最多 200 米）
      const sp = Math.hypot(MV.vx, MV.vz); let dx = focus.x - camPos.x, dz = focus.z - camPos.z, dl = Math.hypot(dx, dz);
      if (sp > 3) {dx = MV.vx / sp; dz = MV.vz / sp;} else if (dl > .5) {dx /= dl; dz /= dl;} else dx = dz = 0;
      URG = []; for (let s = 0; s <= 150; s += 25) {URG.push([focus.x + dx * s, focus.z + dz * s]); if (!dx && !dz) break;}
      if (sp > 3) {const k = Math.min(2, 200 / sp); PF = [focus.x + MV.vx * k, focus.z + MV.vz * k];}
    }
    // 地编 12-11 高空远加载：高度改用「镜头离脚下地面多高」（坐直升机、飞机时焦点跟着人在天上，原来高度差≈0，一点不多加载）；室内不算
    let gA = 0; if (!OLDLOAD) try {const I = ctx.indoor && ctx.indoor.state && ctx.indoor.state(); if (!(I && I.on)) gA = camPos.y - Math.max(0, ground(camPos.x, camPos.z));} catch (e) {}
    const h = Math.max(0, camPos.y - focus.y, Math.min(gA, 4000));
    // 加载圈：基础圈 LOADR + 高度（高度最多算 400 米，不封顶的部分交给下面的远圈）；远圈越高越大（最多再远 6 公里），远圈里最多 XMAX 块（卡内存）
    let R0 = LOADR + Math.min(h, 400), R1 = LOADR + h + Math.min(6000, Math.max(0, h - 100) * 9), U0 = UNLOADR + Math.min(h, 400), U1 = UNLOADR + h + Math.min(6000, Math.max(0, h - 100) * 9);
    if (OLDLOAD) {R0 = R1 = LOADR + h; U0 = U1 = UNLOADR + h;}   // ?oldload：老算法，对比用
    let nX = 0;
    // 每次最多升级几块，免得卡一下
    let budget = force ? 999 : 3;
    airborne=h>(airborne?187:236)&&gA>164;
    for(const q of byDistance)q.d=PF?Math.min(Math.hypot(q.c.cx-focus.x,q.c.cz-focus.z),Math.hypot(q.c.cx-PF[0],q.c.cz-PF[1])):Math.hypot(q.c.cx-focus.x,q.c.cz-focus.z);
    const sorted=byDistance.sort((a,b)=>a.d-b.d);
    let bb = force ? 999 : 2;
    for (const {c, d} of sorted) {
      const dc = Math.hypot(c.cx - camPos.x, c.cz - camPos.z, camPos.y - focus.y);   // 真 3D 距离：镜头在高空时脚下的块也算远
      const dd = Math.min(d, dc); c.qd = dd;
      if (!c.d) {if ((dd < R0 || (dd < R1 && nX < XMAX)) && inflight < 6 && !c.loading) {if (dd >= R0) nX++; fetchChunk(c);} continue;}
      if (dd > U1 || (dd > U0 && nX >= XMAX)) {          // 卸掉（远圈满了的、超出远圈的）
        dropGen(c); if (c.terrain) {scene.remove(c.terrain); c.terrain.geometry.dispose(); c.terrain.material.dispose(); c.tex?.forEach(t => t.dispose()); c.terrain = null; c.lod = -1;}
        dropJobs(c); if (c.farB || c.ftree) BG++; c.farB = false; c.ftree = false; setBld(c, 0); setDetail(c, false); setTrees(c, 0); continue;
      }
      if (dd >= R0) nX++;
      const hc = Math.min(h, 900);
      {const f0 = c.farB; c.farB = dd > FARB + hc * .3; if (f0 !== c.farB) BG++;}
      const ck = c.i + '_' + c.j, ug = !OLDBUILD && urgent(c);
      // 地编 12-18（总策划：阴影那一遍省一点）：细模楼块离阴影框太远、按太阳高度 150 米高的楼影子也够不进框的，不投影（画面不变）。?oldshadow 退回
      if (!OLDSHADOW && c.bldLod === 2 && c.bld) {const rx = Math.max(0, Math.abs(c.cx - focus.x) - CH / 2), rz = Math.max(0, Math.abs(c.cz - focus.z) - CH / 2), cs = Math.hypot(rx, rz) < (ctx.shadowR || 900) + 30 + Math.min(1500, 150 / Math.max(.1, ctx.sunUp || 1));
        if (c.castS !== cs) {c.castS = cs; for (const m of c.bld) m.castShadow = cs;}}
      if (!c.farB) {
        const bl = dd < NEARB + hc * .4 ? 2 : 1, md = RB.ready && !airborne && h < 420 && dd < MDLR + hc * .3;
        if ((c.bldLod !== bl || !!c.mdl !== (md && bl === 2)) && (bb > 0 || c.bldLod === 0)) {job('b' + ck, c, ug ? 0 : c.bldLod === 0 ? 1 : 2, () => {if (!c.farB && c.d) setBld(c, bl, md);}); bb--;}
        const lod = dd < 300 + hc * .3 ? 2 : dd < 1100 + hc ? 1 : 0;
        if (c.lod !== lod && (budget > 0 || c.lod < 0)) {const cls = ug && (c.lod < 0 || OLDTERR) ? 0 : ug || c.lod < 0 ? 1 : 2, fn = () => {if (!c.farB && c.d && !setTerrain(c, lod, cls === 0 || FORCE || OLDBUILD || OLDTERR ? Infinity : 3)) job('t' + ck, c, cls, fn);}; job('t' + ck, c, cls, fn); budget--;}   // 不急的地形分几帧算；脚下已经有地形、只是换高清的也不急（排最前，分帧算）。?oldterrain 一次算完
      }
      {const on = !airborne && h < 350 && dd < 420 + h * .3; if (!on || OLDBUILD) {JOBS.delete('d' + ck); setDetail(c, on);} else if (!c.near) job('d' + ck, c, ug ? 0 : 1, () => {if (c.d) setDetail(c, true);});}
      const tm = !airborne && dd < 200 + Math.min(h, 150) * .4 ? 2 : dd < 1000 + Math.min(h, 1500) * .3 ? 1 : 0;   // 近处细模树很重（几千面一棵），高空时只在脚下一小圈
      // 地编 降绘制：中距离（简模）的树不再每块自己画（一块最多 10 次绘制），交给 4×4 合块的树（updateTreeBlocks）；合块建好之前先留着自己原来的
      {const f0 = c.ftree; c.wantTree=tm; c.ftree = !OLDC && (tm===1 || (tm===2 && c.inTB && c.treeMode!==2)); if (f0 !== c.ftree) BG++;}
      const twant = tm === 2 ? 2 : tm === 1 ? (OLDC ? 1 : c.inTB ? 0 : c.treeMode) : 0;
      if (c.treeMode !== twant && (budget > 0 || twant === 0)) {if (twant) {job('r' + ck, c, ug ? 0 : 2, () => {if (c.d && c.wantTree===twant) setTrees(c, twant);}); budget--;} else {JOBS.delete('r' + ck); setTrees(c, 0);}}
    }
    if (OLDBUILD || force) {updateBlocks(force ? 999 : refinedStreet ? 1 : 2); updateTreeBlocks(force ? 999 : 2);}
    else if (BG !== BGdone) {BGdone = BG; const B = () => {if (updateBlocks(1)) job('B', null, 3, B);}, T = () => {if (updateTreeBlocks(1, OLDTREEM ? Infinity : 3)) job('TB', null, 3, T);}; job('B', null, 3, B); job('TB', null, 3, T);}   // 远处合块一件一件做，排在最后
    FORCE = false;
    {const t0 = performance.now(); RB.update(camPos); prof('RB', t0);}
    {const t0 = performance.now(); detail?.update(camPos,chunks,force); prof('detail', t0);}
  }
  // 远处：4×4 块合成一个大块（楼、地形各几次绘制），代替每块单独画
  const OLDC = /[?&]oldcity/.test(location.search), BLK = 4, FARB = OLDC ? 2200 : (+QS.get('farb') || 900), blocks = new Map();   /* 地编 降面数（2026-11-30）：细模楼 1300 → 800 米、远处合块 1300 → 900 米（半空俯瞰对比看不出差别；?nearb= / ?farb= 可调，?oldcity 回到最早的样子） */   /* ?oldcity：改前的样子（对比用） */   // 地编 降绘制（2026-11-30）：原 2200。1100 米外的地形本来就是 64 像素 + 粗网格、1300 米外的楼本来就是简模，和大块里的一样，往里收画面不变
  function dropTerrain(c) {dropGen(c); if (c.terrain) {scene.remove(c.terrain); c.terrain.geometry.dispose(); c.terrain.material.dispose(); c.tex?.forEach(t => t.dispose()); c.terrain = null; c.lod = -1;}}
  function disposeBlock(b) {for (const m of b.meshes) {scene.remove(m); m.geometry.dispose(); if (m.userData.own) {m.material.dispose();}} b.tex?.forEach(t => t.dispose()); b.meshes = [];}
  function updateBlocks(budget) {
    let more = false; const want = new Map();
    for (const c of chunks) if (c.d && c.farB && !(c.dd > UNLOADR)) {const k = Math.floor(c.i / BLK) + ',' + Math.floor(c.j / BLK); if (!want.has(k)) want.set(k, []); want.get(k).push(c);}
    for (const [k, b] of blocks) if (!want.has(k)) {disposeBlock(b); blocks.delete(k);}
    for (const [k, cs] of want) {
      const sig = cs.map(c => c.i + '_' + c.j).sort().join('|');
      let b = blocks.get(k);
      if (b && b.sig === sig) {for (const c of cs) {if (c.bldLod) setBld(c, 0); if (c.terrain) dropTerrain(c);} continue;}   // 地编：块里某块出去又回来（合块还没来得及重建、成员又一样了）时，它自己的楼、地形别留着和合块叠着画
      if (budget-- <= 0) {if (refinedStreet) pendingBlock = true; more = true; continue;}
      if (b) disposeBlock(b); else {b = {meshes: []}; blocks.set(k, b);}
      b.sig = sig;
      const [bi, bj] = k.split(',').map(Number), x0 = bi * BLK * CH, z0 = bj * BLK * CH, SZ = BLK * CH;
      // 楼
      const list = cs.flatMap(c => HIDE.length ? c.d.b.filter(b=>!hiddenB(b)) : c.d.b);
      if (list.length) for (const m of buildBuildings(list, true)) {m.castShadow = false; scene.add(m); b.meshes.push(m);}
      // 地形：只铺这些块（旁边的近处块自己有地形）
      b.tex = drawSplatArea(cs.map(c => c.d), 256, x0, z0, SZ);
      const tg = mergeGeometries(cs.map(c => terrainGeo(c.i, c.j, 8)));
      const tm = new THREE.Mesh(tg, terrainMat(b.tex[0], b.tex[1], bi * BLK, bj * BLK, SZ)); tm.receiveShadow = true; tm.userData.own = true; scene.add(tm); b.meshes.push(tm);
      // 大块建好了，块里各自的楼和地形就收掉
      for (const c of cs) {setBld(c, 0); dropTerrain(c);}
    }
    return more;
  }
  // 中距离的树：4×4 块合成一组（简模树 2 次、椰子 2 次、路灯 2 次绘制），不投影子（200 米外的树影本来就看不清）
  const treeBlocks = new Map();
  function disposeTB(b) {for (const m of b.meshes) {scene.remove(m); m.dispose();} for (const c of b.cs) c.inTB = false; b.meshes = []; b.cs = [];}
  // 地编 12-18（总策划：远处树合块一次最长 75 毫秒）：ms 有限时，新的一块在旁边分几帧建好（每次最多 ms 毫秒），建好那一下再把旧的换掉，中间旧树一直在，不会闪没。?oldtreemerge 退回一次建完
  const OLDTREEM = /[?&]oldtreemerge\b/.test(location.search);
  function updateTreeBlocks(budget, ms = Infinity) {
    let more = false; const want = new Map(), t0 = performance.now();
    for (const c of chunks) if (c.d && c.ftree) {const k = Math.floor(c.i / BLK) + ',' + Math.floor(c.j / BLK); if (!want.has(k)) want.set(k, []); want.get(k).push(c);}
    for (const [k, b] of treeBlocks) if (!want.has(k)) {disposeTB(b); treeBlocks.delete(k);}
    for (const [k, cs] of want) {
      const sig = cs.map(c => c.i + '_' + c.j).sort().join('|');
      let b = treeBlocks.get(k);
      if (b && b.sig === sig) {b.pend = null; for (const c of cs) {c.inTB = true; if (c.treeMode && c.wantTree!==2) setTrees(c, 0);} continue;}   // 同上：出去又回来的块，自己的树收掉
      if (budget <= 0 || performance.now() - t0 > ms) {more = true; continue;}
      if (!b) {b = {meshes: [], cs: []}; treeBlocks.set(k, b);}
      if (b.pend?.sig !== sig) b.pend = {sig, it: buildTreesGen({t: cs.flatMap(c => c.d.t || []), l: cs.flatMap(c => c.d.l || [])}, false)};   // 成员又变了就从头建
      let r; while (!(r = b.pend.it.next()).done) if (performance.now() - t0 > ms) break;
      if (!r.done) {more = true; continue;}
      budget--; b.pend = null;
      disposeTB(b);   // 新的建好了，同一下把旧的换掉
      b.sig = sig; b.cs = cs;
      b.meshes = r.value;
      for (const m of b.meshes) {m.castShadow = false; m.computeBoundingSphere(); scene.add(m);}
      for (const c of cs) {c.inTB = true; if (c.treeMode && c.wantTree!==2) setTrees(c, 0);}
    }
    return more;
  }
  function refreshPlazas() {for (const c of chunks) {if (!c.d || !c.terrain) continue; const l = c.lod; c.lod = -9; dropGen(c); setTerrain(c, Math.max(0, l));}}
  // 夜里的灯光图：全城 0.5 像素/米，路灯一圈暖光、店面一条光带、地标登记的灯
  function buildLightmap(ST) {
    const [X0, Z0, X1, Z1] = W.bounds, S = .25, w = Math.ceil((X1 - X0) * S), h = Math.ceil((Z1 - Z0) * S);
    const [c, g] = cv(w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    const pt = (x, z, r, col, a) => {const px = (x - X0) * S, pz = (z - Z0) * S, rr_ = r * S; const gr = g.createRadialGradient(px, pz, 0, px, pz, rr_); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(px - rr_, pz - rr_, rr_ * 2, rr_ * 2);};
    for (const [x, z, r] of ST.lamps || []) if (!ctx.refine?.lamp(x, z)) pt(x + Math.sin(r) * 2, z + Math.cos(r) * 2, 15, roadLight(x,z), .55);
    for (const [x, z] of ST.shops || []) pt(x, z, 6, '255,225,180', .35);
    for (const l of ctx.lights || []) pt(l[0], l[1], l[2], l[3] || '255,210,150', l[4] ?? .5);
    const t = ctex(c, false, true); t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    freePix(t, '夜灯光图'); U.tLight.value = t; U.uLB.value.set(X0, Z0, X1 - X0, Z1 - Z0);
  }
  return {RB, blocks, treeBlocks, buildLightmap, loadAround, fetchChunk, CK, update, refreshPlazas, chunks, redetail, MATS, SHOP, wallMat, facade, roofTile, roofFlat, buildBuildings, hideAt};
}
