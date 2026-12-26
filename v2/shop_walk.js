// 同一套烘焙行人走动时只更新每个实例的步幅，不为每个顾客单独提交骨骼。
import {walkShader, RIG_GAIT, STYLE, DUTY} from './street_walk.js?v=1012';
import {cast} from './island_cast.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const currentCrowd = !new URLSearchParams(globalThis.location?.search).has('oldpv976');

export function visitor(o, i) {
  const base = {...o,top:['tee','shirt','hoodie','shirt'][i%4],face:['oval','heart','soft','square'][i%4]};
  if (!currentCrowd) return base;
  if (o.age === 'elder') return {...base,face:'long',eyes:'calm',hairStyle:'side',top:'cable',glasses:'round'};
  if (o.age === 'kid') return {...base,face:'heart',top:'varsity',bottom:'shorts',eyes:'lash',blush:true};
  const outfit = cast[[3,1,8,0,11,7,0,10,12,4,6,3,9,0,11,1][i]].look;
  // 坐着与站着共享一套造型。席间不背包，逛街时手提袋由实例单独跟随。
  return {...o,...outfit,skin:o.skin,bag:null,k:1,w:1};
}

// 与街上的骨骼人用同一套着地、膝踝、重心和摆臂解算。室内行人烘焙时已包含年龄缩放。
// 用位移累积相位，即使低帧率、暂停、调速或切换远近档，脚步都跟着路程。
const turn=Math.PI*2;
export function advanceStride(state, item, look, kind, x,y,z,ry,s,now){
  const dx=x-state.x,dz=z-state.z,d=Math.hypot(dx,dz);
  const dt=Math.max(.008,Math.min(.25,(now-state.time)*.001));
  const reset=s<.1||state.s<.1||Math.abs(y-state.y)>.45||d>1.1||d>Math.max(.16,dt*7.2);
  state.x=x;state.y=y;state.z=z;state.time=now;state.s=s;
  // 只旋转、升降、上下车换位置、横移表演不算行走。
  const walking=!reset&&d>.00015&&(kind!=='stand'||dx*Math.sin(ry)+dz*Math.cos(ry)>d*.48);
  if(!walking){
    state.speed=0;state.running=false;
    state.amount=reset?0:Math.max(0,state.amount-9*dt);
    return;
  }
  state.speed+=(d/dt-state.speed)*Math.min(1,dt*8);
  state.running=kind==='run'||state.speed>(state.running?1.95:2.28);
  state.amount=Math.min(1,state.amount+dt*12);
  const age=look.age,run=state.running;
  state.style=item.bag?STYLE.bag:run?STYLE.hurry:age==='kid'?STYLE.kid:age==='elder'?STYLE.elder:STYLE.plain;
  state.scale=age==='kid'?.72:age==='elder'?.96:1;
  const gait=run?.208:RIG_GAIT;
  state.half=gait*Math.PI*DUTY;
  state.phase=(state.phase+d/(gait*state.scale*s*(look.w||1)))%turn;
}

// 单独绑定骨架的跟随者、游客、店内顾客共用脚程。传入这一帧实际前进的米数。
const footfalls=new WeakMap();
export function walkActor(actor,ds,dt){
  const u=actor.userData;
  const walking=ds>.0001&&dt>0&&ds<=Math.max(.3,dt*10);
  const run=walking&&ds>dt*2.65,gait=run?.292:RIG_GAIT;
  const phase=walking?((footfalls.get(actor)||0)+ds/(gait*Math.max(.1,actor.scale.z)))%turn:0;
  footfalls.set(actor,phase);
  if(u.pose){
    u.pose(walking?(run?'run':'walk'):'idle',walking?phase:performance.now()*.001,0,walking?gait:0);
    return;
  }
  const swing=walking?Math.sin(phase)*(run?.74:.48):0;
  for(let i=0;i<2;i++){
    const a=i?-swing:swing;
    if(u.legs?.[i])u.legs[i].rotation.x=a;
    if(u.arms?.[i])u.arms[i].rotation.x=-a*.74;
  }
}

export function strideMaterial(T) {
  const mat = new T.MeshStandardMaterial({vertexColors:true,roughness:.77});
  mat.userData.toy=true;
  mat.customProgramCacheKey=()=> 'shopping-stride-v2';
  mat.onBeforeCompile=sh=>{
    walkShader(sh,{time:{value:0},far:.25});
    // aGait.w 是这批实例的年龄缩放。未移动的同批访客保持原来烘焙的站姿。
    sh.vertexShader=sh.vertexShader.replace('walkPose(transformed,wkN);',`
      if (aGait.x>0.) {
        transformed/=aGait.w;
        walkPose(transformed,wkN);
        transformed*=aGait.w;
      }`);
  };
  return mat;
}

// 牛皮纸侧褶、上沿、封套、提绳与菱形烫印合成一份几何。
export function paperBag(T){
  const parts=[];
  function add(g,col){
    const c=new T.Color(col),p=g.attributes.position;
    const colors=new T.BufferAttribute(new Float32Array(p.count*3),3);
    for(let j=0;j<p.count;j++)colors.setXYZ(j,c.r,c.g,c.b);
    g.setAttribute('color',colors);parts.push(g);
  }
  add(new T.BoxGeometry(.125,.263,.269),'#fbf5ee');
  add(new T.BoxGeometry(.126,.025,.271).translate(0,-.108,0),'#c0a079');
  add(new T.BoxGeometry(.115,.003,.254).translate(0,.132,0),'#674138');
  for(const side of [-1,1]){
    add(new T.BoxGeometry(.006,.069,.069).rotateX(Math.PI/4).translate(side*.063,0,0),'#ac8957');
    add(new T.BoxGeometry(.007,.038,.038).rotateX(Math.PI/4).translate(side*.064,0,0),'#fff4cc');
    const guide=[[-.079,.125],[-.061,.197],[0,.22],[.061,.197],[.079,.125]].map(([z,y])=>new T.Vector3(side*.045,y,z));
    add(new T.TubeGeometry(new T.CatmullRomCurve3(guide),10,.006,4,false),'#684b35');
  }
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
