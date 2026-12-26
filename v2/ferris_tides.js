import {fittings,TAU} from './bay_fittings.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
const {sin,cos}=Math;
const snow='#fff8e8',gold='#e89950',ink='#2e435f',aqua='#43f2fd',rose='#ff759e',brass='#ffe497';
const polar=(a,r,z)=>[cos(a)*r,sin(a)*r,z];
// 每只圆舱的脚底和原上客高度对齐。座椅靠两端，乘客向海一面保留一整扇观察窗。
function gondolas(ctx,root,n){
  const T=ctx.THREE,k=fittings(ctx,root,'珠贝球舱'),g=kitchen(T);
  const c='#e75155';
  k.turn(0,0,0,[[0,-3.1,ink],[.9,-3.1,ink],[1.1,-3.04,gold],[1.26,-2.86,c],[1.48,-2.47,c],[1.5,-2.38,snow],[1.48,-2.35,ink]],22,1.12);
  k.tube(0,-3.087,0,1.02,.012,'#cd8852',20,1.15);
  k.turn(0,0,0,[[1.34,-.84,ink],[1.33,-.74,snow],[1.16,-.57,c],[.82,-.43,c],[.47,-.39,gold],[.47,-.31,ink],[0,-.31,ink]],22,1.12);
  k.lit.turn(0,0,0,[[1.45,-2.62,brass],[1.51,-2.49,brass],[1.53,-2.42,snow],[1.52,-2.37,brass]],20,1.12);
  k.lit.turn(0,0,0,[[1.32,-.82,brass],[1.34,-.75,brass]],20,1.12);
  const shells=[[1.47,-2.39],[1.57,-1.86],[1.53,-1.36],[1.34,-.83]];
  g.turn(0,0,0,shells.map(([r,y],i)=>[r,y,['#3474af','#69c4ec','#a8e1fc','#72ace3'][i]]),24,1.12);
  for(let j=0;j<8;j++){
    const a=TAU*(j+.5)/8,p=([r,y])=>[r*cos(a),y,1.12*r*sin(a)];
    for(let i=0;i<3;i++)k.beam(...p(shells[i]),...p(shells[i+1]),.045,snow,5);
  }
  for(const s of [-1,1]){
    k.box(.98*s,-2.87,0,.52,.21,1.63,ink);
    k.box(.98*s,-2.66,0,.57,.13,1.63,'#efad73');
    k.box(1.23*s,-2.59,0,.09,.47,1.55,'#6489a5');
    k.beam(0,-.52,.32*s,0,-.04,.61*s,.11,ink,8);
    k.box(.42*s,-1.91,1.69,.23,.05,.05,gold);
  }
  k.tube(0,-.85,0,.88,.03,'#e9d2b1',16);
  k.lit.tube(0,-.89,0,.4,.08,brass,16);
  const {m,bulbs}=k.done(.82);
  const glass=g.mesh(true);
  Object.assign(glass.material,{transparent:true,opacity:.25,depthWrite:false,side:T.FrontSide});
  return [m,bulbs,glass].map(source=>{
    source.removeFromParent();
    const mesh=new T.InstancedMesh(source.geometry,source.material,n);
    mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);return mesh;
  });
}
function rim(ctx,root,R,N){
  const q=fittings(ctx,root,'潮汐之眼 · 双环桁架'),L=q.lit;
  const sky='#bbdfea';
  for(const s of [-1,1]){
    const z=s*3.05;
    q.ring(q,0,0,z,R,R,.29,snow,128);
    q.ring(q,0,0,z,R-2.8,R-2.8,.19,sky,128);
    q.ring(L,0,0,z+s*.25,R+.24,R+.24,.3,snow,128);
    q.ring(L,0,0,z+s*.17,R-2.81,R-2.81,.205,snow,128);
    for(let i=0;i<N;i++){
      const a=i*TAU/N,h=TAU/N*.5;
      const p=polar(a,R,z),apex=polar(a+h,R-2.8,z);
      q.beam(...p,...apex,.15,snow,7);
      q.beam(...apex,...polar(a+2*h,R,z),.15,snow,7);
      q.beam(...p,...polar(a,R-2.8,z),.088,sky,5);
      q.beam(...p,...polar(a,R,0),.15,ink,7);
      q.beam(...apex,...polar(a+h,R-2.8,0),.13,sky,5);
      q.beam(...polar(a+h*2,3,-s*4.3),...apex,.08,sky,5);
      q.beam(...polar(a-h,3,z),...p,.092,snow,5);
      L.beam(...polar(a-h,4,z+s*.09),...polar(a,R-2.75,z+s*.09),.125,snow,5);
      const end=polar(a,R,z+s*.32);L.oval(...end,.46,.46,.29,snow,7);q.dot(...end,i%2?rose:aqua);
    }
  }
  const {root:rotor,bulbs}=q.done(.55,9);
  const t={value:0},night={value:ctx.U.uNight.value};
  const setNight=on=>{night.value=Number(on);};
  ctx.onTod.push(({night})=>setNight(night||0));
  bulbs.material.onBeforeCompile=sh=>{
    sh.uniforms.bTime=t;sh.uniforms.bNight=night;
    sh.vertexShader='uniform float bTime,bNight;\n'+sh.vertexShader.replace('#include <color_vertex>',
    `#include <color_vertex>
      float ang=atan(position.y,position.x),r=length(position.xy);
      float a=.5+.5*cos(2.*ang+bTime*.54+r*.05);
      vec3 hue=mix(vec3(.01,.72,1.),vec3(1.,.04,.34),smoothstep(.1,.9,a));
      float hot=pow(.5+.5*cos(ang*3.-bTime*1.65-r*.25),9.);
      vec3 led=mix(hue,vec3(1.,.82,.46),hot);
      vColor.rgb=mix(vColor.rgb,led*(r>36.?1.8:1.17+hot),bNight);`);
  };
  return {rotor,t,setNight};
}
export function wheelOfTides(ctx,F){
  const T=ctx.THREE,N=F.n,R=F.R;
  const root=new T.Group();
  root.name='ferris';root.userData.noFarCull=root.userData.noNightOutline=true;
  root.position.set(F.hub.x,F.hub.y,F.hub.z);
  root.rotation.y=Math.atan2(-F.plane[1],F.plane[0]);ctx.scene.add(root);
  const {rotor,t,setNight}=rim(ctx,root,R,N),cabs=gondolas(ctx,root,N);
  const q=fittings(ctx,root,'潮汐之眼 · 双面海星'),L=q.lit;
  for(const s of [-1,1]){
    q.beam(0,0,6.8*s,0,0,8.73*s,4.13,ink,32);
    q.ring(q,0,0,8.7*s,4.08,4.08,.23,gold);
    L.beam(0,0,8.71*s,0,0,8.76*s,3.9,rose,36);
    // 轴端盖和朝海侧的星芒。
    q.ring(L,0,0,8.79*s,4.05,4.05,.17,brass);
    for(let j=0;j<32;j++){
      const a=j*TAU/32,b=(j+1)*TAU/32;
      q.panel([[0,0,8.82*s],polar(a,3.89,8.79*s),polar(b,3.89,8.79*s),[0,0,8.82*s]],'#364777');
      if(j%4===0){
        const r=j%8?2:3.55;
        L.panel([[0,0,8.91*s],polar(a-.56,.93,8.87*s),polar(a,r,8.87*s),polar(a+.56,.93,8.87*s)],j%8?aqua:brass);
        q.dot(...polar(a,r,8.87*s),brass);
      }
    }
    for(const side of [-1,1]){
      const foot=[17*side,-45,s*8.125];
      q.beam(...foot,0,0,s*6.5,1.04,snow,10);
      L.beam(foot[0],-44,s*9.13,0,0,s*7.54,.16,brass,7);
      for(let j=0;j<6;j++){
        const u=j/6,v=u+.015;
        q.beam(17*(1-u)*side,-45*(1-u),s*(8.125-1.625*u),17*(1-v)*side,-45*(1-v),s*(8.125-1.625*v),1.12,gold,9);
      }
    }
  }
  q.done(.67,8);
  const mat=new T.Matrix4(),tmp=new T.Vector3(),speed=TAU/120;
  let ang=0;
  function place(){
    rotor.rotation.z=ang;
    for(let i=0;i<N;i++){
      const a=ang+i*TAU/N;
      mat.makeTranslation(cos(a)*R,sin(a)*R,0);
      for(const im of cabs)im.setMatrixAt(i,mat);
    }
    for(const im of cabs)im.instanceMatrix.needsUpdate=true;
  }
  function cabinPos(i){
    const a=ang+i*TAU/N;
    root.localToWorld(tmp.set(cos(a)*R,sin(a)*R-3.1,0));
    return {x:tmp.x,y:tmp.y,z:tmp.z};
  }
  function update(dt){
    const d=Math.min(dt||0,.1);ang=(ang+d*speed)%TAU;t.value+=d;
    if(root.position.distanceToSquared(ctx.camera.position)<2500*2500)place();
  }
  place();ctx.onFrame.push(update);
  return ctx.ferris={update,setNight,cabinPos,n:N,angle:()=>ang,root};
}
