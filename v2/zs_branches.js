import {finishMedical} from './finish_clinic.js?v=1012';
// 依照岛内地图医疗用地和临街方向重建。公开层为可连续探索的游戏布局，与中山共用就医账单。
import {curtain,slidingDoor} from './zs_site.js?v=1012';
import {medicalStaff} from './zs_hall.js?v=1012';
import {entrances} from './zs_fronts.js?v=1012';
import {rise,wardFloor,wardDeck,stairs,buildWard} from './zs_ward.js?v=1012';
import {buildEmergency,scanIndicator} from './zs_emergency.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';

const pi=Math.PI,ivory='#fff8e9',light='#faffff',metal='#91afbc',dark='#19364d',red='#d84c51';
const plots=[
  {key:'first',X:-649.6,Z:-1142,a:pi*.5,name:'厦门大学附属第一医院',short:'第一医院',tint:'#12689f',ink:'#103f6c',trim:'#59bccc',stone:'#dce7ed',panel:'#cde4ee',land:15.4},
  {key:'tcm',X:4583,Z:-6627,a:0,name:'厦门市中医院',short:'市中医院',tint:'#146c60',ink:'#644035',trim:'#d39b57',stone:'#f0debf',panel:'#a7cebb',land:22}
];
export function branchClears(x,z){
  return (x>-661.8&&x< -634&&z> -1164.8&&z< -1119.2)||(x>4560&&x<4606&&z> -6640&&z< -6608);
}
export function branchTile(i,j){
  return (i===-3&&j===-5)||((i===17||i===18)&&j===-26);
}

export function addBranches(ctx,buildings,use){
  const branches={},destinations=[],G=ctx.grounds;
  for(const b of plots){
    const {X,Z,key,a,name,short,tint,land}=b,tcm=key==='tcm';
    // 第一医院东向临街，市中医院向南临街。后者东端地面有坡度，门诊层架在等高石基上。
    const Y=ctx.ground(X-(tcm?8:0),Z)+.145;
    const at=(u,v)=>tcm?[X+u,Z+v]:[X+v,Z-u],local=(x,z)=>tcm?[x-X,z-Z]:[Z-z,x-X];
    const [x,z]=at(0,land),landing={x,z,yaw:a+pi};
    destinations.push({id:key+'_hospital',name,short,tag:'医',cat:'医疗',color:tint,x,z,landing,art:'zs_hospital',
      via:short,action:'前往医院正门',aliases:tcm?['中医院','厦门中医院','中医医院']:['第一医院','第一医院门诊','厦门第一医院'],
      info:(tcm?'木格窗与百子柜旁是门诊药房。':'蓝白门廊后方为综合门诊。')+'走进自动门，前往导诊台、体检区或诊室，完成最后一项后结算。',
      hint:'直接走进门诊，左侧为体检和急诊，右侧为药房和二楼病区楼梯。'});
    const contains=(x,z,pad=0)=>Math.abs(x-X)<(tcm?21:11)+pad&&Math.abs(z-Z)<(tcm?11:21)+pad;
    const r=G.site('zs_'+key,name+' · 门诊部',X,Z,21,11,I=>{
      I.root.rotation.y=a;
      exterior(I,b);
      const slide=slidingDoor(ctx.THREE,I.root,0,11,1.83,tint,true);
      const inner=fitout(ctx.THREE,I.root,name+' · 一层');
      const points=[];
      const point=(id,u,v,label,range=1.65)=>{
        const [x,z]=at(u,v);
        I.act(x-X,z-Z,label,()=>use(id),range);
        points.push({id,x:u,z:v,label,r:range});
      };
      const downstairs={...inner,stop:I.stop,person:I.person,ctx,tick:I.tick};
      lobby(downstairs,b,point);
      finishMedical(inner.root,key);
      stairs(downstairs,b);
      point('stairs',10.133,9.726,'二楼病区 · 楼梯指引',1.29);
      buildWard(I,r,b,use);
      inner.flush();r.layout={points,spawn:[0,9,pi]};
      I.tick((dt,time,n)=>{
        const p=ctx.__P,cam=ctx.camera.position;
        const near=Math.hypot(cam.x-X,cam.z-Z,cam.y-Y)<115||r.active;
        inner.root.visible=near;
        if(r.paint)r.paint.material.color.setRGB(1-n*.57,1-n*.51,1-n*.4);
        if(near&&p){const [u,v]=local(p.x,p.z);slide(u,v,p.y-Y,dt);}
      });
    },Y);
    Object.assign(r,{key,level:1,caption:'门诊部',branch:b,local,at,a,landing,contains,world:true,enclosed:true});
    r.goto=(u,v,heading=pi)=>{const [x,z]=at(u,v);G.place(x,Y+.02,z,a+heading);};
    branches[key]=r;
    const polygon=[[-21,-11],[21,-11],[21,11],[-21,11]].map(([u,v])=>at(u,v));
    const dx=tcm?21:11,dz=tcm?11:21;
    buildings.push([...polygon,polygon[0]]);
    ctx.colliders.push({p:polygon,bb:[X-dx,Z-dz,X+dx,Z+dz],y0:Y-5,y1:Y+(tcm?30:47)});
    ctx.freeZones.push((x,z,h)=>h>Y-1&&h<Y+8.6&&contains(x,z,.6));
    ctx.surfaces.push((x,z,h)=>{
      if(!contains(x,z,4.3))return null;
      const [u,v]=local(x,z);
      return Math.abs(u)<21.2&&v>=-11.2&&(v<11.2||(Math.abs(u)<12&&v<15.2))?Y+wardFloor(u,v,h-Y):null;
    });
    ctx.blockers.push((x,z,h)=>{
      if(h<Y-1.5||h>=Y+8.6||!contains(x,z,5))return false;
      const [u,v]=local(x,z);
      if(h>Y+.56&&u>11.24&&u<19.08&&v>10.68)return true;
      if(h<Y+1.8&&u>=19.03&&v>=8.56&&v<=10.96)return true;
      const floor=h>Y+rise-.85&&r.upper?r.upper:r;
      return floor.obs.some(([cx,cz,w,d,y,H])=>Math.abs(u-cx)<w&&Math.abs(v-cz)<d&&h-floor.Y<y+H);
    });
  }
  const list=Object.values(branches);
  function inside(){
    const p=ctx.__P;
    const r=list.find(r=>r.root&&p.y>r.Y-1.45&&p.y<r.Y+8.65&&r.contains(p.x,p.z));
    return r&&r.upper&&p.y>r.Y+rise-.85?r.upper:r||null;
  }
  return {branches,destinations,inside,near:p=>list.find(r=>r.contains(p.x,p.z,15)&&Math.abs(p.y-r.Y)<5)};
}

function exterior(I,b){
  const {ctx,root,box:B,tube:T,stop,sign,plant,beam}=I;
  const {stone,ink,tint,trim,panel,name}=b,tcm=b.key==='tcm';
  const skin=curtain(ctx.THREE,root,ctx.U?.uNight);
  const color=tcm?'#3a5556':'#bacbd7';
  function wing(x,z,y,w,d,n){
    const top=y+n*3.52;
    const start=y===5.1?y+3.52:y;
    B(x,start,z,w,top-start,d,stone);
    for(const [ox,oz,span,a] of [[0,d/2,w,0],[0,-d/2,w,pi],[w/2,0,d,pi/2],[-w/2,0,d,-pi/2]]){
      const sn=Math.sin(a),cs=Math.cos(a),cnt=Math.round(span/3.3);
      const at=(u,v)=>[x+ox+cs*u+sn*v,z+oz-sn*u+cs*v];
      for(let j=0;j<n;j++){
        const f=y+j*3.52,[cx,cz]=at(0,.046);
        skin.row(cx,f+.69,cz,span-.4,2.38,a,cnt,1);
        const [sx,sz]=at(0,.13);
        B(sx,f+.49,sz,span,.19,.36,trim,a);
        B(sx,f+3.09,sz,span+.21,.33,.52,j%2?stone:ivory,a);
      }
      for(let j=0;j<=cnt;j++){
        const [cx,cz]=at((j/cnt-.5)*(span-.44),.18);
        B(cx,y,cz,j%4?.18:.47,top-y,.46,tcm?ink:light,a);
      }
    }
    B(x,top,z,w+.65,.42,d+.66,color);B(x,top+.42,z,w+.88,.13,d+.9,trim);
    if(tcm){
      for(let j=0;j<7;j++)B(x,top+.55+j*.235,z,w+1.48-j*1.15,.245,d+1.3-j*1.15,j%2?color:'#456664');
      for(const s of [-1,1])beam(x+s*(w/2-4),top+2.1,z,x+s*(w/2-2),top+2.73,z,.17,'#526865');
    }else{
      B(x-4,top+.55,z,5,2.41,d*.7,stone);
      for(const dx of [1,4.8,8]){
        B(x+dx,top+.6,z,2.56,1.73,2.42,metal);T(x+dx,top+2.34,z,1.04,.09,dark,14);
        for(let i=0;i<6;i++)B(x+dx,top+2.44,z,1.9,.04,.047,metal,i*pi/6);
      }
    }
    return top;
  }
  B(0,-4.5,0,42.4,4.5,22.4,'#b0aca2');
  B(0,-1.68,13.2,24,1.68,4,'#d7d8d3');
  wardDeck(B);
  wing(0,0,5.1,42,21.7,tcm?2:3);
  const top=wing(tcm?-2:2,-2,tcm?12.7:16.2,tcm?30:34,15.8,tcm?4:8);
  if(!tcm){
    for(let j=0;j<6;j++)B(-14.52+j*.39,16.2,6.3,.23,top-16.1,.88,metal);
    B(13.2,16.2,6.25,3.4,top-15.6,.79,tint);
    sign(13.2,top-7.2,6.67,3.13,2.48,'1',tint,light);
  }
  skin.flush();
  entrances(I,b);

}

function lobby(I,b,point){
  const staff=[[],[],[]],kit=buildEmergency(I.ctx,I,'equipment');
  const {box:B,tube:T,plant,beam,oval:O,person,sign,stop,panel:quad}=I;
  const {stone,panel,ink,tint,trim}=b,tcm=b.key==='tcm',floor=tcm?'#ecdfce':'#e0edf3',glass=tcm?'#c3dbcd':'#abcfdd';
  const wall=(x,z,w,d,col=ivory)=>{
    B(x,0,z,w,4.8,d,col);stop(x,z,w,d,5);
    B(x,.08,z,w+.04,.18,d+.04,ink);B(x,.83,z,w+.056,.078,d+.056,trim);
  };
  wall(-21,0,.21,22);wall(21,0,.21,22);wall(0,-11,42,.21);
  B(0,-.04,0,42,.047,22,floor);
  // 石材砖缝、导向地带和吊顶。kitchen.box 为侧面和顶面，吊顶单独铺底面。
  for(let i=-20;i<=20;i+=2)B(i,.007,0,.013,.003,21.9,'#bfc7c9');
  for(let i=-10;i<=10;i+=2)B(0,.007,i,41.9,.003,.013,'#bfc7c9');
  for(const s of [-1,1]){
    B(s*1.37,.012,7,.086,.005,8,tint);
    B(s*10.1,.012,3.05,17.53,.005,.088,tint);
    B(s*10.1,.012,-1.63,17.53,.005,.11,s<0?red:tint);
    for(let i=0;i<2;i++)B(s*(4.25+11*i),.013,.71,.08,.005,4.56,trim);
    sign(s*5.2,1.54,10.86,4.51,.65,'出口  ↑    EXIT',tint,light,pi);
  }
  const ceiling=(x,y,z,w,d,c)=>quad([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],c);
  ceiling(0,4.78,-1.21,42,19.58,tcm?'#eadaaf':'#d4dce0');
  ceiling(-4.88,4.78,9.79,32.24,2.42,tcm?'#eadaaf':'#d4dce0');
  ceiling(20.04,4.78,9.79,1.92,2.42,tcm?'#eadaaf':'#d4dce0');
  for(let i=-20;i<=20;i+=4){
    B(i,4.59,i>=12?-1.25:0,.104,.16,i>=12?19.5:22,tcm?ink:metal);
    for(let j=-8;j<=8;j+=4){
      if(j===8&&i>8)continue;
      ceiling(i+1.55,4.66,j,1.92,.59,light);
      ceiling(i+1.55,4.655,j,1.67,.34,'#fff5c8');
    }
  }
  // 六间诊疗室围绕中央导诊，留出两米以上的通道。
  for(let i=1;i<=5;i++)wall(-21+i*7,-7.15,.142,7.53);
  const labels=['急诊外科','影像检查','输液留观','02  内科','01  骨科','住院休息'];
  for(let j=0;j<6;j++){
    const x=-17.5+j*7,col=j===0?red:tint;
    for(const s of [-1,1]){
      B(x+s*2.32,0,-3.37,2.33,1.1,.18,stone);stop(x+s*2.32,-3.37,2.33,.2,5);
      B(x+s*2.32,1.1,-3.37,2.33,1.55,.12,glass);
      B(x+s*2.32,.86,-3.37,2.33,.13,.25,col);
      B(x+s*1.22,0,-3.37,.125,2.81,.33,col);
      for(const h of [1.15,2.53])B(x+s*2.32,h,-3.37,2.33,.056,.2,ivory);
      if(tcm)for(let k=0;k<3;k++)B(x+s*(1.71+.45*k),1.12,-3.37,.061,1.56,.18,ink);
    }
    B(x,2.65,-3.37,7,2.15,.23,ivory);
    for(const s of [-1,1])B(x+s*2.84,2.6,-3.35,.13,2.2,.36,tcm?ink:panel);
    B(x,2.81,-3.13,4.99,.76,.33,col);
    sign(x,2.82,-2.95,4.96,.73,labels[j],col,light,0,['EMERGENCY','IMAGING','OBSERVATION','INTERNAL MEDICINE','ORTHOPAEDICS','WARD'][j]);
    sign(x,2.72,-3.513,2.46,.44,'↑  返回大厅',ink,light,pi);
    B(x,1.46,-10.82,5.47,1.88,.12,panel);
    B(x,1.37,-10.74,5.91,.08,.28,trim);
    for(let k=-2;k<=2;k++)B(x+k*1.14,1.48,-10.74,.055,1.83,.12,ivory);
  }
  function screen(x,y,z,col=tint){
    B(x,y,z,.46,.04,.26,metal);B(x,y+.04,z,.094,.28,.097,metal);
    B(x,y+.21,z,.86,.55,.088,dark);B(x,y+.249,z+.048,.786,.466,.024,col);
    for(let j=0;j<4;j++)B(x-.14+j*.015,y+.346+j*.076,z+.066,.33+j*.04,.018,.016,light);
    B(x+.236,y+.346,z+.064,.15,.16,.016,panel);
    B(x,y+.02,z+.22,.59,.028,.15,dark);
    for(let i=0;i<3;i++)B(x,y+.05,z+.181+i*.041,.5,.008,.01,metal);
  }
  function desk(x,z,w,col,title,tab=true){
    B(x,.02,z,w-.08,.91,.84,stone);B(x,.075,z,w,.12,.89,ink);
    B(x,.905,z,w+.1,.098,.97,ivory);B(x,.83,z,w,.045,.9,trim);
    for(let i=0;i<Math.floor(w*5);i++)B(x-w*.5+.12+i*.2,.19,z+.428,.044,.63,.038,tcm?trim:metal);
    B(x,.289,z+.462,w*.63,.42,.062,col);
    sign(x,.31,z+.502,w*.6,.38,title,col,light);
    if(tab)screen(x-w*.24,1.01,z);
    plant(x+w*.31,1.008,z,.32);
    stop(x,z,w,.96);
  }
  function seats(x,z,n,col){
    B(x,.31,z,n*.84,.087,.13,metal);
    stop(x,z,n*.84,.8,1.2);
    for(let i=0;i<n;i++){
      const u=x+(i-(n-1)*.5)*.86;
      for(const s of [-1,1]){
        B(u+s*.34,.06,z,.048,.62,.055,metal);B(u+s*.34,.632,z,.06,.068,.52,metal);
        B(u+s*.34,.025,z,.07,.044,.55,dark);
      }
      B(u,.38,z,.682,.114,.62,col);B(u,.45,z-.29,.68,.61,.103,col);
      O(u,1.04,z-.29,.335,.073,.052,col,9);

    }
  }
  // 保持两侧科室位置一致，导诊岛、天花、屏风、候诊设施因院而异。
  for(const side of [-1,1]){
    const x=side*6.32;
    B(x,3.06,5.27,5.6,.76,.21,ink);
    for(const j of [-1,1])B(x+j*2.29,3.82,5.27,.042,1,.05,metal);
    sign(x,3.07,5.39,5.55,.73,side<0?'←  急诊外科    体检区':'内科   骨科   药房  →',ink,ivory,0,side<0?'EMERGENCY   /   CHECK-UP':'CLINICS   /   PHARMACY');
    sign(x,3.07,5.15,5.55,.73,'↑   出口   EXIT',ink,ivory,pi);
  }
  point('help',0,2,'院内导诊');
  if(tcm){
    // 闽南木廊、穿枋、斗拱和纱灯。厅心留有两侧绕行空间。
    const gold='#edbd77',cedar='#743629',jade='#175751',grille='#ad6941';
    desk(0,.72,4.91,jade,'导  诊   /   INFORMATION');
    staff[0].push([.4,-.02,0]);
    B(0,.017,3.71,5.8,.002,3.12,'#ead8b7');
    for(const s of [-1,1]){
      B(s*2.77,.019,3.71,.042,.003,2.94,grille);
      B(0,.019,3.71+s*1.449,5.61,.003,.04,grille);
    }
    // 双面木格药柜围合空间，前侧陈列标本罐，背侧布置嵌板和说明。
    function herbCase(x,z){
      B(x,.01,z,2.09,2.21,.65,cedar);stop(x,z,2.08,.68);
      B(x,.075,z,2.22,.16,.79,ink);
      B(x,2.22,z,2.21,.13,.74,grille);
      B(x,2.33,z,2.34,.068,.82,gold);
      B(x,1.08,z+.35,1.96,1.08,.084,'#deb07e');
      sign(x,2.01,z+.424,1.89,.2,'本 草 标 本',jade,ivory);
      for(let j=0;j<3;j++)for(let k=0;k<4;k++){
        const u=x+(k-1.5)*.482,y=.255+.271*j;
        B(u,y,z+.33,.462,.253,.06,grille);
        B(u,y+.043,z+.385,.084,.041,.05,gold);
        sign(u,y+.128,z+.367,.25,.102,['陈皮','菊花','白芍','茯苓','桂花','薄荷'][(j*4+k)%6],ivory,ink);
      }
      for(let j=0;j<2;j++){
        const y=1.075+j*.458;
        B(x,y,z+.439,2,.045,.29,cedar);
        for(let k=0;k<6;k++){
          const u=x+(k-2.5)*.319,tone=['#965932','#6f8b4a','#cd984d','#b66a46'][(j+k)%4];
          I.turn(u,y+.044,z+.455,[[.102,0,ink],[.112,.036,tone],[.112,.251,tone],[.081,.291,gold],[.092,.31,cedar],[.092,.34,cedar],[0,.341,ink]],10);
          B(u,y+.135,z+.562,.116,.111,.01,ivory);
        }
      }
    }
    for(const s of [-1,1]){
      herbCase(s*4.17,2.22);
      const x=s*2.871;
      T(x,.03,.95,.189,3.59,cedar,16);T(x,.02,.95,.29,.26,'#958574',12);
      stop(x,.95,.48,.51);
      for(const y of [.28,.36,2.84,3.09])T(x,y,.95,.21,.043,gold,16);
      for(let j=0;j<4;j++){
        B(x,3.09+j*.126,.95,.52+j*.37,.136,.45+.165*j,j%2?grille:cedar);
      }
      for(let i=0;i<5;i++)B(s*(2.26+.154*i),.29,-.65,.069,3.25,.11,cedar);
      for(let k=0;k<8;k++)B(s*2.52,.405+k*.402,-.63,.62,.048,.136,grille);
      plant(s*2.635,.02,2.45,.888);stop(s*2.635,2.45,.6,.61);
      // 双层六角纱灯与金丝流苏。
      for(const [xx,z,y,roof] of [[2.18,1.48,2.27,3.57],[3.77,3.36,2.9,4.25]]){
        const u=xx*s;
        T(u,y,z,.02,roof-y,ink,8);
        I.turn(u,y,z,[[0,0,grille],[.24,0,cedar],[.262,.064,gold],[.312,.163,'#ffca73'],[.312,.614,'#fff1b5'],[.249,.701,gold],[.249,.789,cedar],[0,.79,cedar]],8);
        for(let k=0;k<8;k++)T(u+.312*Math.cos(k*pi/4),y+.14,z+.312*Math.sin(k*pi/4),.013,.49,grille,5);
        O(u,y-.052,z,.059,.066,.06,red);T(u,y-.231,z,.037,.14,'#bc5431',7);
      }
    }
    B(0,3.52,1,8.92,.238,.64,cedar);B(0,3.76,1,9.17,.09,.79,gold);
    B(0,3.85,1,9.24,.28,.82,jade);
    for(let j=-14;j<=14;j++)B(j*.299,3.85,1.35,.116,.23,.31,cedar);
    for(let i=0;i<4;i++){
      const z=i*2.74-.46;
      B(0,4.23,z,11.1,.269,.214,cedar);
      B(0,4.196,z,11.16,.043,.225,gold);
    }
    for(let j=-15;j<=15;j++)B(j*.31,4.5,4.01,.109,.149,10,grille);
    B(0,2.92,1.58,3.27,.932,.183,cedar);B(0,2.98,1.69,3.138,.814,.059,gold);
    sign(0,3.015,1.731,3.08,.745,'中 医 门 诊',jade,'#ffe9ab');
    // 山水漆屏前后双面，圆形月洞与金线边框。
    B(0,.012,-.76,5.58,3.71,.161,cedar);stop(0,-.76,5.58,.164,3.71);
    B(0,.32,-.66,4.43,3.1,.065,'#ebd8b3');
    inkScreen(I,0,1.91,-.619);
    sign(0,1.36,-.848,3.66,.765,'导诊台   ↗   出口',jade,ivory,pi);
    for(let i=0;i<54;i++){
      const a=i*pi/27,c=(i+1)*pi/27;
      for(const [r,col] of [[1.47,cedar],[1.411,gold]])
        beam(r*Math.sin(a),1.91+r*Math.cos(a),-.568,r*Math.sin(c),1.91+r*Math.cos(c),-.568,.021,col,5);
    }
    point('herbs',4.17,3.55,'本草标本柜');
  }else{
    // 双曲面接待岛、透光檐环和两条半透明感灯带。
    const blue='#156eb0',deep='#193e63',aqua='#66d8db';
    I.turn(0,.033,.716,[[0,0,deep],[2.36,0,deep],[2.48,.119,blue],[2.53,.182,aqua],[2.53,.218,light],
      [2.65,.794,light],[2.66,.848,blue],[2.78,.913,aqua],[2.83,.968,ivory],[2.83,1.021,light],[0,1.021,light]],56,.236);
    stop(0,.72,5.45,1.12);
    B(0,.284,1.341,2.78,.517,.137,deep);sign(0,.294,1.419,2.76,.49,'综合导诊    INFORMATION',blue,light);
    for(const side of [-1,1]){
      screen(side*1.51,1.06,.878,blue);
      staff[side>0?0:1].push([side*.912,-.159,0]);
      T(side*2.21,3.53,.854,.023,1.21,metal);
      T(side*2.17,1.06,.776,.117,.27,aqua,10);plant(side*2.17,1.329,.776,.28);
      for(let j=0;j<3;j++){
        const x=side*(3.17+j*.45);
        B(x,.05,.155,.09,.177,1.41,blue);O(x,.071,.155,.39,.057,.845,metal,12);
        T(x,.061,.155,.356,.413,light,14);T(x,.417,.155,.364,.051,aqua,14);
        for(let k=0;k<7;k++)O(x+.207*Math.sin(k*2.38),.72+.044*k,.155+.2*Math.cos(k*2.38),.127,.227+.039*k,.139,['#238469','#4eb475','#92bf50'][k%3]);
      }
      stop(side*3.6,.155,1.73,1.06);
      seats(side*5.326,4.07,4,blue);
      person(side*4.896,4.07,side>0?9:1,0,true);
      person(side*5.756,4.07,side>0?7:4,0,true);
    }
    for(let i=0;i<4;i++){
      const y=2.92+.326*i,r=3.25+i*.627;
      I.turn(0,y,.83,[[r-.42,0,light],[r-.05,0,i%2?light:aqua],[r,.073,blue],[r,.183,light],[r-.32,.182,metal]],56,.499);
    }
    B(0,2.739,2.487,3.83,.747,.257,deep);
    sign(0,2.77,2.627,3.75,.683,'第一医院  ·  门诊',blue,light,0,'OUTPATIENT SERVICES');
    B(0,2.766,-.754,2.96,.511,.121,deep);
    sign(0,2.787,-.827,2.93,.48,'↑   出口     EXIT',blue,light,pi);
    // 导诊机器人在主通道右侧，左侧的自助终端可开导诊卡。
    const x=2.92,z=3.93;
    I.turn(x,.016,z,[[.327,0,deep],[.346,.146,metal],[.354,.175,aqua],[.284,.251,light],[.19,.467,metal],[.314,.947,light],[.293,1.028,aqua],[.136,1.043,metal],[.116,1.235,deep]],20);
    O(x,1.36,z,.411,.337,.347,light,16);O(x,1.375,z+.169,.366,.217,.24,dark,16);
    for(const s of [-1,1]){
      O(x+s*.142,1.39,z+.393,.036,.078,.017,'#61fcff',10);
      O(x+s*.385,1.373,z,.065,.131,.115,blue,11);
      O(x+s*.311,.836,z,.068,.186,.12,blue,9);
    }
    B(x,.675,z+.26,.454,.24,.041,dark);
    sign(x,.692,z+.284,.43,.209,'导诊助手',blue,light);stop(x,z,.74,.77);
    point('help',x,z+.98,'问问导诊机器人',1.37);
    for(const u of [-3.02,-4.16]){
      B(u,.02,3.052,.849,1.803,.451,light);B(u,.019,3.052,.944,.097,.546,blue);
      B(u,1.002,3.308,.724,.735,.031,deep);
      sign(u,1.503,3.333,.663,.181,'智慧门诊',blue,light);
      for(let k=0;k<4;k++)B(u+(k%2?-.159:.159),1.064+.231*Math.floor(k/2),3.335,.279,.209,.011,[aqua,light,blue,aqua][k]);
      B(u,.876,3.307,.84,.061,.241,panel);
      B(u,.367,3.297,.493,.172,.102,blue);B(u,.451,3.366,.41,.052,.077,deep);
      stop(u,3.052,.86,.53);
    }
    point('kiosk',-3.02,4.05,'智慧门诊 · 导诊',1.35);
  }
  // 医生桌、诊疗床与检查显示屏。
  for(const [x,id,title,c] of [[-17.5,'triage','急诊分诊',red],[3.5,'doctor','内科就诊',tint],[10.5,'bone','骨科就诊',tint],[17.5,'nurse','入院登记',ink]]){
    desk(x-.94,-7.64,2.78,c,title);
    staff[id==='doctor'?1:id==='bone'?2:0].push([x-.71,-8.61,0]);
    point(id,x-.9,-6.4,id==='triage'?'急诊外科 · 就诊 / 交接':title);
    kit.bed(x+1.726,-9.046,String(1+Math.round((x+17.5)/7)).padStart(2,'0'),id==='triage');
    kit.curtain(x+.196,-9.314,2.069);
    kit.picture(x-3.369,-7.831,pi*.5,Math.round(x));
    kit.bottle(x-.813,1.009,-7.491);
    kit.basin(x-1.88,-10.114);
    kit.cart(x+2.658,-5.158,id==='triage');
    for(let j=0;j<4;j++)B(x-.544+j*.059,1.019,-7.554,.052,.169+j*.035,.158,[metal,tint,trim,red][j]);
    sign(x+1.73,2.635,-10.502,2.157,.359,id==='doctor'?tcm?'中医内科':'内科门诊':id==='nurse'?'住院登记':id==='bone'?'骨科诊室':'急诊医学',c,ivory);
    B(x+1.8,1.52,-10.14,1.48,.951,.15,dark);
    for(let i=0;i<13;i++){
      const val=k=>k===6?2.201:k===7?1.62:1.895+Math.sin(k*1.7)*.055;
      beam(x+1.177+i*.096,val(i),-10.045,x+1.273+i*.096,val(i+1),-10.045,.015,'#88f8c4',5);
    }
    if(id==='nurse')point('rest',x+1.82,-6.59,'病床休息',1.47);
    else kit.seats(x-2.658,-5.641,1,false,id==='doctor'?0:-1);
    if(id==='bone')kit.picture(x+3.37,-6.593,-pi*.5,3);
  }
  // 环形检查架、双层内壁、滑动床和操作台。
  const ringX=-10.5;
  // 连续环架内壁和孔径，检查灯带、操作屏、侧盖螺钉。
  const profiles=[[.648,.297,glass],[.648,-.596,'#6c93a2'],[1.356,-.597,metal],[1.436,-.396,light],
    [1.448,.263,light],[1.338,.433,panel],[1.011,.478,light],[.918,.473,tint],[.782,.428,trim],[.672,.342,light],[.648,.297,glass]];
  for(let i=0;i<56;i++){
    const v=(j,[r,z])=>[ringX+Math.sin(j*pi/28)*r,1.481+Math.cos(j*pi/28)*r,-8.944+z];
    for(let k=1;k<profiles.length;k++){
      const u=profiles[k-1],w=profiles[k];quad([v(i,u),v(i+1,u),v(i+1,w),v(i,w)],w[2],.976+.097*Math.cos(i*pi/28));
    }
    if(i%4===0)O(...v(i,[1.26,.491]),.032,.032,.039,metal,6);
  }
  for(const side of [-1,1]){
    const u=ringX+1.152*side;
    B(u,1.363,-8.441,.363,.399,.094,ink);B(u,1.518,-8.39,.291,.211,.025,'#7bc7d5');
    for(let i=-1;i<=1;i++)O(u+.101*i,1.443,-8.387,.03,.03,.037,i?panel:red,8);
    T(ringX+1.857*side,0,-9.353,.049,2.353,metal,8);
    B(ringX+1.857*side,1.471,-9.322,.197,.562,.152,light);
    B(ringX+1.857*side,1.588,-9.235,.143,.351,.033,tint);
    for(let j=0;j<5;j++)B(ringX+.456*side,.628,-6.977+j*.242,.038,.107,.167,metal);
  }
  scanIndicator(I,ringX,1.481,-8.443,.847);
  sign(ringX,2.562,-8.415,.914,.191,tcm?'CT 02':'CT 01',light,tint);
  B(ringX-2.541,.058,-7.929,1.255,.772,.728,panel);B(ringX-2.541,.806,-7.929,1.37,.099,.79,light);
  kit.computer(ringX-2.541,.918,-7.929);kit.cart(ringX+2.626,-7.166);
  stop(ringX-2.541,-7.929,1.384,.8);
  staff[2].push([ringX-2.487,-8.646,0]);
  point('insurance',ringX-2.541,-6.759,'查看就诊记录');
  kit.picture(ringX+3.369,-6.2,-pi/2);
  kit.picture(ringX-3.369,-6.115,pi/2,5);
  B(ringX,2.962,-9.097,4.99,.092,1.17,ivory);
  for(const dx of [-1.711,0,1.711])T(ringX+dx,2.921,-9.073,.255,.046,light,14);
  B(ringX,.018,-9.25,3.69,.59,1.1,metal);
  O(ringX,1.189,-8.714,.327,.064,.357,light,12);
  B(ringX,.615,-7.521,.982,.111,2.519,tint);
  B(ringX,.1,-7.42,.79,.79,1.88,panel);B(ringX,.89,-7.45,1.02,.163,3.47,light);
  B(ringX,1.055,-7.61,.83,.061,3.14,glass);stop(ringX,-7.46,1.08,3.46);stop(ringX,-9.19,3.73,1.26);
  point('scan',ringX,-4.97,'影像室 · 拍片');
  kit.seats(-3.84,-8.927,4,true,1);kit.seats(-3.84,-6.34,4,true,3);
  B(-3.52,1.402,-10.692,4.373,.517,.16,ink);
  kit.monitor(-4.803,1.477,-10.576);kit.monitor(-2.277,1.477,-10.576);
  kit.cart(-.776,-5.041);kit.picture(-6.863,-6.371,pi/2);
  staff[0].push([-.644,-7.5,-1.33]);
  kit.finish();point('observe',-3.52,-5.08,'输液留观');

  // 两翼候诊岛，西侧体检，东侧药房。
  for(const s of [-1,1]){
    if(tcm){
      // 木作候诊岛。两列等候椅后方各一组漏窗，外框、嵌条和内圈均为实体。
      const x=7.57*s;
      seats(x,7.4,6,ink);
      B(x,.073,6.68,5.42,.54,.54,ink);B(x,.61,6.68,5.57,.09,.65,trim);
      stop(x,6.68,5.5,.62);
      for(let j=-4;j<=4;j++){
        const u=x+.611*j;
        if(Math.abs(j)>2){
          B(u,.7,6.68,.084,1.87,.094,ink);
          for(let k=0;k<5;k++)B(u,1+k*.291,6.68,.62,.046,.08,trim);
        }else if(j!==0){
          T(u,.69,6.68,.132,.248,'#b9805e',10);T(u,.93,6.68,.152,.046,trim,10);
          for(let k=-2;k<=2;k++)O(u+k*.045,1.068+.062*(2-Math.abs(k)),6.69+(k%2)*.07,.06,.18,.097,k%2?'#57a073':'#386e51');
        }
      }
      B(x,2.54,6.68,5.54,.102,.16,ink);
      for(let j=0;j<24;j++){
        const a=j*pi/12,c=(j+1)*pi/12;
        beam(x+.92*Math.sin(a),1.62+.92*Math.cos(a),6.68,x+.92*Math.sin(c),1.62+.92*Math.cos(c),6.68,.045,trim);
      }
      // 专柜标本瓶和陶质煎药壶，从两侧都能看清材质与标签。
      if(s>0){
        for(let k=0;k<5;k++){
          const u=16.89+.334*k;
          T(u,1.004,2.5,.126,.37,'#905239',12);T(u,1.37,2.5,.105,.068,ink,12);
          T(u,1.425,2.5,.123,.024,trim,12);
          sign(u,1.092,2.637,.182,.152,['白芍','茯苓','陈皮','菊花','甘草'][k],ivory,ink);
        }
        I.turn(14.27,1.004,2.38,[[.132,0,ink],[.189,.19,'#956754'],[.115,.286,ink],[.154,.327,trim],[.147,.351,ink],[0,.352,ink]],16);
        T(14.27,1.355,2.38,.045,.059,trim);
        beam(14.112,1.16,2.38,14,1.29,2.38,.044,ink);
      }
    }else{
      seats(s*7.57,7.4,6,tint);
      seats(s*7.57,5.29,6,panel);
      // 门诊挂屏，号码、方向和当前区域保持一致。
      const x=s*10.58;
      T(x,2.77,6.14,.035,2.02,metal);
      B(x,1.64,6.14,2.81,1.29,.114,dark);
      B(x,2.73,6.14,2.82,.13,.14,tint);
      sign(x,2.582,6.211,2.71,.277,'候诊信息    QUEUE',tint,light);
      for(let i=0;i<3;i++)sign(x,1.68+i*.294,6.211,2.68,.277,(s<0?['体检   C014','留观   B061','影像   B025']:['骨科   A023','内科   A018','药房   D106'])[i],dark,i===2?'#fad396':'#a5f5e0');
    }
    person(7.57*s+.43,7.4,s<0?5:7,0,true);
    point('lounge',7.57*s,8.52,'候诊休息');
    plant(11.2*s,.015,6.18,1.06);stop(11.2*s,6.18,.78,.78);
    for(const j of [-1,1])T(16.4*s+2.74*j,3.69,2.61,.04,1.1,metal);
    B(16.4*s,2.98,2.61,7,.74,.18,ink);
    sign(16.4*s,2.99,2.72,6.99,.72,s<0?'体 检 服 务 区':tcm?'中 药 房':'门 诊 药 房',ink,ivory,0,s<0?'HEALTH CHECK':'PHARMACY');
  }
  desk(-18.38,2.44,3.33,ink,'体检接待');point('checkin',-18.32,3.72,'体检登记');
  staff[0].push([-18.38,1.72,0]);
  T(-14.32,.018,2.42,.69,.106,metal,18);T(-14.32,.128,2.42,.59,.036,panel,18);
  B(-14.32,.12,1.937,.16,2.23,.12,light);B(-14.32,2.31,2.16,.24,.08,.62,metal);
  for(let j=0;j<16;j++)B(-14.32,.42+j*.1,2,.12,.014,.022,tint);
  stop(-14.32,2.42,1.42,1.37);point('measure',-14.32,3.73,'一般检查');
  for(const [x,id,title] of [[-17,'report','打印报告'],[16,'pay','查询账单']]){
    const v=x>0?5.97:7.88;
    B(x,.018,v,1.28,1.89,.61,light);B(x,.062,v,1.32,.16,.66,ink);
    B(x,.98,v+.315,.99,.63,.083,dark);
    sign(x,1.619,v+.34,1.06,.211,title,tint,light);
    for(let j=0;j<4;j++)B(x+(j%2?.22:-.22),1.06+.24*Math.floor(j/2),v+.363,.37,.206,.047,j===1?trim:panel);
    B(x,.59,v+.32,.79,.1,.16,ink);B(x,.6,v+.4,.55,.036,.26,light);
    stop(x,v,1.26,.84);point(id,x,v+1.18,title);
  }
  desk(16.91,2.41,6.41,tint,'药品领取');point('pharmacy',16.93,3.64,'门诊药房 · 取药');
  staff[1].push([17.31,1.57,0]);
  medicalStaff(I.ctx.THREE,I.root,staff);
  B(16.91,.04,.51,6.51,2.88,.56,ink);stop(16.91,.51,6.51,.59);
  for(let i=0;i<8;i++)for(let j=0;j<6;j++){
    const x=14.13+i*.793,y=.14+j*.45;
    if(tcm){
      B(x,y,.805,.756,.419,.08,(i+j)%2?'#925538':'#a36246');
      B(x,y+.106,.859,.157,.056,.084,trim);
      sign(x,y+.2,.849,.38,.147,['白芍','菊花','茯苓','陈皮','黄芪','薄荷','甘草','当归'][(i+j*3)%8],ivory,ink);
    }else{
      B(x,y,.86,.82,.044,.224,ivory);
      for(let k=0;k<4;k++){
        const h=.29+.044*((i+j+k)%3),u=x+(k-1.5)*.18;
        B(u,y+.045,.851,.16,h,.165,light);
        B(u,y+.117,.938,.16,.108,.018,[trim,tint,panel,red][(i+j)%4]);
      }
    }
  }
}

// 用线条和层叠墨色在本地绘制中医门诊屏风，保留绢底纹理与日轮留白。
function inkScreen(I,x,y,z){
  const T=I.ctx.THREE,cv=document.createElement('canvas');
  cv.width=1024;cv.height=704;
  const g=cv.getContext('2d'),bg=g.createLinearGradient(0,0,0,704);
  bg.addColorStop(0,'#fff1cb');bg.addColorStop(.63,'#f7ebd3');bg.addColorStop(1,'#a6c5b7');
  g.fillStyle=bg;g.fillRect(0,0,1024,704);
  let seed=7;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<10010;j++){
    g.fillStyle=j%2?'#a76d2918':'#fffeef59';g.fillRect(rnd()*1024,rnd()*704,1+rnd()*4,.72);
  }
  function disc(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill();
  }
  disc(614,209,65,'#de7952');
  for(let i=0;i<4;i++){
    const h=354+i*64;
    g.beginPath();g.moveTo(-1,704);
    for(let j=0;j<=1028;j+=3){
      const q=j*.01+i*1.32;
      g.lineTo(j,h-Math.abs((j-512)*.34)+Math.sin(q)*50+Math.cos(q*3.6)*17+Math.sin(q*11)*9+rnd()*10);
    }
    g.lineTo(1028,704);g.closePath();g.fillStyle=['#c6d0bc','#9ab3a7','#678d83','#426a65'][i];g.fill();
    for(let j=0;j<304;j++){
      g.fillStyle='#fff5df75';g.fillRect(rnd()*1024,h+rnd()*98,1+rnd()*100,1+rnd()*3);
    }
  }
  g.strokeStyle='#563c2c';
  function twig(x,y,len,angle,n){
    const u=x+len*Math.cos(angle),v=y+len*Math.sin(angle);
    g.lineWidth=n*1.91;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
    if(n>1){
      twig(u,v,len*.715,angle+.28,n-1);
      twig(u,v,len*.691,angle-.52,n-1);
    }else for(let j=0;j<14;j++)disc(u+rnd()*42-21,v+rnd()*22-11,2+rnd()*6,['#ab4734','#e8835e','#e4a063'][j%3]);
  }
  twig(-8,51,130,.359,6);twig(1030,54,107,2.79,5);
  for(let j=0;j<4;j++){
    const u=377+j*38,v=137+16*Math.sin(j*1.1);
    g.lineWidth=3;g.beginPath();g.moveTo(u,v);g.lineTo(u+10,v+7);g.lineTo(u+23,v-2);g.stroke();
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(4.39,3.02),new T.MeshBasicMaterial({map,toneMapped:false}));
  m.material.userData.noToy=true;m.position.set(x,y,z);m.name='山海与梅 · 中医院漆屏';I.root.add(m);
}
