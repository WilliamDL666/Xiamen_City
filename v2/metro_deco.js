// ---------- 地铁站内精修（生图建模，2026-11-30）----------
// 依据（厦门地铁车站装修主题「闽南筑韵」）：1 号线「人字梁」吊顶呼应闽南大厝的屋脊曲线；「工字砖」表现出砖入石的山墙肌理；
//   标准站用古厝山墙「金、木、水、火、土」五种符号；站台主题「大厝迎宾」，配色取古厝砖红。资料出处见 docs/生图建模.md「地铁站内精修」
// 叠在 metro.js（地编）的车站模板上，不改原文件：每站一组挂在 st.grp 下（跟着整站显隐）。
//   原来的候车座椅藏掉换新的；其余是在原物外面包一层（柱子、闸机、售票机、屏蔽门框）或盖一层（地面、墙、吊顶）
// 每站一套主题：山墙符号（金木水火土）+ 主题色，用在站名墙的山墙顶、站厅主题墙、座椅靠背
// 绘制：每站约 14 次（按材质合并 + 一张文字/广告图集）；贴图（地砖、工字砖、吊顶板、盲道）8 站共用
import {bayFinish} from './metro_bay.js?v=1012';
import {freePix} from './freepix.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {METRO_CLEARANCE, cutClearance, clearanceCaps} from './metro_clearance.js?v=1012';

import {embellishStation} from './metro_finish.js?v=1012';
export function makeMetroDeco(ctx) {
  const {THREE, cv, ctex} = ctx, MT = ctx.metro; if (!MT) return;
  const HC = -7, HP = -14, PW = 6, PL = 60, HALL_W = 11, CU = 32, CW = 11, LINE = MT.line.color;
  const TR = MT.train, CARL = TR.len / TR.cars, DOOR_U = [-6.9, -2.3, 2.3, 6.9];
  const THEME = {   // 山墙符号 + 主题色（色取站名意象：骑楼砖红、公园绿、祠堂金、文灶赭、湖水蓝、莲粉、莲紫、海蓝）
    '镇海路': {el: '火', c: '#a83c2c', sub: '骑楼老街'}, '中山公园': {el: '木', c: '#367d4c', sub: '公园绿荫'}, '将军祠': {el: '金', c: '#a87d2a', sub: '古祠新韵'},
    '文灶': {el: '土', c: '#97683a', sub: '老城烟火'}, '湖滨东路': {el: '水', c: '#2a7aa0', sub: '筼筜湖畔'}, '莲坂': {el: '金', c: '#b5576f', sub: '莲开坂上'},
    '莲花路口': {el: '水', c: '#71539a', sub: '莲花盛放'}, '吕厝': {el: '土', c: '#285f92', sub: '海风入厝'}};
  if(bayFinish)Object.assign(THEME,{
    '乌石浦':{el:'火',c:'#b4553b',sub:'鹭岛艺彩'},
    '塘边':{el:'水',c:'#277388',sub:'塘畔新绿'},
    '火炬园':{el:'火',c:'#ba5533',sub:'火炬之光'},
    '殿前':{el:'土',c:'#9b6934',sub:'古厝剪影'},
    '高崎':{el:'水',c:'#216e91',sub:'海堤启航'},
    '集美学村':{el:'木',c:'#a54131',sub:'嘉庚风华'},
    '园博苑':{el:'木',c:'#28786a',sub:'花园水岸'},
    '杏林村':{el:'土',c:'#ab6541',sub:'杏林春暖'},
    '杏锦路':{el:'金',c:'#a57639',sub:'锦绣杏林'},
    '官任':{el:'水',c:'#286f77',sub:'杏林湾畔'},
    '诚毅广场':{el:'火',c:'#ae3e32',sub:'学村文脉'},
    '集美软件园':{el:'金',c:'#55658a',sub:'智慧新城'},
    '集美大道':{el:'木',c:'#37724e',sub:'林荫大道'},
    '天水路':{el:'水',c:'#287c9b',sub:'天水一色'},
    '厦门北站':{el:'金',c:'#96623f',sub:'闽南门户'},
    '岩内':{el:'土',c:'#965d51',sub:'山海相逢'}
  });
  // 站厅画幅的左右两翼，与站牌一起进入原有图集，无新增绘制。
  function stationPrint(q,t,idx){
    const pi=Math.PI;
    const rect=(x,y,w,h,c)=>{q.fillStyle=c;q.fillRect(x,y,w,h)};
    const disk=(x,y,r,c)=>{q.beginPath();q.arc(x,y,r,0,2*pi);q.fillStyle=c;q.fill()};
    const poly=(pts,c)=>{
      q.beginPath();for(const [x,y] of pts)q.lineTo(x,y);q.closePath();q.fillStyle=c;q.fill();
    };
    for(const side of [-1,1]){
      q.save();q.translate(side>0?1190:22,36);q.beginPath();q.rect(0,0,324,434);q.clip();
      const sky=q.createLinearGradient(0,14,0,287);
      sky.addColorStop(0,'#5798af');sky.addColorStop(.83,'#fff0bf');sky.addColorStop(1,'#ffe3aa');
      rect(0,0,324,434,sky);disk(144+52*side,103,39,'#ffbc5f');
      const n=idx*2+(side>0?1:0);
      for(let row=0;row<3;row++){
        const ridge=[[0,318],[0,182]];
        for(let x=0;x<=340;x+=17)ridge.push([x,198+29*row+20*Math.sin(n+x*.021+row)+15*Math.sin(x*.037+row)]);
        ridge.push([324,318]);poly(ridge,['#88aeaa','#5d9391','#316269'][row]);
      }
      rect(0,304,324,130,'#307991');
      for(let j=0;j<23;j++)rect((n*71+j*113)%310,310+j*5,17+j%7*6,3,j%2?'#89cacc':'#4f9bac');
      if(side<0 && [12,13,14,17,21,23].includes(idx)){
        for(let k=0;k<2;k++){
          const x=108+120*k,y=370-46*k,r=1-k*.38;
          q.save();q.translate(x,y);q.scale(r,r);
          rect(0,-147,4,146,'#643b29');
          poly([[0,-144],[-76,-16],[0,-22]],'#ffefd0');
          poly([[8,-121],[72,-19],[9,-25]],'#e87442');
          poly([[-90,-12],[82,-12],[56,5],[-67,5]],'#642f2d');
          rect(-80,-10,150,4,'#fed786');q.restore();
        }
      }else if([0,2,3,11,13,15,18,22].includes(idx)){
        for(let j=0;j<3;j++){
          const x=14+j*98,y=j===1?122+idx%3*19:208;
          rect(x,y,101,316-y,'#b04330');
          for(let a=0;a<3;a++)for(let b=y+16;b<304;b+=37){
            rect(x+12+a*27,b,19,26,'#ffdfae');rect(x+15+a*27,b+3,13,23,'#204559');
          }
          poly([[x-11,y-38],[x+8,y-27],[x+94,y-27],[x+111,y-38],[x+100,y],[x,y]],j===1?'#265f5b':'#e37338');
          rect(x-5,y,110,8,'#ffecbc');
        }
      }else if(t.el==='木'||idx===1){
        for(let j=0;j<11;j++){
          const x=16+j*29,y=200+45*Math.sin(n+j*.7);
          rect(x-3,y,7,316-y,'#67482e');
          disk(x,y,26,j%3?'#215d50':'#d96455');disk(x+7,y-15,22,j%3?'#609556':'#f18c78');
        }
      }else{
        for(let i=0;i<10;i++){
          const x=2+i*33,y=114+(n*41+i*57)%146;
          rect(x,y,32,317-y,i%3?'#edd6ac':'#467281');rect(x,y,6,317-y,t.c);
          for(let j=y+7;j<303;j+=14)rect(x+11,j,18,7,i%3?'#4b7883':'#ffdc9c');
        }
      }
      if(side>0){
        for(let x=11;x<324;x+=68)rect(x,326,8,54,'#e2cda1');
        rect(0,314,324,15,'#fff0c5');
        const left=(n*21)%100;
        rect(left,289,183,24,'#ede7d6');rect(left,308,183,4,'#f47721');
        for(let j=0;j<11;j++)rect(left+7+16*j,294,12,9,'#233d53');
      }
      for(let k=0;k<3;k++){
        const x=57+k*38,y=105-21*Math.sin(n+k);
        poly([[x-14,y-4],[x,y],[x+12,y-8],[x,y+5]],'#fffcec');
      }
      q.lineWidth=9;q.strokeStyle='#f0d6a1';q.strokeRect(0,0,324,434);
      q.restore();
    }
  }
  const FONT = '"Microsoft YaHei","PingFang SC",sans-serif', KAI = '"STKaiti","KaiTi","楷体","SimKai",serif';
  const rnd = (() => {let s = 20261130; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);})();

  // =================== 共用贴图 ===================
  // 地面：抛光花岗岩，60 厘米方砖（一张图 2×2 块 = 1.2 米）
  const floorC = (() => {const [c, g] = cv(512, 512); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {const l = 72 + rnd() * 5; g.fillStyle = `hsl(36,5%,${l}%)`; g.fillRect(i * 256, j * 256, 256, 256);}
    for (let k = 0; k < 9000; k++) {const t = rnd(); g.fillStyle = t < .45 ? 'rgba(70,66,60,.35)' : t < .8 ? 'rgba(255,255,255,.35)' : 'rgba(120,100,90,.3)'; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2);}
    g.strokeStyle = '#8b877f'; g.lineWidth = 3; for (const p of [0, 256, 512]) {g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(512, p); g.stroke();} return c;})();
  // 工字砖墙（出砖入石）：红砖一顺一丁错缝（工字），中间嵌几块不规则的白花岗石；一张图 4 米 × 2 米
  const brickC = (() => {const [c, g] = cv(1024, 512); g.fillStyle = '#e1d5c4'; g.fillRect(0, 0, 1024, 512);
    const RED = ['#9e4030', '#a9483a', '#b4523d', '#93392b', '#a64634'];
    for (let r = 0; r < 16; r++) {const off = r % 2 ? 64 : 0; for (let k = -1; k < 9; k++) {const x = k * 128 + off; g.fillStyle = RED[(rnd() * RED.length) | 0]; g.fillRect(x + 3, r * 32 + 3, 122, 26); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + 3, r * 32 + 24, 122, 5);}}
    const stones = [[60, 70, 200, 120], [700, 200, 230, 140], [300, 320, 170, 130], [860, 40, 110, 90]];
    for (const [x, y, w, h] of stones) {g.fillStyle = '#e1d5c4'; g.fillRect(x - 5, y - 5, w + 10, h + 10);
      g.fillStyle = '#cbc1af'; g.beginPath(); g.moveTo(x + rnd() * 10, y + rnd() * 10); g.lineTo(x + w * .5, y + rnd() * 14); g.lineTo(x + w - rnd() * 10, y + rnd() * 8); g.lineTo(x + w - rnd() * 6, y + h * .5); g.lineTo(x + w - rnd() * 10, y + h - rnd() * 8); g.lineTo(x + w * .45, y + h - rnd() * 12); g.lineTo(x + rnd() * 8, y + h - rnd() * 6); g.lineTo(x + rnd() * 12, y + h * .5); g.closePath(); g.fill();
      for (let k = 0; k < 400; k++) {g.fillStyle = rnd() < .5 ? 'rgba(90,88,84,.35)' : 'rgba(255,255,255,.4)'; g.fillRect(x + rnd() * w, y + rnd() * h, 2, 2);}}
    return c;})();
  // 吊顶：铝板 1.2 米一块，细密冲孔
  const ceilC = (() => {const [c, g] = cv(256, 256); g.fillStyle = '#eceeee'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#cfd3d5'; for (let y = 10; y < 250; y += 8) for (let x = 10; x < 250; x += 8) g.fillRect(x, y, 2, 2);
    g.strokeStyle = '#b9bec1'; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256); return c;})();
  // 墙板：搪瓷钢板 1.5 × 1 米
  const panelC = (() => {const [c, g] = cv(384, 256); g.fillStyle = '#ece7dc'; g.fillRect(0, 0, 384, 256); g.strokeStyle = '#c9c2b4'; g.lineWidth = 4; g.strokeRect(0, 0, 384, 256); return c;})();
  // 行进盲道：黄底，顺着走的方向四道凸条（贴图竖着的条 = 沿路走向）
  const tactC = (() => {const [c, g] = cv(128, 128); g.fillStyle = '#e8b81a'; g.fillRect(0, 0, 128, 128); for (const x of [12, 44, 76, 108]) {g.fillStyle = '#c99b0e'; g.fillRect(x - 2, 0, 14, 128); g.fillStyle = '#f7d65a'; g.fillRect(x, 0, 6, 128);} return c;})();
  const mk = (c, o = {}) => Object.assign(new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .6, emissive: c, emissiveIntensity: .16, envMapIntensity: .15}, o)), {userData: {toy: true}});
  const mkT = (cnv, o = {}) => {const t = ctex(cnv, true); return Object.assign(new THREE.MeshStandardMaterial(Object.assign({color: '#ffffff', map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .16, roughness: .5, envMapIntensity: .15, side: THREE.DoubleSide}, o)), {userData: {toy: true}});};
  const base = {
    floor: mkT(floorC, {roughness: .22}), brick: mkT(brickC, {roughness: .8}), ceil: mkT(ceilC, {roughness: .5}), panel: mkT(panelC), tact: mkT(tactC, {roughness: .7}),
    white: mk('#f1efea'), rib: mk('#d3cdc1'), cream: mk('#e6dfd1'), dark: mk('#26292c', {emissiveIntensity: .08}), granite: mk('#5f5b56', {roughness: .3}), red: mk('#a3412f'),
    steel: mk('#c4c9cd', {metalness: .55, roughness: .3, emissiveIntensity: .22}), line: mk(LINE, {emissiveIntensity: .45}), lineLit: mk(LINE, {emissiveIntensity: 1.1}),
    light: mk('#fffaf0', {emissive: '#fff4dc', emissiveIntensity: 1.6}), blue: mk('#2a6fd6', {emissive: '#3f8cff', emissiveIntensity: 1.0}), green: mk('#2fbf6a', {emissive: '#2fd070', emissiveIntensity: 1.1}),
  };
  const AMAT = {};   // 主题色材质（座椅靠背、站厅主题墙边框），按颜色共用
  const accent = c => AMAT[c] || (AMAT[c] = mk(c, {emissiveIntensity: .25}));

  // 山墙轮廓（金圆、木直、水曲、火尖、土方）：在 (x, y) 起、宽 w 高 h 的框里画一条闭合路径，底边是整条直线
  function gable(g, el, x, y, w, h) {g.beginPath(); g.moveTo(x, y + h);
    if (el === '金') {g.lineTo(x, y + h * .72); g.lineTo(x + w * .1, y + h * .72); g.ellipse(x + w / 2, y + h * .72, w * .4, h * .7, 0, Math.PI, Math.PI * 2); g.lineTo(x + w, y + h * .72);}
    else if (el === '木') {g.lineTo(x, y + h * .75); g.lineTo(x + w * .3, y + h * .75); g.lineTo(x + w * .3, y + h * .3); g.quadraticCurveTo(x + w / 2, y - h * .12, x + w * .7, y + h * .3); g.lineTo(x + w * .7, y + h * .75); g.lineTo(x + w, y + h * .75);}
    else if (el === '水') {g.lineTo(x, y + h * .62); const P = [[.18, .28], [.33, .62], [.5, .02], [.67, .62], [.82, .28], [1, .62]]; let px = 0; for (const [fx, fy] of P) {const mx = (px + fx) / 2; g.quadraticCurveTo(x + w * mx, y + h * (fy < .5 ? fy - .18 : fy + .05), x + w * fx, y + h * fy); px = fx;}}
    else if (el === '火') {const P = [[0, .72], [.12, .3], [.24, .62], [.37, .18], [.5, 0], [.63, .18], [.76, .62], [.88, .3], [1, .72]]; for (const [fx, fy] of P) g.lineTo(x + w * fx, y + h * fy);}
    else {g.lineTo(x, y + h * .62); g.lineTo(x + w * .18, y + h * .14); g.lineTo(x + w * .82, y + h * .14); g.lineTo(x + w, y + h * .62);}
    g.lineTo(x + w, y + h); g.closePath();}
  const txt = (q, t, x, y, size, col, wt = 'bold', maxW, font = FONT) => {q.fillStyle = col; let s = size; q.font = `${wt} ${s}px ${font}`; while (maxW && q.measureText(t).width > maxW && s > 10) {s -= 2; q.font = `${wt} ${s}px ${font}`;} q.fillText(t, x, y);};
  const logo = (q, x, y, r) => {q.fillStyle = LINE; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${r * 1.15}px Arial`; q.fillText('M', x, y + r * .05);};
  const ADS = [   // 游戏里的广告位（虚构，不用真实品牌）
    {t: '鹭岛沙茶面', s: '一碗老厦门的味道', bg: '#b8412f', fg: '#fff4e0', dec: '#e8a04a'}, {t: '鼓浪屿音乐季', s: '钢琴码头 · 每周末开唱', bg: '#2f5d8a', fg: '#ffffff', dec: '#7fb2e5'},
    {t: '环岛路骑行', s: '海风 · 木栈道 · 30 公里', bg: '#2e8f73', fg: '#ffffff', dec: '#9fe0c4'}, {t: '街口海蛎煎', s: '外酥里嫩 · 三十年老灶', bg: '#e0a030', fg: '#3a2a10', dec: '#fff0b8'},
    {t: '白鹭文化周', s: '城市的白色翅膀', bg: '#f2efe8', fg: '#2b3a4a', dec: '#c9d6e2'}, {t: '乘地铁 · 游厦门', s: '1 号线 · 高崎至集美学村', bg: LINE, fg: '#ffffff', dec: '#ffd2a8'}];
  const drawAd = (A, W, H) => q => {q.fillStyle = A.bg; q.fillRect(0, 0, W, H); q.fillStyle = A.dec; q.globalAlpha = .55; q.beginPath(); q.arc(W * .86, H * .2, H * .55, 0, 7); q.fill(); q.beginPath(); q.arc(W * .08, H * 1.05, H * .4, 0, 7); q.fill(); q.globalAlpha = 1;
    q.textAlign = 'left'; q.textBaseline = 'middle'; txt(q, A.t, W * .08, H * .42, H * .24, A.fg, 'bold', W * .84); txt(q, A.s, W * .08, H * .7, H * .1, A.fg, '', W * .84);
    q.fillStyle = 'rgba(0,0,0,.25)'; q.fillRect(W - 92, H - 40, 80, 28); q.fillStyle = '#fff'; q.font = `20px ${FONT}`; q.textAlign = 'center'; q.fillText('广告', W - 52, H - 25);};

  let calls = 0;
  for (const st of MT.all) st.finishDeco = () => {
    const line = MT.lines[st.no-1], LINE = line.color;
    const M={...base,line:mk(LINE,{emissiveIntensity:.35})};
    const badge=String(st.no), transfer=st.change;
    const link=transfer ? '换乘 '+transfer.no+' 号线' : '进站乘车';
    const T = THEME[st.name] || {el: '金', c: LINE, sub: st.no===2?'鹭岛海韵':'鹭翔花城'}, ACC = accent(T.c);
    const idx = st.idx, ALL = line.stations, prev = ALL[idx - 1], next = ALL[idx + 1];
    const terminus = side => ALL[side<0?ALL.length-1:0].name;
    const grp = new THREE.Group(); grp.name = 'metroDeco'; st.grp.add(grp);
    // 屏蔽门玻璃（固定面板和门扇共用 metro.js 的 M.glass）调清：原来 #cfe6ee、不透明度 0.32，三层叠起来发白；改成更淡更透，看得见后面的车窗和车身
    for (const o of st.grp.children) if (o.isInstancedMesh && o.geometry.parameters && o.geometry.parameters.depth === .96 && o.material.transparent && !o.material.userData.psdClear) {
      const g = o.material; g.color.set('#e8f4f6'); g.opacity = .12; g.roughness = .02; g.metalness = .05; g.envMapIntensity = .5; g.userData.psdClear = true; g.needsUpdate = true;}
    // 原来的候车座椅（metro.js 里只有座椅用这个材质）藏掉，下面换新的
    for (const o of st.grp.children) if (o.isMesh && !o.isInstancedMesh && o.material && o.material.color && o.material.color.getHexString() === 'c9ced3' && o.material.metalness === .5) o.visible = false;
    const GEO = new Map(), put = (m, g) => {let a = GEO.get(m); if (!a) GEO.set(m, a = []); a.push(g.index ? g.toNonIndexed() : g);};
    // 小坐标系（同 metro.js）：X = v（横过线路）、Y = 高（相对 G）、Z = u（沿线路）
    const B = (m, v0, v1, ya, yb, u0, u1) => put(m, new THREE.BoxGeometry(Math.abs(v1 - v0), Math.abs(yb - ya), Math.abs(u1 - u0)).translate((v0 + v1) / 2, (ya + yb) / 2, (u0 + u1) / 2));
    const CY = (m, v, u, ya, yb, r0, r1 = r0, sv = 1, su = 1) => {const g = new THREE.CylinderGeometry(r1, r0, yb - ya, 16).translate(v, (ya + yb) / 2, u); if (sv !== 1 || su !== 1) {const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * su, uv.getY(k) * sv);} put(m, g);};
    // 贴图平面：起点 o，沿 ax 宽 w、沿 ay 高 h（ax、ay 单位向量，[v, y, u]），贴图一格 tw × th 米
    const QD = (m, o, ax, ay, w, h, tw, th) => {const p = [o, o.map((c, i) => c + ax[i] * w), o.map((c, i) => c + ax[i] * w + ay[i] * h), o.map((c, i) => c + ay[i] * h)];
      const n = new THREE.Vector3(ax[0], ax[1], ax[2]).cross(new THREE.Vector3(ay[0], ay[1], ay[2])).normalize(), U = [[0, 0], [w / tw, 0], [w / tw, h / th], [0, h / th]], ord = [0, 1, 2, 0, 2, 3];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ord.flatMap(i => p[i]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(ord.flatMap(() => [n.x, n.y, n.z]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(ord.flatMap(i => U[i]), 2)); put(m, g);};
    const FLOOR = (m, v0, v1, u0, u1, y, t = 1.2) => QD(m, [v0, y, u0], [1, 0, 0], [0, 0, 1], v1 - v0, u1 - u0, t, t);
    const WALLQ = (m, v, ya, yb, u0, u1, tw, th) => QD(m, [v, ya, u0], [0, 0, 1], [0, 1, 0], u1 - u0, yb - ya, tw, th);
    // 斜梁：从 a 到 b（[v, y, u]），梁宽 w（沿 u）、高 d（往下挂）
    const BEAM = (m, a, b, w, d) => {const dv = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dv, dy); put(m, new THREE.BoxGeometry(L, d, w).translate(0, -d / 2, 0).rotateZ(Math.atan2(dy, dv)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]));};
    // ---- 文字牌 / 广告图集 ----
    const REG = [], QS = [], reg = (w, h, draw) => {const r = {w, h, draw}; REG.push(r); return r;};
    const SQ = (r, p) => QS.push({r, p});                                      // p: {v, y, u, w, h, ry}；ry = 0 字朝 +u
    const SQ2 = (r, p, d = .03) => {SQ(r, Object.assign({}, p, {u: p.u + Math.cos(p.ry || 0) * d, v: p.v + Math.sin(p.ry || 0) * d})); SQ(r, Object.assign({}, p, {ry: (p.ry || 0) + Math.PI, u: p.u - Math.cos(p.ry || 0) * d, v: p.v - Math.sin(p.ry || 0) * d}));};

    // =================== 站台层 ===================
    const y0 = HP, y1 = HP + 5.5, yr = y1 - .05, ye = y1 - .3;               // 人字吊顶：屋脊（站台中线）、檐口（两侧墙）
    FLOOR(M.floor, -PW, PW, -PL, PL, y0 + .006);                              // 花岗岩地面（盖在原地面上；黄色盲道、候车线比它高，露得出来）
    for (const sg of [-1, 1]) B(M.granite, sg * (PW - .45), sg * (PW - .02), y0, y0 + .009, -PL, PL);   // 屏蔽门前一条深色石材收边
    // 人字吊顶：两坡冲孔铝板 + 每 4.8 米一榀人字梁 + 屋脊梁（砖红）+ 顺着坡的两道灯带
    const ySl = v => yr - (yr - ye) * Math.abs(v) / HALL_W;
    for (const sg of [-1, 1]) {const dv = sg * HALL_W, L = Math.hypot(HALL_W, yr - ye); QD(M.ceil, [0, yr, -PL - 8], [0, 0, 1], [dv / L, (ye - yr) / L, 0], 2 * (PL + 8), L, 1.2, 1.2);
      for (let u = -PL - 6; u <= PL + 6.01; u += 4.8) BEAM(M.rib, [0, yr, u], [dv, ye, u], .2, .26);
      for (const lv of [3.2, 8.4]) {const v = sg * lv; B(M.light, v - .14, v + .14, ySl(v) - .07, ySl(v) - .03, -PL, PL);}}
    B(M.red, -.22, .22, yr - .32, yr, -PL - 8, PL + 8); B(M.rib, -.24, .24, yr - .34, yr - .3, -PL - 8, PL + 8);   // 屋脊梁
    // 轨道对面墙：屏蔽门以上是工字砖（出砖入石），檐口一道米色压顶；下面是浅石材
    for (const sg of [-1, 1]) {const v = sg * (HALL_W - .05);
      WALLQ(M.brick, v, y0 + 2.2, ye - .22, -PL - 8, PL + 8, 4, 2); B(M.cream, v - .02, v + .02, ye - .24, ye, -PL - 8, PL + 8); B(M.cream, v - .02, v + .02, y0 - 1.08, y0 + 2.2, -PL - 8, PL + 8);
      B(M.line, sg * (HALL_W - .09), sg * (HALL_W - .07), y0 + 2.15, y0 + 2.27, -PL - 8, PL + 8);}
    // 柱子：深色石材柱础 + 工字砖柱身下段 + 米色石材上段 + 砖红腰线 + 外扩柱头
    const COL = (v, u, ya, yb, r) => {CY(M.granite, v, u, ya, ya + .22, r + .08); CY(M.brick, v, u, ya + .22, ya + 1.5, r + .04, r + .04, .64, .82); CY(M.red, v, u, ya + 1.5, ya + 1.58, r + .07);
      CY(M.cream, v, u, ya + 1.58, yb - .45, r + .02); CY(M.cream, v, u, yb - .45, yb, r + .02, r + .32); CY(M.red, v, u, yb - .5, yb - .45, r + .06);};
    for (const u of [-48, -39, -30, 30, 39, 48]) COL(0, u, y0, yr - .3, .45);
    // 屏蔽门：白色门楣盖住原来的深色门楣，底边一道线路橙；每樘门上方一块门头屏（站名 + 去向）；门洞两边黑色门框 + 顶上横框
    for (const sg of [-1, 1]) {const v = sg * PW, f = v - sg * .08;
      B(M.white, f - .015, f + .015, y0 + 2.3, y0 + 2.8, -PL, PL); B(M.line, f - sg * .02 - .006, f - sg * .02 + .006, y0 + 2.3, y0 + 2.35, -PL, PL); B(M.dark, v - sg * .05, v + sg * .16, y0 + 2.8, y0 + 2.86, -PL, PL);
      const side = st.tracks.find(t => t.side === sg), toward = bayFinish ? terminus(sg) : side ? side.toward.replace(/（.*）/, '') : '';
      if (bayFinish) {
        // 厝顶下的红砖门楣与进站指示，全部并入原有站台批次。
        B(M.dark,f-.042,f+.042,y0+2.86,y0+3.135,-PL,PL);
        B(ACC,f-sg*.065-.021,f-sg*.065+.021,y0+2.926,y0+3.133,-PL,PL);
        B(M.light,f-sg*.078-.014,f-sg*.078+.014,y0+2.88,y0+2.904,-PL,PL);
        for (let u=-PL+1.2;u<PL;u+=2.4) {
          B(M.steel,f-.095,f+.04,y0+2.936,y0+3.135,u-.034,u+.034);
          B(M.light,f-sg*.109-.007,f-sg*.109+.007,y0+3.066,y0+3.10,u-.21,u+.21);
        }
      }
      const R = reg(512, 128, q => {q.fillStyle = '#f6f4ef'; q.fillRect(0, 0, 512, 128); logo(q, 46, 64, 30); q.fillStyle = '#16181a'; q.fillRect(96, 22, 320, 84);
        q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, '往 ' + toward, 256, 52, 34, '#ff8a2a', 'bold', 300); txt(q, st.name + ' · 屏蔽门', 256, 88, 20, '#ffcf9a', '', 300); txt(q, badge, 466, 64, 40, LINE);});
      for (let c = 0; c < TR.cars; c++) {const cu0 = -TR.len / 2 + CARL * (c + .5); for (const du of DOOR_U) {const cu = cu0 + du, d0 = cu - 1, d1 = cu + 1;
        if(bayFinish) {
          for(const s of [-1,1]){
            B(M.steel,v-.079,v+.075,y0+.08,y0+2.32,cu+s*1.079-.046,cu+s*1.079+.046);
            B(M.blue,f-sg*.037-.011,f-sg*.037+.011,y0+2.205,y0+2.233,cu+s*.916-.062,cu+s*.916+.062);
            B(M.line,f-sg*.037-.011,f-sg*.037+.011,y0+.045,y0+.111,cu+s*1.076-.036,cu+s*1.076+.036);
          }
          B(M.granite,f-sg*.023-.013,f-sg*.023+.013,y0+2.354,y0+2.78,cu-.842,cu+.842);
        }
        SQ(R, {v: f - sg * (bayFinish?.041:.02), y: y0 + 2.57, u: cu, w: 1.5, h: .375, ry: sg > 0 ? -Math.PI / 2 : Math.PI / 2});
        B(M.dark, v - .07, v + .07, y0, y0 + 2.3, d0 - .1, d0 + .01); B(M.dark, v - .07, v + .07, y0, y0 + 2.3, d1 - .01, d1 + .1); B(M.dark, v - .07, v + .07, y0 + 2.2, y0 + 2.3, d0 - .1, d1 + .1);
        B(M.granite, v - sg * .9, v - sg * .1, y0 + .006, y0 + .011, d0 + .05, d1 - .05);}}}   // 门前深色石材（候车区）
    // 屏蔽门固定玻璃（返修 2026-12-01）：开门时两扇门扇滑到固定面板后面，三层浅色玻璃叠在白车身前面整块发白——
    //   玻璃调清（见下面 PSD_GLASS），每块固定面板加不锈钢踢脚板、一道磨砂防撞条、一张「请勿倚靠」贴纸
    {const STK = reg(256, 128, q => {q.fillStyle = '#f2c21b'; q.fillRect(0, 0, 256, 128); q.fillStyle = '#ffffff'; q.fillRect(8, 8, 240, 112);
        q.fillStyle = '#16181a'; q.beginPath(); q.arc(54, 64, 34, 0, 7); q.fill(); q.strokeStyle = '#e0392c'; q.lineWidth = 7; q.beginPath(); q.arc(54, 64, 30, 0, 7); q.stroke(); q.beginPath(); q.moveTo(33, 85); q.lineTo(75, 43); q.stroke();
        q.fillStyle = '#f6d2b8'; q.fillRect(44, 46, 20, 34); q.fillRect(40, 58, 6, 20);   // 一只手（简笔）
        q.textAlign = 'left'; txt(q, '请勿倚靠', 100, 50, 34, '#16181a', 'bold', 146); txt(q, '小心站台间隙', 100, 92, 20, '#4a4f55', '', 146);});
      for (const sg of [-1, 1]) {const v = sg * PW, pf = v - sg * .03, cuts = [];
        for (let c = 0; c < TR.cars; c++) {const cu0 = -TR.len / 2 + CARL * (c + .5); for (const du of DOOR_U) cuts.push(cu0 + du);}
        cuts.sort((p, q) => p - q); const spans = []; let last = -PL; for (const cu of cuts) {spans.push([last, cu - 1.1]); last = cu + 1.1;} spans.push([last, PL]);
        for (const [a, b] of spans) {if (b - a < .5) continue;
          B(M.steel, pf - sg * .015, pf + sg * .005, y0, y0 + .14, a, b);                                   // 不锈钢踢脚板
          B(M.white, pf - sg * .006, pf + sg * .004, y0 + 1.42, y0 + 1.5, a, b);                             // 磨砂防撞条
          if (b - a > 1.2) SQ(STK, {v: pf - sg * .012, y: y0 + 1.12, u: (a + b) / 2, w: .44, h: .22, ry: sg > 0 ? -Math.PI / 2 : Math.PI / 2});}}}
    // 站名墙：每 24 米一块（同原位置），上面是本站山墙符号（主题色），下面米白搪瓷板 + 楷体大字站名 + 拼音 + 下一站
    for (const sg of [-1, 1]) {const nx = sg < 0 ? next : prev;
      const R = reg(1024, 320, q => {q.clearRect(0, 0, 1024, 320); q.fillStyle = T.c; gable(q, T.el, 262, 0, 500, 92); q.fill(); q.strokeStyle = '#f3e9d6'; q.lineWidth = 5; gable(q, T.el, 286, 14, 452, 78); q.stroke();
        q.fillStyle = '#f3e9d6'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold 34px ${KAI}`; q.fillText(T.el, 512, 66);
        q.fillStyle = T.c; q.fillRect(0, 80, 1024, 240); q.fillStyle = '#f7f3ea'; q.fillRect(10, 90, 1004, 220); q.fillStyle = '#a3412f'; q.fillRect(10, 290, 1004, 20);
        logo(q, 92, 190, 54); q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, st.name, 500, 172, 136, '#1b1b1d', 'bold', 600, KAI); txt(q, st.en, 500, 266, 34, '#4a4f55', '', 600);
        q.textAlign = 'right'; txt(q, nx ? '下一站' : '终点站', 990, 160, 28, '#6a6f75', '', 200); if (nx) txt(q, nx.name + ' ▸', 990, 210, 40, T.c, 'bold', 210);});
      for (const u of [-36, -12, 12, 36]) {SQ(R, {v: sg * (HALL_W - .09), y: y0 + 4.4, u, w: 5.12, h: 1.6, ry: sg > 0 ? -Math.PI / 2 : Math.PI / 2}); B(M.dark, sg * (HALL_W - .08), sg * (HALL_W - .06), y0 + 3.57, y0 + 4.83, u - 2.6, u + 2.6);}}
    // 广告灯箱：站名墙之间（黑框 + 发光画面）
    {let k = idx; for (const sg of [-1, 1]) for (const u of [-48, -24, 0, 24, 48]) {const A = ADS[k++ % ADS.length], R = reg(512, 288, drawAd(A, 512, 288));
      B(M.dark, sg * (HALL_W - .14), sg * (HALL_W - .06), y0 + 3.5, y0 + 5.0, u - 1.42, u + 1.42); SQ(R, {v: sg * (HALL_W - .15), y: y0 + 4.25, u, w: 2.67, h: 1.5, ry: sg > 0 ? -Math.PI / 2 : Math.PI / 2});}}
    // 候车座椅：不锈钢座面 + 黑色椅腿，两排背靠背，中间一块主题色靠背板
    for (const u of [-54, -44, 44, 54, -34, 34]) {for (const sg of [-1, 1]) {const v = sg * .35; B(M.steel, v - .27, v + .27, y0 + .4, y0 + .46, u - 1.4, u + 1.4); B(M.steel, v - .27, v + .27, y0 + .46, y0 + .48, u - 1.4, u - 1.32); B(M.steel, v - .27, v + .27, y0 + .46, y0 + .48, u + 1.32, u + 1.4);
        for (const lu of [-1.15, 0, 1.15]) B(M.dark, v - .2, v + .2, y0, y0 + .4, u + lu - .04, u + lu + .04);}
      B(ACC, -.03, .03, y0 + .52, y0 + .9, u - 1.36, u + 1.36); for (const e of [-1, 1]) B(M.dark, -.05, .05, y0, y0 + .95, u + e * 1.38 - .04, u + e * 1.38 + .04); B(M.red, -.05, .05, y0 + .9, y0 + .95, u - 1.42, u + 1.42);}
    // 乘客信息屏（吊挂，两面）：往哪、下一班几分钟
    for (const sg of [-1, 1]) {const tk = st.tracks.find(t => t.side === sg), to = bayFinish ? terminus(sg) : tk ? tk.toward.replace(/（.*）/, '') : '';
      const R = reg(512, 256, q => {q.fillStyle = '#0d1a2e'; q.fillRect(0, 0, 512, 256); q.fillStyle = LINE; q.fillRect(0, 0, 512, 44); q.textAlign = 'left'; q.textBaseline = 'middle'; txt(q, badge+' 号线 · 往 ' + to, 18, 23, 26, '#ffffff', 'bold', 470);
        txt(q, '站台', 24, 100, 34, '#9fd0ff', ''); q.textAlign = 'right'; txt(q, (sg<0?'1':'2')+' 站台', 488, 100, 54, '#ffd23a'); q.textAlign = 'left'; txt(q, '换乘', 24, 170, 30, '#9fd0ff', ''); q.textAlign = 'right'; txt(q, (transfer?transfer.no+' 号线':'—'), 488, 170, 40, '#ffffff');
        q.textAlign = 'center'; txt(q, '列车进站时请勿越过黄色安全线', 256, 228, 20, '#7f93ad', '');});
      for (const u of [-44, 0, 44]) {const v = sg * 4.6, yc = y1 - 1.35; B(M.steel, v - .02, v + .02, yc + .33, ySl(v), u - .3, u - .26); B(M.steel, v - .02, v + .02, yc + .33, ySl(v), u + .26, u + .3);
        B(M.dark, v - .62, v + .62, yc - .34, yc + .34, u - .06, u + .06); SQ2(R, {v, y: yc, u, w: 1.12, h: .56, ry: 0}, .065);}}
    // 出口吊牌（黑底黄字，两面）
    {const R = reg(768, 160, q => {q.fillStyle = '#17191b'; q.fillRect(0, 0, 768, 160); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#f2c21b'; q.font = `bold 84px ${FONT}`; q.fillText('⬆', 90, 82);
      txt(q, '出口 · 站厅', 400, 62, 56, '#f2c21b'); txt(q, 'Exit · Concourse', 400, 122, 30, '#ffffff', ''); q.fillStyle = '#2fbf6a'; q.fillRect(660, 30, 80, 100); q.fillStyle = '#fff'; q.font = `bold 56px ${FONT}`; q.fillText('⇡', 700, 82);});
      for (const u of [-28, 28]) {B(M.steel, -.02, .02, y1 - .95, yr - .3, u - .02, u + .02); SQ2(R, {v: 0, y: y1 - 1.3, u, w: 3.2, h: .667, ry: 0});}}

    // =================== 站厅层 ===================
    const c0 = HC, c1 = HC + (METRO_CLEARANCE ? 5.2 : 4), cr = c1 - .05, ce = c1 - .45, cSl = v => cr - (cr - ce) * Math.abs(v) / CW;
    for (const [u0, u1] of [[-CU, -20.6], [-8, 8], [20.6, CU]]) FLOOR(M.floor, -CW, CW, u0, u1, c0 + .006);
    for (const [u0, u1] of [[-20.6, -8], [8, 20.6]]) {FLOOR(M.floor, -CW, -2.4, u0, u1, c0 + .006); FLOOR(M.floor, 2.4, CW, u0, u1, c0 + .006);}
    for (const sg of [-1, 1]) {const dv = sg * CW, L = Math.hypot(CW, cr - ce); QD(M.ceil, [0, cr, -CU], [0, 0, 1], [dv / L, (ce - cr) / L, 0], 2 * CU, L, 1.2, 1.2);
      for (let u = -CU + 2; u <= CU - 1.99; u += 4) BEAM(M.rib, [0, cr, u], [dv, ce, u], .18, .22);
      for (const lv of [3.6, 8]) {const v = sg * lv; B(M.light, v - .13, v + .13, cSl(v) - .06, cSl(v) - .025, -CU + 1, CU - 1);}}
    B(M.red, -.2, .2, cr - .26, cr, -CU, CU);
    for (const u of [-14, 14, -26, 26]) for (const v of [-5.5, 5.5]) COL(v, u, c0, cSl(v), .4);
    // 两侧墙：搪瓷墙板 + 深色石材踢脚 + 线路橙腰带；+v 墙中间给线路图留洞，−v 墙中间是本站主题墙
    for (const sg of [-1, 1]) {const v = sg * (CW - .05), top = ce - .02, holes = sg > 0 ? [[-6.3, 6.3]] : [[-4.6, 4.6]];
      let u0 = -CU; for (const [h0, h1] of holes) {WALLQ(M.panel, v, c0 + .2, top, u0, h0, 1.5, 1); WALLQ(M.panel, v, c0 + .2, c0 + .9, h0, h1, 1.5, 1); WALLQ(M.panel, v, c0 + 3.1, top, h0, h1, 1.5, 1); u0 = h1;}
      WALLQ(M.panel, v, c0 + .2, top, u0, CU, 1.5, 1); B(M.granite, v - .03, v + .03, c0, c0 + .2, -CU, CU);
      for (const [a, b] of [[-CU, holes[0][0]], [holes[0][1], CU]]) B(M.line, sg * (CW - .1), sg * (CW - .08), c0 + 2.6, c0 + 2.78, a, b);}
    {const R = reg(1536, 512, q => {q.clearRect(0, 0, 1536, 512);
        if (bayFinish && st.no===1) stationPrint(q,T,idx);
        q.fillStyle = T.c; gable(q, T.el, 368, 40, 800, 150); q.fill(); q.fillStyle = T.c; q.fillRect(368, 170, 800, 300); q.fillStyle = '#f7f3ea'; q.fillRect(384, 186, 768, 268);
        q.strokeStyle = '#f3e9d6'; q.lineWidth = 6; gable(q, T.el, 400, 62, 736, 120); q.stroke();
        q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, st.name, 768, 290, 150, '#1b1b1d', 'bold', 700, KAI); txt(q, st.en, 768, 395, 40, '#4a4f55', '', 700);
        txt(q, '闽南筑韵 · ' + T.el + '形山墙 · ' + T.sub, 768, 440, 26, T.c, '', 700); q.fillStyle = '#f3e9d6'; q.font = `bold 44px ${KAI}`; q.fillText(T.el, 768, 140);});
      SQ(R, {v: -(CW - .1), y: c0 + 2.0, u: 0, w: 9, h: 3, ry: Math.PI / 2}); WALLQ(M.brick, -(CW - .075), c0 + .5, c0 + 3.5, -4.5, 4.5, 4, 2); B(M.dark, -(CW - .06), -(CW - .05), c0 + .45, c0 + 3.55, -4.6, 4.6);}   // 主题墙：工字砖底（真贴图）+ 中间山墙牌面
    {let k = idx + 2; for (const sg of [-1, 1]) for (const u of [-18, -11, 11, 18]) {const A = ADS[k++ % ADS.length], R = reg(512, 288, drawAd(A, 512, 288));
      B(M.dark, sg * (CW - .14), sg * (CW - .06), c0 + .85, c0 + 2.45, u - 1.5, u + 1.5); SQ(R, {v: sg * (CW - .15), y: c0 + 1.65, u, w: 2.84, h: 1.6, ry: sg > 0 ? -Math.PI / 2 : Math.PI / 2});}}
    // 闸机：白色机身（不挡玩法设计的扇门）+ 黑色顶板 + 线路橙腰线 + 两头蓝色刷卡区 + 端头绿色通行灯
    for (const gu of [-23, 23]) for (let k = 0; k <= 7; k++) {const v = -5.25 + k * 1.5;
      B(M.white, v - .2, v + .2, c0, c0 + 1, gu - .86, gu + .86); B(M.dark, v - .21, v + .21, c0 + 1, c0 + 1.05, gu - .88, gu + .88); B(M.line, v - .205, v + .205, c0 + .82, c0 + .87, gu - .87, gu + .87);
      for (const e of [-1, 1]) {B(M.blue, v - .13, v + .13, c0 + 1.05, c0 + 1.065, gu + e * .62 - .13, gu + e * .62 + .13); B(M.green, v - .07, v + .07, c0 + .88, c0 + .97, gu + e * .875, gu + e * .885);}
      B(M.dark, v - .1, v + .1, c0 + 1.05, c0 + 1.18, gu - .12, gu + .12);}
    // 售票机：白色机身 + 发光线路橙顶灯箱 + 触摸屏 + 投币 / 扫码 / 出票口
    for (const su of [-1, 1]) for (const v of [-8.8, -7.4]) {const u = su * 28, fu = u - su * .4, ry = su > 0 ? Math.PI : 0;
      B(M.white, v - .58, v + .58, c0, c0 + 1.88, u - .38, u + .38); B(M.lineLit, v - .6, v + .6, c0 + 1.88, c0 + 2.12, u - .4, u + .4); B(M.dark, v - .5, v + .5, c0 + 1.0, c0 + 1.66, fu - .01, fu + .01);
      B(M.blue, v - .42, v + .42, c0 + 1.06, c0 + 1.6, fu - su * .012, fu - su * .02); B(M.dark, v - .45, v + .45, c0 + .5, c0 + .9, fu - su * .02, fu + su * .02);
      B(M.green, v + .2, v + .36, c0 + .7, c0 + .82, fu - su * .03, fu - su * .025); B(M.steel, v - .36, v - .08, c0 + .62, c0 + .8, fu - su * .035, fu - su * .025); B(M.granite, v - .3, v + .3, c0 + .25, c0 + .38, fu - su * .06, fu);}
    // 出口 / 进站吊牌（站厅两头，两面：朝站厅中间写出口、朝端墙写进站）
    for (const su of [-1, 1]) {const refs = st.ENTS.filter(e => Math.sign(e.tu) === su).map(e => e.ref).join(' · ') || '—';
      const R = reg(768, 160, q => {q.fillStyle = '#17191b'; q.fillRect(0, 0, 768, 160); q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, '出口 Exit', 250, 80, 62, '#f2c21b'); q.fillStyle = '#f2c21b'; q.fillRect(470, 30, 270, 100); txt(q, refs, 605, 82, 54, '#17191b', 'bold', 250);});
      const R2 = reg(768, 160, q => {q.fillStyle = '#17191b'; q.fillRect(0, 0, 768, 160); q.textAlign = 'center'; q.textBaseline = 'middle'; logo(q, 80, 80, 48); txt(q, (st.deep?'出站 / '+link:transfer?'进站 · '+link:link), 380, 62, 56, '#ffffff'); txt(q, 'To Trains · '+st.connections.join(' / ')+' 号线', 380, 122, 28, '#9fd0ff', ''); txt(q, '▸', 690, 80, 70, LINE);});
      const u = su * 27, yc = c0 + 2.95; B(M.steel, -.02, .02, yc + .33, cr - .26, u - .02, u + .02);
      SQ(R, {v: 0, y: yc, u: u - su * .03, w: 3.2, h: .667, ry: su > 0 ? Math.PI : 0}); SQ(R2, {v: 0, y: yc, u: u + su * .03, w: 3.2, h: .667, ry: su > 0 ? 0 : Math.PI});}
    // 行进盲道：两头入口 → 闸机中间通道 → 绕过楼梯口栏杆 → 楼梯顶
    const TAC = (u0, u1, v0, v1) => {if (Math.abs(u1 - u0) >= Math.abs(v1 - v0)) QD(M.tact, [v0 - .15, c0 + .012, Math.min(u0, u1)], [1, 0, 0], [0, 0, 1], .3, Math.abs(u1 - u0), .3, .3);
      else QD(M.tact, [Math.min(v0, v1), c0 + .012, u0 + .15], [0, 0, -1], [1, 0, 0], .3, Math.abs(v1 - v0), .3, .3);};
    for (const su of [-1, 1]) {TAC(su * (CU - .3), su * 23.95, 0, 0); TAC(su * 22.05, su * 21.15, 0, 0); TAC(su * 21.3, su * 21.3, .15, -3.15); TAC(su * 21.45, su * 7.25, -3, -3); TAC(su * 7.4, su * 7.4, -2.85, -1.2);}

    // ---- 合并：按材质一个网格；图集一个网格 ----
    for (const [m, arr] of GEO) {const g = mergeGeometries(arr); if (!g) continue; const me = new THREE.Mesh(cutClearance(THREE, g, st.clearanceVolumes, [M.ceil, M.rib, M.red, M.light].includes(m)), m); me.receiveShadow = true; me.castShadow = false; me.userData.noToy = false; grp.add(me); calls++;}
    if (REG.length) {
      const AW = 2048; let x = 0, y = 0, row = 0; const items = REG.slice().sort((p, q) => q.h - p.h);
      for (const it of items) {if (x + it.w > AW) {x = 0; y += row; row = 0;} it.ax = x; it.ay = y; x += it.w; row = Math.max(row, it.h);}
      const AH = THREE.MathUtils.ceilPowerOfTwo(y + row), [c, g] = cv(AW, AH);
      for (const it of items) {g.save(); g.translate(it.ax, it.ay); g.beginPath(); g.rect(0, 0, it.w, it.h); g.clip(); it.draw(g); g.restore();}
      const t = freePix(ctex(c, false), '地铁标牌'), sm = new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .8, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .4}); sm.userData.toy = true;
      const arr = [];
      for (const {r, p} of QS) {const pg = new THREE.PlaneGeometry(p.w, p.h), uv = pg.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (r.ax + uv.getX(k) * r.w) / AW, 1 - (r.ay + (1 - uv.getY(k)) * r.h) / AH);
        pg.rotateY(p.ry || 0); pg.translate(p.v, p.y, p.u); arr.push(pg.toNonIndexed());}
      const me = new THREE.Mesh(cutClearance(THREE, mergeGeometries(arr), st.clearanceVolumes), sm); grp.add(me); calls++;
    }
    {const cg = clearanceCaps(THREE, st.clearanceVolumes); if (cg) {const cm = new THREE.MeshStandardMaterial({color: '#e9e7e2', roughness: .6, side: THREE.DoubleSide}); const me = new THREE.Mesh(cg, cm); me.name = 'entCap'; grp.add(me); calls++;}}   // 地编 12-10：出入口窄井补面
    embellishStation(ctx, st, LINE);
  };
  ctx.metroDeco = {get calls(){return calls;}};
}
