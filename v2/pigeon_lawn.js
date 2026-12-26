// 白鹭洲鸽子广场。实景中的双坡木鸽舍、草地与树篱，位置按游戏现有中公园空地取舍。
// https://www.sohu.com/a/713364800_411869
import * as T from 'three';
import {streetscape,bench,bollard} from './foreshore.js?v=1012';
import {banyan,palm} from './native_grove.js?v=1012';
import {parkFlock} from './park_flock.js?v=1012';

const wood='#88603c',beam='#67402a',post='#4b6f6a',straw='#dfac6d',green='#3f7f41';
const sides=[-1,1],X=14,Z=-18,Y=2.095,roof=Y+4.18;
export function pigeonLawn(ctx){
  return streetscape(ctx,{id:'dovelawn',title:'白鹭洲 · 鸽子广场',at:[-172,-3671,0],radius:64,horizon:796,labels:4,build(k){
    shelter(k);
    lawn(k);
    parkFlock(k,X,Z,roof+.123);
    const path=[[19.32,19.25],[24.4,12],[22.73,5.1],[22,-4.6],[20,-9.5],[13,-10.26],[5,-11.2],[-1,-12.6],[-15,-9.6]].map(([x,z])=>[...k.world(x,z),k.land(x,z)+.035]);
    ctx.streetRhythm?.promenade(37,path,.65,9,6,20);
  }});
}

function shelter({q,fine,stop,sign}){
  const base='#aa9c80',slate='#536477';
  q.box(X,2.022,Z,11.631,.277,6.91,base,.185);
  q.box(X,Y+.28,Z,10.85,.654,5.76,'#c9b385',.184);
  stop(X,Z,11.68,6.94);
  for(const s of sides){
    const z=Z+s*2.693;
    q.box(X,Y+1.607,z,10.435,2.449,.262,wood,.173);
    for(let i=0;i<16;i++){
      const x=X+(i-7.5)*.648;
      for(let j=0;j<3;j++){
        const y=Y+.806+j*.624;
        q.panel(x,y,z+s*.138,.596,.572,(i+j)%3?'#b77743':'#bd8958',.15,s<0?Math.PI:0);
        fine.pole(x,y+.026,z+s*.158,.202,.042,straw,.21,10,.202,Math.PI/2);
        q.pole(x,y+.031,z+s*.184,.144,.051,'#3d2e28',.136,10,.144,Math.PI/2);
      }
    }
    for(let j=0;j<3;j++)q.box(X,Y+.612+j*.624,z+s*.308,10.67,.066,.417,'#deb574',.234);
    for(let j=0;j<5;j++)q.box(X+(j-2)*2.672,Y+1.49,z+s*.402,.141,3.073,.152,beam,.152);
    q.box(X,Y+3.012,z,11.564,.21,.22,wood,.231);
    const x=X+s*5.453;
    q.box(x,Y+1.642,Z,.208,2.55,5.663,wood,.202);
    for(let j=0;j<13;j++)fine.box(x+s*.127,Y+1.64,Z+(j-6)*.414,.071,2.314,.339,straw,.141);
    q.face([[x,Y+2.94,Z-3.414],[x,roof,Z],[x,Y+2.94,Z+3.414]],'#67402d',.201);
    q.box(x+s*.127,Y+3,Z,.172,.182,6.757,straw,.221);
    q.box(x+s*.124,Y+3.48,Z,.214,1.325,.163,wood,.214);
    // 逐檩落到前后檐口，鸟能站在屋脊上。
    for(let j=0;j<9;j++){
      const xx=X+(j-4)*1.418;
      q.beam([xx,roof-.117,Z],[xx,Y+2.895,Z+s*3.55],.178,wood,.175,.134);
    }
    q.face([[X-6.05,roof,Z],[X+6.05,roof,Z],[X+6.05,Y+2.964,Z+s*3.74],[X-6.05,Y+2.964,Z+s*3.74]],slate,.206);
    q.box(X,Y+2.961,Z+s*3.741,12.223,.193,.087,post,.229);
    for(let i=0;i<30;i++)fine.beam([X-5.922+i*.408,roof+.039,Z],[X-5.922+i*.408,Y+3.002,Z+s*3.735],.056,'#8a9e9d',.171);
  }
  for(const s of sides){
    const x=X+s*5.634;
    q.box(x,Y+1.38,Z,.15,2.361,1.66,beam,.177);
    q.box(x+s*.093,Y+1.414,Z,.113,2.152,1.437,post,.209);
    for(let i=0;i<10;i++)fine.box(x+s*.184,Y+1.351,Z-.617+i*.136,.039,1.912,.024,wood,.204);
    fine.box(x+s*.199,Y+1.36,Z-.431,.167,.091,.217,straw,.182);
    for(const t of sides){
      fine.box(x+s*.134,Y+2.661,Z+t*1.648,.098,.073,2.117,straw,.214);
      const z=Z+t*2.183;
      q.box(x+s*.094,Y+1.919,z,.092,.772,.655,'#4c3c33',.215);
      for(let j=0;j<5;j++)fine.box(x+s*.176,Y+1.64+.149*j,z,.105,.059,.686,wood,.176);
    }
  }
  q.box(X,roof+.051,Z,12.29,.134,.224,'#748582',.22);
  q.box(X,Y+2.774,Z+3.15,4.061,.772,.16,post,.191);
  sign(X,Y+2.773,Z+3.262,3.921,.746,'白鹭洲 · 鸽舍','BAILUZHOU','#285853','#fff0c1',0);
  for(const s of sides)for(const dz of [-3.099,3.099]){
    const x=X+s*5.36,z=Z+dz;
    q.pole(x,Y+1.47,z,.127,2.961,beam,.189,9);
    fine.pole(x,Y+.26,z,.202,.396,base,.237);
    q.pole(x-s*.614,Y+2.711,z,.134,.338,'#ffe5a7',1.21);
  }
}

function lawn(k){
  const {q,fine,land,sign,stop,floors}=k;
  // 草坪面与现有地形齐平，中间磨出微黄的浅草斑。
  const grass=(t,r)=>[.25+Math.cos(t)*r*18.39,2.017,-3.83+Math.sin(t)*r*10.931];
  // 让开阔草坪与公园原草色交叠，中心保留踩踏过的浅斑，边缘渐隐。
  const turf=new T.Mesh(new T.CircleGeometry(1,52),new T.MeshLambertMaterial({
    color:'#83ab56',emissive:'#15202a',transparent:true,depthWrite:false,
  }));
  turf.name='鸽场 · 树荫下的草地';
  turf.material.userData.toy=true;
  turf.material.customProgramCacheKey=()=> 'bailu-lawn';
  turf.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 lawn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlawn=position.xy;');
    s.fragmentShader='varying vec2 lawn;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float r=length(lawn);
      vec2 uv=lawn*vec2(8.,6.);
      float grassA=sin(1.4*uv.x+.47*uv.y+.5*cos(uv.y*2.45))*sin(.66*uv.x-1.47*uv.y);
      float grassB=cos(uv.x*5.+uv.y*.77+sin(uv.y*1.54+uv.x))*sin(uv.y*1.82+sin(uv.x*2.11));
      float m=.55+.26*grassA+.12*grassB;
      float n=sin(uv.y*48.+uv.x*15.+3.*grassB)*cos(uv.x*39.+uv.y*11.+6.*grassA);
      n*=1.-smoothstep(.025,.073,length(fwidth(uv)));
      float w=smoothstep(.013,.84,1.-r);
      diffuseColor.rgb=mix(vec3(.093,.285,.079),vec3(.288,.365,.118),w*(.42+.73*m));
      diffuseColor.rgb+=vec3(.015,.023,.007)*n;
      diffuseColor.a=(1.-smoothstep(.55,.93+.06*n,r))*.87;
    `);
  };
  turf.rotation.x=-Math.PI/2;turf.position.set(.25,2.014,-3.83);turf.scale.set(22,14,1);turf.receiveShadow=true;
  k.detail.add(turf);
  for(let i=0;i<700;i++){
    const a=i*2.39996,[x,y,z]=grass(a,Math.sqrt((i+3)/703)),size=.061+.044*Math.sin(52*i);
    fine.face([[x-size,y,z],[x+.022,y+.021,z+size*.47],[x+size,y,z]],i%4?'#74914a':'#c6c06b',.121);
    if(i%3===0)fine.face([[x-.16,y,z],[x-.128,y+.091,z-.01],[x-.102,y,z]],'#73934e',.131);
  }
  const path=[[20.54,20],[24.9,12],[23,6],[20.7,1.11],[19.94,-3],[17.21,-8],[14.53,-10.9],[8.6,-12.566],[1,-15.26],[-4,-15.37],[-9,-13.66],[-17.8,-8.31],[-24,-2.6]];
  // 一体收边的弯曲汀步，两条短径均不压到湖边石阶。
  let prev;
  for(let i=0;i<path.length;i++){
    const [x,z]=path[i],[u,v]=path[Math.max(0,i-1)],[X,Z]=path[Math.min(i+1,path.length-1)];
    const a=Math.atan2(X-u,Z-v);
    const line=[-1.38,-1.18,1.18,1.38].map(d=>[x+d*Math.cos(a),2.039,z-d*Math.sin(a)]);
    if(prev){
      for(let j=0;j<3;j++)q.face([prev[j],prev[j+1],line[j+1],line[j]],j===1?'#c1a380':'#d8c8a5',.147);
      for(let j=0;j<5;j++){
        const p=m=>prev[m].map((n,k)=>n+(line[m][k]-n)*j/5);
        fine.beam(p(1),p(2),.017,'#978774',.193);
      }
    }
    prev=line;
  }
  floors.push((x,z)=>x>-22&&x<20&&z>-14&&z<7?2.023:null);
  function border(x,z,n,h){
    const y=land(x,z);
    if(h){
      if(h<8)banyan(q,x,y-.055,z,h,n);
      else palm(q,x,y,z,h,n,true);
      stop(x,z,.724);
    }
    for(let j=0;j<8;j++){
      const a=j*2.4+n,xx=x+1.63*Math.cos(a),zz=z+1.163*Math.sin(a);
      q.orb(xx,y+.31,zz,1.12,.43+.16*(j%2),.899,[green,'#648f3e','#83a847','#297744'][j%4],.134,0,j);
      if(j%3!==0)for(let m=0;m<6;m++)fine.orb(xx+Math.cos(2.4*m)*.612,y+.718+.127*(j%2),zz+Math.sin(2.4*m)*.476,.137,.127,.144,m%3?'#e96e7b':'#ffc075',.217);
    }
    stop(x,z,3.49,2.036);
  }
  for(const [i,[x,z,h]]of [[-17,-14.22,6.2],[-12.29,-18.44,9.86],[-7.96,-21.7,10.69],[-2.86,-24.98,9.2],[3.11,-25.75,6.82],[10.77,-24,0],[18,-24,6.22],[22.41,-18.95,9.3],[26,-13.31,10.8],[29,-7.82,10.94],[28.54,.56,6.76],[30.76,11.74,6.6],[-28.1,3.56,6.2],[-20.49,10.64,9.4],[-15,12.761,9.1],[-1.8,13.74,0],[11.81,17.31,7.83]].entries())border(x,z,i,h);
  for(const x of [-10.71,-4.91,2.083])bench(k,x,2,9.552,-1);
  for(const [x,z]of [[-18,-12.64],[-6.29,-17.9],[7.25,-15.32],[20,-11.75],[24.53,-2.34],[28,7.26],[29.35,16.33],[-13,9.848],[-1.464,9.776]])bollard(k,x,2,z);
  q.box(21.43,3.123,11.87,3.22,1.085,.22,post,.209);
  for(const x of [20.35,22.5])q.box(x,2.48,11.861,.142,1.016,.142,beam,.154);
  stop(21.43,11.87,3.2,.25);
  sign(21.43,3.123,11.998,3.074,.956,'白鹭洲 · 鸽子广场','轻声慢步   请勿追逐','#366a55','#fff5ce',0);
}
