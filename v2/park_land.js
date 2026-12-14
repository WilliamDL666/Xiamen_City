import {attraction} from './park_rides.js?v=909';
import {spire,pagoda} from './park.js?v=909';
const pi=Math.PI,TAU=pi*2,{sin,cos}=Math;
const ink='#254258',ivory='#fff6dc',gold='#ffb837',red='#d44640',aqua='#1eafc2';
const colors=[red,'#278aca',gold,'#913d75','#29826e','#ee7237'];
// 阵列仅记录相邻项目的编号。存档和目录仍按原顺序。游线依据公开推荐顺序分区，距离与方位是游戏缩尺。
const sectors=[
  [[6,14,15,5,1,0],[3,8,10,11,9,7],[2,12,-1,-1,18,16],[22,13,-1,20,19,21],[24,23,25,26,17,4]],
  [[0,11,10,6,2],[3,8,7,4,1],[9,-1,-1,-1,5],[12,13,-1,14,15],[16,17,-1,18,19]],
  [[5,4,1,2],[6,-1,-1,0],[9,3,7,8],[10,11,12,13]]
];
function groundsPlan(n){
  const rows=sectors[n],cols=rows[0].length,points=[],lanes=[],water=[];
  const W=cols*31+9,D=rows.length*31+22;
  const x=i=>(i-(cols-1)*.5)*62,z=j=>(j-(rows.length-1)*.5)*62-13;
  const edge=n===1?23:19;
  for(const [j,row] of rows.entries()){
    const lane=z(j)+29;
    lanes.push([0,lane,W*2-6,11]);
    for(const [i,id] of row.entries())if(id>=0){
      // 不规则退界，保留设施两侧步道和前方排队区。
      const u=x(i)+4*Math.sin(j*2+i*4+n),v=z(j)+2.8*Math.cos(i+j*4);
      points[id]=[u,v];
      lanes.push([u,v+23,33,16]);
    }
  }
  for(let i=0;i<=cols;i++){
    const u=x(i-.5);
    lanes.push([u,-4,9,D*2-24]);
  }
  const mid=z(n===2?1:2);
  water.push([0,mid,n===1?48:39,17]);
  lanes.push([0,D-29,edge*1.6,55],[0,D-25,2*W-10,22]);
  if(n===1)lanes.push([0,D-93,25,117]);
  return {points,lanes,water,W,D};
}
function promenade(q,n,plan,color){
  const {box:b,tube:t,oval:o,tree,lamp,bench,sign,stop,person,turn,beam}=q;
  const {lanes,water,W,D}=plan;
  const paving=n===1?'#dec8ad':n===2?'#ffe3ad':'#f3cfaa';
  for(const [x,z,w,d] of lanes){
    b(x,.039,z,w,.014,d,paving);
    if(w>100||d>120)for(const s of [-1,1]){
      const long=w>d;
      b(x+(long?0:s*(w/2-.59)),.054,z+(long?s*(d/2-.59):0),long?w:.23,.004,long?.23:d,'#c58b6b');
      for(let j=-Math.floor(Math.max(w,d)/8)+1;j<Math.max(w,d)/8;j++){
        const u=long?x+j*4:x+s*(w/2-1.21),v=long?z+s*(d/2-1.21):z+j*4;
        b(u,.058,v,.56,.006,.56,ivory,.785);
      }
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<Math.floor(W/5);i++){
      const x=-W+6+i*10,z=s*(D-3);
      if(s===1&&Math.abs(x)<101)continue;
      tree(x,z,9+i%6,i%5===0);
    }
  }
  for(const [x,z,rx,rz] of water){
    // 水池的走道、驳岸与倒角共用边界。挡住水面，保留环湖步道。
    for(const [r,h,c] of [[1,.36,'#b98660'],[.99,.43,ivory],[.958,.46,'#309eaf'],[.86,.47,'#4fc1c4']])
      turn(x,.04,z,[[rx*r,0,c],[rx*r,h,c],[0,h,c]],48,rz/rx);
    for(let i=-9;i<=9;i++)stop(x+i*rx/10,z,rx*.2,rz*2*Math.sqrt(1-(i/10)**2));
    if(n===1)pagoda(q,x,z,5,6);
    else{
      turn(x,.47,z,[[0,0,aqua],[4,0,ivory],[3.4,.8,gold],[1,1.1,ivory],[.62,5,ivory],[3.5,5.7,gold],[0,6,'#9eeaff']],24);
      o(x,8,z,1.55,1.55,1.55,gold,12);
      for(let i=0;i<14;i++){
        const a=i*TAU/14;
        for(let j=0;j<9;j++){
          const at=u=>[x+sin(a)*(3+u*8),6.37+u*9-u*u*14.9,z+cos(a)*(3+u*8)];
          beam(...at(j/9),...at((j+1)/9),.105,'#aaefff',5);
        }
      }
    }
    for(let i=0;i<24;i++){
      const a=i*TAU/24,u=x+sin(a)*(rx+3),v=z+cos(a)*(rz+3);
      if(i%3===1)lamp(u,v);else if(i%3===2)bench(u,.061,v,3.8,a);else tree(u,v,6+i%4,true);
    }
  }
  // 入口两侧的游客服务、休息和餐饮。
  const services=n===2?['更衣寄存','泳具小铺','清凉冰饮','游客服务']:['游客服务','纪念品','茶点小铺','游客休息室'];
  for(const sd of [-1,1]){
    for(let j=0;j<2;j++){
      const x=sd*(33+j*48),z=D-8,c=j?(n===1?'#b04935':'#16797d'):color;
      b(x,0,z,17,4.4,7,ivory);stop(x,z,17,7);
      b(x,.75,z-3.59,15.7,2.65,.16,ink);
      for(let k=-4;k<=4;k++){
        const u=x+1.7*k;
        b(u-.8,.6,z-3.76,.1,3.3,.22,c);b(u,1,z-3.72,1.3,1.92,.12,k%2?'#b6e0df':'#e4bb81');
        b(u,3.19,z-4.21,1.7,.22,1.52,k%2===0?ivory:c);
        b(u,2.93,z-4.9,1.7,.27,.14,k%2===0?ivory:c);
      }
      b(x,.88,z-4,16,.2,1,'#b6774f');
      b(x,4.25,z,18,.52,8,c);b(x,4.77,z,16,.38,6,c);b(x,5.15,z,14,.33,4,c);
      sign(x,3.57,z-4.12,9,1.29,services[j+(sd===1?2:0)],ink,ivory,pi);
      person(x-3,z-5.4,j+4,pi);person(x+1.5,z-5.75,j+2,pi+.4);
    }
    for(let j=0;j<9;j++){
      const x=sd*(17+j*9.7);if(x>W-4||x<4-W)continue;
      tree(x,D-36,6+j%4,j%2===0);lamp(x,D-33);
      if(j%3===2)bench(x,.08,D-31,4);
    }
    for(let j=0;j<12;j++){
      const z=D-56-j*(2*D-76)/12;
      tree(sd*(W-3),z,9+j%3,j%5===0);
    }
  }
  for(let i=-7;i<=7;i++){
    if(!i)continue;
    const x=i*1.03; b(x,.07,D-13,.35,1.04,1.6,ink);b(x,1.11,D-13,.37,.05,1.6,i%2?gold:aqua);
    stop(x,D-13,.33,1.6);
  }
  for(let j=0;j<10;j++){
    const x=(j%2?1:-1)*(3+j*1.26);
    person(x,D-19-j%3*3.87,j+1,j*.9);
  }
}
function garden(q,d){
  const {x,z,i,park:n,c,k}=d,{box:b,tube:t,oval:o,beam,turn}=q;
  const orient=n===1,water=n===2,temple=orient||d.name==='秦陵历险';
  const petals=['#fa6274','#fff2b3','#f98ab9','#f87649'],leaves=['#2c8052','#35764c','#459945','#5eaa55'];
  // 把主题馆侧立面和相邻游线接起来，退开轨道、检票口和人行线。
  const hall=['stage','fly'].includes(k)||/童梦|熊熊|巡游|火焰山|神州塔|哪吒/.test(d.name);
  for(const s of [-1,1]){
    const X=x+s*21.4;
    b(X,.043,z,3.72,.32,37,orient?'#918878':'#bb8b64');
    b(X,.364,z,3.55,.11,37,ivory);
    for(let j=0;j<13;j++){
      const u=X+.53*s*Math.sin(j*3.93),v=z-16.67+2.78*j;
      o(u,.56,v,1.82,.72,1.98,leaves[(i+j)%4],5);
      if(j%3){
        for(let l=-1;l<=1;l++)o(u+.39*s,1.06,v+l*.71,.46,.37,.58,petals[(i+j+l+4)%4],5);
      }else{
        const h=4+(j+i)%6;
        t(u,.31,v,.19,h,'#674129',6);
        for(let l=0;l<4;l++)o(u+1.16*Math.sin(l*4.71),h-.41+l*.46,v+1.16*Math.cos(l*4.71),1.94,1.72,2.06,leaves[(i+j+l)%4],6);
      }
    }
    if(hall){
      const wall=x+s*11.59;
      for(let j=0;j<5;j++){
        const v=z-8.6+j*2.31;
        b(wall,.28,v,.22,9.07,2.16,temple?'#6a312c':ink);
        b(wall+.18*s,1.09,v,.23,6.86,1.89,temple?'#c79850':'#53adbe');
        for(const h of [2.34,4.47,6.59])b(wall+.29*s,h,v,.17,.11,2.18,ivory);
        t(wall+.31*s,.12,v-1.1,.17,9.4,temple?red:ivory,6);
      }
      b(wall,8.63,z-4,1.18,.3,12.78,gold);
      for(let j=0;j<4;j++){
        const u=x+s*(1.61+2.88*j);
        b(u,.21,z-10.15,2.68,8.91,.41,temple?'#9f4436':'#2b7291');
        b(u,1.51,z-10.44,2.42,5.91,.17,temple?'#d59c53':'#a3d9dc');
      }
      // 两侧檐廊。额枋带瓦当，柱网后面保留窗格。
      for(let j=0;j<5;j++){
        const u=x+s*(4.63+j*1.5),v=z+5.92;
        b(u,.61,v,1.42,5.68,.28,ink);
        for(let l=0;l<7;l++)b(u,.87+l*.746,v+.166,1.38,.09,.09,'#b68b51');
        t(u,.5,v+.46,.147,6.14,temple?'#9b312b':'#efb95e',7);
        b(u,6.31,v,1.69,.42,3.36,temple?'#245562':c);
        t(u,5.73,v+1.41,.19,.62,'#ffc56b',6);
      }
    }
    for(let j=0;j<8;j++){
      const a=x+s*(4.16+j*1.98),v=z+24.6;
      b(a,.06,v,1.95,.026,.64,j%2?ivory:c);
    }
    const u=x+s*9.63;
    b(u,.12,z+17.86,.14,4.89,.14,ink);
    b(u,2.32,z+17.86,1.12,2.63,.13,temple?'#822423':c);
    b(u,2.39,z+17.94,1.12,.12,.07,gold);
    b(u,3.7,z+17.94,.53,.53,.07,ivory);
    o(u,5.18,z+17.86,.165,.185,.165,gold,6);
  }
  if(hall&&temple){
    for(let j=-10;j<=10;j++){
      const h=10.44+.95*(Math.abs(j)/10)**4;
      b(x+j*1.24,h,z-1,1.29,.38,18.87,'#264650');
      b(x+j*1.24,h+.38,z-1,1.29,.15,18.91,'#4e8680');
      b(x+j*1.24,h-.22,z+8.25,1.29,.21,.5,gold);
    }
  }
  if(water||k==='spin'||k==='swing'){
    for(let j=0;j<12;j++){
      const a=j*2.92-16;
      b(x+a,.06,z-18.14,2.86,1.32,.38,j%2?ivory:c);
      t(x+a,.04,z-18.14,.062,4.74,ink,5);
      b(x+a+.54,3.49,z-18.14,1.07,1.14,.073,j%2?c:gold);
    }
  }
}

function queue(q,d){
  const {box:b,person,stop,sign}=q,{x,z,c}=d;
  // 排队区与出口分列两边。中间保留双向动线，地图与游玩结束都落在净空位置。
  for(const side of [-1,1]){
    const u=x+side*3.42;
    for(let i=0;i<4;i++){
      const v=z+18.1+i*1.63;b(u,.06,v,.12,1.06,.12,ink);
      b(u,1.12,v,.155,.1,.155,gold);
    }
    b(u,1.05,z+20.56,.118,.09,5.01,c);stop(u,z+20.56,.13,5);
    b(u,.1,z+23.14,.63,1.17,.98,ink);b(u,1.27,z+23.14,.66,.09,1,gold);
  }
  for(let j=0;j<3;j++){
    const u=x-6.32-j*2.69;
    b(u,.082,z+21.8,2.7,.08,1.36,j%2?ivory:c);
    if(j<2)person(u,z+21.9,2+j+d.i%4,1.51);
  }
  sign(x,2.28,z+17.35,5.9,.64,'入口     /     出口',ink,ivory);
}

export function parkLand(ctx,n,entries,decor){
  const p=ctx.parks,A=ctx.atlas,G=ctx.grounds,name=p.names[n],plan=groundsPlan(n),{W,D}=plan;
  const list=p.catalog[n];
  const site=G.site('ft'+n,name,2760,-6510,W,D,q=>{
    const {box:b,sign,tree,stop,person,act,lamp}=q;
    const color=[red,'#743344',aqua][n];
    b(0,0,0,W*2,.04,D*2,n===2?'#f9dea4':'#9fc775');
    promenade(q,n,plan,color);
    for(const i of [-1,1]){
      const x=i*10;
      if(n===1)pagoda(q,x,D-6,3);else spire(q,x,D-6,9,2.65,ivory,color);
      stop(x,D-6,6,6);
    }
    b(0,5.42,D-6,21,2.71,2.24,color);
    sign(0,5.54,D-7.15,17,2.33,'方特'+name,color,ivory,pi);
    act(0,D-10,'回三园广场',()=>p.go(-1),4.6);
    for(const d of list){
      const {x,z,c,k,i}=d;
      b(x,.05,z,40,.06,38,n===2?'#74d9e2':i%2?'#eac288':'#f9dfa9');
      for(const sd of [-1,1]){
        b(x+sd*11.8,.12,z+17,13.6,.18,.46,c);
        for(let j=0;j<8;j++)b(x+sd*(5+j*1.93),.3,z+17,.12,1.03,.14,ink);
        b(x+sd*11.8,1.29,z+17,13.6,.09,.13,ink);
        b(x+sd*4,.07,z+17,.42,4.52,.42,c);
        tree(x+sd*18.28,z+13,6.78,i%6===1);
        tree(x+sd*18.33,z-13,8.11);
        lamp(x+sd*9.9,z+18);
        q.bench(x+sd*14,.12,z+19.4,3.25);
      }
      b(x,3.02,z+17,9,1.54,.66,c);
      if(n===0&&i===18)for(const sd of [-1,1])for(let a=0;a<3;a++){
        const u=x+sd*(4+a*.48);
        b(u,.07,z+17,.44,4.68,.7,'#48362a');b(u,3.7,z+17,.54,.24,.82,gold);
        b(u,4.79,z+17,1.28,.29,1.87,ink);
      }b(x,4.56,z+17,9.56,.25,.89,gold);
      sign(x,3.13,z+17.35,8.8,1.35,d.name,c,ivory,0,(i+1)+'  /  '+name);
      stop(x,z,38.2,34.72);
      act(x,z+19.49,d.name+'　·　开始体验',()=>p.play(d),4.42);
      person(x-4.68,z+18.1,i%6,.2);person(x+5.73,z+18,4+i%9,-.35);
      queue(q,d);garden(q,d);
      d.model=attraction(q,d);
      decor?.(q,d);
    }
    let j=0;
    q.tick((dt,time)=>{
      for(const d of list)d.model.detail.visible=Math.hypot(ctx.__P.x-site.X-d.x,ctx.__P.z-site.Z-d.z)<74;
      if(p.game)return;
      // 仅更新身边的设施，远处只保留静态轮廓。
      for(const d of list)if((d.i%2)===(j%2)&&Math.hypot(ctx.__P.x-site.X-d.x,ctx.__P.z-site.Z-d.z)<81)d.model.pose((time*.038+d.i*.18)%1);
      j++;
    });
  },560+n*120);
  site.plan=plan;p.sites[n]=site;
  for(const [i,[title,k,m='星月云']] of entries.entries()){
    const [x,z]=plan.points[i];
    list.push({i,x,z,k,site,name:title,motifs:Array.from(m),key:'ft_'+n+'_'+i,park:n,c:colors[(i+n)%6]});
  }
  site.directory=()=>{
    p.keep();
    const visited=list.filter(d=>A.state[d.key+'_played']).length;
    A.menu(name+'　'+visited+' / '+list.length,'点选项目到入口，按 F 或点屏幕提示开始。',[
      ['回三园广场',()=>p.go(-1)],...list.map(d=>[(A.state[d.key+'_played']?'✓ ':'')+d.name+(A.state[d.key]?'　最佳 '+A.state[d.key]:''),
      ()=>site.goto(d.x,d.z+20,pi)])]);
  };
}
