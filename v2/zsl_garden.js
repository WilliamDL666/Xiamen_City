// 中山路花期。花廊取意百年骑楼的花海拱门、花窗和灯笼节庆布置。
// 以两侧真实门楣做锚点，横街无锚点时不跨街挂灯，地面留给行人和摊位。
import {finishKit} from './finish_kit.js?v=1012';
export const oldStreet = new URLSearchParams(location.search).has('oldpv976');

// 步行街主段增加双向散步线。沿已有铺装随坡抬升，保留街心空隙和两侧店前通行宽度。
// 复用全城行人池、昼夜时段和避开镜头的生成机制，近身仍可交谈、合影、打伞。
function shoppingWalk(ctx,W){
  if(!ctx.streetRhythm)return false;
  const ways=[[-1972,-1878],[-1874,-1785],[-1778,-1697],[-1703,-1619],[-1613,-1510]];
  let id=9760;
  for(const [start,end] of ways)for(const lane of [-2.91,-1.139,1.139,2.91]){
    const points=[];
    for(let i=0;i<=14;i++){
      const x=start+(end-start)*i/14;
      const k=W.zsl.findIndex(q=>q[0]>=x);
      if(k<1)continue;
      const [a,b]=W.zsl[k-1],[c,d]=W.zsl[k];
      const z=b+(x-a)*(d-b)/(c-a);
      const edge=z+lane+.235*Math.sin(i*.86+lane);
      const y=Math.max(ctx.ground(x,z),ctx.ground(x,edge))+.055;
      points.push([x,edge,y]);
    }
    ctx.streetRhythm.promenade(id++,points,.44,10,8.25,23);
  }
  return true;
}

export function floralStreet(ctx,W,PL) {
  if(oldStreet||!PL.length)return null;
  const {THREE:T,scene}=ctx, map=ctx.TL.load('../assets/textures/anime/bougainvillea.webp?v=1012');
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const bloom=new T.MeshStandardMaterial({map,vertexColors:true,alphaTest:.47,roughness:.78,side:T.DoubleSide,emissiveMap:map,emissive:0xffecb9,emissiveIntensity:.24});
  const batches=new Map(),anchors=[],hooks=[],P=new T.Vector3();
  const stats={garlands:0,swags:0,florals:0,lamps:0,triangles:0};
  function batch(x){
    const id=Math.floor(x/221);
    if(!batches.has(id))batches.set(id,{kit:finishKit(T,scene,'中山路 · 南洋花廊'),idx:[],p:[],u:[],c:[]});
    return batches.get(id);
  }
  function vine(b,point,width,height,seed) {
    // 前后错开且沿花箱转折的植株，留出灯箱和牌匾，避免从侧面看成纸片。
    const color=new T.Color([0xffffff,0xffd4ad,0xe7eaff,0xffebfb][seed%4]), first=b.p.length/3;
    for(let i=0;i<=4;i++){
      const u=i/4,k=u-.5;
      const [x,y,z]=point(k*width,.29-1.17*k*k);
      b.p.push(x,y-height,z,x,y,z);
      const tex=seed%2?u:1-u;
      b.u.push(tex,.008,tex,.992);
      for(let h=0;h<2;h++)b.c.push(color.r,color.g,color.b);
      const j=first+2*i;
      if(i)b.idx.push(j-2,j,j+1,j-2,j+1,j-1);
    }
    stats.florals++;
  }
  const gold='#d9a24f',frame='#294a45',light='#fff3af';
  for(const {mat,v,x,z} of PL){
    const e=mat.elements,b=batch(x), {box,beam,face}=b.kit, seed=Math.abs(Math.round(x*2+z)), f=v.fascia?.[0]??4.4;
    const point=(u,y,d)=>[x+e[0]*u+e[8]*d,e[13]+y,z+e[2]*u+e[10]*d];
    anchors.push({inv:mat.clone().invert(),o:v.x0||0,L:v.bays*v.bay,point});
    for(let i=0;i<v.bays;i++){
      const u=(v.x0||0)+(i+.5)*v.bay,w=v.bay-.86,k=(seed+i)%5;
      const y=f+1.47;
      if((seed+i)%3!==1){
        vine(b,(q,d)=>point(u+q,y+.13,.82+d),w*.98,1.04,seed+i);
        for(const s of [-1,1])vine(b,(q,d)=>point(u+s*(w*.391+d*.37),y+.04,.58+q),1.02,.83,seed+i+1);
      }
      if(!k)vine(b,(q,d)=>point(u+q,f+2.13,.72+d),2.31,1.12,seed);
      if((seed+i)%4===0 && v.floors>1){
        const a=Math.atan2(e[8],e[10]);
        box('#ac7553',...point(u,9.42,.32),2.33,.28,.59,a);
        box('#ffe4c7',...point(u,9.56,.34),2.44,.11,.66,a);
        vine(b,(q,d)=>point(u+q,10.21,.58+d),3.34,1.52,seed+i);
      }
      // 黄铜支臂和六角壁灯。灯罩落在柱面，避开横街路牌。
      if(i%2===seed%2){
        const v=u-w*.5;
        beam(frame,point(v,3.15,.12),point(v,3.15,.74),.033,'stone');
        beam(gold,point(v,2.93,.18),point(v,3.15,.65),.021,'stone');
        const [ax,ay,az]=point(v,2.96,.68);
        b.kit.ring('#fff0b9',ax,ay-.19,az,.104,.104,.052,.288,'lit',6);
        b.kit.ring(frame,ax,ay+.098,az,.181,.181,-.166,.116,'stone',6);
        b.kit.ring(gold,ax,ay-.235,az,.072,.072,.056,.05,'stone',6);
        for(let j=0;j<6;j+=2){
          const ang=j*Math.PI/3;
          face(frame,[ax+.12*Math.cos(ang),ay-.19,az+.12*Math.sin(ang)],[ax+.124*Math.cos(ang+.12),ay-.19,az+.124*Math.sin(ang+.12)],
            [ax+.165*Math.cos(ang+.12),ay+.11,az+.165*Math.sin(ang+.12)],[ax+.164*Math.cos(ang),ay+.11,az+.164*Math.sin(ang)]);
        }
      }
    }
  }
  function end(x,z){
    for(const {inv,o,L,point} of anchors){
      P.set(x,0,z).applyMatrix4(inv);
      if(P.x<o+.08||P.x>o+L-.08||P.z<-.9||P.z>2.4)continue;
      return point(P.x,7.84,.025);
    }
  }
  // 暖光串的弧度随跨度变化。主街的双层花拱间隔约六十米。
  let last=-Infinity;
  for(let j=0;j+1<W.zsl.length;j++){
    const [ax,az]=W.zsl[j],[bx,bz]=W.zsl[j+1];
    const len=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/len,uz=(bz-az)/len;
    for(let d=2.5;d<len;d+=5){
      const x=ax+ux*d,z=az+uz*d,b=batch(x),{beam,face,box}=b.kit;
      const ends=[-1,1].map(s=>end(x-s*uz*8.4,z+s*ux*8.4));
      const both=ends.every(Boolean);
      const across=both&&x-last>21;
      // 既有红灯笼的吊线和流苏。按照 night_lights.js 的中心线里程还原灯位。
      for(const s of [-1,1]){
        const h=x-s*uz*6.2,l=z+s*ux*6.2,y=ctx.ground(h,l)+5.2;
        const a=ends[s===1?1:0];
        if(!a)continue;
        const hook=[h,y+.91,l];
        hooks.push([h,l]);
        beam(frame,[a[0],y+.92,a[2]],hook,.026,'stone',4);
        beam(gold,hook,[h,y+.49,l],.015,'stone',4);
        b.kit.ring(gold,h,y-.41,l,.142,.142,.003,.052,'stone',8);
        stats.lamps++;
      }
      if(!across)continue;
      last=x;
      const [A,B]=ends;
      const point=(t,h=0,d=0)=>[A[0]+(B[0]-A[0])*t+ux*d,A[1]+(B[1]-A[1])*t-5.25*t*(1-t)+h,A[2]+(B[2]-A[2])*t+uz*d];
      const festive=stats.swags++%3===0;
      for(let n=0;n<28;n++){
        const t=n/28,v=(n+1)/28;
        beam(gold,point(t),point(v),.021,'stone',4);
        const h=.065+.135*(1+Math.sin(n*Math.PI*.5));
        beam('#815339',point(t),point(t,-h),.012,'stone',3);
        const [px,py,pz]=point(t,-h);
        b.kit.ring(light,px,py,pz,.061,.061,-.061,-.098,'lit',5);
        if(festive){
          beam(frame,point(t,.28),point(v,.28),.037,'stone',4);
          if(n%2===0)beam(gold,point(t),point(t,.28),.026,'stone',4);
        }
      }
      if(!festive)continue;
      stats.garlands++;
      for(let j=0;j<7;j++){
        const k=(j+.5)/7;
        for(const side of [-1,1])vine(b,(a,d)=>point(k+a/17.2,.66+Math.sin(k*Math.PI)*.04,(d*.48+.075)*side),2.83,.92,j+stats.garlands);
      }
      // 金环内的白鹭展翅，连续折面在斜视下也有厚度。
      const hoop=(a,w=.475)=>point(.5+Math.cos(a)*w/17,-.55+Math.sin(a)*w,0);
      beam(gold,point(.5),hoop(Math.PI/2),.023,'stone');
      for(let i=0;i<20;i++)beam('#ffcd69',hoop(i*Math.PI/10),hoop((i+1)*Math.PI/10),.024,'lit',4);
      for(const side of [-1,1]){
        const p=(x,y,z)=>point(.5+side*x/17,-.54+y,z);
        for(const sign of [-1,1]){
          face('#ffffef',p(0,-.17,0),p(.23,.08,sign*.083),p(.22,.22,0),p(0,-.054,0),'lit');
          face('#fffce8',p(.22,.22,0),p(.23,.08,sign*.083),p(.59,.27,0),null,'lit');
        }
      }
    }
  }
  // 街灯与骑楼异步到达时均可重排一次。跳过没有实体挑梁的路口。
  ctx.zslBrackets=hooks;
  ctx.zslLanterns?.mount?.(hooks);
  const lamps=[];
  for(const sector of batches.values()){
    const {kit,p,u,c,idx}=sector,{group,tris}=kit.finish();
    sector.group=group;stats.triangles+=tris+idx.length/3;
    for(const part of group.children)if(part.name.endsWith('_lit'))lamps.push(part.material);
    if(!idx.length)continue;
    const g=new T.BufferGeometry();
    for(const [attr,arr,n] of [['position',p,3],['uv',u,2],['color',c,3]])g.setAttribute(attr,new T.Float32BufferAttribute(arr,n));
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
    const flowers=new T.Mesh(g,bloom);
    flowers.name='中山路 · 三角梅';group.add(flowers);
    sector.idx=sector.p=sector.u=sector.c=sector.kit=null;
  }
  const sunlight=(level)=>{
    bloom.emissiveIntensity=.19+.4*level;
    for(const m of lamps)m.color.setScalar(.87+level*.49);
  };
  ctx.onTod.push(t=>sunlight(t.night||0));
  sunlight(ctx.getTod?.()==='night'?1:0);
  let shoppers=false;
  function update(){
    if(!shoppers)shoppers=shoppingWalk(ctx,W);
    const p=ctx.camera.position;
    for(const [id,{group}] of batches)group.visible=p.y<182&&Math.abs(p.z+1510)<310&&Math.abs(p.x-(id+.5)*221)<365;
  }
  update();ctx.onFrame.push(update);
  return stats;
}
