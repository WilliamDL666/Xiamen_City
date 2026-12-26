// 海上世界和鼓浪屿号共用的小批次。模型顶点色保留层次，夜景只切换材质，不建立动态点光源。
import {fitout} from './arcade_kit.js?v=1012';
export const classicBay=typeof location!=='undefined' && new URLSearchParams(location.search).has('oldbay');
export const TAU=Math.PI*2;
export function fittings(ctx,parent,name){
  const T=ctx.THREE, q=fitout(T,parent,name), lit=fitout(T,q.root,'灯饰'), points=[], hues=[];
  const dot=(x,y,z,col)=>{points.push(x,y,z);new T.Color(col).toArray(hues,hues.length)};
  const {sin,cos}=Math;
  function ring(k,x,y,z,a,b,r,col,n=48){
    const p=j=>[x+a*cos(TAU*j/n),y+b*sin(TAU*j/n),z];
    for(let j=0;j<n;j++)k.beam(...p(j),...p(j+1),r,col,5);
  }
  function done(strength=.46,halo=1.1){
    const m=q.flush().children[1], bulbs=lit.flush().children[0];
    const tint=new T.Color('#9cb3e0').multiplyScalar(strength);
    const day=new T.Color(1,1,1),dusk=new T.Color('#ffe4c9'),light=new T.Color(1.22,1.21,1.15);
    let glow;
    if(points.length){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(hues,3));
      const mat=new T.PointsMaterial({vertexColors:true,size:halo,depthWrite:false,transparent:true,
        blending:T.AdditiveBlending,toneMapped:false});
      mat.userData.noToy=true;
      mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
        'float d=length(gl_PointCoord-.5)*2.; diffuseColor.a*=pow(max(0.,1.-d),2.5);\n#include <opaque_fragment>')};
      glow=new T.Points(geo,mat);glow.renderOrder=4;glow.frustumCulled=false;q.root.add(glow);
    }
    function fade({night=0}){
      m.material.color.copy(day).lerp(tint,night);
      bulbs.material.color.copy(dusk).lerp(light,night);
      if(glow){glow.visible=night>.08;glow.material.opacity=.9*night;}
    }
    fade({night:ctx.U?.uNight.value||0});
    ctx.onTod.push(fade);
    return {m,bulbs,root:q.root};
  }
  q.root.userData.noNightOutline=true;
  return {...q,lit,dot,ring,done};
}
