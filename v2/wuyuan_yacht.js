// 五缘湾帆船港。船首朝本地 +z；浮桥在右舷。舱底、后甲板和跳板共面，标高 2 米。
import {yachtCabin} from './finish_ocean.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';

const ivory='#fff9ed',trim='#c2d6df',chrome='#e8f5ff',ink='#193448',blue='#14516a',
  bronze='#c99252',oak='#b37544',walnut='#673621',canvas='#f9e7cf',lagoon='#1b989f';
const sections=[[-9.6,2.39,2],[-8.9,2.74,2],[-6.6,2.91,2],[-1,3,2],[4.8,2.88,2],[6.7,2.51,2.27],[8.6,1.6,2.42],[10.25,.08,2.58]];

// 近景栈桥、后甲板和内舱共用一张柚木纹理。按实体米数铺 UV，细缝随 mipmap 在远景消隐。
export function teak(T){
  const c=document.createElement('canvas');c.width=256;c.height=512;
  const g=c.getContext('2d');
  let seed=193;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  g.fillStyle='#734525';g.fillRect(0,0,256,512);
  for(let i=0;i<8;i++){
    const x=i*32;
    g.fillStyle=['#dfae7a','#d4a16c','#dbaa78','#dba36c'][i%4];
    g.fillRect(x+1,0,30,512);
    for(let n=0;n<80;n++){
      g.strokeStyle=n%3?'rgba(102,52,24,.056)':'rgba(255,236,188,.19)';
      const u=x+3+rand()*26,v=rand()*704-192;
      g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+rand()*4-2,v+69,u+rand()*3-1.5,v+180);g.stroke();
    }
    const t=30+Math.floor(rand()*452);
    g.fillStyle='#845332';g.fillRect(x,t,32,1.65);
    for(const a of [x+6,x+26])for(const h of [t-6,t+7])g.fillRect(a,h,2,2);
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  return map;
}

export function flooring(T,map){
  const pos=[],uv=[],idx=[];
  function rect(x,z,w,d,yaw=0,y=2.009){
    const q=pos.length/3,a=Math.sin(yaw),b=Math.cos(yaw);
    for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){
      pos.push(x+u*b+v*a,y,z-u*a+v*b);uv.push(u/1.46,v/4.5);
    }
    idx.push(q,q+1,q+2,q+1,q+3,q+2);
  }
  function mesh(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    const mat=new T.MeshBasicMaterial({map,toneMapped:false,depthFunc:T.LessDepth});
    mat.userData.noToy=true;
    return new T.Mesh(geo,mat);
  }
  return {rect,mesh};
}

export const cabinObstacles=[ // x1,x2,z1,z2
    [-2.8,2.8,-9.6,-8.44],[-2.72,-.94,-5.8,-5.56],[.94,2.72,-5.8,-5.56],
    [-2.22,-1.135,-4.53,-.81],[-.99,-.19,-3.48,-1.84],[1.33,2.27,-4.98,-.685],
    [-.714,.706,-.02,.21],[-.704,-.553,.08,4.69],[-.5,1.364,1.47,4.33],
    [-2.19,-.691,3.12,4.71],[1.406,2.2,3.85,4.68],[1.59,2.22,-6.52,-5.8],
  ];
export function hull(T,style,moving=false){
  const k=kitchen(T),b=k.box;
  const [coat,stripe]=[[ivory,'#1d485d'],['#265372','#d7a055'],['#e9f5fc','#28a4af']][style];
  for(let j=1;j<sections.length;j++)for(const s of [-1,1]){
    function vertex(i,w,y){
      const [z,r,h]=sections[i];return [w*s*r,h*y,z];
    }
    let a=vertex(j-1,0,-.43),d=vertex(j,0,-.43);
    for(const [w,y,c,f] of [[.66,-.13,ink,.81],[.9,.15,ink,1],[.923,.19,stripe,1],[.95,.47,coat,.75],[.97,.65,j>1&&j<7?ink:coat,1],[.99,.89,coat,1],[1,.94,stripe,1],[1,1,ivory,1],[.963,1,trim,.9],[0,1,'#ca945e',1]]){
      const p=vertex(j,w,y),q=vertex(j-1,w,y);k.panel([a,d,p,q],c,s>0?f:f*.92);a=q;d=p;
    }
    if(j===1)k.panel([[-2.39,2,-9.59],[2.39,2,-9.59],[2.11,-.41,-9.59],[-2.11,-.41,-9.59]],coat);
  }
  // 艉板和右舷登船板。舷窗让出中央入口。
  b(0,.55,-9.95,4.54,.22,1.08,ivory);b(0,.77,-9.95,4.4,.04,1.05,oak);
  if(!moving)b(-3.04,1.84,-7.22,1.35,.16,1.46,trim);
  b(0,2,-9.32,4.48,.42,.29,ivory);
  for(const s of [-1,1]){
    b(s*2.27,2,-.48,.16,.64,10.44,ivory);
    b(s*2.27,2.64,-.48,.16,.09,10.44,ink);
    b(s*2.27,4.19,-.48,.15,.21,10.44,ink);
    b(s*1.64,2,-5.68,1.31,.64,.12,ivory);
    for(const z of [-5.62,-2.72,.46,2.84,4.68])b(s*2.27,2.6,z,.15,1.65,.117,ink);
    b(s*.99,2,-5.68,.08,2.38,.1,ink);

    // 舷墙在进船处留足宽度
    b(s*2.63,2,-8.49,.18,.44,.93,ivory);
    b(s*2.74,2,-.99,.16,.45,10.87,ivory);
    b(s*2.74,2.45,-.99,.18,.043,10.87,oak);
  }
  b(2.76,2,-7.22,.17,.45,1.74,ivory);
  b(0,2,4.71,4.62,.82,.18,ivory);
  b(0,2.82,4.71,4.62,.08,.18,ink);
  b(0,4.22,4.29,4.64,.18,.24,ink);
  // 双层挑檐、流线硬顶和雷达拱架
  function cap(y,h,half,stern,bow,bevel,c){
    // 倒角硬顶。端部内收和艇艏方向一致，中央留天窗。
    for(const s of [-1,1]){
      const line=[[0,stern],[half-.58*bevel,stern],[half,stern+.55*bevel],
        [half,bow-bevel],[half-.35*bevel,bow-.29*bevel],[half-.91*bevel,bow],[0,bow]];
      for(let j=1;j<line.length;j++){
        const [u,v]=line[j-1],[r,z]=line[j];
        k.panel([[s*u,y,v],[s*r,y,z],[s*r,y+h,z],[s*u,y+h,v]],c,.64+.069*j);
        if(j>1&&j<line.length-1){
          k.panel([[0,y+h,v],[s*u,y+h,v],[s*r,y+h,z],[0,y+h,z]],c);
          k.panel([[0,y,v],[s*u,y,v],[s*r,y,z],[0,y,z]],c,.87);
        }
      }
    }
  }
  cap(4.37,.159,2.51,-6.79,4.81,.51,ivory);
  cap(4.529,.056,2.462,-6.75,4.765,.52,stripe);
  cap(4.585,.08,2.416,-6.69,4.71,.525,ivory);
  b(0,4.367,-.488,4.37,.021,10.023,'#f7e2c5');
  const top=style===1?1.01:1.63;
  cap(4.665,.27,1.56,-3.76,top,.88,ink);
  cap(4.935,.109,1.62,-3.815,top-.214,.88,ivory);
  for(const s of [-1,1]){
    b(s*.584,5.044,-.84,1.06,.029,2.81,'#276787');
    b(s*.584,5.073,-.84,1.059,.015,.075,trim);
    k.panel([[s*2.33,2.59,-5.81],[s*2.33,2.59,-5.39],[s*2.36,4.37,-4.64],[s*2.36,4.37,-5.31]],ivory);
    k.panel([[s*2.4,2.36,4.44],[s*2.4,2.36,5.89],[s*2.33,3.28,4.79],[s*2.33,3.38,4.44]],ivory);
  }
  for(const s of [-1,1])k.panel([[s*1.14,5,-3.49],[s*1.14,5,-2.43],[s*.8,6.07,-3.32],[s*.8,6.07,-3.84]],ivory);
  b(0,6.02,-3.61,1.74,.14,.78,ivory);
  k.tube(0,6.14,-3.59,.36,.31,ivory,9);
  if(style===2){
    b(0,5,-.64,.091,12,.095,trim);
    for(const s of [-1,1]){
      k.panel([[0,16.88,-.64],[0,16.88,-.60],[s*2.38,4.65,1.94],[s*2.38,4.65,1.9]],trim);
      b(s*.77,10.43,-.64,1.54,.054,.057,ivory);
    }
    k.panel([[0,16.87,-.59],[0,16.87,-.55],[0,2.5,9.79],[0,2.5,9.747]],trim);
    k.panel([[0,16.33,-.62],[0,16.77,-.62],[0,16.58,-1.87],[0,16.542,-1.87]],'#fb6643');b(0,6,-2.73,.19,.23,4.48,ink);
    k.panel([[0,6.22,-4.92],[0,6.22,-.66],[0,6.83,-.66],[0,6.57,-4.91]],ivory);
  }else b(.63,6.14,-3.65,.045,1.6,.045,trim);
  return k.mesh(true);
}

export function fittings(T,map,moving=false){
  const k=fitout(T,new T.Group(),'海湾会客厅'),{box:b,tube:t,oval:o,beam,sign}=k;
  const g=kitchen(T),lamp=kitchen(T),wood=flooring(T,map);
  wood.rect(0,-2.02,5.26,13.5);wood.rect(0,-8.95,4.46,.95);if(!moving)wood.rect(-3.16,-7.22,1.08,1.42);
  // 不锈钢立柱、系泊缆、护舷球与船首日光浴床
  for(const s of [-1,1]){
    for(let j=2;j<sections.length;j++){
      const [z,r,h]=sections[j],[Z,R,H]=sections[j-1];
      t(s*r*.948,h,z,.031,.86,chrome,6);
      if(j>2)for(const y of [.84,.57])beam(s*r*.948,h+y,z,s*R*.948,H+y,Z,.023,chrome,5);
    }
    for(const z of [-5,-1.25,3.29]){
      const x=s*3.05;
      beam(s*2.78,2.8,z,x,1.65,z,.017,ivory,5);
      o(x,1.31,z,.173,.51,.173,ivory);
      t(x,1.58,z,.15,.09,ink,7);t(x,1,z,.15,.09,ink,7);
    }
    b(s*1.32,2.397,6.31,1.04,.174,2.47,canvas);
    o(s*1.32,2.6,5.31,.48,.16,.22,lagoon);
    if(!moving&&s<0)for(const z of [-6.42,-8.02]){
      beam(-2.6,2.68,z,-3.62,2.68,z,.029,trim);
      for(const x of [-2.62,-3.55])t(x,1.94,z,.033,.74,trim,6);
    }
    b(s*1.32,2.095,6.31,1.045,.295,2.47,ivory);
    b(s*1.32,2.325,6.31,1.062,.026,2.53,bronze);
    // 弧边遮阳檐下的镶嵌木顶和阅读灯
    for(const z of [-4.6,-2.55,-.48,1.53,3.59]){
      t(s*1.34,4.347,z,.089,.022,bronze,8);
      lamp.tube(s*1.34,4.34,z,.063,.014,'#ffefbc',8);
    }
    t(s*2.56,2,-8.77,.04,.72,chrome,6);
    const len=10.28;
    g.box(s*2.27,2.695,-.46,.019,1.5,len,'#4698b6');
    g.box(s*1.59,2.64,-5.68,1.13,1.73,.02,'#86c6d3');
    for(const z of [-5.38,-2.89,.32,4.41]){
      for(let i=0;i<4;i++)b(s*2.11,2.64,z+i*.058,.091,1.64,.048,i%2?canvas:'#d5bb98');
    }
    b(s*2.15,2.61,-.45,.24,.08,10.13,oak);
    b(s*1.99,4.28,-.5,.39,.088,9.93,oak);
    lamp.box(s*1.78,4.282,-.5,.04,.025,9.93,'#ffe1a2');
    // 船艉靠背与开放式甲板，入口只在左边
    b(s*1.1,2.37,-8.79,1.98,.151,.59,canvas);
    o(s*.96,2.69,-9.09,1.09,.36,.17,ivory);
    o(s*1.54,2.68,-8.82,.31,.28,.14,lagoon);
    b(s*1.04,2.02,-5.7,.16,2.33,.18,oak);
  }
  g.panel([[-2.28,2.89,4.74],[2.28,2.89,4.74],[2.28,4.22,4.31],[-2.28,4.22,4.31]],'#3387a7');
  beam(-2.29,2.85,4.74,-2.29,4.27,4.29,.082,ink);
  beam(2.29,2.85,4.74,2.29,4.27,4.29,.082,ink);
  b(0,2,-8.86,4.12,.37,.58,walnut);
  if(!moving)sign(0,1.37,-9.61,2.4,.41,'W U Y U A N',ink,canvas,Math.PI);
  sign(0,4,-5.76,1.99,.32,moving?'白鹭号   •   海景客舱':'五缘湾   •   海景客舱',ink,canvas,Math.PI);
  b(0,3.98,-5.69,2.14,.37,.12,oak);
  k.plant(1.92,2,-6.21,.95);
  for(let i=-4;i<=4;i++)b(.125*i,4.33,-.46,.112,.04,9.96,i%2?oak:'#cd914a');
  // 沙龙。嵌入式软包靠背、黄铜茶桌、陶盘、水果与马克杯
  b(-1.01,2.02,-2.66,2.05,.014,3.66,'#284358');
  b(-1.01,2.035,-2.66,1.96,.009,3.56,'#427584');
  for(let i=0;i<12;i++)b(-1.01,2.045,-4.29+i*.296,1.94,.004,.018,canvas);
  b(-1.67,2.03,-2.66,.95,.33,3.53,walnut);
  for(let i=0;i<4;i++){
    const z=-3.97+i*.865;
    b(-1.63,2.36,z,.95,.21,.85,canvas);
    o(-1.968,2.81,z,.19,.42,.48,ivory);
    if(i===0||i===3)o(-1.69,2.82,z,.15,.33,.34,i?lagoon:'#df985b');
  }
  for(const z of [-4.4,-.91])b(-1.6,2.45,z,.97,.33,.12,canvas);
  t(-.59,2.05,-2.63,.28,.06,walnut);t(-.59,2.11,-2.63,.078,.45,bronze);
  t(-.59,2.56,-2.63,.397,.085,oak,24,2.28);t(-.59,2.645,-2.63,.394,.014,ivory,24,2.27);
  t(-.58,2.659,-2.49,.216,.035,'#477486');
  for(let j=0;j<8;j++)o(-.58+Math.cos(2.4*j)*.127,2.759,-2.49+Math.sin(2.4*j)*.124,.067,.072,.067,['#e65831','#f9aa32','#91ad52'][j%3]);
  for(const z of [-3.18,-2.09]){
    t(-.57,2.66,z,.103,.016,trim);t(-.57,2.676,z,.07,.133,ivory);t(-.57,2.809,z,.064,.004,walnut);
  }
  // 面海吧台、饰面柜、咖啡机和水槽
  b(1.82,2.01,-2.81,.73,.9,4.18,walnut);
  for(let j=0;j<6;j++){
    b(1.45,2.12,-4.55+j*.679,.036,.76,.656,oak);
    b(1.419,2.79,-4.55+j*.679,.04,.034,.29,bronze);
  }
  b(1.79,2.91,-2.81,.87,.074,4.24,ivory);
  b(1.81,2.986,-1.41,.57,.017,.88,trim);
  b(1.81,3.004,-1.41,.48,.01,.72,'#548394');
  t(2.066,2.991,-1.9,.025,.365,trim);
  beam(2.066,3.356,-1.91,1.89,3.356,-1.58,.026,trim);
  b(1.935,2.985,-3.52,.34,.48,.59,ink);b(1.71,3.34,-3.52,.24,.16,.59,trim);
  b(1.71,2.985,-3.52,.24,.025,.56,ink);t(1.689,3.01,-3.52,.074,.132,canvas);
  for(let i=0;i<3;i++)t(1.78,2.985,-2.95+i*.21,.092,.223+i*.043,i%2?blue:bronze);
  k.plant(1.78,2.984,-4.53,.46);
  sign(1.336,2.61,-2.6,1.32,.235,'饮品   /   海湾下午茶',blue,ivory,-Math.PI/2);
  // 主卧与驾驶通道。舱门偏置，窗沿在床垫上方，海景不被实墙遮挡。
  b(.014,2,.09,1.37,2.37,.11,walnut);
  b(2.11,2,.09,.28,2.37,.11,walnut);
  b(-.634,2,2.4,.114,2.37,4.57,walnut);
  sign(.014,3.46,.022,1.31,.249,'←  海景卧室',blue,canvas,Math.PI);

  b(.428,2,2.9,1.75,.36,2.77,walnut);
  b(.428,2.36,2.9,1.8,.208,2.81,ivory);
  b(.428,2.57,2.45,1.85,.12,1.96,canvas);
  for(let i=0;i<10;i++)b(.426,2.693,1.66+.037*i,1.86,.016,.04,i%3?blue:lagoon);
  for(const x of [-.018,.869])o(x,2.7,3.91,.457,.17,.34,ivory);
  b(.428,2,4.48,1.86,.92,.125,oak);
  for(let i=0;i<10;i++)b(-.38+i*.18,2.52,4.39,.17,.45,.12,canvas);
  b(1.784,2,4.25,.688,.65,.67,oak);b(1.784,2.65,4.25,.704,.034,.68,ivory);
  t(1.78,2.69,4.2,.068,.336,bronze);
  lamp.tube(1.78,2.995,4.2,.173,.236,'#ffda8c',12);
  b(1.78,2.138,3.902,.601,.209,.038,walnut);
  b(1.78,2.433,3.902,.601,.153,.038,walnut);
  for(const y of [2.223,2.506])b(1.78,y,3.862,.235,.022,.049,bronze);
  for(const x of [-.452,1.307])b(x,2.324,2.48,.055,.249,2.94,canvas);
  for(let j=0;j<11;j++)b(.424,2.258,1.409+j*.222,1.849,.056,.211,j%2?walnut:oak);
  for(const z of [.38,.51,.64,.77,4.19,4.32,4.45])b(-.538,2,z,.08,2.359,.079,oak);
  // 嵌入隔墙的海湾装饰画，近看可见帆影与金色日落
  b(-.548,3.13,2.66,.062,1.013,1.83,bronze);
  b(-.511,3.185,2.66,.029,.9,1.727,'#f7e3c2');
  b(-.491,3.222,2.66,.013,.801,1.639,'#95d1e4');
  b(-.481,3.222,2.66,.014,.277,1.639,blue);
  o(-.465,3.793,2.269,.009,.157,.157,'#ffbf56',12);
  for(const z of [2.55,2.99]){
    k.panel([[-.455,3.53,z-.16],[-.455,3.53,z],[-.455,3.92,z],[-.455,3.89,z-.012]],ivory);
    k.panel([[-.455,3.53,z+.14],[-.455,3.53,z+.017],[-.455,3.83,z+.017],[-.455,3.81,z+.031]],'#e67645');
    b(-.453,3.484,z,.023,.029,.299,walnut);
  }
  // 驾驶台和舵轮
  b(-1.47,2.031,3.78,1.39,1.024,.928,blue);
  b(-1.47,3.055,3.78,1.486,.079,1.004,oak);
  b(-1.47,3.134,3.949,1.394,.352,.14,ink);
  sign(-1.47,3.162,3.87,1.28,.269,moving?'EGRET     •     XIAMEN':'00.0 kn       ⚓       WUYUAN',blue,'#6bfceb',Math.PI);
  for(let i=0;i<12;i++){
    const f=i*Math.PI/6,a=f+Math.PI/6;
    const p=q=>[-1.47+.212*Math.sin(q),3.17+.212*Math.cos(q),3.21];
    beam(...p(f),...p(a),.025,walnut,6);
    if(i%4===0)beam(-1.47,3.17,3.21,...p(f),.021,trim,5);
    b(-1.997+i*.099,3.135,3.545,.035,.023,.067,i%2?ink:lagoon);
  }
  beam(-1.47,3.17,3.21,-1.47,2.94,3.54,.074,trim);
  b(-1.47,3.954,.722,1.39,.4,.124,oak);
  sign(-1.47,3.99,.65,1.25,.25,'驾驶台',blue,canvas,Math.PI);
  for(const z of [1,1.13,1.26,1.39,1.52,1.65,3.92,4.05,4.18])b(-.703,2,z,.052,2.36,.056,oak);
  b(-.717,3.162,2.799,.072,.758,1.174,bronze);
  b(-.762,3.197,2.799,.042,.69,1.113,ink);
  sign(-.792,3.308,2.799,1.066,.458,'X M N',blue,ivory,-Math.PI/2,moving?'LUJIANG    /    EGRET':'WUYUAN    /    MARINA');
  b(-1.465,2.172,3.295,1.31,.362,.067,ink);
  for(let j=0;j<4;j++)b(-1.465,2.212+.068*j,3.252,1.202,.024,.035,trim);
  // 助航灯、右舷缆绳与系缆桩
  for(const s of [-1,1])lamp.box(s*2.472,4.481,3.782,.098,.132,.39,s>0?'#ec5734':'#17ce9c');
  if(!moving)for(const z of [-4,3.55]){
    const d=z<0?-1:1;
    beam(-2.741,2.457,z,-3.655,2.073,z+d*.89,.028,canvas,5);
    t(-3.663,2,z+d*.89,.075,.124,trim,6);
    b(-3.663,2.123,z+d*.89,.122,.051,.33,trim);
  }
  const glass=g.mesh(true);
  Object.assign(glass.material,{transparent:true,opacity:.235,depthWrite:false});
  const curtain=kitchen(T);
  for(let i=0;i<22;i++)curtain.box(2.047,2.739,.617+i*.175,.041,1.512,.178,i%2?canvas:'#c59f79');
  for(let i=0;i<16;i++)curtain.box(-.5+.167*i,2.888,4.303,.171,1.36,.044,i%2?canvas:'#c59f79');
  const close=yachtCabin();
  return {detail:[...k.flush().children,...(moving?close:[])],close,glass,lamps:lamp.mesh(true),deck:wood.mesh(),curtain:curtain.mesh(true)};
}

// 矩形分离轴检测，船体彼此留出护舷空间。只在相连的主港浮桥停船。
function overlaps(q,p){
  const dx=q.X-p.X,dz=q.Z-p.Z;
  for(const v of [q,p]){
    const u=v===q?p:q;
    const c=Math.abs(v.a*u.a+v.b*u.b),s=Math.abs(v.a*u.b-v.b*u.a);
    if(Math.abs(dx*v.a+dz*v.b)>10.65*(1+c)+3.27*s||
      Math.abs(dx*v.b-dz*v.a)>3.27*(1+c)+10.65*s)return false;
  }
  return true;
}
export function marina(ctx,group,north,segs,onPier,map){
  const T=ctx.THREE,boats=[];
  for(const p of segs.filter(p=>p.id>=59&&p.id<=144).sort((p,q)=>(q.id>=143)-(p.id>=143))){
    const count=Math.floor(p.L/22.1);
    for(let i=0;i<count;i++)for(const s of [1,-1]){
      const t=p.L*(i+.5)/count;
      const X=p.x+p.a*t+s*p.b*(p.r+3.49),Z=p.z+p.b*t-s*p.a*(p.r+3.49);
      const a=s*p.a,b=s*p.b,yaw=Math.atan2(a,b);
      const world=(x,z)=>[X+x*b+z*a,Z-x*a+z*b];
      const q={X,Z,a,b,yaw,world,pier:p.id};
      if(boats.some(v=>overlaps(q,v)))continue;
      if([-10,-7,-4,0,4,7,10].some(d=>onPier(...world(0,d),3.13)||
          [-3,0,3].some(h=>north.height(...world(h,d))>0)))continue;
      q.matrix=new T.Matrix4().makeRotationY(yaw).setPosition(X,0,Z);
      q.style=boats.length%7===2?2:boats.length%3===1?1:0;
      boats.push(q);
    }
  }
  // 一份静态船壳，近景才绘制装潢。船只不移动，只在相机移位后更新实例。
  const near=[],detail=fittings(T,map);
  function batch(m,list,limit,show){
    if(!list.length)return;
    const f=new T.InstancedMesh(m.geometry,m.material,list.length);
    f.name=m.name||'五缘湾 · 游艇';
    if(limit){f.frustumCulled=false;f.count=0;near.push({f,limit,show,list});}
    else list.forEach((q,j)=>f.setMatrixAt(j,q.matrix));
    group.add(f);return f;
  }
  for(let i=0;i<3;i++)batch(hull(T,i),boats.filter(q=>q.style===i));
  for(const m of detail.detail)batch(m,boats,63);
  for(const m of detail.close)batch(m,boats,23);
  batch(detail.glass,boats,186);batch(detail.deck,boats,92);
  batch(detail.curtain,boats,62,q=>q.closed);
  const lamps=batch(detail.lamps,boats,87);
  function addPiles(posts){
    const pole=kitchen(T),lamp=kitchen(T);
    pole.tube(0,-.45,0,.156,2.91,'#f4f5ec',7);
    for(const [y,r,h] of [[1.86,.182,.19],[2.44,.175,.085],[2.76,.175,.07]])pole.tube(0,y,0,r,h,'#21415e',7);
    lamp.tube(0,2.52,0,.147,.241,'#ffe5a8',7);
    batch(pole.mesh(true),posts,210);
    batch(lamp.mesh(true),posts,210);
  }
  let lastX=Infinity,lastZ=Infinity,lastY=Infinity;
  function update(p,n){
    if((p.x-lastX)**2+(p.z-lastZ)**2+(p.y-lastY)**2>3){
      lastX=p.x;lastZ=p.z;lastY=p.y;
      for(const {f,limit,show,list} of near){
        f.count=0;
        for(const q of list)if((!show||show(q))&&(p.x-q.X)**2+(p.z-q.Z)**2+p.y*p.y<limit*limit)f.setMatrixAt(f.count++,q.matrix);
        if(f.count)f.instanceMatrix.needsUpdate=true;
      }
    }
    for(const {f} of near)if(f!==lamps)f.material.color.setRGB(1-.15*n,1-.29*n,1-.41*n);
    if(lamps)lamps.material.color.setRGB(1,1,1);
  }

  function locate(X,Z){
    if(X<8410||X>8870||Z< -10590||Z> -9540)return;
    for(const q of boats){
      const dx=X-q.X,dz=Z-q.Z;if(Math.abs(dx)>11||Math.abs(dz)>11)continue;
      const x=dx*q.b-dz*q.a,z=dx*q.a+dz*q.b;
      if((Math.abs(x)<2.95&&z>=-9.6&&z<=4.85)||(x>=-3.73&&x<0&&z>-8&&z< -6.44))return {q,x,z};
    }
  }

  function blocked(X,Z,Y){
    if(Y<.9||Y>4.72)return false;
    const point=locate(X,Z);if(!point)return false;
    const {x,z}=point;
    if(Y>2.74&&z> -6.39)return true;
    if(z> -5.69&&(Math.abs(x)>2.125||z>4.53))return true;
    if(x>2.46||(x< -2.48&&(z< -7.95||z> -6.48)))return true;
    for(const [x1,x2,z1,z2] of cabinObstacles)if(x>x1&&x<x2&&z>z1&&z<z2)return true;
    return false;
  }
  function inside(p){
    if(!p||p.y<1||p.y>4.62)return false;
    return !!locate(p.x,p.z);
  }
  function target(p){
    if(!p||p.y<1.26||p.y>3)return;
    const point=locate(p.x,p.z);if(!point)return;
    const {x,z,q}=point;
    const serve=(n,price,st,mins,cd,id)=>{
      if(id)return ctx.tablePlay.eat({n,p:price,where:'五缘湾游艇',st,mins,cd,id});
      const r=ctx.game.consume({n,p:price,where:'五缘湾游艇',st,mins,cd,kind:'rest'});
      ctx.toast?.(n,r.ok?'经过 '+mins+' 分钟，体力 +'+r.gain:r.msg);
    };
    if(z>1&&x<-.64){
      const look=(a)=>{p.yaw=q.yaw+a;p.pitch=.018;};
      return {label:'驾驶台 · 环视泊位',f:()=>ctx.atlas.menu('驾驶台 · 系泊中','选择观景方向，当前游艇停靠在浮桥旁。',[
        ['船首海景',()=>look(0)],['右舷栈桥',()=>look(-Math.PI/2)],['回看客厅',()=>look(Math.PI)]])};
    }
    if(z>.37&&x>-.57)return {label:'海景卧室 · 休息',f:()=>ctx.atlas.menu('海景卧室','听一会海浪声，体力最多恢复 25 点。',[
      ['小憩 45 分钟',()=>serve('海景小憩',0,25,45,60)],
      [q.closed?'打开遮阳帘':'合上遮阳帘',()=>{q.closed=!q.closed;lastX=Infinity;}]])};
    if(z<-.37&&z> -5.48)return {label:'海景吧台 · 点餐',f:()=>ctx.atlas.menu('海景吧台','享用一份港湾下午茶。',[
      ['冰柠红茶 · 体力 +8   ¥12',()=>serve('冰柠红茶',12,8,8,15,'wy_tea'),{n:'冰柠红茶'}],
      ['鲜果拼盘 · 体力 +16   ¥24',()=>serve('鲜果拼盘',24,16,15,20,'wy_fruit'),{n:'鲜果拼盘'}]])};
    if(z< -6.05&&x> -1.67)return {label:'后甲板 · 吹海风',f:()=>{p.yaw=q.yaw+Math.PI;p.pitch=.035;serve('甲板看海',0,5,10,20);}};
  }
  ctx.surfaces.push((x,z)=>locate(x,z)?2:null);
  (ctx.blockers??=[]).push(blocked);
  if(ctx.atlas){
    const prev=ctx.atlas.local;
    ctx.atlas.local=()=>target(ctx.__P)||prev?.();
  }
  return ctx.yachtBay={group,boats,inside,update,target,locate,addPiles};
}
