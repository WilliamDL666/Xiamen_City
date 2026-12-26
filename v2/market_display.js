// 开禾路、营平路、古营路的路边摊。摊头均朝街，矩阵只旋转、不镜像。
import * as T from 'three';
import {marketBoards} from './finish_bazaar.js?v=1012';
import {masonry} from './coast_batch.js?v=1012';
import {prints} from './local_prints.js?v=1012';
import {stock} from './market_stock.js?v=1012';

const white='#fff1d8',iron='#364654',al='#c0c8bf',wood='#b46b3a';
const plan={
  sea: {cloth:'#1679b1',edge:'#114e78',light:'#69c1cd',top:.81,titles:['活鲜水产','鲜鱼贝类']},
  veg: {cloth:'#147464',edge:'#105345',light:'#91ce77',top:.77,titles:['本地时蔬','新鲜瓜果']},
  meat:{cloth:'#b04039',edge:'#872c26',light:'#f18f58',top:.9,titles:['鲜肉铺','鲜肉排骨']},
  dry: {cloth:'#ce975d',edge:'#6d3e31',light:'#ffdc9b',top:.77,titles:['闽南干货','南北干货']}
};
function stall(q,kind){
  const {cloth,edge,light,top}=plan[kind],metal=kind==='sea'||kind==='meat';
  const reach=.844,high=3.278,low=2.786;
  q.box(0,(high+low)/2,-.597,2.976,.062,2.936,cloth,.14,0,.169);
  q.box(0,low,reach,2.984,.059,.052,edge,.18);
  q.box(0,2.689,reach,2.96,.142,.035,cloth,.19);
  // 下垂的波浪边不挡编号
  for(let j=0;j<12;j++){
    const x=(j-5.5)*.246;
    q.face([[x-.123,2.764,.88],[x-.123,2.625,.88],[x-.085,2.589,.88],[x,2.563,.88],[x+.085,2.589,.88],[x+.123,2.625,.88],[x+.123,2.764,.88]],j%3===1?light:cloth,.24);
  }
  q.box(0,2.39,.545,2.79,.46,.065,edge,.2);
  for(const s of [-1,1]){
    const u=1.422*s;
    q.box(u,1.416,.175,.05,2.887,.05,iron,.12);
    q.box(u,1.608,-1.992,.065,3.254,.065,iron,.14);
    q.beam([u,2.727,.829],[u,3.21,-2.016],.052,al,.14);
    q.beam([u,2.31,.173],[u,2.701,.799],.042,al,.15);
    q.beam([u,2.812,.173],[u,2.812,-2.016],.041,al,.15);
    q.box(u,2.373,.344,.043,.039,.411,iron,.14);
    const x=.915*s;
    q.pole(x,2.555,-.128,.012,.783,iron,.12,6);
    q.pole(x,2.189,-.128,.059,.091,iron,.22,8);
    q.pole(x,2.103,-.128,.177,.113,kind==='meat'?edge:'#2e4848',.18,10,.063);
    q.pole(x,2.05,-.128,.178,.014,light,.25);
    q.orb(x,2.032,-.128,.079,.073,.079,'#fff5d2','#ffebb1',1);
  }
  q.box(0,2.791,-.13,2.923,.036,.036,iron,.14);
  q.box(0,1.156,-2,2.838,2.32,.068,kind==='dry'?wood:edge,.15);
  q.box(0,.273,-.488,2.674,.451,.908,iron,.1);
  q.box(0,(top-.18)*.5+.105,-.488,2.76,top-.18,.98,metal?'#abc4c5':wood,.16);
  q.box(0,top-.046,-.496,2.827,.092,1.038,metal?'#f1ebd9':'#da984f',.18);
  q.box(0,top-.111,.013,2.842,.063,.051,edge,.25);
  for(let k=0;k<6;k++)q.panel((k-2.5)*.455,(top-.09)*.5,.009,.042,top-.276,metal?'#6c8b90':'#915333',.16);
  if(kind==='veg')for(let k=0;k<7;k++){
    const u=(k-3)*.372;
    q.box(u,.461,-1.837,.356,.762,.213,k%2?'#dc8e47':'#e5a255',.19);
    q.box(u,.74,-1.724,.267,.089,.024,iron,.13);
  }
}
// 收摊盖布。布面斜压在台边，后方保留摊架和照明。
function tarps(q,k){
  const {top,cloth,edge}=plan[k],h=top+.123;
  q.box(0,top,-.489,2.819,.23,1.086,cloth,.19);
  q.box(0,(top+.1)/2,.076,2.792,top,.052,edge,.21);
  for(const x of [-1.252,-.78,.34,1.159]){
    q.beam([x-.126,h,-1],[x,h,.077],.028,edge,.14);
    q.beam([x,h,.077],[x+.099,.084,.114],.026,cloth,.25);
  }
}
// 电子台秤、称盘和单价窗口
function scales(q,k){
  const {top}=plan[k],x=k==='sea'?1.135:.976,z=k==='sea'?-.792:-.951;
  q.box(x,top+.027,z,.344,.063,.243,iron,.17);
  q.box(x,top+.075,z,.306,.048,.216,al,.19);
  q.box(x+.161,top+.28,z-.11,.023,.509,.03,al,.14);
  q.box(x,top+.537,z-.11,.362,.115,.063,iron,.18);
  for(let j=-1;j<=1;j++){
    q.panel(x+j*.11,top+.537,z-.076,.098,.059,'#38624f',.38);
    for(let i=-1;i<=1;i++)q.panel(x+j*.11+i*.022,top+.539,z-.073,.013,.029,'#acf6ad',.69);
  }
}
function numberPlate(label,street,num,tone){
  return (g,w,h)=>{
    g.beginPath();g.strokeStyle='#ffe4a1';g.lineWidth=1.75;g.strokeRect(5,5,w-10,h-10);
    g.fillStyle='#ffe7ad';g.fillRect(14,12,63,48);
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=tone;g.font='900 36px Arial';g.fillText(String(num).padStart(2,'0'),45,38,57);
    g.fillStyle=white;g.font='900 39px "Microsoft YaHei",sans-serif';g.fillText(label,166,37,154);
    g.fillStyle='#ffe8a4';g.font='bold 18px "Microsoft YaHei",sans-serif';g.fillText('八 市',283,24);
    g.font='bold 15px "Microsoft YaHei",sans-serif';g.fillText(street,283,46);
  };
}
// 背板画印在各自摊架上，簇生蔬菜、鱼群和砧板各有两套配色。
function board(k,v,tone){
  return (g,w,h)=>{
    const fill=(x,y,rx,ry,a,c)=>{
      g.beginPath();g.fillStyle=c;g.ellipse(x,y,rx,ry,a,0,Math.PI*2);g.fill();
    };
    g.fillStyle=tone;g.fillRect(0,0,w,h);
    g.fillStyle='rgba(255,255,255,.07)';
    for(let j=-5;j<20;j++){
      const x=j*46;
      g.beginPath();g.moveTo(x,h);g.lineTo(x+90,0);g.lineTo(x+111,0);g.lineTo(x+21,h);g.fill();
    }
    g.strokeStyle='rgba(255,245,216,.63)';g.lineWidth=2;g.strokeRect(7,7,w-14,h-14);
    g.textBaseline='middle';g.textAlign='left';g.fillStyle='#fff2c8';
    const label={sea:['今日鲜捕','海味上岸'],meat:['每日鲜切','街坊肉铺'],veg:['时令鲜蔬','瓜果飘香']}[k][v];
    g.font='bold 52px "KaiTi","Microsoft YaHei",sans-serif';
    for(let i=0;i<label.length;i++)g.fillText(label[i],32+i*63,75+(i%2)*10);
    if(k==='sea'){
      for(let i=0;i<3;i++){
        const x=347+80*i,y=i%2===0?90:46;
        g.beginPath();g.moveTo(x-14,y);g.lineTo(x-42,y-15);g.lineTo(x-42,y+15);g.fillStyle='#76c9da';g.fill();
        fill(x,y,29,14,0,'#d9f3ec');fill(x+15,y-2,4,4,0,tone);
      }
      for(let j=0;j<3;j++)for(let i=0;i<17;i++){
        g.beginPath();g.arc(i*32,133+j*9,16,0,Math.PI);g.stroke();
      }
    }else if(k==='veg'){
      for(let i=0;i<6;i++){
        const x=332+35*i,y=95+Math.sin(i*2)*14;
        fill(x,y-38,12,26,.7,'#a9ce70');fill(x-12,y-31,15,29,-.75,'#69b360');
        fill(x,y,25,29,.15*i,['#f38943','#f8c453','#e8e5b5'][i%3]);
      }
    }else{
      for(let i=0;i<4;i++){
        const x=357+i*49,y=76;
        fill(x,y,36,48,.39,'#f7b487');fill(x,y,29,42,.39,'#bc3d28');fill(x-4,y+12,13,10,0,'#fff1d8');
      }
    }
  };
}
export function marketDisplay(ctx,slots,streets,open){
  if(!slots.length)return;
  const root=new T.Group(),tmp=new T.Group();
  root.name='八市 · 街摊';ctx.scene.add(root);
  const atlas=prints(root,8,Math.ceil(slots.length/8),320,72);
  const mural=prints(root,2,3,576,168);
  const layout=slots.map(st=>{
    const [x,z]=st.W(0,3.75);
    return {st,x,z,y:ctx.ground(x,z),yaw:Math.atan2(-st.nx,-st.nz),k:st.kind,v:Math.floor(st.no*1.377)%2};
  });
  for(const p of layout){
    let width=3.04;
    for(const other of layout)if(p!==other&&Math.abs(other.x-p.x)<4&&Math.abs(other.z-p.z)<4)width=Math.min(width,Math.hypot(other.x-p.x,other.z-p.z));
    const {st,x,y,z,k,yaw,v}=p,scale=width/3.05;
    p.mat=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(scale,1,1)).setPosition(x,y,z);
    const info=plan[k],label=info.titles[v],street=streets[st.key].n;
    if(k!=='dry')mural.plaque(x+1.956*st.nx,y+1.796,z+1.956*st.nz,2.732*scale,.876,k,v,info.cloth,white,yaw,board(k,v,v?info.cloth:info.edge));
    atlas.plaque(x-.589*st.nx,y+2.39,z-.589*st.nz,2.705*scale,.424,st.id,street,info.edge,white,yaw,numberPlate(label,street,st.no,info.edge));
  }
  const backing=mural.finish();if(backing)backing.name='八市 · 后板';
  const labels=atlas.finish();labels.name='八市 · 摊号';
  const groups=[];
  function kit(k,name,range,action,variant,build){
    const pos=layout.filter(p=>p.k===k&&(variant<0||variant===p.v));if(!pos.length)return;
    const q=masonry(ctx,tmp,'模板');build(q);const m=q.finish();tmp.remove(m);
    const im=new T.InstancedMesh(m.geometry,m.material,pos.length);
    im.name='八市/'+k+'/'+name;im.frustumCulled=false;im.receiveShadow=true;
    im.castShadow=action===0;im.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(im);
    groups.push({im,pos,k,action,max:range*range});
  }
  for(const k of Object.keys(plan)){
    marketBoards(T,root,groups,layout,k,plan[k]);
    kit(k,'摊架',538,0,-1,q=>stall(q,k));
    kit(k,'帆布',223,-1,-1,q=>tarps(q,k));
    for(let v=0;v<2;v++){
      kit(k,'陈列'+v,70,1,v,q=>stock(q,k,v,false));
      kit(k,'细节'+v,19,1,v,q=>{scales(q,k);stock(q,k,v,true);});
    }
  }
  let lastX=Infinity,lastY=Infinity,lastZ=Infinity,mask=-1;
  function show(){
    const {x,y,z}=ctx.camera.position;
    if(Math.abs(x+1960)>708||Math.abs(z+1940)>708||y>545){root.visible=false;return;}
    const state=+open('sea')+2*open('veg')+4*open('dry')+8*open('meat');
    if(root.visible&&state===mask&&(x-lastX)**2+(y-lastY)**2+(z-lastZ)**2<3)return;
    root.visible=true;mask=state;lastX=x;lastY=y;lastZ=z;
    let near=Infinity;
    for(const p of layout){p.r=(x-p.x)**2+(z-p.z)**2+(y-p.y-1.6)**2;if(p.r<near)near=p.r;}
    labels.visible=near<230*230;
    if(backing)backing.visible=near<135*135;
    for(const {im,pos,k,max,action} of groups){
      if(near>max||action&&open(k)!==(action>0)){im.visible=false;im.count=0;continue;}
      let n=0;
      for(const p of pos)if(p.r<max)im.setMatrixAt(n++,p.mat);
      im.count=n;im.visible=n>0;if(n)im.instanceMatrix.needsUpdate=true;
    }
  }
  (ctx.onFrame||=[]).push(show);show();
}
