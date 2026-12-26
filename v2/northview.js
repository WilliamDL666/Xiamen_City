// 湖里公园。保留 127598701 水面及 167175113 跨水步径。双亭、游船、入口石参考
// https://www.fjdaily.com/app/content/2023-05/02/content_1867078.html
// https://www.sohu.com/a/425526484_411869
import {streetscape,bench,garden,bollard} from './foreshore.js?v=1012';
import {CX,CZ,DECK as Y,shore,bank,alley,dist2,northTree} from './northview_plan.js?v=1012';
import {lakeBanks} from './northview_bank.js?v=1012';
import {lakeBoats} from './northview_boats.js?v=1012';
import {parkPavilions} from './northview_piers.js?v=1012';

const timber='#925336',stone='#c3b8a7',rail='#673e2d',cream='#ffedd5';
const {hypot,PI}=Math;
export function northView(ctx){
  const older=ctx.noTree;
  ctx.noTree=(x,z,r)=>northTree(x,z)||!!older?.(x,z,r);
  return streetscape(ctx,{id:'northview',title:'湖里公园',at:[CX,CZ,0],radius:198,near:148,horizon:1530,labels:8,build});
}
const bridge=[[-2.4,46],[6.87,44.2],[10.25,40],[22.81,40],[27.21,42],[37.13,43],[44.4,53],[53.92,53],[58,57],[58,63]];
// 可走中心线从摊位的前方、连亭的两列柱子中间通过。
const loop=[
  shore[0],[-31.25,33.65],[-26.13,32.69],[-13,32.41],[.68,32.71],[.67,41.83],
  ...shore.slice(6,53),
  [41.98,-19.97],[35.56,-18.68],[26.89,-18.61],[19.55,-19.43],[11.29,-20.424],[5.71,-20.69],
  ...shore.slice(62)
];
const deckRect=(x,z)=>x>-31.02&&x<4.95&&z>22.92&&z<43.48 || x>5.1&&x<42.86&&z< -10.78&&z>-31.52;
function strip(P,closed=false){
  const n=P.length,dir=(a,b)=>{const x=b[0]-a[0],z=b[1]-a[1],d=hypot(x,z);return [z/d,-x/d];};
  const pairs=P.map((p,i)=>{
    const [a,b]=dir(!closed&&i===0?p:P[(i+n-1)%n],!closed&&i===0?P[1]:p);
    const [c,d]=dir(!closed&&i===n-1?P[n-2]:p,!closed&&i===n-1?p:P[(i+1)%n]);
    const ds=Math.max(.49,1+a*c+b*d);
    return [p[0],p[1],(a+c)/ds,(b+d)/ds];
  });
  return pairs.slice(0,closed?n:n-1).map(([x,z,nx,nz],i)=>{
    const [u,v,nu,nv]=pairs[(i+1)%n],d=hypot(u-x,v-z);
    const point=(t,off=0,y=Y)=>[x+(u-x)*t+(nx+(nu-nx)*t)*off,y,z+(v-z)*t+(nz+(nv-nz)*t)*off];
    return {x,z,u,v,point,d,i};
  });
}
function walkway(k,path,width,isBridge=false){
  const {q,fine,land}=k,top=isBridge?Y+.048:Y;
  for(const {x,z,u,v,d,i,point:P} of path){
    const [mx,,mz]=P(.5),inside=deckRect(mx,mz),slats=Math.ceil(d/.44),n=Math.ceil(d/3.45);
    const line=(t0,t1,a,b,c,y=top,g=.172)=>q.face([P(t0,a,y),P(t0,b,y),P(t1,b,y),P(t1,a,y)],c,g);
    const nearBridge=!isBridge&&((mx> -4&&mx<4&&mz>40&&mz<54)||(mx>53&&mx<62&&mz>58&&mz<68));
    const edge=inside?'#c6ab86':isBridge?'#c28e5a':i%9<6?'#d8c7ae':'#cdb697';
    line(0,1,-width,width,edge);
    for(let j=1;j<slats;j++)fine.face([P((j-.039)/slats,-width+.06,top+.007),P((j+.039)/slats,-width+.06,top+.007),P((j+.039)/slats,width-.06,top+.007),P((j-.039)/slats,width-.06,top+.007)],isBridge?'#835436':'#ad967a',.17);
    for(const a of [width,-width]){
      q.face([P(0,a,top),P(0,a,top-1.14),P(1,a,top-1.14),P(1,a,top)],isBridge?timber:'#977668',.16);
      line(0,1,a,a-Math.sign(a)*.16,cream,top+.012,.19);
      if(!isBridge&&a<0)continue;
      if(inside||nearBridge)continue;
      const w=a*.947;
      for(const h of [.39,.95])q.beam(P(0,w,top+h),P(1,w,top+h),h>.6?.088:.057,h>.6?'#8f5132':rail,.18);
      for(let j=0;j<n;j++){
        const t=j/n;
        q.box(...P(t,w,top+.478),.135,1.013,.135,rail,.143);
        fine.box(...P(t,w,top+.999),.186,.067,.186,'#bc9064',.29);
        if((j+i*2)%4===0){
          q.box(...P(t,w,top+.836),.168,.139,.168,cream,1.22);
          q.beam(P(t,a,top-.178),P((j+.85)/n,a,top-.178),.049,'#f9bb66',.91);
        }
        for(let b=1;b<6;b++){
          const m=(j+b/6)/n;
          fine.beam(P(m,w,top+.181),P(m,w,top+.926),.034,rail,.13);
        }
      }
    }
    if(!isBridge&&!inside){
      // 岸向外的绿坡盖住粗网格与木道间的落差，走路高度按同样的断面插值。
      const count=Math.ceil(d/2.82);
      for(let j=0;j<count;j++){
        const verge=t=>{const p=P(t,-width-2.1);p[1]=land(p[0],p[2])-.034;return p};
        q.face([P(j/count,-width,top-.021),P((j+1)/count,-width,top-.021),verge((j+1)/count),verge(j/count)],i%3?'#6b9d49':'#819e49',.131);
      }
    }
  }
}
function gate(k){
  const {q,fine,land,floors,stop,sign}=k,road=strip(alley),path=[];
  for(const {d,i,point:P} of road){
    const n=Math.ceil(d/1.26);
    for(let j=0;j<n;j++){
      const t=j/n,edge=(t,w)=>{const a=P(t,w);a[1]=a[2]>=-39?Y+.016:Math.max(a[2]>-53?Y:0,land(a[0],a[2])+.114);return a;};
      const r=(a,b,c,lo=0)=>{
        const p=[edge(t,a),edge(t,b),edge((j+1)/n,b),edge((j+1)/n,a)];
        q.face(p,c,.14);
        if(lo)q.face([p[0],p[3],[p[3][0],p[3][1]-lo,p[3][2]],[p[0][0],p[0][1]-lo,p[0][2]]],stone,.154);
      };
      if(i===0){
        r(-2.15,0,j%2?'#d5c7ad':'#deceb6');
        r(0,2.15,j%2?'#d5c7ad':'#deceb6');
      }else r(-2.15,2.15,j%2?'#d5c7ad':'#deceb6');
      for(const s of [-1,1]){
        r(2.43*s,2.15*s,j%3?'#c36843':'#a65337',.96);
        if(j%11===6&&i>1){
          const [x,,z]=P(t,3.12*s),h=land(x,z);bollard(k,x,h,z);
        }
      }
      const [x,y,z]=edge(t,0);path.push([x+CX,z+CZ,y]);
    }
  }
  floors.push((x,z)=>{
    if(z< -166||z> -24||x< -41||x> -5)return;
    for(let j=1;j<alley.length;j++)if(dist2(x,z,alley[j-1],alley[j])<6.05)return z>=-39?Y+.016:Math.max(z>-53?Y:0,land(x,z)+.114);
  });
  k.ctx.streetRhythm?.promenade(73,path,.75,8,5.5,22);
  // 圆头花岗岩题名石与后方成对的浮雕柱
  const x=-11,z=-139,h=land(x,z);
  for(let i=0;i<2;i++){
    const u=x+(i-.5)*4.02;
    q.box(u,h+2.097,z+1.994,.972,4.35,.873,'#d0c9bb',.258);
    q.box(u,h+4.041,z+1.994,.992,.271,.897,'#eeded1',.33);
    for(const a of [-1,1]){
      q.box(u+a*.509,h+2.1,z+1.993,.092,4.44,.865,'#ece7d9',.28);
      for(let j=0;j<5;j++)fine.orb(u+.164*a,h+3.66-j*.48,z+1.542,.141,.371,.067,'#b09f91',.212,0,0,0,a*.75);
    }
    q.box(u,h+.348,z+1.472,.65,.206,.176,'#ffd49b',.78);
    stop(u,z+1.994,1.06,.873,h-.6,h+4.27);
  }
  q.orb(x,h+.855,z,4.12,1.64,1.563,'#916f5a',.195,2);
  q.orb(x,h+.658,z-.076,4.163,1.36,1.496,'#836452',.215,2,.012);
  for(let j=0;j<19;j++){
    const u=j*.392-3.59;
    fine.orb(x+u,h+.211,z-1.389+.035*u*u,.41,.257,.311,j%2?'#589443':'#437d39',.22,0,j);
  }
  // 四字顺石面弧度排开，背面朝园内，面向入口
  const word='湖里公园';
  for(let j=0;j<4;j++){
    const d=(j-1.5)*1.211,zz=z-1.614+.046*d*d;
    sign(x-d,h+1.191,zz,1.168,1.245,word[j],'',null,cream,PI-.107*d,(g,w,h)=>{
      g.scale(w/h,1);g.textAlign='center';g.textBaseline='middle';g.font='900 104px "KaiTi","STKaiti","SimSun",serif';
      g.fillStyle='#4d342b';g.fillText(word[j],h*.497,h*.557);
      g.fillStyle='#ffd784';g.fillText(word[j],h*.5,h*.521);
    });
  }
  stop(x,z,7.56,2.871,h-.5,h+2.62);
  for(let i=0;i<8;i++)for(const s of [-1,1]){
    const u=alley[i][0]+s*(5.88+.73*(i%3)),v=alley[i][1]+2.92;
    if(i===0||i===2&&s>0)continue;
    garden(k,u,v,2*i+s,8.497+(i*17%5),'#da5e72');
  }
  for(const [x,z] of [[-23,-134],[-14,-94],[-27,-60]])bench(k,x,land(x,z),z);
}
function build(k){
  const {ctx,floors,site}=k;
  site.loop=loop;site.bridge=bridge;site.entry=alley;
  const path=strip(shore,true),span=strip(bridge);
  const apron=(x,z,w,d)=>{
    for(let i=0;i<Math.ceil(w/1.93);i++){
      const a=x+i*1.93,b=Math.min(x+w,a+1.93),end=z+d;
      const pa=[a,Y+.026,z],pb=[b,Y+.026,z],ea=[a,k.land(a,end)+.029,end],eb=[b,k.land(b,end)+.029,end];
      k.q.face([pa,pb,eb,ea],i%2?'#dfc7aa':'#e3d5ba',.191);
      if(i===0||b===x+w)k.q.face(i===0?[pa,ea,[a,pa[1]-1.16,z]]:[pb,eb,[b,pb[1]-1.16,z]],'#ad895f',.171);
    }
    floors.push((u,v)=>{
      if(u<x||u>x+w||(v-z)/d<0||(v-z)/d>1)return;
      return Y+.026+(k.land(u,z+d)-Y+.003)*(v-z)/d;
    });
  };
  apron(5.663,-31.423,9.56,-3.75);apron(18.98,-31.433,10.82,-3.512);
  apron(-9.32,43.398,9.03,3.562);

  walkway(k,path,1.824);walkway(k,span,1.46,true);
  let bx=Infinity,bz=Infinity,d=Infinity,b=Infinity;
  function locate(x,z){
    if(x===bx&&z===bz)return;
    bx=x;bz=z;d=bank(x,z);b=Infinity;
    if(x>=-5&&x<=61&&z>=37&&z<=66)for(let j=1;j<bridge.length;j++)b=Math.min(b,dist2(x,z,bridge[j-1],bridge[j]));
  }
  floors.push((x,z)=>{
    if(z< -102||z>92||x< -166||x>175)return;
    locate(x,z);
    if(b<=2.18)return Y+.048;
    if(deckRect(x,z))return Y+.025;
    if(d<=1.825&&d>=-1.9)return Y;
    if(d>1.825&&d<3.925)return Y-.021+(k.land(x,z)-Y+.021)*(d-1.825)/2.1;
  });
  ctx.blockers.push((x,z,h)=>{
    x-=CX;z-=CZ;
    if(x< -164||x>173||z< -98||z>88||h>Y+2.73||h<Y-7||deckRect(x,z))return false;
    locate(x,z);
    if(b<1.212**2)return false;
    return d<-1.339;
  });
  gate(k);parkPavilions(k);lakeBoats(k);lakeBanks(k,path);
  // 西段游步道与南岸水榭，轨迹与碰撞共用岸线。
  ctx.streetRhythm?.promenade(74,loop.slice(-23).concat(loop.slice(0,5)).map(([x,z])=>[x+CX,z+CZ,Y]),.437,19,5.5,22);
}
