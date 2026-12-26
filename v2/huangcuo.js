// 黄厝海滨段。按市交通局公布的海浪平台、种植带与地面星海投影，适配游戏公交站到潮线的间距。
// https://www.fjdaily.com/app/content/2023-08/31/content_2036642.html
import {streetscape,bench,garden,bollard} from './foreshore.js?v=1012';
import {masonry} from './coast_batch.js?v=1012';

const {sin,cos,PI,abs}=Math;
const lo=-162,hi=88,step=.625,N=(hi-lo)/step;
const wave=x=>-26.85+1.89*sin(x*.087)+.72*cos(x*.166);
const raised=(x,width)=>abs(x)>width?0:.5+.5*cos(PI*x/width);
const width=x=>2.51+raised(x+126,20)*3.17+raised(x+57,21)*3.71+raised(x-43,21)*3.4;
const ivory='#fff1ca',blue='#1688a0',red='#e74e38',navy='#204457';
const mix=(a,b,t)=>a+(b-a)*t;

function projection(k,deck){
  const T=k.ctx.THREE,person={value:new T.Vector2(-999,0)},tick={value:0};
  const mat=deck.material,base=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=> 'xm-waves-plaza-1';
  mat.onBeforeCompile=(s,r)=>{
    base(s,r);
    s.uniforms.starWalk=person;s.uniforms.waveTime=tick;
    s.vertexShader='varying vec2 tile;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tile=position.xz;');
    s.fragmentShader='varying vec2 tile;uniform vec2 starWalk;uniform float waveTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        // 透水铺装有错缝。按屏幕像素渐退，防止远看闪动。
        vec2 paver=tile*vec2(1.51,3.02);
        paver.x+=.5*mod(floor(paver.y),2.);
        vec2 seam=abs(fract(paver)-.5);
        float joint=smoothstep(.463,.5,max(seam.x,seam.y))*(1.-smoothstep(.025,.21,length(fwidth(tile))));
        outgoingLight*=1.-joint*.26;
        if(coastTime>.005){
          vec2 p=tile;
          float t=waveTime;
          float z=p.y+.85*sin(p.x*.35-t*.366)+.4*sin(p.x*.71+t*.54);
          float band=sin(z*1.3-t*.65+p.x*.094);
          vec2 cell=floor(p*1.27);
          float f=fract(sin(dot(cell,vec2(41.37,95.29)))*841.52);
          vec2 d=fract(p*1.27)-.5-vec2(f-.5,fract(f*31.7)-.5)*.71;
          float sparkle=(1.-smoothstep(.005,.086,length(d)))*(.48+.48*sin(t*1.45+f*35.));
          float mist=1.-smoothstep(.03,.51,abs(band+.23));
          float dist=distance(starWalk,p);
          float ring=cos(dist*6.65-t*3.7);
          float pulse=(1.-smoothstep(.08,3.21,dist))*(.5+.5*ring);
          vec3 light=mix(vec3(.027,.087,.34),vec3(.059,.32,.41),.5+.5*band);
          light+=vec3(.064,.38,.56)*mist+sparkle*vec3(1.66,1.31,.72)+vec3(.25,.89,.98)*pulse;
          outgoingLight=mix(outgoingLight,light,coastTime*.93);
        }
        #include <opaque_fragment>`);
  };
  k.update.push((dt,t,night,u,v)=>{
    person.value.set(u,v);
    tick.value=t;
  });
}
function platform(k){
  const deck=masonry(k.ctx,k.root,'黄厝 · 星河投影广场'),{q,floors,land}=k;
  const stations=[];
  for(let i=0;i<=N;i++){
    const x=lo+i*step,v=wave(x),b=width(x);
    const base=v-b,end=v+b;
    const y1=land(x,base)+.164,y2=land(x,end)+.178;
    const margin=Math.max(.0,land(x,v)+.107-(y1+y2)*.5);
    stations.push([base,end,y1+margin,y2+margin]);
  }
  function section(x){
    const k=Math.min(N,Math.max(0,(x-lo)/step)),i=Math.min(N-1,Math.floor(k));
    const a=stations[i],b=stations[i+1],t=k-i;
    return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)];
  }
  function level(x,v){
    const [a,b,ya,yb]=section(x);
    return mix(ya,yb,(v-a)/(b-a));
  }
  const floor=(x,v)=>{
    if(x<lo||x>hi||v< -36||v> -17)return null;
    const [a,b,ya,yb]=section(x);
    if(v<a||v>b)return null;
    return mix(ya,yb,(v-a)/(b-a));
  };
  k.site.walk={lo,hi,wave,width,level,floor};
  floors.push(floor);
  let prev;
  for(let i=0;i<=N;i++){
    const x=lo+i*step,[a,b,ya,yb]=stations[i],l=b-a;
    const edge=(d,h=0)=>[x,mix(ya,yb,d/l)+h,a+d];
    const p=[edge(0,-.58),edge(0),edge(.19),edge(.27),edge(.44),edge(l-.44),edge(l-.27),edge(l-.19),edge(l),edge(l,-.58)];
    if(i>0)for(let j=0;j<p.length-1;j++){
      const c=[navy,'#ead6af',blue,'#b6d9d3','#efdabb','#a7d1d2',blue,'#ede2c8',navy][j];
      (j===4?deck:q).face([prev[j],prev[j+1],p[j+1],p[j]],c,j===2||j===6?.86:.135);
    }
    if(!i||i===N)q.face([p[0],p[1],p[8],p[9]],navy,.11);
    prev=p;
  }
  projection(k,deck.finish());
  // 三组陆侧支路和通向沙滩的出口。木板逐段取地形高度。
  for(const [x,from,out] of [[-125,-47,-11],[-56,-57,-12],[8,-35,-12],[41,-57,-12]]){
    const w=1.82;
    function at(u,z){return Math.max(land(u,z)+.092,(floor(u,z)??-10)-.042);}
    const nodes=[];
    for(let j=0;j<=2*(out-from);j++){
      const z=from+j*.5;
      const p=[-1,1].map(s=>[x+s*w,at(x+s*w,z),z]);
      if(j){
        const [A,B]=nodes[j-1],[D,C]=p;
        q.face([A,D,C,B],['#c69865','#d8a775','#d2a16c','#ce9b62'][j%4],.12);
        for(let s=0;s<2;s++){
          const a=nodes[j-1][s],b=p[s];
          q.face([a,b,[b[0],b[1]-.33,b[2]],[a[0],a[1]-.33,a[2]]],'#755945',.1);
          q.beam(a,b,.084,'#eed3a0',.24,.036);
        }
        if(floor(x,z)==null)q.beam(D,C,.013,'#805946',.11,.008);
      }
      nodes.push(p);
    }
    floors.push((u,z)=>{
      if(abs(x-u)>w||z<from||z>out)return null;
      const i=Math.min(nodes.length-2,Math.floor((z-from)*2)),t=(z-from)*2-i;
      const y=row=>mix(row[0][1],row[1][1],(u-x+w)/(2*w));
      return mix(y(nodes[i]),y(nodes[i+1]),t);
    });
  }
  return {floor,level,section};
}

function ribbons(k){
  const {fine:q,land}=k;
  // 低矮植物带留出连通海滩的缺口，靠近视点再画花朵。
  for(const [start,end,mean,ink] of [[-158,-128,-39,'#f89641'],[-121,-81,-38.4,'#f45f65'],[-77,-59,-39,'#ffaf36'],[-53,-27,-38.6,'#f15355'],[32,38,-36,'#ffbd59'],[44,76,-36.8,'#ee4e6b']]){
    const n=Math.ceil((end-start)*1.89);
    for(let i=0;i<=n;i++){
      const x=mix(start,end,i/n),z=mean+1.35*sin(x*.156)+.56*cos(x*.23);
      const w=.35+.65*Math.pow(sin(i/n*PI),.55),y=land(x,z)-.13;
      const h=.41+.23*w+.067*sin(i*1.81);
      q.orb(x,y+.14,z,.57,h,w*1.24,i%4!==0?'#447b2c':'#719933',.16,0,i*.024);
      q.orb(x+.19,y+.19,z+w*.64,.49,h*.67,w*.87,i%4!==1?'#87a335':'#66802d',.16,0);
      for(let j=0;j<4;j++){
        const d=sin(1.8*j+3.57*i);
        q.orb(x+.24*sin(i*4.7+j*5.3),y+h+.087-.123*d*d,z+d*.7*w,.2,.17,.228,i%19===0?'#ffddb4':ink,.24,0,i+j);
      }
      if((i%2)===0)for(let j=0;j<5;j++){
        const a=i*6.43+j*1.256;
        q.face([[x-.07,y+.21,z+.97*w],[x+.57*sin(a),y+.71+.18*cos(a),z+1.46*w+.31*cos(a)],[x+.11,y+.3,z+1.21*w]],j%2?'#3d7e49':'#8eaa35',.129);
      }
    }
  }
}
function boards(k,x,z){
  const {q,fine,land,sign,stop}=k,y=land(x,z);
  for(const a of [-1,1]){
    q.box(x+a*2.57,y+.77,z,.118,2.13,.142,ivory,.23);
    q.box(x+a*2.57,y+.123,z,.29,.46,1.91,blue,.21);
    q.box(x,y+.64,z+.61*a,5.36,.085,.075,ivory,.15);
  }
  for(const h of [.075,1.53])q.box(x,y+h,z,5.34,.167,.14,'#b37349',.19);
  for(let j=0;j<6;j++){
    const paint=['#13849d','#f2a330','#f7503d','#179b82','#ffe878','#05709a'][j],X=x+(j-2.5)*.84;
    const point=(j,dx=0,dz=0)=>[X+dx+.14*j,y+1.44+j*1.42,z+.435-.26*j+dz];
    const p=(a,s=1,w=0,r=0)=>point(-cos(a),s*.383*Math.pow(sin(a),.67)*(.858+.134*cos(a))*w,r);
    for(let l=0;l<12;l++){
      const a=l/12*PI,b=(l+1)/12*PI;
      for(let s of [-1,1]){
        fine.face([p(a,s,1,.077),p(b,s,1,.077),p(b,s,.04,.077),p(a,s,.04,.077)],l===9||l===7?ivory:paint,.24);
        fine.face([p(a,s,1,-.05),p(b,s,1,-.05),p(b,s,1,.077),p(a,s,1,.077)],ivory,.17);
        fine.face([p(a,s,1,-.05),p(b,s,1,-.05),p(b,s,0,-.05),p(a,s,0,-.05)],paint,.21);
      }
      fine.beam(p(a,1,0,.081),p(b,1,0,.081),.023,ivory,.24,.022);
    }
  }
  q.box(x,y+1.8,z-.124,4.52,.61,.135,navy,.17);
  sign(x,y+1.8,z-.197,4.49,.607,'海上运动　·　桨板','PADDLE   BOARD','#194c55','#fff2be');
  stop(x,z,5.38,1.68);
}

function guard(k,x,z){
  const {q,fine,land,sign,stop}=k,y=land(x,z);
  const f=2.16;
  for(let a of [-1,1])for(let b of [-1,1]){
    const u=x+1.44*a,v=z+1.17*b;
    q.box(u,y+.91,v,.155,2.79,.155,ivory,.14);
    q.box(u,y+.62,v,.167,.35,.167,red,.19);
    q.box(u,y+3.22,v,.117,2.49,.117,ivory,.13);
    q.beam([u,y+.46,v],[x+a*.43,y+2.03,v],.083,red,.15);
  }
  q.box(x,y+f-.139,z,3.8,.28,3.14,'#fffedf',.14);
  q.box(x,y+f-.085,z,3.84,.088,3.19,red,.27);
  q.box(x-.32,y+f+.52,z-.33,2.43,1.03,1.65,'#e55c36',.2);
  q.box(x-.32,y+f+1.022,z-.33,2.61,.11,1.81,'#f6c767',.16);
  q.box(x-.32,y+f+1.58,z-.33,2.32,1.11,1.62,'#217e9b',.18);
  for(let i=-1;i<=1;i++)q.box(x-.32+1.19*i,y+f+1.59,z-.33,.072,1.15,1.68,ivory,.25);
  q.box(x,y+4.389,z,3.83,.135,3.08,ivory,.57);
  q.box(x,y+4.52,z,3.96,.181,3.21,red,.26);
  for(let a of [-1,1]){q.box(x,y+2.89,z+a*1.4,3.62,.061,.067,ivory,.18);q.box(x+a*1.76,y+2.89,z,.067,.055,2.86,ivory,.14);}
  for(let i=-3;i<=3;i++)q.box(x+i*.569,y+2.53,z+1.402,.048,.78,.048,ivory,.15);
  q.box(x,y+2.52,z+1.45,2.24,.739,.07,red,.32);
  sign(x,y+2.52,z+1.496,2.23,.73,'海 滨 救 护','HUANGCUO  ·  02','#c63220','#fff9dd',0);
  sign(x,y+2.699,z-1.463,1.86,.62,'黄厝海滨','救护点　02','#b93423','#fff9dd');
  for(let d of [-1,1]){
    const X=x+1.53+.36*d;
    q.beam([X,y-.32,z-3.18],[X,y+f,z-1.49],.078,ivory,.18);
  }
  for(let j=0;j<10;j++)q.box(x+1.53,y+f*(j+1)/10,z-2.973+j*.159,.789,.083,.19,'#bd7954',.13);
  q.pole(x-.98,y+5.126,z-.6,.036,1.6,navy,.15,8);
  q.face([[x-.98,y+5.9,z-.6],[x+1.24,y+5.55,z-.41],[x-.98,y+5.22,z-.6]],'#ee6c37',.42);
  const ring=(x,y,z)=>{
    const pt=a=>[x+cos(a)*.39,y+sin(a)*.39,z];
    for(let i=0;i<24;i++)fine.beam(pt(i*PI/12),pt((i+1)*PI/12),.154,i%6<4?'#f3501d':ivory,.28,.155);
  };
  ring(x-1.45,y+1.34,z+1.26);
  q.box(x+.47,y+.46,z+.4,1.12,1.06,1.36,'#0a667d',.18);
  for(let a of [-1,1]){
    fine.orb(x-1.55,y+3.23,z+a*.73,.094,.125,1.12,'#ffb539',.2,1,0,1.22);
    fine.box(x-.692,y+.42,z-.27+a*.35,.66,.86,.58,'#fff4d7',.16);
  }
  stop(x,z,3.61,3.09);stop(x+1.53,z-2.27,.97,1.63);
}
function canopy(k,x,z,y,i){
  const {q,fine,stop}=k;
  const p=(u,v)=>[x+u*3.42,y+3.12+.41*v*u+.17*v*v+.224*u*u,z+v*1.56];
  for(const u of [-1,1])for(const v of [-1,1]){
    const tip=p(u,v),base=[x+u*3.19,y-.48,z+v*1.32];
    q.beam(base,tip,.109,ivory,.33);stop(base[0],base[2],.165,.165);
    q.beam([base[0],y+2.32,base[2]],p(u*.69,v),.07,ivory,.24);
    q.beam([base[0],y+2.32,base[2]],p(u,.3*v),.068,ivory,.26);
  }
  for(let j=0;j<16;j++){
    const u=j/8-1,r=u+.125;
    for(let m=0;m<6;m++){
      const v=m/3-1,s=v+1/3;
      q.face([p(u,v),p(u,s),p(r,s),p(r,v)],(j>>1)%2?ivory:i===0?'#1b9e9f':'#efa14f',.31);
    }
    for(const a of [-1,1])q.beam(p(u,a),p(r,a),.054,ivory,.6);
  }
  for(let j=-3;j<=3;j++){const pt=p(j*.262,0);fine.pole(pt[0],pt[1]-.29,pt[2],.015,.59,navy,.21,6);fine.orb(pt[0],pt[1]-.64,pt[2],.11,.14,.11,'#fff3b4',1.31,1);}
  for(const a of [-1,1])bench(k,x+a*1.43,k.site.walk.level(x+a*1.43,z),z);
}
function landmark(k,x,v){
  const {q,land,stop,sign}=k,y=land(x,v);
  for(let a of [-1,1])garden(k,x+a*3.88,v-.53,a+1,5.7+a*.63);
  q.box(x,y+.275,v,7.51,.75,1.38,'#dec692',.12);
  q.box(x,y+.63,v,7.58,.124,1.44,ivory,.31);
  for(let i=0;i<17;i++)q.orb(x+(i-8)*.415,y+.79+.114*sin(i*2),v,.37,.48,.55,i%3?'#356431':'#709332',.24);
  q.box(x,y+1.796,v,6.74,1.91,.165,'#d34225',.27);
  for(const a of [-1,1])sign(x,y+1.796,v+a*.088,6.684,1.888,'HI   厦 门','黄 厝　·　环 岛 路　　 HUANGCUO  BEACH','#ca3e2a','#fff5db',a===1?0:PI);
  stop(x,v,7.54,1.43);
}
export function huangcuo(ctx){
  return streetscape(ctx,{id:'huangcuo',title:'黄厝海滨 · 海浪平台',at:[6634.9,-89.2,.585],radius:179,labels:6,build(k){
    const {level,section}=platform(k);
    for(const [x,v,i,h] of [[-153,-42,0,9],[-145,-36,1,5.5],[-129,-38,0,7.8],[-113,-40,1,6.6],[-110,-38,4,4.6],[-90,-38,2,9],[-79,-41,3,5.8],[-64,-37,5,6.9],[-52,-39,7,8.5],[-36,-40,2,8.6],[-32,-41,5,6],[-11,-40,11,7.7],[0,-35,7,8.5],[32,-39,17,7.5],[45,-36,1,7],[56,-37,8,6.5],[68,-36,8,5.4],[79,-35,4,7.6]]){
      garden(k,x,v,i,h,i%3?'#eb4c72':'#ff9937');
    }
    const seats=[[-130,1],[-61,0],[46.68,1]];
    for(const [x,i] of seats){
      const v=wave(x)-3.53;
      canopy(k,x,v,level(x,v),i);
    }
    for(let x=-157;x<86;x+=11){
      if([-130,-125,-61,-56,8,41,46.68].some(i=>abs(x-i)<4.1))continue;
      const v=section(x)[0]-.49;
      bollard(k,x,k.land(x,v)-.059,v);
      if(x%2===0){const z=section(x)[0]+.81;bench(k,x,level(x,z),z);}
    }
    landmark(k,-47,-42.2);
    guard(k,-15,-18.2);
    ribbons(k);boards(k,22.7,-20.9);
    for(let j=0;j<3;j++){
      const path=Array.from({length:41},(_,i)=>{
        const x=-159+82*j+2*i,v=wave(x),[X,Z]=k.world(x,v);
        return [X,Z,level(x,v)];
      });
      ctx.streetRhythm?.promenade(10+j,path,.63,10,5.18,22.5);
    }
    k.site.crossings=[-125,-56,8,41];
  }});
}
