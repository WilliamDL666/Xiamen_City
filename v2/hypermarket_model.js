// 经营用实体卖场。原点在正门，+Z 出门。货架、挂签、收银点与避障共用同一份平面。
import {crafted} from './finish_carve.js?v=1012';
import {freshCounter,aislePack,marketService} from './finish_market.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {CATALOG, DEPARTMENTS, BY_ID} from './life_catalog.js?v=1012';
import {features} from './hypermarket_price.js?v=1012';
const cream='#fff5dd', chalk='#fffcf0', steel='#a2b6b9',ink='#233947',brown='#99653f',wood='#d59d6c', brass='#f4ba57',tomato='#e44331',mint='#31847a',blue='#3178b5',green='#629340';
const lines=['田园鲜蔬','缤纷鲜果','鲜切肉类','海港水产','速冻食品','轻松料理','厨房调味','粮油米面','现制熟食','每日烘焙','休闲零食','酒水饮料','鹭岛伴手礼','个人护理','家庭清洁','烹饪厨具','温馨家居','宠物生活','智能数码','乳品鲜蛋'];
const colors=['#50884c','#d05635','#ae4643','#167e96','#3b6da1','#c8602a','#a54f2f','#8b6825','#b53a2d','#ad663d','#c5622a','#297d8b','#992e2c','#4d698c','#20796b','#704d3d','#964a63','#a26426','#304967','#5769a3'];
const items=DEPARTMENTS.map(d=>CATALOG.filter(o=>o.dept===d.id));
const layouts={
  huli:[0,1,10,12,9, 2,3,19,4,8, 5,7,6,11,13, 14,15,16,17,18],
  sm:[1,0,9,8,12, 11,10,19,2,3, 6,7,5,4,14, 13,18,17,16,15],
  mixc:[9,12,1,0,8, 3,2,5,19,11, 4,7,6,10,13, 15,16,14,18,17],
  wuyuan:[9,1,3,0,8, 12,2,19,5,4, 6,7,10,11,13, 17,14,15,18,16],
  lianban:[8,9,1,0,12, 2,3,5,19,4, 10,11,6,7,15, 17,13,14,16,18],
};
export function hyperLayout(s){
  const dx=(s.w-5)/5,dz=(s.d-15)/3;
  return layouts[s.id].map((dept,i)=>{
    const c=i%5,r=Math.floor(i/5), name=DEPARTMENTS[dept].n;
    const market=[0,1,2,3,8,9].includes(dept);
    const x=(c-2)*dx,z=-10-r*dz+(s.id==='mixc'&&c%2===0?.83:s.id==='lianban'&&c%2?-.68:0);
    const w=dx-(s.id==='huli'?4.7:2.45),d=s.id==='huli'?3.65:market?2.35:1.86;
    return {dept,id:DEPARTMENTS[dept].id,code:'ABCD'[r]+(c+1),x,z,w,d,name,goods:items[dept],title:lines[dept],bg:colors[dept]};
  });
}
export function makeTrolley(T,parent,pal,loaded=0){
  const k=fitout(T,parent,'购物车'),{box:b,tube:t,beam,oval:o}=k;
  const steel='#a7b7bb',frame='#536774';
  for (const x of [-.26,.26]) {
    for (const z of [-.36,.36]){
      o(x,.091,z,.05,.09,.089,ink);
      b(x-.009,.14,z-.04,.038,.1,.12,steel);
    }
    b(x,.2,0,.047,.04,.88,frame);beam(x,.2,-.37,x,1.01,-.49,.024,steel);
    beam(x,.21,.36,x,.55,-.4,.018,frame);
    for(let j=0;j<10;j++)b(x,.54,-.36+j*.08,.013,.31,.016,steel);
    for(let j=0;j<=3;j++)b(x,.51+j*.105,0,.022,.026,.8,j===3?pal:steel);
  }
  for (const z of [-.39,.39]){
    for(let j=0;j<7;j++) b(-.24+j*.08,.53,z,.013,.31,.013,steel);
    for(let j=0;j<4;j++)b(0,.51+j*.105,z,.54,.021,.017,j===3?pal:steel);
  }
  b(0,.51,0,.54,.028,.76,frame);b(0,.995,-.49,.63,.055,.062,pal);
  b(0,.55,-.3,.46,.21,.10,pal);
  if(loaded){
    b(0,.54,0,.42,.2,.38,wood);t(.14,.58,.2,.064,.39,green);t(.14,.97,.2,.036,.07,cream);
    b(-.14,.63,.16,.15,.28,.14,tomato);o(.04,.79,-.07,.13,.13,.1,'#83ae54');
    if(loaded>1){b(-.12,.8,-.06,.18,.23,.09,brass,.15);o(.12,.8,.076,.074,.27,.08,'#ecb552');}
  }
  return k.flush();
}
// 价签图集。每个货号一张，取货窗口和货架读相同单价。
function shelfTickets(T,parent,s){
  const c=document.createElement('canvas');c.width=2048;c.height=Math.ceil(CATALOG.length/12)*54;
  const g=c.getContext('2d'),pos=[],uv=[],idx=[],ids=new Map(CATALOG.map((o,i)=>[o,i]));
  let map,evening=false;
  function print(o,i,time=0){
    const sale=features(o,s.id,time);
    const x=i%12*170,y=Math.floor(i/12)*54;
    g.fillStyle=sale.evening?'#ffe48f':'#fff9e9';g.fillRect(x,y,170,54);g.fillStyle=ink;g.font='bold 20px "Microsoft YaHei",sans-serif';g.fillText(o.n,x+7,y+22,154);
    g.fillStyle='#c13323';g.font='bold 28px Arial';g.fillText('¥'+sale.eveningPrice,x+6,y+49,88);
    g.fillStyle=ink;g.font='16px "Microsoft YaHei",sans-serif';g.fillText('/'+o.unit,x+97,y+46,68);
  }
  CATALOG.forEach((o,i)=>print(o,i));
  function update(time){
    if(s.id!=='mixc')return;
    const discount=features(BY_ID.get('croissant'),s.id,time).evening;
    if(discount===evening)return;
    evening=discount;
    CATALOG.forEach((o,i)=>{if(o.dept==='deli'||o.dept==='bakery')print(o,i,time)});
    map.needsUpdate=true;
  }
  function label(o,x,y,z,w,side){
    const i=ids.get(o),l=i%12*170,r=Math.floor(i/12)*54,n=pos.length/3,h=w*.318;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x+(a-.5)*w*side,y+(b-.5)*h,z);uv.push((l+1+168*a)/c.width,1-(r+53-52*b)/c.height);
    }
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  const packs=[],pUV=[],pIndex=[];
  function pack(o,x,y,z,w,h,side,alongX=false){
    const i=ids.get(o),l=i%20*100,r=Math.floor(i/20)*(crafted?112:116),n=packs.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      if(alongX)packs.push(x,y+b*h,z-(a-.5)*w*side);else packs.push(x+(a-.5)*w*side,y+b*h,z);pUV.push((l+1+98*a)/2000,1-(r+(crafted?110-108*b:115-114*b))/(crafted?2016:2088));
    }
    pIndex.push(n,n+1,n+2,n,n+2,n+3);
  }
  function flush(){
    const pg=new T.BufferGeometry();
    pg.setAttribute('position',new T.Float32BufferAttribute(packs,3));pg.setAttribute('uv',new T.Float32BufferAttribute(pUV,2));pg.setIndex(pIndex);
    const pm=new T.TextureLoader().load(crafted?'../assets/ui/life/market_face1010.webp?v=1012':'../assets/ui/life/market_pack.webp?v=1012',()=>{pk.visible=true});
    pm.colorSpace=T.SRGBColorSpace;pm.anisotropy=4;
    const color=new T.MeshBasicMaterial({map:pm,toneMapped:false});color.userData.noToy=true;
    const pk=new T.Mesh(pg,color);pk.visible=false;pk.name='鹭岛精选 · 包装正面';parent.add(pk);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mat=new T.MeshBasicMaterial({map,toneMapped:false});mat.userData.noToy=true;
    const m=new T.Mesh(geo,mat);m.name='电子价签 · '+CATALOG.length+' 个货号';parent.add(m);
  }
  return {label,pack,flush,update};
}
function tileFloor(T,parent,s,obstacles){
  const c=document.createElement('canvas');c.width=2048;c.height=1536;
  const g=c.getContext('2d'),sx=c.width/s.w,sz=c.height/s.d;
  const industrial=s.id==='huli',boutique=s.id==='mixc',n=industrial?1.75:boutique?1.16:.88;
  g.fillStyle='#aaa9a4';g.fillRect(0,0,c.width,c.height);
  const fill=['#ffffff1a','#1336530c','#fff6da27','#c39a7518','#ffeed108'];
  for(let i=0;i<s.w/n;i++)for(let j=0;j<s.d/n;j++){
    const x=i*n*sx,y=j*n*sz;
    g.fillStyle=s.floor;g.fillRect(x+.69,y+.69,n*sx-.69,n*sz-.69);
    g.fillStyle=fill[(i*7+j*(3+i))%5];g.fillRect(x+.69,y+.69,n*sx-.69,n*sz-.69);
    g.strokeStyle='rgba(255,253,242,.65)';g.beginPath();g.moveTo(x+n*sx,y+.95);g.lineTo(x+.91,y+.95);g.lineTo(x+.91,y+n*sz);g.stroke();
    if(boutique){g.fillStyle='#bd8653';g.beginPath();g.moveTo(x+1,y+1);g.lineTo(x+6,y+1);g.lineTo(x+1,y+6);g.fill()}
    if(industrial){
      g.fillStyle='#50413170';for(const u of [-1,1])for(const v of [-1,1])g.fillRect(x+u*2,y+v*2,1.2,1.2);
    }
  }
  for(let i=0;i<24000;i++){
    g.fillStyle=i%2?'#ffffff28':'#30251514';g.fillRect((i*37)%2047,(i*i*73)%1531,1+i%2,1);
  }
  const lamp=(x,y,w,h,c)=>{
    g.save();g.translate(x,y);g.scale(w,h);
    const sh=g.createRadialGradient(0,0,0,0,0,1);
    sh.addColorStop(0,c);sh.addColorStop(1,'#fff7df00');g.fillStyle=sh;g.fillRect(-1,-1,2,2);g.restore();
  };
  for(let j=0;j<=10;j++){
    const x=(j-5)*(s.w-3)/10;
    for(let z=-3.6;z>-s.d+1;z-=4.8)lamp((x+s.w*.5)*sx,(s.d+z)*sz,.91*sx,3.58*sz,'#fffadb99');
  }
  const aisle=(u,z,w,d,co)=>{g.fillStyle=co;g.fillRect((u+s.w/2-w/2)*sx,(s.d+z-d/2)*sz,w*sx,d*sz);};
  for (const f of [-1,1]){
    const x=f*(s.w-5)/10;
    aisle(x,-s.d/2-2,1.72,s.d-6,s.logo+'24');
    for(const q of [-1,1])aisle(x+.84*q,-s.d/2-2,.069,s.d-6,s.logo+'77');
    for(let i=0;i<4;i++){
      const z=-9.92-i*(s.d-15)/3;
      g.save();g.translate((x+s.w/2)*sx,(s.d+z)*sz);g.scale(sx,sz);
      g.fillStyle='#fffcf1';g.beginPath();g.moveTo(0,-.55);g.lineTo(.55,0);g.lineTo(.15,0);g.lineTo(.15,.55);g.lineTo(-.15,.55);g.lineTo(-.15,0);g.lineTo(-.55,0);g.fill();g.restore();
    }
  }
  for(const [x,z,w,d] of obstacles){
    g.save();
    g.shadowOffsetX=.124*sx;g.shadowOffsetY=.104*sz;g.shadowColor='#391d17a0';g.shadowBlur=.73*sz;
    aisle(x,z,w,d,'#897363');g.shadowColor='#362c20ed';g.shadowBlur=.31*sz;aisle(x,z,w,d,'#735a4f');g.restore();
  }
  for(const f of [-1,1])for(let j=0;j<(industrial?3:2);j++){
    const x=f*(4.3+j*3.18);
    aisle(x,-4.96,1.94,3.22,'#83736655');
    aisle(x,-6.71,1.46,.09,s.logo);
    aisle(x,-6.83,1.46,.039,s.logo);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map,toneMapped:false});mat.userData.noToy=true;
  const mesh=new T.Mesh(new T.PlaneGeometry(s.w,s.d),mat);
  mesh.rotation.x=-Math.PI/2;mesh.position.set(0,0,-s.d/2);parent.add(mesh);
}


// 生鲜分格、热柜、恒温架与常温货架。标签正反两面都可读。
function department(k,s,zone,tickets){
  const {box:b,tube:t,oval:o,sign,turn,beam}=k;
  const {x,z,w,d,dept:i,goods,bg,code,title}=zone;
  const wh=s.id==='huli', sea=i===3, produce=i===0||i===1, fresh=i===2||i===8||i===9, cold=[2,3,4,5,19].includes(i);
  const top=wh?5.55:produce||fresh||sea?3.14:3.25;
  const shell=sea?'#195675':cold?'#36617c':wh?'#155384':s.rack;
  b(x,.013,z,w+.12,.014,d+.086,'#756654');
  b(x,.027,z,w-.06,.13,d-.08,ink);b(x,.15,z,w,produce||fresh||sea?.53:.09,d,shell);
  const signW=Math.min(w-.2,wh?6.6:4.75),lh=wh?1.18:.84;
  for (const f of [-1,1])b(x+f*signW*.38,top+lh,z,.035,s.h-top-lh,.035,ink);
  b(x,top-.04,z,signW+.16,lh+.08,.16,shell);
  for(const f of [-1,1])sign(x,top,z+f*.088,signW,lh,code+'   '+title,bg,chalk,f===1?0:Math.PI,'鹭岛生活   /   '+goods.length+' 款');
  if(!produce&&!fresh&&!sea){
    // 端架独立陈列，不从侧面看到库位背后的空腔。
    for(const f of [-1,1]){
      const x0=x+f*(w*.5+.028);
      b(x0,.056,z,.142,2.38,d,shell);
      sign(x0+f*.081,2.038,z,d*.91,.322,code+' · '+title,bg,cream,f*Math.PI/2);
      const cols=wh?5:3;
      for(let l=0;l<3;l++){
        const y=.222+l*.568;
        b(x0+f*.22,y,z,.35,.068,d,wood);
        for(let u=0;u<cols;u++){
          const p=goods[(u+l*cols)%goods.length],Z=z+d*((u+.5)/cols-.5);
          b(x0+f*.22,y+.069,Z,.28,.432,d/cols*.73,l%2?cream:bg);
          tickets.pack(p,x0+f*.362,y+.076,Z,.342,.417,f,true);
        }
      }
      if(wh)for(let level=0;level<2;level++){
        b(x0,2.54+level*1.08,z,.14,1.03,d,shell);
        for(let l=-1;l<=1;l++)tickets.pack(goods[level*3+l+1],x0+f*.096,2.621+level*1.08,z+l*.939,.74,.86,f,true);
      }
    }
  }
  if(wh&&!produce&&!fresh&&!sea){
    b(x,.17,z,w,2.24,.13,'#384c59');
    for(let j=0;j<=4;j++)for(const f of [-1,1])b(x+(j/4-.5)*(w-.11),.56,z+f*(d*.5-.10),.104,4.08,.105,'#275d86');
    for(let j=0;j<2;j++){
      b(x,2.5+j*1.09,z,w,.16,d,'#f5802f');
      for(let p=0;p<12;p++){
        const X=x+(p-5.5)*w/12,Y=2.66+j*1.09;
        b(X,Y,z,w/12-.04,.83,d-.11,p%4?'#c89a65':'#c19261');
        b(X,Y+.24,z,.085,.6,d-.10,'#e8ba84');
        for (const f of [-1,1]){
          b(X+.15,Y+.14,z+f*(d/2-.042),.21,.17,.027,cream);
          tickets.pack(goods[p%goods.length],X,Y+.143,z+f*(d/2-.027),.50,.57,f);
        }
      }
    }
  }else if(produce||fresh||sea){
    for(const a of [-1,1])b(x+a*(w*.5-.1),.58,z,.08,2.24,.08,s.rack);
    b(x,2.72,z,w+.05,.12,d*.64,wood);b(x,2.86,z,w+.15,.13,d*.7,bg);
    for(let j=0;j<16;j++)for(const side of [-1,1])b(x+(j-7.5)*w/16,2.57,z+side*(d*.32),w/16,.21,.15,j%2===0?cream:bg);
    for (let j=-1;j<=1;j++){
      const X=x+j*w*.31;
      t(X,2.27,z,.021,.44,ink);turn(X,2.18,z,[[0,.01,chalk],[.19,.02,cream],[.22,.04,brass],[.065,.21,wood],[0,.21,ink]],9);
    }
  }else{
    b(x,.23,z,w,2.12,.16,ink);
    for(const f of [-1,1])b(x+f*(w*.5-.02),.12,z,.09,2.18,d,shell);
    b(x,2.36,z,w,.16,d,bg);b(x,2.31,z,w,.051,d+.08,chalk);
  }
  if(produce||fresh||sea){
    b(x,.56,z,w,.36,d,sea?'#72bac9':cold?'#aecace':wood);
    if(sea){
      b(x,.89,z,w,.065,d-.1,'#a2deda');
      for(const f of [-1,1]){
        for(let j=0;j<12;j++){
          const X=x+(j-5.5)*w/12,Y=.68+(j%3)*.045,Z=z+f*(d*.5+.013);
          o(X,Y,Z,.142,.062,.021,j%3?'#c7ebef':'#fab758',6);b(X+.124,Y-.034,Z,.084,.082,.023,'#5192aa',.28);
          o(X-.085,Y+.018,Z+f*.014,.012,.012,.008,ink,4);o(X+.042,Y+.09,Z,.013,.018,.008,'#dcfaff',4);
        }
        for(let j=0;j<=4;j++)b(x+(j/4-.5)*w,.56,z+f*(d*.5+.02),.051,.44,.037,steel);
      }
    }
    freshCounter(k.root,s,zone);
    const nx=Math.ceil(goods.length/2),step=w/nx;
    goods.forEach((p,j)=>{
      const f=j<nx?1:-1,X=x+(j%nx-(nx-1)*.5)*step,Z=z+f*d*.25;
      b(X,.92,Z,step-.025,.12,d*.48,sea?'#315869':produce?'#ad7845':'#714933');b(X,1.02,Z,step-.066,.036,d*.48-.046,produce?'#645139':cream);
      if(!crafted)for(let l=0;l<6;l++){
        const a=X+(l%2-.5)*step*.43,v=Z+(Math.floor(l*.5)-1)*d*.13;
        const c=i===0?[tomato,green,'#97c343',cream,'#368552','#bf783a','#d6e6af','#306235','#b63424','#74ae51','#367e3c','#edb438','#c29b62','#ed823f','#863968','#554178','#b78855','#f4dcbb','#bfdb7c','#f4e4c4','#457a32','#e6a24b','#639058'][j]:[tomato,'#f2d583','#e47718','#e9c350','#eea839','#da434d','#af9739','#983a44','#623e80','#44805a','#e7937a','#b3945a','#3a4993','#eca849','#f0566b'][j%15];
        const R=Math.min(.125,step*.2);
        if(produce){
          if(/葱|黄瓜|胡萝卜|白萝卜|红辣椒|玉米|香蕉|紫茄/.test(p.n)){
            o(a,1.14,v,R*.77,.09,.185,c);o(a+.012,1.16,v+.135,.026,.025,.073,green,5);
          }else if(/豆腐/.test(p.n)){b(a,1.051,v,R*1.9,.175,.22,c);}
          else if(/叶|菜|兰花|九层塔/.test(p.n)){
            o(a,1.134,v,R*.69,.094,.132,'#bed38a',6);
            for(let n=0;n<3;n++)o(a+(n-1)*.055,1.196,v+(n%2-.5)*.11,R*.59,.148,.087,n%2?green:c,6);
          }else if(/葡萄|蓝莓|车厘子/.test(p.n)){
            for(let n=0;n<5;n++)o(a+.06*Math.sin(n*2),1.094+n*.023,v+.06*Math.cos(n*2),.056,.062,.068,c,6);
          }else{
            o(a,1.147,v,R,.116,.126,c,8);o(a+.03,1.26,v,.043,.024,.063,green,5);
          }
        }else if(i===2){
          b(a,1.06,v,step*.39,.053,.23,'#ffecdd');b(a,1.11,v,step*.32,.037,.2,[tomato,'#ee967e','#c55344'][j%3]);b(a+.018,1.14,v,.024,.014,.2,'#ffe0cc',-.18);
        }else if(sea){
          if(/蟹|龙虾|活虾/.test(p.n)){
            o(a,1.134,v,.096,.046,.093,'#e27752');
            for(const u of [-1,1]){
              o(a+u*.081,1.117,v+.089,.043,.036,.067,'#da503e',6);
              for(let n=-1;n<=1;n++)b(a+u*.103,1.091,v+n*.04,.071,.025,.022,'#bb4d36',u*n*.18);
            }
          }else if(/贝|蛤|蛎|鲍|丸|小管/.test(p.n)){
            o(a,1.11,v,.117,.055,.108,'#978573');o(a,1.134,v,.086,.051,.084,'#efd8a4');
          }else if(/三文鱼/.test(p.n)){
            b(a,1.06,v,.185,.064,.31,'#f2886a');
            for(let n=-1;n<=1;n++)b(a,1.124,v+n*.095,.179,.007,.018,cream,.23);
          }else{
            o(a,1.104,v,.075,.05,.139,[steel,'#8a99b1','#f38d69'][j%3]);o(a+.014,1.136,v+.082,.016,.017,.016,ink,4);b(a,1.053,v-.133,.098,.043,.063,steel);
          }
        }else if(j%4===3){
          t(a,1.06,v,R,.09,'#ce763e',9);t(a,1.14,v,R*.95,.044,cream);o(a,1.2,v,.048,.05,.047,tomato);
        }else{
          o(a,1.15,v,R,.093,.14,[wood,'#da8d3f','#ba6733','#f5be66'][j%4]);
          for(const l of [-1,1])b(a,1.228,v+l*.048,R*1.21,.012,.021,cream,.23);
        }
      }
      for(const u of [-1,1])b(X+u*(step*.5-.015),1.012,Z,.018,.078,d*.47,brown);
      if(!sea)tickets.pack(p,X,.39,z+f*(d*.5+.017),Math.min(.34,step-.015),.39,f);
      tickets.label(p,X,.934,z+f*(d/2+.019),Math.min(step-.015,.35),f);
    });
    // 不锈钢称台
    b(x+w*.5-.5,.94,z,.77,.41,.56,steel);b(x+w*.5-.5,1.35,z,.77,.04,.59,chalk);b(x+w*.5-.5,1.39,z,.043,.27,.06,ink);b(x+w*.5-.5,1.62,z,.39,.18,.08,ink);
    sign(x+w*.5-.5,1.632,z+.042,.365,.15,'0.00','#273d3d','#affea3');
    return;
  }
  const glass=[4,5,19].includes(i),bottle=[6,11,14].includes(i),device=i===18;
  const count=Math.ceil(goods.length/4),span=(w-.2)/count;
  const coats=[bg,'#fcd284','#aae3db','#fcf3ce','#ef9f82',s.logo,'#bac9e0','#93bb75'];
  for(let row=0;row<4;row++){
    const y=.24+.518*row;
    b(x,y-.115,z,w,.12,d+.04,glass?'#bfdae0':s.rack);
    for(const f of [-1,1])b(x,y-.10,z+f*(d*.5+.021),w,.09,.025,cream);
    for(let j=0;j<count;j++){
      const O=goods[(row*count+j)%goods.length],C=x+(j-(count-1)*.5)*span;
      for(const f of [-1,1]){
        const n=Math.min(7,Math.max(3,Math.floor(span/(device?.38:.235))));
        for(let l=0;l<n;l++){
          const X=C+((l+.5)/n-.5)*span,Z=z+f*(d*.5-.19),c=coats[(row+j*3)%coats.length],rh=.29+(j*7+row)%5*.026;
          if(aislePack(k,O,X,y,Z,span/n*.88,rh,f,c,bg,tickets))continue;
          if(bottle) {
            const R=Math.min(.1,span/n*.44);
            turn(X,y,Z,[[R*.85,0,c,.72],[R,.035,c],[R,rh*.76,c],[R*.47,rh*.89,c],[R*.49,rh,cream],[0,rh,cream]],7);
            t(X,y+rh,Z,.036,.042,bg,6);b(X,y+.079,Z+f*(R*.94),R*1.32,.109,.012,cream);tickets.pack(O,X,y+.075,Z+f*(R+.002),R*1.38,.156,f);
          }else if(i===15&&row%2===0){
            t(X,y,Z,.1,.15,steel,9);t(X,y+.13,Z,.105,.028,ink,9);b(X,y+.13,Z+f*.15,.04,.032,.19,ink);
          }else{
            const wd=span/n*.88;
            b(X,y,Z,wd,rh,.26,c);
            b(X,y+.02,Z+f*.132,wd*.91,.061,.013,bg);
            b(X,y+rh*.39,Z+f*.136,wd*.71,rh*.42,.012,device?ink:chalk);
            tickets.pack(O,X,y+.041,Z+f*.145,Math.min(wd*.87,.35),rh-.069,f);
            if(i===19||i===13)t(X,y+rh,Z,.038,.05,bg,7);
          }
        }
        tickets.label(O,C,y-.064,z+f*(d*.5+.04),.32,f);
      }
    }
  }
  if(glass)for(let j=0;j<=Math.ceil(w/1.35);j++)for(const f of [-1,1]){
    const u=x+(j/Math.ceil(w/1.35)-.5)*w;
    b(u,.2,z+f*(d/2+.06),.048,2.2,.046,steel);
    if(j)b(u-.09,.81,z+f*(d/2+.108),.031,.57,.031,ink);
  }
}


function service(k,s,extras,tickets){
  const {box:b,tube:t,sign,plant,bench,turn,beam}=k, H=s.w/2,logo=s.logo;
  const count=s.id==='huli'?6:4;
  for(let j=0;j<count;j++){
    const self=j>=count/2,f=self?1:-1,x=f*(4.3+j%(count/2)*3.18),z=-4.97;

    // 分开的传送带、围边、扫码窗、扫码枪、刷卡机、打印机和装袋区。
    b(x,.019,z,1.41,.097,2.64,'#464c50');
    b(x,.112,z,1.29,.655,2.5,logo);b(x,.749,z,1.341,.079,2.58,ink);
    b(x,.831,z,1.39,.096,2.65,steel);b(x,.916,z,1.277,.071,2.55,'#dce6e4');
    for(const dir of [-1,1]){
      const u=x+dir*.651;
      b(u,.9,z,.044,.107,2.56,steel);
      b(u,.151,z,.024,.061,2.45,s.tint);
      b(u,.658,z,.027,.078,2.51,s.tint);
      b(u,.65,z+.11,.053,.06,1.92,steel);
      for(const side of [-1,1])t(u,.19,z+side*1.21,.042,.616,steel,7);
      for(let i=0;i<7;i++)b(u,.32,z+.49+i*.071,.027,.13,.038,'#526a78');
      sign(x,.27,z+dir*1.258,.86,.34,'0'+(j+1)+'  收银',logo,chalk,dir>0?0:Math.PI);
      b(x,.213,z+dir*1.257,1.26,.04,.022,s.tint);
    }
    // 排队地贴
    for(const n of [0,1]){
      const X=x-f*1.04,Z=z-.72-n*.64;
      t(X,.014,Z,.233,.014,n===0?logo:s.rack,18);
      for(const side of [-1,1])k.oval(X+side*.068,.03,Z,.042,.004,.085,cream,8);
    }
    b(x-.105,.978,z-.709,.80,.039,1.087,ink);
    for(let i=0;i<16;i++)b(x-.105,1.017,z-1.195+i*.064,.785,.007,.05,'#38444b');
    b(x-.09,.996,z+.163,.584,.04,.522,ink);
    b(x-.09,1.041,z+.16,.48,.011,.392,'#479394');
    b(x-.09,1.052,z+.16,.449,.009,.026,'#fa5047');
    b(x+f*.441,.986,z+.117,.088,.552,.086,ink);
    b(x+f*.361,1.408,z+.117,.495,.349,.137,ink);
    b(x+f*.479,.992,z-.359,.213,.054,.403,ink);
    b(x+f*.479,1.05,z-.394,.166,.012,.143,'#a7f5d7');
    for(let n=0;n<3;n++)for(let i=0;i<3;i++)b(x+f*.479+(i-1)*.055,1.051,z-.274+n*.047,.046,.012,.038,i===2&&n===2?tomato:steel);
    const g=x-f*.457;beam(g,.993,z+.627,g-.055,1.22,z+.661,.046,ink);
    b(g-.03,1.212,z+.658,.19,.09,.162,'#495c66');b(g-.03,1.243,z+.573,.17,.046,.021,tomato);
    b(x-f*.38,.975,z+.944,.258,.208,.28,'#f5f5f3');b(x-f*.38,1.18,z+.944,.218,.016,.025,ink);
    b(x-f*.38,1.184,z+.944,.163,.117,.01,cream);
    for(const dir of [-1,1]){
      sign(x+f*.361,1.442,z+.117+dir*.071,.438,.275,self?'扫码支付':'¥ 28.00',mint,chalk,dir===1?0:Math.PI);
      sign(x,2.41,z+.88+dir*.066,2.01,.62,'0'+(j+1)+'  '+(self?'自助结账':'人工收银'),self?mint:logo,chalk,dir===1?0:Math.PI);
    }
    b(x+f*.603,.93,z+.88,.049,1.88,.05,steel);
    t(x+f*.603,2.83,z+.88,.066,.162,'#51eb9f');
    // 送上皮带的实物和带把手的纸袋
    if(!self||j%2===1){
      b(x-.19,1.03,z-.66,.32,.134,.247,j%2?cream:brass,.14);
      t(x-.36,1.035,z-.995,.081,.284,j%2?green:tomato);
      t(x-.36,1.126,z-.995,.084,.113,cream);
      t(x-.36,1.32,z-.995,.039,.054,cream);
      for(let n=0;n<3;n++)k.oval(x+.021,1.12,z-.945+.17*n,.108,.093,.082,n%2?green:tomato);
      b(x+.085,.985,z+.893,.392,.441,.26,'#d9b27b');
      b(x+.085,1.411,z+.893,.368,.022,.244,'#815531');
      for(const a of [-1,1]){
        const Z=z+.893+a*.085;
        for(const d of [-1,1])b(x+.085+d*.114,1.43,Z,.012,.128,.012,brown);
        b(x+.085,1.55,Z,.228,.013,.012,brown);
        sign(x+.085,1.095,z+.893+a*.132,.34,.151,'鹭岛优选',s.logo,cream,a>0?0:Math.PI);
      }
    }
    extras.push([x,z,1.6,2.8]);
  }
  for (const f of [-1,1]){
    const dx=f*(H-4.2);
    plant(dx+f*2.7,0,-2,.91);
    bench(dx,0,-1.06,3.12,0,wood);
    b(dx,0,-4,5.5,.83,.9,logo);b(dx,.83,-4,5.62,.11,.95,cream);
    b(dx+1.31,.95,-4,.11,.32,.12,ink);b(dx+1.31,1.19,-4,.71,.43,.16,ink);
    sign(dx+1.31,1.22,-3.91,.66,.36,'欢迎',mint,chalk);
    b(dx,0,-5.68,5.45,2.2,.41,s.rack);
    for(let j=0;j<6;j++)for(let n=0;n<3;n++){
      const u=dx+(j-2.5)*.876;
      b(u,.14+n*.67,-5.452,.847,.64,.07,(n+j)%4?cream:s.tint);b(u+.31,.37+n*.67,-5.406,.035,.16,.03,steel);
    }
    sign(dx,2.32,-5.4,4.18,.65,f===1?'会员服务  ·  寄存':'客服  ·  送货到家',logo);
    extras.push([dx,-4,5.6,.92],[dx,-5.68,5.6,.48],[dx,-1.06,3.15,.68]);
    if(s.id==='huli'){
      for(let j=0;j<4;j++){
        const X=f*(19+j*5.6);
        b(X,.032,-4,4.85,.14,2.43,brown);
        for(let h=0;h<3;h++)for(let l=0;l<7;l++){
          const u=X+(l-3)*.67,v=.18+h*.49;
          b(u,v,-4,.64,.465,2.35,[logo,'#d19148','#a84433','#4c9883'][j]);
          b(u,v+.084,-4,.65,.073,2.36,cream);b(u,v+.23,-4,.32,.12,2.367,cream);for(const face of [-1,1])tickets.pack(s.layout[j].goods[l],u,v+.05,-4+face*1.186,.32,.372,face);
        }
        extras.push([X,-4,4.87,2.46]);
      }
    }
  }
  // 出入口引导闸、推车通道
  for(const f of [-1,1]){
    b(1.91*f,0,-2.5,.23,.94,1.61,steel);b(1.91*f,.94,-2.5,.25,.048,1.62,logo);
    b(1.91*f,.99,-2.18,.178,.028,.25,'#65d092');
    extras.push([1.91*f,-2.5,.26,1.68]);
  }
  sign(0,2.94,-.33,4.1,.78,'出口   EXIT',logo,cream,Math.PI);
  // 入口企划台，五处台面按售卖方式布置。
  for(const f of [-1,1])sign(0,2.81,-4.81+f*.04,3.75,.68,'晚餐灵感 · 菜谱导购',logo,cream,f===1?0:Math.PI,'先勾菜谱，沿标记拿取食材');
  for(const x of [-1.63,1.63])b(x,3.46,-4.81,.032,s.h-3.45,.032,steel);
  const ix=14.15,iz=-3.81;
  b(ix,.035,iz,4.29,.758,1.58,logo);
  b(ix,.091,iz,4.33,.131,1.62,s.rack);
  b(ix,.793,iz,4.42,.109,1.68,cream);
  for(const f of [-1,1]){
    sign(ix,.29,iz+f*.8,3.26,.411,({sm:'一周装  ·  家庭采购',mixc:'花与礼物  ·  19 时晚市',huli:'整箱饮品 · 送货预约',lianban:'便利早餐 · 双人净菜',wuyuan:'现称现切 · 保冷袋'})[s.id],logo,chalk,f===1?0:Math.PI);
    b(ix+2.07*f,.9,iz,.052,1.56,.052,steel);
  }
  b(ix,2.45,iz,4.46,.098,1.72,logo);
  for(let i=-8;i<=8;i++)b(ix+i*.255,2.4,iz,.25,.083,1.76,i%2===0?cream:s.tint);
  extras.push([ix,iz,4.46,1.72]);
  for(let i=-2;i<=2;i++){
    const u=ix+i*.802;
    if(s.id==='wuyuan'){
      if(i===2){
        b(u,.9,iz,.72,.126,.73,'#a4d3c4');b(u,1.026,iz,.67,.067,.61,steel);
        b(u,1.045,iz+.34,.062,.39,.066,ink);b(u,1.412,iz+.34,.568,.226,.114,ink);
        sign(u,1.436,iz+.278,.51,.171,'0.00 kg',ink,'#97f09f',Math.PI);
      }else if(i===1){
        b(u,.902,iz,.75,.052,1.21,wood);
        b(u-.18,.961,iz,.233,.036,.594,steel,.24);
        b(u-.073,.962,iz+.415,.093,.073,.32,ink,.24);
        for(let n=0;n<3;n++)k.oval(u+.205,.974,iz+n*.272-.35,.14,.047,.109,'#da8660',8);
      }else{
        b(u,.901,iz,.772,.12,1.22,steel);b(u,1.019,iz,.724,.026,1.162,'#b5ecec');
        for(let n=0;n<9;n++)k.oval(u+.24*Math.sin(n),1.085,iz+.52*Math.cos(n*1.3),.092,.053,.124,'#eeffff',5);
        k.seafood(u,1.044,iz);
      }
    }else if(s.id==='mixc'){
      if(i%2){
        t(u,.904,iz,.147,.35,'#e9cfac');
        for(let n=0;n<7;n++){
          const a=Math.sin(n*2.21)*.21,d=Math.cos(n*2.21)*.21;
          beam(u,1.226,iz,u+a,1.59+n*.021,iz+d,.012,green,5);
          k.oval(u+a,1.59+n*.021,iz+d,.113,.09,.112,[tomato,'#f88faa',cream][n%3],7);
        }
      }else for(let n=0;n<3;n++){
        b(u,.9+n*.218,iz,.67-n*.08,.212,.6, n%2?logo:wood);
        b(u,.9+n*.218,iz,.091,.222,.621,brass);
      }
    }else if(s.id==='lianban'){
      b(u,.901,iz,.746,.061,1.287,brown);
      for(let n=-1;n<=1;n++){
        if(i%2===0)k.tea(u, .968,iz+n*.369,n+3);
        else{
          t(u,.966,iz+n*.406,.204,.043,cream,14);
          k.oval(u,1.07,iz+n*.406,.16,.111,.143,'#ffdf9c',9);
        }
      }
    }else if(s.id==='sm'){
      for(let n=-1;n<=1;n++)for(let a=0;a<2;a++){
        const y=.903+.36*a;
        b(u,y,iz+n*.46,.766,.34,.431,a?s.tint:logo);
        tickets.pack(BY_ID.get(i%2?'tissue':'detergent'),u,y+.008,iz+n*.46-.218,.331,.317,-1);
        b(u,y+.185,iz+n*.46,.77,.05,.436,cream);
      }
    }else{
      b(u,.908,iz,.74,.14,1.176,s.rack);
      for(let n=-1;n<=1;n++)for(let j=-1;j<=1;j++){
        const X=u+j*.223,Z=iz+n*.363;
        t(X,1.047,Z,.103,.292,n%2?blue:mint);t(X,1.3,Z,.066,.146,cream);t(X,1.435,Z,.058,.061,brass);
        t(X,1.138,Z,.106,.113,cream);
      }
    }
  }
  // 后场现制工坊和试吃岛
  const z=-s.d+1.32;
  for(let j=0;j<5;j++){
    const x=(j-2)*((s.w-5)/5),w=(s.w-5)/5-1;
    b(x,0,z,w,.88,1.24,s.rack);b(x,.88,z,w,.12,1.27,cream);
    const name=['每日试吃','中式热厨','面包工坊','咖啡与果饮','海鲜加工'][j];
    sign(x,2.69,z-.86,4.2,.76,name,logo);
    for(let a=-2;a<=2;a++){
      const u=x+w*a*.17;
      if(j===1){
        t(u,1,z,.45,.13,ink);t(u,1.13,z,.41,.26,steel);t(u,1.39,z,.36,.014,'#b24c25');
        for(const f of [-1,1])b(u+f*.39,1.31,z,.23,.076,.12,ink);
      }else if(j===2){
        b(u,1,z,.91,.08,.92,brown);
        for(let l=-1;l<=1;l++)k.oval(u+l*.26,1.17,z,.114,.12,.37,'#de9949');
      }else if(j===3){for(let l=-1;l<=1;l++)k.tea(u+l*.22,1,z,l+2);}
      else if(j===4){k.seafood(u,1,z);}
      else if(!crafted){for(let l=-1;l<=1;l++){t(u+l*.33,1,z,.149,.032,cream);k.oval(u+l*.33,1.09,z,.08,.055,.08,tomato);}}
    }
    extras.push([x,z,w,1.3]);
  }
}
// 零食架前的补货车和周转箱与固定陈设合批。仅一件货物随理货员移动。
function restock(T,root,folk,s,extras,k){
  const area=s.layout.find(a=>a.id==='snack');
  const x=area.x+area.w*.29,z=area.z+area.d*.5;
  const u=x+.54,v=z+.98,{box:b,oval:o,sign}=k;
  for(const i of [-1,1])for(const j of [-1,1]){
    o(u+i*.285,.094,v+j*.185,.08,.084,.036,ink,7);
    b(u+i*.285,.14,v+j*.185,.037,.75,.037,steel);
  }
  for(let n=0;n<2;n++){
    const y=.18+n*.43;
    b(u,y,v,.734,.053,.533,s.logo);
    b(u,y+.053,v,.635,.229,.446,wood);
    b(u,y+.066,v,.08,.213,.453,cream);
    b(u,y+.251,v,.65,.042,.46,brown);
  }
  b(u+.286,.88,v,.046,.036,.423,s.logo);
  sign(u,.69,v+.227,.459,.155,'补  货',s.logo,cream);
  extras.push([u,v,.86,.68]);
  const parcel=fitout(T,root,'理货员 · 货品');
  parcel.box(0,0,0,.222,.287,.161,brass);
  parcel.box(0,.054,0,.225,.143,.164,s.logo);
  parcel.oval(0,.128,.083,.071,.053,.009,cream,7);
  const item=parcel.flush();
  const staff=folk.crowd(root,[{x,y:.022,z:z+.77,ry:1.6,v:13}]);
  const smooth=f=>{f=Math.min(1,Math.max(0,f));return f*f*(3-2*f)};
  return (clock,p)=>{
    if(Math.abs(p[0]-x)+Math.abs(p[1]-z)>27)return;
    const t=clock%7,turn=smooth((t-.65)/2.1)-smooth((t-4.1)/2.2);
    const angle=1.22+turn*1.95,X=x-turn*.56,Z=z+.78-turn*.22;
    staff.set(0,X,.022,Z,angle);
    item.visible=t<3.22;
    if(item.visible){
      const lift=smooth((t-.36)/1.3),reach=smooth((t-2.56)/.68);
      item.position.set(X+Math.sin(angle)*.463,.907+.38*lift+.047*Math.sin(turn*Math.PI),Z+Math.cos(angle)*.463-.25*reach);
      item.rotation.y=angle;
    }
  };
}
export function hyperHall(T,s){
  const root=new T.Group(),k=fitout(T,root,s.name+' · 室内'), {box:b,tube:t,beam,panel,sign}=k;
  root.name=s.name;root.userData.metroKeep=true;
  const {w,d,h}=s,H=w*.5,extras=[],tickets=shelfTickets(T,root,s);
  const wh=s.id==='huli',bout=s.id==='mixc',woodShop=bout||s.id==='lianban';
  const lid=(x,y,z,W,D,c)=>panel([[x-W/2,y,z-D/2],[x+W/2,y,z-D/2],[x+W/2,y,z+D/2],[x-W/2,y,z+D/2]],c);

  lid(0,h,-d/2,w+.12,d+.12,wh?'#bec7cf':bout?'#464445':s.id==='wuyuan'?'#c5d9df':'#ebe4d6');
  b(0,0,-d,w,h,.23,cream);
  for(const f of [-1,1]){
    b(f*H,0,-d/2,.22,h,d,cream);
    b(f*(H-.075),2.74,-d/2,.21,1.42,d,s.tint);
    b(f*(H-.078),0,-d/2,.21,.32,d,s.rack);
    b(f*(H*0.5+1.2),0,0,H-2.39,h,.2,cream);
    b(f*(H*0.5+1.2),2.58,-.1,H-2.39,1.29,.11,s.logo);
    sign(f*(H*.5+1.2),2.76,-.16,8.11,.91,s.name,s.logo,cream,Math.PI);
    for (let i=0;i<4;i++){
      const z=-10-i*(d-15)/3;
      sign(f*(H-.19),2.98,z,5.83,.91,['新鲜市集','每日优选','厨房食材','生活方式'][i],s.tint,ink,-f*Math.PI/2);
      for(let l=0;l<3;l++)b(f*(H-.316),.18,z+l*.45-.45,.3,1.84,.38,l%2?s.rack:s.tint);
    }
  }
  if(!s.direct){
    b(0,0,-.09,4.86,h,.18,'#68879b');
    for(let j=-1;j<=1;j++)b(j*1.51,0,-.2,.082,3.6,.082,steel);
    b(0,1.3,-.23,4.8,.16,.09,s.logo);
  }
  for(let i=0;i<d/2;i++){
    const z=-i*2-.68;
    if(i%2===0)b(0,h-.31,z,w,.31,.14,wh?'#63707b':s.rack);
    if(wh&&i%2===0)for(let j=-H;j<H-4;j+=4){
      beam(j,h-.33,z,j+2,h-.95,z,.05,steel);beam(j+2,h-.95,z,j+4,h-.33,z,.05,steel);
      b(j+2,h-1.01,z,4,.12,.13,'#607381');
    }
    if(woodShop)for(let l=-2;l<=2;l++) b(0,h-.11,z+.37*l,w,.13,.09,bout?'#916849':'#d8b28d');
  }
  for(let j=0;j<=10;j++){
    const x=(j-5)*(w-3)/10;
    for(let z=-3.6;z>-d+1;z-=4.8){
      const y=h-(wh?1.12:.44);
      b(x,y,z,.21,.09,4.4,steel);lid(x,y-.004,z,.2,4.32,'#fffffb');
    }
    
  }
  // 背墙冷藏标识、各店独有的顶面与货架装饰
  if(wh){
    for(let j=0;j<3;j++){
      const x=w*.3*(j-1);
      sign(x,h-3,-d+.17,17,1.64,['大包装 · 会员优选','山姆会员商店','生鲜 · 全程冷链'][j],s.logo);
    }
    for (let row=0;row<4;row++)for(const side of [-1,1]){
      const x=side*(H-1.77),z=-10-row*(d-15)/3;
      for(let lev=0;lev<3;lev++){
        b(x,.2+lev*1.46,z,2.3,.16,9,'#ee8139');
        for(let i=-3;i<=3;i++){b(x,.36+lev*1.46,z+i*1.24,2.28,1.2,1.19,wood);b(x,.52+lev*1.46,z+i*1.24,2.31,.27,.71,cream);tickets.pack(s.layout[row*5+2].goods[i+3],x-side*1.163,.59+lev*1.46,z+i*1.24,.77,.812,-side,true);}
      }
      for(let n of [-1,1])b(x+n*1.13,0,z,.14,4.89,.14,blue);
      extras.push([x,z,2.6,9]);
    }
  }else if(s.id==='wuyuan'||bout){
    for(let j=-2;j<=2;j++){
      const x=j*w*.17;
      k.turn(x,h-.79,-5.1,[[.92,.025,brass],[.92,.23,brass],[.77,.23,cream],[.77,.025,cream],[.92,.025,brass]],20);
      for(let n=0;n<6;n++)t(x+.85*Math.sin(n*Math.PI/3),h-.57,-5.1+.85*Math.cos(n*Math.PI/3),.018,.63,brass,5);
    }
  }
  // 让显卡剔除镜头背后的陈列，不管一排露出几种商品都只提交同一材质。
  for(let i=0;i<4;i++){
    const row=fitout(T,root,'货架 '+('ABCD'[i]));
    for(const zone of s.layout.slice(i*5,i*5+5))department(row,s,zone,tickets);
    row.flush();
  }
  service(k,s,extras,tickets);
  marketService(root,s);
  for (const f of [-1,1])for(let i=0;i<3;i++){
    const cart=makeTrolley(T,root,s.logo);cart.position.set(f*(2.68+i*.77),0,-1.1);cart.rotation.y=Math.PI;
  }
  extras.push([-3.45,-1.1,2.24,1.05],[3.45,-1.1,2.24,1.05]);
  const folk=makeFolk(T),supply=restock(T,root,folk,s,extras,k);
  k.flush();tickets.flush();
  const moving=[],npc=[];
  for(let i=0;i<4;i++){
    const Z=-10-i*(d-15)/3;
    for(let j=0;j<5;j++){
      const a=s.layout[i*5+j];
      if(i===3&&j===1||a.id==='snack')continue;
      const side=(i+j)%2?1:-1;
      npc.push({x:a.x+(j%2?1:-1)*a.w*.28,z:a.z+side*(a.d/2+.66),y:.028,ry:side>0?Math.PI:0,v:(i*6+j)%16,noWalk:true});
    }
    if(i>0)moving.push({x:i,z:Z+(d-15)/6+.08,y:.026,ry:0,v:3+i});
  }
  for(const x of [-4.3,-7.48]){npc.push({x:x-1.14,z:-4.63,y:.02,ry:1.55,v:13,noWalk:true});
    for(let r=0;r<2;r++)npc.push({x:x+1.07,z:-5.9-r*.92,y:.024,ry:.02,v:4+r+(x< -6?3:0),line:r});
  }
  // 靠近收银线和货架的柔化脚影。薄片抬离地板，避免镜头掠地时闪烁。
  const shadows=fitout(T,root,'地面接触影'),queue=[];
  for(const a of npc){
    if(a.line!=null){queue.push(npc.indexOf(a));continue}
    shadows.tube(a.x,.035,a.z,.385,.003,'#b8af9e',14,.69);
    shadows.tube(a.x,.039,a.z,.278,.003,'#948b80',14,.65);
    a.y=.04;
  }
  shadows.flush();
  const walking=folk.crowd(root,moving,'walk');
  const standing=folk.crowd(root,npc);
  const carts=[0,1,2].map(n=>makeTrolley(T,root,s.logo,n));
  carts.forEach(c=>c.visible=false);
  const block=s.layout.map(a=>[a.x,a.z,a.w+([0,1,2,3,8,9].includes(a.dept)?.18:.83),a.d+.22]).concat(extras);
  tileFloor(T,root,s,block);
  function solid(x,z){
    return block.some(([u,v,W,D])=>Math.abs(u-x)<W/2&&Math.abs(v-z)<D/2);
  }
  let clock=0;
  function tick(dt,p,taken,count,time=0){
    clock+=Math.min(dt||0,.1);
    tickets.update(time);
    if(p&&p[1]>-21){
      for(const i of queue){
        const a=npc[i],cycle=(clock+(a.x<-5?3:0)-a.line*.48+11)%11;
        const phase=Math.min(1,cycle/1.5,(11-cycle)/2.2);
        const ease=phase*phase*(3-2*phase);
        standing.set(i,a.x,.036,a.z+ease*.87,.02+ease*(a.line?-.12:-.75));
      }
    }
    if(p)supply(clock,p);
    moving.forEach((a,i)=>{
      const max=H-(wh?4:2.4),u=(clock*(.89+i*.1)+i*23)%(max*4);
      walking.set(i,max-Math.abs(u-2*max),a.y,a.z,u>2*max?-1.57:1.57);
    });
    const index=taken&&p?count===0?0:count<4?1:2:-1;
    carts.forEach((c,i)=>{
      c.visible=i===index;if(!c.visible)return;
      const [x,z,angle]=p,sn=Math.sin(angle),cs=Math.cos(angle);let r=1.04;
      while(r>.36&&(solid(x+sn*(r+.41),z+cs*(r+.41))||Math.abs(x+sn*(r+.41))>H-.37||z+cs*(r+.41)<-d+.43))r-=.09;
      c.position.set(x+sn*r,.018,z+cs*r);c.rotation.y=angle;
    });
  }
  return {root,solid,tick};
}


export function hyperFront(T,s){
  const root=new T.Group(),{w,d,h}=s,H=s.direct?w/2:22;
  const k=fitout(T,root,s.name+' · 正门'),{box:b,sign,beam,plant,tube:t}=k;
  root.name=s.name+' · 街景';root.userData.metroKeep=true;
  const wh=s.id==='huli',coast=s.id==='wuyuan';
  if(s.direct){
    b(0,-.61,-d/2,w+.24,.59,d+.24,'#959ca8');
    for(const f of [-1,1]){
      b(f*(H+.08),-.24,-d/2,.18,h+.31,d+.14,'#ced7db');
      b(f*(H+.19),4.9,-d/2,.1,h-4.8,d+.25,s.logo);
      for(let j=0;j<d-2;j+=3)b(f*(H+.25),0,-j,.16,h,.125,'#8a9bab');
      for(let j=0;j<6;j++)b(f*w*.24,h+.06,-d*(j+1)/7,w*.35,.38,1.76,steel);
    }
    b(0,-.28,-d-.04,w,h+.28,.17,'#ced7db');b(0,h,-d/2,w+.51,.28,d+.53,steel);
    b(0,h-.7,-d-.18,w,.8,.15,s.logo);
  }
  const top=s.direct?h:7.5;
  b(0,3.32,.07,H*2,top-3.14,.41,s.logo);
  for(let i=-Math.floor(H/.84);i<=Math.floor(H/.84);i++)b(i*.84,3.42,.28,.041,top-3.4,.11,wh?'#2478a7':s.rack);
  for(const f of [-1,1]){
    b(f*(H*.5+1.2),-.25,.04,H-2.4,3.68,.36,'#346178');
    b(f*(H*.5+1.2),1.14,.243,H-2.4,.29,.06,s.tint);
    for(let j=2.45;j<H;j+=1.92){
      b(f*j,-.12,.29,.095,3.62,.11,steel);
      if(j>4.37)b(f*(j-.96),2.87,.235,1.8,.34,.018,'#728fa0');
    }
    for(let j=6;j<H-1;j+=9.1){b(f*j,0,.42,.51,3.48,.49,'#e7e2da');b(f*j,0,.46,.63,.52,.63,'#858681');}
    b(f*5.1,0,.08,.13,3.2,.13,steel);
    b(f*3.72,.26,.35,2.4,2.81,.11,'#5891a5');b(f*3.72,1.23,.43,2.4,.15,.045,cream);
    plant(f*5.04,.06,1.33,1.15);
    for(let j=0;j<5;j++){
      const x=f*(2.47+j*.44);
      t(x,.01,2.45,.083,.68,steel);t(x,.59,2.45,.085,.075,brass);
    }
  }
  b(0,3.48,1.72,H*1.15,.21,3.64,'#d4dde2');b(0,3.63,3.48,H*1.15,.28,.13,s.tint);
  k.panel([[-H*.574,3.47,.3],[H*.574,3.47,.3],[H*.574,3.47,3.52],[-H*.574,3.47,3.52]],'#ebeff1');
  for(let j=-11;j<=11;j++){
    const x=j*H*.049;
    b(x,3.37,1.9,.09,.11,3.2,steel);
    if(j%2===0)t(x,3.3,2.84,.21,.082,cream);
  }
  b(0,3.93,.44,18.2,top-4.18,.15,s.logo);
  sign(0,4.24,.524,16.7,Math.min(top-4.5,3.84),s.name,s.logo,chalk,0,s.sub);
  for(const f of [-1,1])sign(f*1.19,2.95,.64,2.36,.46,f===1?'入口 IN':'出口 OUT',f===1?mint:tomato);
  if(!s.direct)b(0,0,.04,4.92,3.36,.21,'#244b64');
  if(coast)for(let j=-9;j<=9;j++){
    const ht=1.9+1.1*Math.sin(j*.7); b(j*1.64,ht+3.89,.36,.21,.15,.23,cream);
  }
  if(wh){
    for(const f of [-1,1]){
      sign(f*24,5.18,.49,13.2,1.8,f===1?'仓储会员店  /  CLUB':'会员服务  /  SERVICE',s.logo);
      for(let i=0;i<4;i++){
        const x=f*(6+i*4.9);
        b(x,-.098,6, .087,.043,5.68,chalk);b(x+f*2.4,-.09,4.13,2.31,.18,.2,ink);
      }
    }
    b(0,-.22,6.24,45,.113,6.37,'#73808c');
    sign(0,5.55,-d-.27,21,2.4,s.name,s.logo,chalk,Math.PI);
  }
  // 街边檐下铺装覆盖入口与驿站，盲道朝正门收口。
  b(0,-.42,1.762,31.25,.31,3.64,'#c1b9af');
  for(let j=-15;j<=15;j++)for(let i=0;i<4;i++)b(j,-.111,.45+i*.87,.99,.04,.858,(j+i)%3?'#dcd3c6':'#dddad3');
  for(let j=-2;j<=2;j++)b(-2.2+j*.069,-.07,1.735,.035,.021,3.46,'#e8ba5c');
  parcelStation(T,root,k,s);
  return k.flush().parent;
}

// 街面配送驿站。柜体和代收岗在正门外檐下，留出正中入口与沿街步道。
function parcelStation(T,root,k,s){
  const {box:b,tube:t,sign,plant,beam}=k,logo=s.logo,night='#233d51',light='#f0eee8',lime='#92d49b';
  b(9.56,-.31,1.69,6.3,.342,2.53,'#b9b9b3');
  for(let i=0;i<10;i++)b(6.75+i*.624,.031,1.72,.612,.01,2.4,'#e4dfd4');
  // 储物格由上到下分别为信件、冷藏食材、日用品和大件。
  b(8.45,.04,1.015,3.91,2.26,.73,night);
  b(8.45,.07,1.38,3.91,.12,.06,steel);
  for(let col=-3;col<=3;col++){
    const x=8.45+col*.548;
    let y=.225;
    for(const [i,dy] of [.51,.398,.33,.299,.269,.21].entries()){
      if(col||i===0){
        const surface=i===4?'#e8c477':i===2&&col<0?'#8bcfc6':light;
        b(x,y,1.394,.526,dy-.016,.036,surface);
        b(x-.193,y+dy*.47,1.42,.068,.026,.029,night);
        b(x-.193,y+dy*.47+.004,1.438,.046,.014,.009,(col+2*i)%3?lime:'#ed8e4e');
        const id=col+4+7*i;
        sign(x+.15,y+dy*.25,1.417,.173,.094,String(id).padStart(2,'0'),surface,night);
        if(i===0||i===2)for(let m=0;m<4;m++) b(x-.063+.042*m,y+.038,1.414,.025,.016,.016,steel);
      }
      y+=dy;
    }
  }
  b(8.45,.74,1.405,.526,1.492,.057,logo);
  b(8.45,1.297,1.459,.48,.55,.092,night);
  sign(8.45,1.345,1.51,.402,.173,'取件',mint,chalk);
  sign(8.45,1.515,1.51,.402,.285,'24h',chalk,night,0,'智能存取');
  b(8.45,1.141,1.486,.265,.079,.127,night);b(8.45,1.178,1.553,.164,.016,.012,tomato);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)b(8.365+i*.083,.853+j*.075,1.455,.061,.051,.023,cream);
  for(let j=0;j<3;j++)b(8.45,1.96+j*.06,1.443,.128,.018,.018,ink);
  // 右侧的门卫代收小窗、快件货架、封箱带和扫描台。
  const ax=11.52;
  b(ax,.04,.69,2.31,2.5,.19,night);b(12.59,.04,1.47,.12,2.51,1.63,logo);
  for(let i=0;i<4;i++){
    const y=.15+i*.554;
    b(ax,y,.996,2.12,.054,.466,'#b4906a');
    for(let j=0;j<5;j++){
      const x=ax-.81+j*.401,h=.27+.034*((j*2+i)%6);
      b(x,y+.054,1.004,.376,h,.393,(i+j)%2?'#d39d6b':'#bb8353');
      b(x,y+.055,1.004,.071,h+.005,.402,cream);b(x+.086,y+.143,1.207,.109,.085,.01,chalk);
    }
  }
  b(ax,.036,2.06,2.2,.83,.43,logo);
  for(let j=-7;j<=7;j++)b(ax+j*.135,.074,2.28,.047,.765,.046,s.rack);
  sign(ax,.343,2.31,1.73,.325,'门卫代收   /   SERVICE',logo);
  b(ax,.856,2.07,2.3,.091,.55,cream);
  b(ax+.68,.945,2.08,.302,.057,.215,steel);t(ax+.68,1.001,2.08,.039,.255,night);
  b(ax+.68,1.22,2.08,.471,.299,.086,night);
  sign(ax+.68,1.267,2.134,.419,.209,'请出示取件码',mint);
  b(ax-.742,.947,2.089,.425,.236,.362,wood);b(ax-.742,.947,2.089,.065,.24,.37,cream);
  for(const x of [6.49,10.408,12.59]){
    b(x,.041,1.333,.098,2.59,.176,steel);
    beam(x,2.074,1.38,x,2.713,2.438,.029,night);
  }
  b(9.56,2.262,1.384,6.24,.357,.187,logo);
  b(9.56,2.626,1.506,6.407,.084,1.982,night);
  b(9.56,2.699,1.506,6.407,.091,1.982,s.tint);
  b(9.56,2.586,2.369,6.1,.04,.132,cream);
  sign(8.45,2.283,1.486,3.797,.334,'鹭岛驿站    24h 自提柜',logo,chalk);
  sign(ax,2.283,1.486,2.175,.334,'人工服务窗',logo,chalk);
  plant(13.26,.015,1.147,.991);
  const folk=makeFolk(T);
  folk.crowd(root,[{x:ax-.035,y:.059,z:1.544,ry:.14,v:13,noWalk:true}]);
}
