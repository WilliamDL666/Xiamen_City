// 同一批街具远处沿用街区的合并网格，近处只追加零件。一个零件模板全城共享。
import * as T from 'three';
import {carve,crafted} from './finish_carve.js?v=1012';
import {repeatDetail} from './finish_transit.js?v=1012';
const {PI,sin,cos}=Math,steel='#a8bec1',dark='#253744',cream='#ffeecb',mint='#2c9892',blue='#175299',amber='#ffb049',silver='#deebec',red='#d33620',wine='#8f271f',brown='#8a4f31';
const sides=[-1,1];

export function clearShelters(ctx,stands){
  if(!crafted || !stands?.length)return;
  const cells=new Map(),key=(i,j)=>i*8192+j;
  for(const [x,z,a] of stands){
    const m={x,z,c:cos(a),s:sin(a)};
    for(let i=Math.floor((x-5)/24);i<=Math.floor((x+5)/24);i++)
      for(let j=Math.floor((z-5)/24);j<=Math.floor((z+5)/24);j++){
        const id=key(i,j);if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(m);
      }
  }
  const prev=ctx.noTree;
  ctx.noTree=(x,z,r)=>{
    const cell=cells.get(key(Math.floor(x/24),Math.floor(z/24)));
    if(cell)for(const o of cell){
      const dx=x-o.x,dz=z-o.z;
      if(Math.abs(dx*o.c-dz*o.s)<3.95 && Math.abs(dx*o.s+dz*o.c)<1.38)return true;
    }
    return !!prev?.(x,z,r);
  };
}

function bin(k){
  const {box:B,sign:S}=k;
  for(const a of sides){
    const x=a*.27,c=a<0?'#256ba9':'#3e515e';
    B(dark,x,.1,0,.503,.094,.508,.014);
    B(c,x,.777,0,.494,.291,.507,.023);
    B(silver,x,.907,0,.501,.024,.502);
    B(c,x,1.002,0,.501,.024,.509,.01);
    for(const t of sides){
      const z=t*.25;
      B(silver,x,.787,z,.389,.164,.021,.017);
      B(dark,x,.787,z*1.04,.355,.127,.019,.022);
      B('#7096a0',x,.845,z*1.082,.359,.019,.024);
      B(steel,x,.189,z,.446,.021,.017);
      S(x,.397,z*.97,.385,.136,a<0?'可回收物':'其他垃圾',a<0?'RECYCLE':'OTHER',c,'#ffffff',t>0?0:PI);
      k.line(silver,[[x-.062,.49,z],[x-.062,.56,z],[x+.062,.56,z],[x+.062,.49,z],[x-.062,.49,z]],.008);
      for(const v of [-1,0,1])B(silver,x+v*.032,.527,z,.01,.038,.012);
    }
  }
  B(dark,0,.493,0,.071,.907,.427);
}
function bench(k){
  const {box:B,line:L}=k;
  const slats=['#b86f3f','#d69155','#aa6035','#ce8852'];
  for(let i=0;i<4;i++){
    B(slats[i],0,.497,-.164+.109*i,1.724,.026,.098,.006);
    B(slats[(i+1)%4],0,.59+.1*i,-.179,1.714,.09,.028,.005);
    for(const a of sides)B(steel,a*.752,.59+.1*i,-.161,.021,.019,.014,.004);
  }
  for(const a of sides){
    const x=a*.754;
    B(dark,x,.34,-.209,.075,.602,.069);
    B(dark,x,.042,0,.124,.054,.524,.011);
    B(dark,x,.202,-.016,.094,.307,.416,.014);
    L(dark,[[x,.484,.138],[x,.617,.138],[x,.682,.081],[x,.682,-.183],[x,.746,-.204],[x,.927,-.236]],.026,8);
    B(brown,x,.702,-.037,.081,.038,.252,.013);
    B(steel,x,.155,.202,.051,.088,.012);
    B(silver,x,.396,.204,.055,.022,.028);
  }
  B(dark,0,.41,.168,1.59,.036,.042);
  B(dark,0,.407,-.17,1.59,.05,.045);
}
function hydrant(k){
  const {disk:D,line:L}=k;
  k.pot(wine,0,0,0,[[0,.187],[.07,.187],[.088,.174],[.127,.174]],12);
  k.pot(red,0,.67,0,[[0,.15],[.033,.125],[.049,.061],[.073,.056]],12);
  D(amber,0,.215,0,.157,.061,12,.082);
  D(silver,0,.33,0,.156,.017);
  D(wine,0,.739,0,.047,.041,6);
  D(red,0,.565,0,.161,.052,12);
  for(let i=0;i<6;i++)D(steel,.138*sin(i*PI/3),.678,.138*cos(i*PI/3),.017,.033,6);
  for(const [x,z,r] of [[1,0,.074],[-1,0,.074],[0,1,.092]]){
    const seg=(c,a,b,R,n=10)=>L(c,[[a*x,.449,a*z],[b*x,.449,b*z]],R,n);
    seg(red,.1,.202,r);
    seg(steel,.207,.265,r*.907);
    seg(wine,.17,.214,r*1.162);
    seg(silver,.242,.279,r*1.037);
    seg(dark,.268,.31,r*.461,6);
    L(dark,[[.12*x+.04,.412,.121*z+.032],[.172*x+.042,.277,.193*z+.054],[.249*x,.32,.244*z],[.267*x,.401,.267*z]],.007);
  }
}
function bollard(k){
  for(const x of [-1.2,0,1.2]){
    k.pot(dark,x,.015,0,[[0,.135],[.065,.135],[.078,.116],[.125,.115]],10);
    k.disk(amber,x,.61,0,.103,.056,10,.12);
    k.disk(silver,x,.703,0,.099,.058,10,.22);
    k.pot('#43676e',x,.764,0,[[0,.102],[.061,.101],[.082,.074],[.09,.024]],10);
  }
}
function sign(k){
  k.disk(dark,0,.141,0,.088,.23,10);
  k.disk(amber,0,.599,0,.052,.201,10);
  k.disk(steel,0,2.932,0,.058,.038,10);
  k.disk('#526477',0,2.154,0,.057,.09,10);
  k.line(blue,[[0,2.55,.067],[0,2.55,.076]],.246,26);
  k.ball(silver,.04,2.691,.084,.043,.043,.011,10);
  for(const ps of [[[-.117,.021],[-.051,.074],[.014,.069],[.071,.011],[.137,-.026]],[[.013,.071],[-.022,-.025],[.037,-.072],[.087,-.161]],[[-.021,-.021],[-.073,-.108],[-.137,-.147]]])
    k.line('#ffffff',ps.map(([x,y])=>[x,y+2.55,.088]),.018,6);
  for(const h of [2.425,2.669])k.box(steel,0,h,-.029,.289,.022,.049);
}
function grate(k){
  for(let j=-3;j<=3;j++)if(j!==0){
    for(const a of sides){
      k.box('#777672',.457*a,.2,.188*j,.489,.012,.023);
      k.box('#777672',.188*j,.2,.457*a,.022,.012,.49);
    }
  }
  for(const a of sides)for(const x of sides)k.box('#758182',a*.708,.179,x*.708,.063,.019,.064);
}

function shelter(k){
  const {box:B,line:L}=k;
  // 补齐临海和草地站点的防滑铺面，边缘只伸到站棚立柱外。
  B('#b4bbb2',0,-.073,-.021,7.203,.169,1.874,.022);
  B(steel,0,-.032,.926,7.183,.091,.061);
  for(let i=-8;i<=8;i++)B('#8b9c98',i*.416,.014,0,.009,.008,1.821);
  for(let j=-1;j<=1;j++)B('#939c9c',0,.014,.47*j,7.17,.006,.009);
  B(amber,0,.014,.803,7.067,.01,.065);
  B(blue,0,2.627,-.006,7.092,.129,1.944,.033);
  B(mint,0,2.699,0,7.037,.032,1.92);
  B(amber,0,2.579,.975,7.014,.027,.023,0,0,.3);
  B(cream,0,2.523,.427,6.517,.043,.087,0,0,1.25);
  B(dark,0,2.527,-.583,6.802,.06,.093);
  B(steel,-.9,2.98,.948,3.325,.879,.075,.026);
  B(mint,-.9,2.559,.993,3.34,.078,.034);
  B(dark,-.9,3.418,.94,3.372,.064,.166,.022);
  // 乘客视角能看见座面、扶手、座下的支撑和玻璃上的防撞带。
  for(const side of sides){
    const x=side*3.4;
    for(const z of [-.8,.7]){
      B(dark,x,.24,z,.162,.476,.161,.017);
      B(amber,x,.494,z,.132,.033,.139);
      B(blue,x,1.52,z,.116,2.03,.115);
      B(steel,x,2.34,z,.143,.154,.141);
      L(blue,[[x,2.079,z],[x-side*.12,2.259,z],[x-side*.52,2.511,z]],.047,6);
    }
    B(blue,x,2.469,0,.159,.158,1.795,.013);
    B(steel,x,.442,-.025,.069,.06,1.47);
    B(mint,x,1.249,-.026,.084,.037,1.507);
    B(blue,x,1.21,-.026,.079,.033,1.507);
    B(silver,2.6+side*.798,1.348,-.82,.07,2.383,.238);
  }
  for(const x of [-3.1,-1.992,-.883,.224,1.337]){
    B(dark,x,.241,-.547,.112,.488,.422,.024);
    B(steel,x,.065,-.543,.166,.085,.541,.019);
    L(steel,[[x,.5,-.361],[x,.657,-.364],[x,.72,-.439],[x,.721,-.707],[x,.701,-.776],[x,.427,-.778]],.023,7);
    B(dark,x,.731,-.54,.063,.026,.222,.006);
  }
  B(mint,-.9,1.306,-.799,4.985,.056,.023);
  B('#fff7e6',-.9,1.219,-.799,4.985,.038,.022);
  for(let i=0;i<16;i++)B(silver,-3.29+i*.314,1.384,-.797,.068,.046,.021);
  B(dark,-.9,.289,-.801,4.999,.054,.068);
  B(blue,-.9,.464,-.321,5.002,.089,.041);
  for(let i=0;i<5;i++)B(i%2?'#cf8b5e':'#b97349',-.9,.527,-.723+.088*i,4.989,.027,.077,.007);
  for(const s of sides)B(blue,2.6,1.316+s*1.075,-.82,1.629,.088,.229);
  B(cream,2.6,2.33,-.68,1.411,.04,.13,0,0,1);
}
const models={bin,bench,hydrant,bollard,sign,grate,shelter};
const names={bin:'分类箱',bench:'座椅',hydrant:'消防栓',bollard:'路桩',sign:'步行指示',grate:'树篦',shelter:'公交站'};
export function streetObjects(ctx,busStops){
  if(!crafted)return null;
  const scene=ctx.scene,entries=new Map(),batches=new Map();
  const stands=busStops.map(([x,z,a])=>['shelter',new T.Matrix4().makeRotationY(a+PI).setPosition(x,ctx.ground(x,z)+.15,z)]);
  // 按视点选择实例，避免在铺全城的静态网格里复制高模。
  let lastX=Infinity,lastZ=Infinity,poll=0,dirty=true;
  function remember(chunk,parts){
    if(parts.length)entries.set(chunk,parts);
    else entries.delete(chunk);
    dirty=true;
  }
  function arrange(rows,pos){
    for(const [name,m] of rows){
      const x=m.elements[12]-pos.x,z=m.elements[14]-pos.z,range=name==='shelter'?126:name==='grate'?36:65;
      if(x*x+z*z>range*range||!Object.hasOwn(models,name))continue;
      let b=batches.get(name);
      if(!b){
        const label='街道 · '+names[name],template=carve(new T.Group(),label,models[name]);
        const items=template.children.map(child=>{
          const mesh=new T.InstancedMesh(child.geometry,child.material,128);
          mesh.name=label;mesh.count=0;mesh.receiveShadow=true;mesh.userData.detail1010=true;
          scene.add(mesh);return mesh;
        });
        b={items,n:0};batches.set(name,b);
      }
      if(b.n>=128)continue;
      for(const item of b.items)item.setMatrixAt(b.n,m);
      b.n++;
    }
  }
  (ctx.onFrame??=[]).push(dt=>{
    const pos=ctx.camera?.position;
    if(!pos||(!dirty&&(poll-=dt||0)>0))return;
    poll=.115;
    for(const chunk of entries.keys())if(!chunk.near){entries.delete(chunk);dirty=true}
    if(!dirty&&Math.abs(pos.x-lastX)+Math.abs(pos.z-lastZ)<2.2)return;
    lastX=pos.x;lastZ=pos.z;dirty=false;
    for(const b of batches.values())b.n=0;
    arrange(stands,pos);
    for(const rows of entries.values())arrange(rows,pos);
    for(const b of batches.values())for(const item of b.items){
      item.count=b.n;item.visible=b.n>0;
      if(b.n){item.instanceMatrix.needsUpdate=true;item.computeBoundingSphere()}
    }
  });
  return remember;
}

// 不改变原有线路、候车坐标和 F 键。正反两面的班次仍实时刷新。
export function stationFrame(parent,rapid){
  repeatDetail(parent,rapid?'快速公交 · 候车牌':'鹭岛公交 · 候车牌',0,0,0,0,77,k=>{
    const {box:B,disk:D}=k,c=rapid?blue:'#007578';
    B(dark,0,2,0,1.365,1.375,.135,.054);
    B(c,0,2.723,0,1.425,.093,.238,.024);
    B(cream,0,2.674,0,1.287,.021,.197,0,0,.72);
    B(c,0,1.292,0,1.345,.058,.184,.017);
    D(dark,0,.162,0,.164,.303,14);
    D(steel,0,.313,0,.122,.07,14);
    D(c,0,.805,0,.088,.943,12);
    for(const y of [.398,.542,1.186])D(amber,0,y,0,.093,.034,12);
    for(const side of sides){
      B(steel,side*.666,2,0,.031,1.305,.158);
      for(const y of [1.384,2.619])B(amber,side*.668,y,0,.037,.059,.175);
      B(steel,side*.12,1.205,0,.205,.049,.07);
    }
  });
}

export function timetable(g,station,refs){
  const rapid=station.lines.some(l=>l.route.brt),col=rapid?'#125295':'#016e71';
  g.fillStyle='#fff9ed';g.fillRect(0,0,512,512);
  g.fillStyle=col;g.fillRect(0,0,512,103);
  g.fillStyle='#efb75b';g.fillRect(0,101,512,9);
  const label=(s,x,y,font,c,w)=>{g.textAlign='center';g.fillStyle=c;g.font=font+'px "Microsoft YaHei",sans-serif';g.fillText(s,x,y,w)};
  g.fillStyle='#fffbee';g.beginPath();g.roundRect(21,19,76,57,10);g.fill();
  g.fillStyle=col;g.fillRect(30,28,58,23);g.fillRect(55,26,6,30);
  for(const x of [34,84]){
    g.beginPath();g.arc(x,63,5,0,2*PI);g.fill();
    g.fillStyle='#ffda78';g.fillRect(x-4,76,9,8);g.fillStyle=col;
  }
  label(rapid?'厦门快速公交':'厦门公交',260,48,'bold 40','#fffbee',271);
  label(rapid?'XIAMEN   BRT':'XIAMEN   BUS',260,82,'bold 22','#ddfafb',271);
  label('¥ 2',453,65,'bold 38','#ffe1a4',85);
  label(station.name,256,189,'bold 61','#203b50',471);
  const lines=refs.split(' / '),span=Math.min(145,482/lines.length);
  for(let i=0;i<lines.length;i++){
    const x=256+(i-(lines.length-1)/2)*span;
    g.fillStyle=col;g.beginPath();g.roundRect(x-span/2+4,219,span-8,66,11);g.fill();
    label(lines[i],x,266,'bold 41','white',span-17);
  }
  const next=station.lines.map(l=>l.route.stops[l.index+1]?.name).filter(Boolean);
  label(next.length?'下一站   '+[...new Set(next)].join(' / '):'终点站',256,336,'bold 29','#1f4f62',462);
  g.fillStyle='#cadbdc';g.fillRect(17,353,478,3);
  g.fillStyle='#ffd173';g.beginPath();g.roundRect(81,366,49,52,9);g.fill();
  label('F',106,405,'bold 36','#172e3b',45);
  label('查班次   /   上车',292,405,'bold 33','#203b50',319);
}
export function serviceTime(g,t){
  g.fillStyle='#163a54';g.fillRect(0,435,512,77);
  g.fillStyle='#ffc957';g.beginPath();g.arc(39,475,11,0,2*PI);g.fill();
  g.fillStyle='#fff5cd';g.font='bold 36px "Microsoft YaHei",sans-serif';g.textAlign='center';g.fillText(t,270,487,398);
}

// 站亭灯箱图集。由海面、拱桥、圆窗和双帆几何组成，不增加灯光和贴图批次。
export function lightBox(g){
  const c=g.canvas;c.width=2048;c.height=760;
  const scenes=[
    ['环岛路','HUANDAO ROAD','#2e93bc','#a2e4de','#136a86','#fe9952'],
    ['筼筜湖','YUNDANG LAKE','#8252a3','#ffc492','#3c4f90','#ffc63d'],
    ['鼓浪屿','GULANGYU','#197e90','#fcdb8d','#206969','#f16141'],
    ['鹭江道','LUJIANG ROAD','#304476','#fb96a2','#244168','#ffe7a8']
  ];
  scenes.forEach(([name,en,sky,edge,sea,hue],i)=>{
    g.save();g.translate(i*512,0);g.beginPath();g.rect(0,0,512,760);g.clip();
    const gr=g.createLinearGradient(0,0,0,496);gr.addColorStop(0,sky);gr.addColorStop(.96,edge);
    g.fillStyle=gr;g.fillRect(0,0,512,760);
    g.fillStyle='#fff2c6';g.beginPath();g.arc(338-93*(i%2),280+i*18,84,0,2*PI);g.fill();
    for(let j=0;j<3;j++){
      g.fillStyle=sea;g.globalAlpha=.25+.22*j;
      g.beginPath();g.moveTo(-50,540);for(let x=-30;x<565;x+=13)g.lineTo(x,350+31*j+sin(x*.012+j*4+i)*51+sin(x*.034-j*.7)*7);
      g.lineTo(560,540);g.fill();
    }
    g.globalAlpha=1;
    if(i%2){
      for(let j=0;j<15;j++){
        const x=4+34*j,h=27+97*(1+sin(j*1.7+i))/2;
        g.fillStyle=j%2?'#304768':sea;g.fillRect(x,463-h,31,h+10);
        g.fillStyle='#ffe491';for(let k=0;k<h-14;k+=16)g.fillRect(x+6,472-h+k,k%3?20:7,6);
      }
    }
    g.fillStyle=sea;g.fillRect(0,452,512,320);
    for(let a=0;a<69;a++){
      g.fillStyle=a%5===0?'#fff3c3':edge;g.globalAlpha=.23+.48*Math.abs(sin(a));
      g.fillRect((a*163)%489,457+a*2.1,22+22*sin(a*.86),3.8);
    }
    g.globalAlpha=1;g.translate(i%2?97:251,463);
    g.fillStyle='#fff9e7';g.beginPath();g.moveTo(-111,-17);g.lineTo(96,-17);g.lineTo(61,12);g.lineTo(-85,12);g.fill();
    for(const a of [-1,1]){
      g.fillStyle=a===1?hue:'#fffff6';g.beginPath();g.moveTo(a*4,-31);g.lineTo(a*4,a===1?-165:-211);
      g.quadraticCurveTo(a*61,-143,a*91,-31);g.fill();
    }
    g.restore();
    g.textAlign='center';g.fillStyle='#fff7db';g.font='bold 77px "Microsoft YaHei"';g.fillText(name,i*512+256,124,446);
    g.font='bold 24px sans-serif';g.fillText(en,i*512+256,177,450);
    g.font='bold 30px "Microsoft YaHei"';g.fillText('厦  门     ·     山  海  之  间',i*512+256,695,469);
    g.fillStyle=hue;g.fillRect(i*512+76,635,360,7);
  });
}
export function panelUV(g,i){
  // 各站从同一张灯箱图集选图，留出边距以防远景缩小时串色。
  const u=g.attributes.uv;
  for(let j=0;j<u.count;j++){
    const x=u.getX(j),y=u.getY(j);
    u.setXY(j,((i%4)+.006+.988*x)*.25,.002+.996*y);
  }
  return g;
}
