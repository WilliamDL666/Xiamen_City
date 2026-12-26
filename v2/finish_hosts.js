// 站在柜台留下的两个空位。每次到店只欢迎一次，转身时不滑步。
import {makeToy} from './toy.js?v=1012';
const {sin,cos,min,max}=Math;
const styles=['bun','side','bob','short','long','isle'];
const hair=['#433136','#853e2d','#211f31','#704749','#4a2d29','#3a2a28'];
const soft=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
export function welcomingHosts(q,ix,theme,retail,unit=null){
  const {ctx,s}=q,root=unit?.root||q.root,{chibi}=makeToy(ctx.THREE);
  const fx=unit?cos(root.rotation.y):1,fz=unit?sin(root.rotation.y):0;
  const team=(unit?[-.926,2.221,-4.205]:[2.57,-1.95]).map((x,i)=>{
    const h=(ix+(i===2?4:3*i)+1)%6, z=unit?-2.676:i?-6.472:-6.371;
    const host=chibi({av:1,face:['heart','sculpt','oval','soft'][((ix>>1)+i)%4],
      top:i?ix%2?'polo':'shirt':retail?'blazer':'shirt',bottom:'pants',
      topColor:i?ix%3===2?'#baded0':'#ffe1aa':theme,bottomColor:i?'#282735':'#473034',
      hairStyle:styles[h],hairColor:hair[(h+ix+i)%6],
      glasses:(ix+3*i)%5===2?'gold':undefined,eyes:h%2?'calm':'lash',iris:h%3?'#76402d':'#146b69',
      acc:'watch',jewel:h%2?undefined:'pearl'});
    host.name=s.title+(i?' · 备餐与整理':' · 接待');
    root.add(host);host.position.set(x,unit?.123:.046,z);host.scale.setScalar((i?1.072:1.107)+.024*sin(ix+.2));
    return {host,x,z,i,face:0};
  });
  let greeted=false,elapsed=4;
  q.tick((dt,t)=>{
    const p=ctx.__P;
    const dx0=p.x-s.X-(unit?root.position.x:0),dz0=p.z-s.Z-(unit?root.position.z:0);
    const x=dx0*fx-dz0*fz,z=dx0*fz+dz0*fx;
    if(unit&&(Math.abs(x)>17||Math.abs(z)>18)){greeted=false;elapsed=4;return}
    if(Math.abs(x)<4.72&&z<(unit?3.49:.56)&&z>(unit?-1.74:-5.16)&&!greeted){greeted=true;elapsed=0}
    if(z>(unit?6.72:3.125))greeted=false;
    elapsed+=dt;
    for(const f of team){
      const {host,i}=f, r=host.userData.rig, phase=t+1.637*i+.419*ix;
      host.userData.pose('idle',phase);
      const dx=x-f.x,dz=z-f.z;
      const near=soft((9.3-Math.hypot(dx,dz))*.36)*soft(dz+.2);
      const target=max(-.957,min(.957,Math.atan2(dx,dz)));
      f.face+=(near*target+(1-near)*.166*sin(phase)-f.face)*(1-Math.exp(-dt*6));
      r.spine.rotation.y+=.31*f.face;r.head.rotation.y+=.69*f.face;
      const u=elapsed-i*.26,w=soft(u/.404)*soft((1.85-u)/.62);
      const bow=soft((u-.015)/.32)*soft((.93-u)/.47);
      r.head.rotation.x+=bow*(i?.193:.078)+.049*cos(phase);
      if(i){r.spine.rotation.x+=.126*bow;continue}
      const a=r.arms[1].rotation,e=r.elbows[1].rotation;
      const tilt=sin(u*9.57);
      a.x+=w*(-.226-a.x);a.z+=w*(2.206+.169*tilt-a.z);
      e.x+=w*(-.416-e.x);e.z+=w*(.968+.419*tilt-e.z);
      r.hands[1].rotation.z=w*.281*sin(u*9.57+.72);
    }
  });
  const exit=s.onExit;
  s.onExit=()=>{greeted=false;elapsed=4;exit?.()};
}
