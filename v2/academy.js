import {crafted} from './finish_carve.js?v=1012';
import {readingHall} from './xmu_reading.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {boundary} from './xmu_edge.js?v=1012';

const brick='#a85844',cream='#fff1d1',ink='#263e49',wood='#b8794b',jade='#1f7664';
const books=['#5b89a2','#d49c35',jade,brick,'#4f5073','#efd2a3'];
// 以道路和校门切断围墙，跟随坡面；分区批绘，碰撞仅查相邻的 16 米方格。
export function campusEdge(ctx){
  const fences=new Map(),parts=new Map(),index=(x,z)=>Math.floor(x/16)*256+Math.floor(z/16);
  for(const [x,z,w,a] of boundary){
    const c=Math.cos(a),s=Math.sin(a),y=ctx.ground(x,z);
    const dh=Math.abs(ctx.ground(x+c*w/2,z-s*w/2)-ctx.ground(x-c*w/2,z+s*w/2));
    if(dh>.9||y<.6)continue;
    const key=Math.floor(x/180)*256+Math.floor(z/180);
    if(!parts.has(key))parts.set(key,[]);
    parts.get(key).push([x,z,w,a,y,c,s]);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const id=index(x+i*16,z+j*16);
      if(!fences.has(id))fences.set(id,[]);
      fences.get(id).push([x,z,c,s,w*.5,y]);
    }
  }
  (ctx.blockers??=[]).push((x,z,y)=>fences.get(index(x,z))?.some(([u,v,c,s,h,t])=>y>t-.84&&y<t+1.83&&Math.abs((x-u)*c-(z-v)*s)<h+.11&&Math.abs((x-u)*s+(z-v)*c)<.29));
  const chunks=[...parts.values()].map(rows=>({rows,x:rows[0][0],z:rows[0][1]}));
  (ctx.onFrame??=[]).push(()=>{
    const p=ctx.camera.position;
    for(const chunk of chunks){
      const visible=(p.x-chunk.x)**2+(p.z-chunk.z)**2<490**2;
      if(!visible){if(chunk.obj)chunk.obj.visible=false;continue;}
      if(!chunk.obj){
        const k=kitchen(ctx.THREE);
        for(const [x,z,w,a,y,c,s] of chunk.rows){
          const X=x-c*w*.5,Z=z+s*w*.5;
          k.box(x,y-.48,z,w+.03,1.09,.28,brick,a);k.box(x,y+.61,z,w+.02,.092,.34,cream,a);
          k.box(X,y-.52,Z,.42,2.48,.42,brick,a);
          k.box(X,y+1.96,Z,.56,.18,.56,cream,a);k.box(X,y+2.14,Z,.37,.11,.37,brick,a);
          for(const h of [.84,1.68])k.box(x,y+h,z,w,.07,.1,ink,a);
          for(let j=1;j<12;j++)k.box(X+w*j/12*c,y+.68,Z-w*j/12*s,.044,1.14,.041,ink,a);
        }
        chunk.obj=k.mesh();chunk.obj.name='厦大 · 红砖围墙';ctx.scene.add(chunk.obj);
      }
      chunk.obj.visible=true;chunk.obj.material.color.setScalar(1-.74*ctx.U.uNight.value);
    }
  });
}
function label(ctx,g,str,x,y,z,w,h,col=jade){
  const [cv,c]=ctx.cv(1024,144);c.fillStyle=col;c.fillRect(0,0,1024,144);
  c.font='bold 93px "Microsoft YaHei",sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillStyle=cream;c.fillText(str,512,74,972);
  const T=ctx.THREE,map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  m.position.set(x,y,z);g.add(m);
}
function tableOrders(order){
 const points=[];
 for(const x of [3.34,10.66])for(const z of [3.35,5.88,8.41]){
   points.push({u:[x-2.62,x+2.62],v:[z-1.265,z+1.265],t:'餐桌 · 坐下点餐',s:'选择相邻空位',go:order})
 }
 return points
}
function studyDesk(k,x,z,food,idx){
  const {box:b,tube:t}=k;
  b(x,.727,z,2.45,.07,1.02,'#dfa968');
  for(const u of [-.93,.93])for(const v of [-.36,.36])b(x+u,.01,z+v,.07,.72,.07,ink);
  for(const a of [-1,1])for(const d of [-1,1]){
    const u=x+a*.64,v=z+d*.77;
    b(u,.42,v,.54,.07,.46,jade);b(u,.48,v+d*.18,.5,.37,.058,wood);
    for(const l of [-.2,.2])for(const r of [-.16,.16])b(u+l,0,v+r,.042,.43,.042,ink);
    if(food){
      if((idx+a+d)%3===0)continue;
      b(u,.80,z+d*.233,.75,.028,.421,'#719aa3');
      k.noodles(u-.127,.83,z+d*.24,idx%2===0);k.tea(u+.196,.83,z+d*.22,idx%3);
    }else{
      b(u,.80,z+d*.22,.44,.017,.305,books[idx%6]);
      for(const l of [-1,1]){
        b(u+.104*l,.818,z+d*.22,.195,.013,.285,cream);
        for(let r=0;r<8;r++)b(u+.104*l,.832,z+d*.22-.096+r*.026,.149,.002,.004,'#9d9582');
      }
      t(u+.31,.8,z+d*.164,.047,.2,books[(idx+2)%6]);
    }
  }
  if(!food){t(x,.8,z,.047,.46,ink);t(x,1.24,z,.28,.14,jade,12,.41);}
}
function shell(b,color,dado){
  b(7,0,0,14,4,.155,color);b(7,0,.1,14,1.03,.13,dado);
  for(const sd of [-1,1]){
    b(7+sd*4.14,0,10,5.72,4,.15,color);b(7+sd*4.14,0,9.91,5.72,1,.12,dado);
    b(7+sd*1.29,0,9.89,.15,2.85,.28,wood);
    b(7+sd*1.21,0,9.43,.09,2.76,1.1,wood);
  }
  b(7,2.77,10,2.57,1.23,.18,color);
}
function furnish(ctx,g,food,title){
  const k=kitchen(ctx.THREE),{box:b,tube:t,oval:o}=k;
  b(7,-.16,5,14,.16,10,'#998879');b(7,3.95,5,14,.17,10,cream);
  for(let i=0;i<14;i++)for(let j=0;j<10;j++)b(i+.5,-.02,j+.5,.991,.022,.991,(i+j)%2?'#eadbcc':'#e5d6c6');
  shell(b,'#f9e6cc',jade);
  for(const a of [-1,1]){
    const x=7+a*6.98;
    b(x,0,5,.19,4,10,'#d7c1a4');
    for(let j=0;j<5;j++){
      const z=1+j*2;
      b(x-a*.111,.93,z,.12,2.31,1.78,'#9ac8d8');b(x-a*.19,.82,z,.34,.14,1.93,cream);
      b(x-a*.187,.94,z,.065,2.29,.068,cream);b(x-a*.186,2.63,z,.064,.067,1.84,cream);
      for(let l=0;l<5;l++)b(x-a*.208,3.18-l*.07,z,.063,.039,1.8,'#6e9f9f');
      for(let r=0;r<3;r++)o(x-a*.157,1.04,z+(r-1)*.42,.027,.27+(j+r)%3*.18,.39,'#84b16d');
    }
    for(const z of [1,8.93]){
      const u=x-a*.65;t(u,.01,z,.29,.58,brick);t(u,.52,z,.33,.09,cream);t(u,.59,z,.046,.82,wood);
      for(let i=0;i<8;i++)o(u+.23*Math.sin(i),1.15+i*.086,z+.23*Math.cos(i),.244,.3,.22,i%2?jade:'#75ad4f');
    }
  }
  for(let j=1;j<10;j++){
    b(7,3.87,j,14,.09,.139,'#b88159');
    for(let i=0;i<3;i++)if(j%2===0)b(2.5+i*4.5,3.84,j,2.42,.091,.32,'#ffffed');
  }
  for(let j=0;j<3;j++)for(const a of [-1,1])studyDesk(k,7+a*3.66,3.35+j*2.53,food,j+(a>0?3:0));
  if(food){
    b(7,0,1.52,10.8,1,.65,jade);b(7,.97,1.52,11.1,.115,.82,'#e5ddcc');
    b(7,2.44,1.35,11.55,.22,1.21,wood);
    for(let j=0;j<4;j++){
      const x=2.92+2.72*j;
      label(ctx,g,['01　闽南沙茶面','02　海蛎煎','03　卤肉饭','04　花生汤'][j],x,2.23,1.977,2.64,.51,j%2?brick:jade);
      b(x-1.35,1.06,1.45,.06,1.4,.06,ink);
      for(let i=0;i<4;i++){
        const u=x-.92+i*.59;
        b(u,1.085,1.49,.53,.072,.494,'#98a9ad');b(u,1.154,1.49,.47,.025,.436,'#624934');
        if(!crafted)for(let l=0;l<14;l++)o(u+Math.sin(l*2.1)*.17,1.193,1.49+Math.cos(l*1.4)*.15,.067,.06,.071,['#cf6030','#66ae41','#ea9639','#f6ce73'][i],5);
      }
    }
    makeFolk(ctx.THREE).crowd(g,[3.3,6.11,8.3,11.07].map((x,i)=>({x,y:.01,z:.66,v:i+1})));
  }else{
    for(let j=0;j<5;j++){
      const x=1.83+j*2.58;
      b(x,.01,.45,2.56,2.69,.51,'#81543d');
      for(let r=0;r<6;r++){
        const y=.09+.424*r;b(x,y,.64,2.52,.051,.45,wood);
        for(let m=0;m<26;m++){
          const X=x-1.168+m*.093,h=.238+.022*((m+3*j+r*5)%6);
          b(X,y+.055,.74,.081,h,.174,books[(m*m+j+r+m)%6]);b(X,y+h,.832,.068,.013,.013,cream);
        }
      }
    }
    label(ctx,g,'地方文献　·　阅览室',7,3.05,.37,5.27,.57,brick);
  }
  if(food)label(ctx,g,title,7,3.18,1.92,3.42,.59,ink);
  g.add(k.mesh());
}
// 继续使用厦大已有的室内碰撞层、提示、餐费与时间规则。
export function addStudy(ctx,pocket,openMenu){
  const solids=[[.1,0,13.9,1.98]];
  for(const x of [3.34,10.66])for(const z of [3.35,5.88,8.41])solids.push([x-1.38,z-1.12,x+1.38,z+1.12]);
  const meal=pocket({id:'meal',W:14,D:10,H:4,pad:.3,
    floor:()=>0,spawn:[7,8.92,Math.PI],solids,build:g=>furnish(ctx,g,true,'南光餐厅')});
  meal.acts=[{u:[.15,13.85],v:[.93,3.24],t:'窗口打饭',s:'四个窗口 · 查看今日菜单',go:openMenu},...tableOrders(openMenu)];
  const read=readingHall(ctx,pocket,()=>{
    const r=ctx.game?.consume?.({n:'图书馆自习',where:'厦大图书馆',mins:60,cd:30})||{ok:true};
    ctx.toast?.(r.ok?'完成一小时自习':'阅览室',r.ok?'读完了一章闽南建筑史。':r.msg||'刚自习过，休息一下。');
  });
  return {meal,read};
}

// 一中校园的教室、学生公寓、食堂与阅览室共用校园碰撞层，各自建模、各自出入。
export function secondaryStudy(ctx,pocket,choose){
  const rooms={};
  for(const [i,id,title] of [[0,'course','地理教室'],[1,'lunch','一中食堂'],[2,'stack','校图书室'],[3,'rest','学生公寓']]){
    const food=i===1,solids=[];
    if(i===1||i===2){
      solids.push([.1,0,13.9,food?1.98:1.03]);
      for(const x of [3.34,10.66])for(const z of [3.35,5.88,8.41])solids.push([x-1.38,z-1.12,x+1.38,z+1.12]);
    }
    const R=rooms[id]=pocket({id,W:14,D:10,H:4,pad:.3,floor:()=>0,spawn:[7,8.94,Math.PI],solids,build(g){
      if(i===1||i===2){furnish(ctx,g,food,title);return;}
      const k=kitchen(ctx.THREE),{box:b,tube:t,oval:o}=k;
      const wall=i===0?'#77b6a7':'#98b3c8';
      b(7,-.14,5,14,.14,10,'#ddc8a6');b(7,3.85,5,14,.2,10,cream);
      shell(b,cream,wall);
      for(const x of [.06,13.94]){
        b(x,0,5,.24,3.91,10,cream);b(x,0,5,.3,1.07,10,wall);
        for(let j=0;j<4;j++){
          const z=1.2+j*2.5;b(x,.99,z,.29,2.17,2.2,'#98cee8');b(x,.96,z,.42,.09,2.4,cream);
          for(let l=0;l<3;l++)b(x,1,z+(l-1)*.76,.32,2.22,.044,cream);
          b(x,2.61,z,.33,.046,2.2,cream);
        }
      }
      for(const x of [3,7,11])for(const z of [2,5,8]){
        b(x,3.71,z,2.48,.15,.46,'#b3ab96');b(x,3.64,z,2.34,.089,.34,'#fffdfa');
      }

      if(i===0){
        b(7,.88,.16,8.8,2.1,.18,wood);
        label(ctx,g,'地理　海岸与城市',7,1.96,.26,8.52,1.88,'#19534a');
        b(7,.93,.38,9.06,.07,.2,'#846650');b(7,.02,1.48,1.9,1.01,.72,wood);
        b(7,1.02,1.48,2.02,.09,.81,'#ddad72');
        t(7.55,1.11,1.43,.061,.35,ink);o(7.55,1.52,1.43,.267,.271,.267,'#4d96b9',12);
        for(let j=0;j<7;j++)o(7.55+Math.sin(j)*.176,1.51+.192*Math.cos(j),1.596,.094,.077,.087,'#8ebf62');
        solids.push([5.92,.22,8.08,2.05]);
        const kids=[];
        for(let r=0;r<4;r++)for(let j=0;j<8;j++){
          const z=3.17+r*1.47,x=1.44+j*1.34+(j>=4?1.78:0);
          b(x,.73,z,1.12,.08,.55,'#edb265');b(x,.52,z,.95,.21,.51,wood);
          b(x,.42,z+.56,.52,.069,.38,jade);b(x,.46,z+.73,.55,.42,.054,jade);
          for(const a of [-1,1]){b(x+a*.44,0,z,.059,.72,.31,ink);b(x+a*.21,0,z+.54,.042,.44,.24,ink);}
          b(x,.814,z,.38,.027,.26,cream);b(x,.844,z,.008,.002,.25,ink);t(x-.35,.813,z,.043,.188,books[j%6]);
          if((r+j)%4===0)kids.push({x,y:0,z:z+.54,v:(j+r*2)%7,ry:Math.PI});
          solids.push([x-.61,z-.35,x+.61,z+.88]);
        }
        makeFolk(ctx.THREE).crowd(g,kids,'sit');
      }else{
        for(const x of [2.06,11.94])for(let j=0;j<3;j++){
          const z=1.82+j*2.77;
          for(const a of [-1,1])for(const d of [-1,1])b(x+a*.6,0,z+d, .057,2.26,.057,ink);
          for(const h of [.48,1.77]){
            b(x,h,z,1.23,.11,2.03,wood);b(x,h+.11,z,1.18,.13,1.97,cream);
            if(!crafted){b(x,h+.24,z+.21,1.11,.11,1.45,books[j+1]);b(x,h+.24,z-.71,.85,.14,.35,'#fffef7');}
            for(const a of [-1,1])b(x+a*.59,h+.44,z,.042,.055,1.96,ink);
          }
          for(let r=0;r<6;r++)b(x,.21+.278*r,z+1.027,1.19,.058,.051,ink);
          solids.push([x-.76,z-1.1,x+.76,z+1.24]);
        }
        for(let j=0;j<6;j++){
          b(4.83+j*.86,0,.56,.84,2.27,.9,j%2?wall:jade);
          b(5.06+j*.86,1.04,1.022,.073,.19,.051,cream);
        }
        solids.push([4.29,0,9.84,1.15]);label(ctx,g,'学生公寓　·　自律互助',7,2.89,.19,5.36,.72);
        for(const x of [4.76,9.24]){studyDesk(k,x,5,false,3);solids.push([x-1.37,3.9,x+1.37,6.1]);}
      }
      g.add(k.mesh());
    }});
    R.acts=[
      {u:[.2,13.8],v:[1,food?3.21:8.51],t:['课堂答题','窗口点餐','自习一小时','午休半小时'][i],s:title,go:()=>choose(i)},...(food?tableOrders(()=>choose(i)):[])];
  }
  return rooms;
}
