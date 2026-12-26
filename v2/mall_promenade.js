import {wearWindow} from './retail_wear.js?v=1012';

// 三馆复用四套人台源模型。合批时翻转正面并按实际橱窗净深压缩 Z。
const mannequins=new WeakMap();
const oldDisplay=typeof location!=='undefined'&&new URLSearchParams(location.search).has('oldmallwear');
function dressForm(T,variant){
  let sets=mannequins.get(T);
  if(!sets){sets=[];mannequins.set(T,sets);}
  if(!sets[variant])sets[variant]=wearWindow(T,1.2,variant)?.geometry;
  return sets[variant];
}

// 商场近景。所有顶点均为建筑本地坐标，复用各馆原有的材质桶和楼体变换。
export function promenade(T, type, {put, vcM, trim, coveM}, L, E, stores) {
  const luxury = type === 'mixc', first = type === 'sm1';
  const brass = luxury ? '#bf995f' : '#abb9be', ink = luxury ? '#342d29' : '#253846';
  const cream = luxury ? '#f6e8d5' : '#f2f2ed', wood = luxury ? '#8e553a' : '#c09159';
  const sin = Math.sin, cos = Math.cos, tau = Math.PI * 2;
  const colors = new Map(), buffers = new Map();
  // 一次建立每种材质的顶点流，避免为每根细条、每件商品构造几何体。
  function face(mat, a, b, c, d, tint) {
    let bucket = buffers.get(mat);
    if (!bucket) buffers.set(mat, bucket = {p: [], col: []});
    const {p, col} = bucket;
    p.push(...a, ...b, ...c, ...a, ...c, ...d);
    if (mat === vcM) {
      if (!colors.has(tint)) colors.set(tint, new T.Color(tint));
      const {r, g, b: blue} = colors.get(tint);
      for (let i = 0; i < 6; ++i) col.push(r, g, blue);
    }
  }
  function finish() {
    for (const [mat, {p, col}] of buffers) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.length / 3 * 2), 2));
      if (col.length) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      put(mat, g);
    }
    buffers.clear();
  }
  // (u, h, v) 分别沿店面、向上、向走廊。三个馆的橱窗都以玻璃线为基准。
  function frame(x, y, z, tx, tz, nx, nz) {
    const p = (u, h, v) => [x + u * tx + v * nx, y + h, z + u * tz + v * nz];
    function panel(col, u, h, v, w, height) {
      const l = u - w / 2, r = u + w / 2;
      face(typeof col === 'string' ? vcM : col, p(l,h,v), p(r,h,v), p(r,h+height,v), p(l,h+height,v), col);
    }
    function flat(col, u, h, v, w, d) {
      const l = u - w / 2, r = u + w / 2;
      face(typeof col === 'string' ? vcM : col, p(l,h,v-d/2), p(l,h,v+d/2), p(r,h,v+d/2), p(r,h,v-d/2), col);
    }
    function block(col, u, h, v, w, height, d) {
      const mat = typeof col === 'string' ? vcM : col;
      const l = u - w / 2, r = u + w / 2, a = v - d / 2, b = v + d / 2, t = h + height;
      panel(col,u,h,b,w,height);
      panel(col,u,h,a,w,height);
      flat(col,u,t,v,w,d);
      flat(col,u,h,v,w,d);
      for (const i of [l,r]) face(mat,p(i,h,a),p(i,h,b),p(i,t,b),p(i,t,a),col);
    }
    return {p, panel, flat, block};
  }
  // 展示窗只有 43 厘米净深。背板到玻璃之间做成有侧面、台阶和灯楣的实体橱窗。
  // 只烘焙顾客实际能看到的商品面，复用店面的顶点色流。
  function display({p,block,panel,flat},u,w,height,cell,index){
    const seed=Math.abs(Math.floor(index));
    if(cell===7){
      const g=dressForm(T,seed%4);
      if(!g)return false;
      const {position, color}=g.attributes;
      const {p:vertices,col}=buffers.get(vcM);
      const scale=Math.min(1,(height-.78)/1.87);
      for(let k=0;k<(g.index?.count||position.count);k++){
        const i=g.index?g.index.getX(k):k;
        vertices.push(...p(u-scale*position.getX(i),.535+scale*position.getY(i),-.237-.59*position.getZ(i)));
        col.push(color.getX(i),color.getY(i),color.getZ(i));
      }
      panel(brass,u,2.62,-.392,w*.73,.03);
      return true;
    }
    const tones=['#55908a','#ecb468','#ba6552','#35608c','#cea8b3','#905674'];
    // 转台、灯罩、圆瓶采用六棱截面；背面与底面朝背板和层板。
    const spin=(a,h,r0,r1,d,c)=>{
      const q=(j,r,H)=>p(a+r*cos(j*tau/6),H,-.236+r*sin(j*tau/6));
      for(let j=0;j<6;j++)face(vcM,q(j,r0,h),q(j,r1,h+d),q(j+1,r1,h+d),q(j+1,r0,h),c);
      for(let j=0;j<2;j++)face(vcM,q(0,r1,h+d),q(5-j*2,r1,h+d),q(4-j*2,r1,h+d),q(3-j*2,r1,h+d),c);
    };
    for(let level=0;level<3;level++){
      const h=.55+level*.735;
      if(level){
        flat(cream,u,h,-.237,w,.34);
        panel(trim,u,h-.04,-.064,w,.04);
        panel(coveM,u,h-.062,-.085,w-.11,.019);
      }
      if(cell===10){
        // 真实厚度的书脊、烫金题签和横放书册。
        for(let k=0;k<6;k++){
          const a=u+w*(k-4.4)*.092, hei=.3+((k+seed+level)%4)*.045;
          block(tones[(seed+k+level)%6],a,h,-.251,w*.088,hei,.256);
          panel(cream,a,h+hei-.102,-.12,w*.045,.057);
          panel(brass,a,h+.042,-.119,w*.079,.013);
        }
        for(let k=0;k<3;k++){
          const a=u+w*.298+.015*(k%2);
          block(cream,a,h+k*.065,-.241,w*.296,.056,.223);
          flat(tones[(k+level)%6],a,h+.059+k*.065,-.241,w*.306,.241);
        }
        continue;
      }
      for(let j=-1;j<=1;j++){
        const a=u+j*w*.29,c=tones[(seed+level+j+1)%6],r=Math.min(.135,w*.091);
        if(cell===12){
          const W=j?.181:w*.236,H=j?.35:.298;
          block(brass,a,h,-.218,W+.055,.027,.21);
          block(ink,a,h+.024,-.23,W,H,.036);
          panel(c,a,h+.045,-.208,W-.027,H-.043);
          panel('#dfeff9',a,h+.078,-.206,W-.06,.021);
          panel('#182d3b',a,h+H-.015,-.206,.06,.013);
          if(!j)flat(ink,a,h+.029,-.155,W,.078);
        }else if(cell===13){
          // 香水瓶的切角瓶肩、压泵、瓶盖和正面标签。
          const ht=j?.205:.282;
          spin(a,h,r*.92,r,ht,c);
          spin(a,h+ht,r,r*.49,.058,c);
          block(brass,a,h+ht+.058,-.24,.066,.054,.068);
          block(j?ink:brass,a,h+ht+.11,-.24,.122,.072,.109);
          panel(cream,a,h+.066,-.23+r*.87,r*1.03,.098);
          panel(ink,a,h+.097,-.226+r*.87,r*.71,.013);
        }else if(cell===6||cell===11){
          spin(a,h,r*.64,r,.263,j?cream:c);
          spin(a,h+.263,r*1.08,r*1.08,.039,ink);
          panel(j?c:cream,a,h+.073,-.238+r*.87,r*.88,.11);
          if(cell===11)block(cream,a+.016,h+.302,-.237,.019,.155,.019);
        }else if([1,2,5,14].includes(cell)){
          spin(a,h,r*.78,r*1.12,.046,cream);
          if(cell===2){
            spin(a,h+.046,r*.84,r*.84,.127,'#d59557');
            spin(a,h+.173,r*.88,.041,.095,'#fff0cd');
            block('#bd4738',a,h+.268,-.225,.066,.061,.069);
          }else{
            spin(a,h+.046,r*.58,r,.116,cell===14?ink:c);
            spin(a,h+.162,r*.87,r*.87,.021,'#d77c34');
            block('#669043',a+.019,h+.183,-.237,.077,.044,.078);
          }
        }else if(cell===3||cell===8){
          block(cream,a,h,-.225,.196,.15,.159);
          if(cell===8){
            block(c,a,h+.15,-.2,.067,.274,.055);
            block(brass,a,h+.214,-.166,.15,.145,.049);
            panel(ink,a,h+.231,-.14,.117,.108);
            panel(cream,a,h+.28,-.138,.061,.009);
          }else{
            block(brass,a,h+.186,-.172,.294,.017,.138);
            for(const s of [-1,1])block(ink,a+s*.084,h+.161,-.099,.132,.087,.027);
          }
        }else if(cell===15){
          block(cream,a,h,-.237,.327,.048,.151);
          block(c,a,h+.048,-.237,.31,.082,.15);
          block(c,a-.067,h+.13,-.236,.183,.087,.15);
          for(let k=0;k<3;k++)panel(cream,a-.055+.035*k,h+.074,-.159,.014,.08);
        }else{
          block(c,a,h,-.236,.289,.22,.172);
          block(brass,a,h+.22,-.236,.163,.084,.047);
          panel(ink,a,h+.229,-.209,.11,.055);
          panel(cream,a,h+.113,-.147,.115,.028);
          if(cell===0)for(const s of [-1,1])block(ink,a+s*.051,h+.058,-.142,.037,.044,.024);
        }
      }
    }
    return true;
  }

  function windowBay(x, z, nx, nz, y, height, width, cell, index) {
    if (width < 5.8) return;
    const {p, panel, flat, block} = frame(x, y, z, nz, -nx, nx, nz);
    const side = (index + cell) % 2 ? -1 : 1, u = side * width * .323;
    const color = (luxury ? ['#234c48','#663d37','#27364e','#684c3f','#5b484a'] :
      ['#23617b','#b84b39','#407060','#985838','#374c79'])[(index + cell) % 5];
    // 展窗一侧，另一侧留出向店内的视线。
    const w = Math.min(1.76, width * .233);
    panel(color,u,.14,-.42,w,height-.32);
    flat(cream,u,.17,-.23,w,.36);
    for (const j of [-1,1]) {
      const a = u + j * w / 2;
      face(trim, p(a,.14,-.42),p(a,.14,-.06),p(a,height-.18,-.06),p(a,height-.18,-.42));
      panel(trim,a,.14,-.057,.042,height-.32);
    }
    panel(coveM,u,height-.27,-.127,w-.12,.053);
    panel(cream,u,.14,-.072,w,.41);
    panel(trim,u,.48,-.064,w,.071);
    flat(wood,u,.55,-.244,w,.36);
    // 保留旧版开关。新陈列不可用时仍有原来的商品。
    if (oldDisplay || !display({p,block,panel,flat},u,w,height,cell,index)) {
    if (cell === 7) {
      panel(trim,u,2.38,-.23,w,.047);
      for (let j = -1; j <= 1; j++) {
        const a = u + j * .425, top = j ? 2.2 : 2.33;
        const garment = [cream,wood,'#1d2734'][j+1];
        panel(trim,a,top,-.23,.028,2.4-top);
        for (const s of [-1,1]) {
          face(vcM,p(a,top,-.19),p(a+s*.225,top-.11,-.19),p(a+s*.24,top-.41,-.19),p(a,top-.36,-.19),garment);
          face(vcM,p(a,top-.35,-.19),p(a+s*.15,top-.38,-.19),p(a+s*.192,top-1.12,-.19),p(a,top-1.12,-.19),garment);
        }
        panel(brass,a,top-.5,-.182,.29,.035);
      }
    } else {
      const perfume = cell === 13 || cell === 8 || cell === 3;
      for (const h of [.55,1.34,2.08]) {
        if (h > .6) {
          flat(cream,u,h,-.235,w,.35);
          panel(trim,u,h-.045,-.056,w,.045);
          panel(coveM,u,h-.068,-.082,w-.11,.022);
        }
        for (let j = -1; j <= 1; j++) {
          const a = u + j*w*.277, ht = (j === 0 ? .39 : .28) + (h > 1.9 ? .04 : 0);
          const tint = [cream, '#d6a06c', '#92c1bd'][j+1];
          const r = perfume ? .105 : w*.113;
          face(vcM,p(a-r,h,-.138),p(a+r,h,-.138),p(a+r*.87,h+ht,-.138),p(a-r*.87,h+ht,-.138),tint);
          flat(tint,a,h+ht,-.24,r*1.74,.204);
          for (const s of [-1,1]) face(vcM,p(a+r*s,h,-.138),p(a+r*s,h,-.342),p(a+r*.87*s,h+ht,-.342),p(a+r*.87*s,h+ht,-.138),tint);
          panel(color,a,h+ht*.37,-.131,1.26*r,.069);
          if (perfume) panel(trim,a,h+ht,-.21,.107,.088);
        }
      }
    }
    }
    // 靠街的一面嵌入格栅灯箱，不往扶梯洞上方延伸。
    const e = -side * width * .395;
    panel(ink,e,.14,-.365,.72,height-.26);
    for (let j = -2; j <= 2; j++) panel(j ? wood : coveM,e+j*.131,.19,-.306,.066,height-.42);
  }

  // 主力店门洞维持原宽，轨道灯吊点落在店内吊顶上。
  for (const w of stores) {
    const {block, panel, flat} = frame(w.mx,w.y0,w.mz,w.tx,w.tz,w.nx,w.nz);
    const H = w.yg - w.y0, D = w.dh, ceiling = w.y1 - w.y0 - .03;
    for (const s of [-1,1]) {
      block(ink,s*(D+.13),0,.025,.16,H,.21);
      panel(coveM,s*(D+.13),.12,.136,.047,H-.26);
      flat(trim,s*(w.hw+D)/2,.022,.14,w.hw-D-.2,.18);
      for (let i=0;i<5;i++) {
        const u = s*(D+.35 + (w.hw-D-.72)*i/4);
        panel(w.spec.col[0],u,1.11,.017,.135,.066);
      }
      for (const v of [-.6,-3.88,-7.2]) block(trim,s*D*.68,H-.04,v,.026,ceiling-H+.04,.026);
      block(ink,s*D*.68,H-.13,-3.88,.095,.09,7.35);
      for (let i=0;i<6;i++) {
        block(trim,s*D*.68,H-.29,-.6-1.32*i,.18,.16,.18);
        flat(coveM,s*D*.68,H-.295,-.6-1.32*i,.14,.14);
      }
    }
    block(w.spec.col[0],0,H-.11,.12,2*D+.45,.115,.26);
    panel(coveM,0,H-.086,.254,2*D+.1,.036);
    flat(ink,0,.018,-.37,D*1.92,.72);
    for (let i=0;i<8;i++) flat(brass,0,.021,-.07-.082*i,D*1.88,.018);
  }
  // 门厅、连廊和扶梯湾的空白墙面，按原墙范围嵌入分层的山海浮雕。
  function coastalWall(x, z, y, normal, length, height, theme) {
    const {p, panel, block, flat} = frame(x,y,z,0,1,normal,0);
    const palette = [
      ['#23495f','#e1eee6','#9ec1c7','#538b9d','#28647d'],
      ['#67323c','#f5e2bc','#ceb29b','#b9795a','#91403c'],
      ['#352923','#edd9b3','#c9aa88','#8a6750','#60463e']
    ][theme];
    const W = length*.79, H = height*.64, bottom = .15*height;
    panel(palette[0],0,.04,.024,length,height-.1);
    block(trim,0,.1,.062,length,.09,.072);
    block(coveM,0,height-.21,.067,length-.14,.055,.073);
    panel(palette[1],0,bottom,.05,W,H);
    for (const d of [-1,1]) {
      for (let j=0;j<5;j++) block(j===0?trim:wood,d*(W/2+.06+j*length*.02),.22,.075,.061,height-.54,.098);
      block(trim,0,bottom+(d>0?H:-.051),.091,W,.051,.07);
    }
    // 日轮和远近三层山脊均在压边内，每层前后错开。
    const sun = t => p(-W*.22+cos(t)*H*.135,bottom+H*(.728+sin(t)*.135),.063);
    for (let i=1;i<23;i+=2) face(vcM,sun(0),sun(i*tau/24),sun((i+1)*tau/24),sun((i+2)*tau/24),'#df8d4d');
    for (let j=0;j<3;j++) {
      const v=.077+j*.016;
      const top = f => bottom+H*(.55-.15*j+.105*sin(f*8.6+j*3)+.041*cos(f*21+j));
      for(let i=0;i<36;i++) {
        const a=i/36,b=(i+1)/36,l=W*(a-.5),r=W*(b-.5);
        face(vcM,p(l,bottom,v),p(r,bottom,v),p(r,top(b),v),p(l,top(a),v),palette[j+2]);
        if (j===1) face(trim,p(l,top(a),v),p(r,top(b),v),p(r,top(b)+.035,v),p(l,top(a)+.035,v));
      }
    }
    for(let i=0;i<6;i++) {
      const u = W*(.032+.059*i), h = bottom + H*(.77+.08*sin(i*1.8)), r = H*(.058+.016*(i%3));
      for(const d of [-1,1]) face(vcM,p(u,h,.122),p(u+d*r*.49,h+r*.48,.122),
        p(u+d*r,h+r*.39,.122),p(u+d*r*.38,h+r*.21,.122),palette[0]);
    }
    flat(trim,0,.02,.34,length,.18);
    flat(palette[0],0,.02,.56,length,.17);
  }
  for (const side of [-1,1]) {
    if (first) {
      coastalWall(side*8,31.92,L[1],-side,8.16,6.74,0);
      for (let j=0;j<4;j++) coastalWall(68+2*side,.22+j*10.95,L[2],-side,10.87,3.72,(j+1)%2);
    } else if (!luxury) {
      coastalWall(side*4.4,21.39,L[0],-side,9.32,4.61,side>0?1:0);
      for (let k=0;k<4;k++) {
        coastalWall(side*12,-19.8,L[k],-side,14.62,4.61,(k+(side>0?1:0))%2);
      }
    } else {
      coastalWall(22+side*6.5,52.18,L[0],-side,10.41,10.96,2);
    }
  }

  // 中庭玻璃外沿的短花槽。每一簇在栏杆内侧，洞外的通行面保持原宽。
  function garden(x,y,z,tx,tz,nx,nz,w,phase) {
    const {p,block,panel} = frame(x,y,z,tx,tz,nx,nz);
    block(ink,0,.064,.18,w,.216,.36);
    block(wood,0,.104,.36,w,.15,.058);
    panel(trim,0,.218,.393,w,.04);
    panel(coveM,0,.083,.372,w-.09,.024);
    for(let i=0;i<22;i++) {
      const u=w*((i+.5)/22-.5), a=i*2.4+phase;
      const v=.193+.076*sin(a*3), h=.33+.27*sin(a);
      const d=.25*cos(a), b=.28*sin(a*1.3);
      const tip=p(u+d,.27+h,v+b), root=p(u,.27,v);
      const left=p(u+d*.42-.097,.28+h*.77,v+b*.54),right=p(u+d*.42+.097,.28+h*.77,v+b*.54);
      face(vcM,root,left,tip,right,['#38624a','#669564','#82a458','#285854'][i%4]);
      if(i%4===0) {
        const drop=.27+.16*sin(a);
        face(vcM,p(u-.048,.33,.308),p(u+.055,.33,.308),p(u+d*.45+.039,.21,.45),p(u+d*.45-.065,.21,.45),'#406646');
        face(vcM,p(u+d*.45-.07,.21,.45),p(u+d*.45+.055,.21,.45),p(u+d-.01,-drop,.49),p(u+d-.064,-drop+.13,.49),'#679350');
      }
    }
  }
  if(first) {
    for(const y of L.slice(2)) for(const d of [-1,1]) for(const z of [4.58,8.25,11.92])
      garden(d*4.6,y,z,0,1,-d,0,2.24,z+y);
  } else {
    const courts = luxury ? [[-15,-4,17,10.5],[22,30,7.5,6.5]] : [[0,0,11,11]];
    for(const [x,z,rx,rz] of courts) for(const y of L.slice(1)) {
      for(let i=0;i<12;i++) {
        const a=(i+.5)*tau/12;
        if (!luxury && (i%4 === 0 || i%4 === 1)) continue;
        const u=cos(a),v=sin(a), len=Math.hypot(rx*v,rz*u);
        if (luxury && Math.abs(u*rx) < 3.4) continue;
        garden(x+u*(rx-.034),y,z+v*(rz-.034),-rx*v/len,rz*u/len,-rz*u/len,-rx*v/len,rx<8?1.32:2.28,a+y);
      }
    }
  }
  // 统一按实际上下端位置建模，SM 二期中段扶梯反向，万象城的梯井稍窄。
  for (const e of E) {
    const run = first ? e.x1-e.x0 : e.z1-e.z0;
    const span = first ? e.z1-e.z0 : e.x1-e.x0;
    const direction = first ? 1 : luxury ? 1 : Math.sign(e.wh-e.wl);
    const {p, flat, block} = first ?
      frame(e.x0,L[e.k],(e.z0+e.z1)/2,1,0,0,1) :
      frame((e.x0+e.x1)/2,L[e.k],luxury ? e.z0 : e.wl,0,direction,luxury ? 1 : -direction,0);
    const rise = L[e.k+1]-L[e.k];
    for (const s of [-1,1]) {
      for (const v of [s*(span/2-.07),s*(span/2-1.73)]) {
        const offset = luxury ? 1.19 : 1.163;
        face(vcM,p(0,offset,v-.057),p(run,offset+rise,v-.057),p(run,offset+rise,v+.057),p(0,offset,v+.057),'#202731');
        for (const d of [-.059,.059]) {
          face(vcM,p(0,offset,v+d),p(run,rise+offset,v+d),p(run,rise+offset-.092,v+d),p(0,offset-.092,v+d),ink);
          face(coveM,p(0,.215,v+d),p(run,rise+.215,v+d),p(run,rise+.243,v+d),p(0,.243,v+d));
        }
      }
      for (let i=0;i<7;i++) block(trim,run*i/7,rise,s*span/2,.047,1.05,.052);
      const v = s*(span/2-.9);
      for (const end of [0,1]) {
        const a = end ? run+.61 : -.61, h = end*rise+.026;
        flat(trim,a,h,v,.89,1.48);
        for(let j=-4;j<=4;j++) flat(ink,a+j*.09,h+.005,v,.024,1.42);
        flat('#eab932',a+(end?-.39:.39),h+.009,v,.076,1.46);
        const up = (s<0 ? 0 : 1) === e.up;
        const x = a + (end ? .58 : -.58), dir = up ? 1 : -1;
        flat(up === (end === 0) ? '#167d68' : '#a6322a',x,h,v,.44,.72);
        for (const q of [-1,1]) face(vcM,p(x+.16*dir,h+.005,v),p(x-.065*dir,h+.005,v+.225*q),
          p(x-.162*dir,h+.005,v+.225*q),p(x+.063*dir,h+.005,v),cream);
      }
    }
  }

  return {windowBay, finish};
}
