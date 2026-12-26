// 东渡北侧 · 以登船长廊实测长边为轴，西侧为泊位。廊桥延伸到航站楼，靠船的两段可收回。
// 白色结构、玻璃桁架、靠船侧橡胶风琴罩参考 docs/外包/邮轮中心实景/11。
import {fitout} from './arcade_kit.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
export function quayside(ctx,C,outline){
  if(!outline?.length)return;
  const T=ctx.THREE,pi=Math.PI;
  const [a,b,c,d]=outline,mid=([u,v],[x,z])=>[(u+x)*.5,(v+z)*.5];
  const [x0,z0]=mid(a,d),end=mid(b,c);
  const angle=Math.atan2(z0-end[1],end[0]-x0),cs=Math.cos(angle),sn=Math.sin(angle);
  const w=(x,z)=>[x0+x*cs+z*sn,z0-x*sn+z*cs];
  const local=(x,z)=>[(x-x0)*cs-(z-z0)*sn,(x-x0)*sn+(z-z0)*cs];
  const root=new T.Group();root.position.set(x0,C.g,z0);root.rotation.y=angle;ctx.scene.add(root);
  root.name='东渡 · 海景廊桥与泊位';
  const hall=fitout(T,root,'滨海廊道'),port=fitout(T,root,'码头前沿'),lights=kitchen(T),glass=kitchen(T);
  const B=hall.box,D=port.box,beam=hall.beam,H=9.9,deck=C.g+H;
  const porcelain='#f1f4f0',rim='#c2d3de',iron='#718a9e',blue='#0a5276',ink='#183545',amber='#fac052',wood='#ba845f';
  const stop=(x,z,u,v,h)=>{
    const p=[[x-u/2,z-v/2],[x+u/2,z-v/2],[x+u/2,z+v/2],[x-u/2,z+v/2]].map(a=>w(...a));
    const X=p.map(q=>q[0]),Z=p.map(q=>q[1]);
    ctx.colliders.push({p,bb:[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)],y0:C.g-.5,y1:C.g+h});
  };
  const inPort=(x,z)=>{
    if(x< -2110||x> -1990||z< -5140||z> -4770)return false;
    const [i,j]=local(x,z);return i> -9&&i<287&&j> -12&&j<35;
  };
  const oldTree=ctx.noTree,oldProp=ctx.noProp;
  ctx.noTree=(x,z,r)=>inPort(x,z)||oldTree?.(x,z,r);
  ctx.noProp=(x,z)=>inPort(x,z)||oldProp?.(x,z);
  // 码头重载铺装、靠船护舷和作业分界，岸上保留消防通道。
  B(138,-.64,10,296,.72,46,'#b2bbc0');
  B(138,-2.52,32.72,296,2.65,1.12,'#707d84');
  B(138,.09,31.65,296,.12,1.2,'#e4d8c6');
  B(138,.08,16.7,296,.014,10.8,'#667984');
  for(const z of [11.72,21.77,29.82])B(138,.096,z,296,.014,.13,z>25?amber:porcelain);
  for(let i=-8;i<284;i+=6){
    D(i,.096,16.7,2.86,.009,.118,porcelain);
    D(i,.081,5,.035,.007,12,'#8e999e');
    D(i,.081,26,.035,.007,7,'#93a4af');
    for(let j=0;j<4;j++)D(i+1.5*j,.214,31.9,1.44,.016,.64,j%2?amber:ink);
    if(i%12!==4)continue;
    B(i,-1.95,33.57,2.35,2.12,.93,'#293945');
    for(const side of [-1,1]){
      D(i+.71*side,-1.84,34.07,.2,1.76,.12,'#152a37');
      port.tube(i+side*.25,.1,30.76,.14,.52,amber,9);
    }
    D(i,.59,30.76,1.1,.16,.46,amber);
    D(i,.08,30.76,1.25,.12,.69,ink);
    stop(i,30.76,1.06,.6,.72);
  }
  for(let i=2;i<277;i+=24){
    port.tube(i,.09,10.6,.1,7.72,iron,8);
    D(i,7.6,11.1,.16,.13,1.19,ink);lights.box(i,7.53,11.36,.3,.12,.81,'#fff2c0');
    D(i,.08,10.6,.54,.73,.54,amber);stop(i,10.6,.53,.53,7.6);
    for(let j=0;j<3;j++)D(i,.17+.23*j,10.6,.56,.082,.56,ink);
  }
  // 廊道为可走的高架空间，两侧通高玻璃、双层扶手、分格吊顶。
  B(138,H-.69,0,280,.69,12,porcelain);
  B(138,H+4.36,0,280,.52,12.5,porcelain);
  B(138,H+4.89,0,278,.05,11.8,rim);
  for(let i=-2;i<=278;i+=4){
    if(i<278)D(i+2,H+4.33,0,.043,.05,11.86,iron);
    if((i+2)%12===0)B(i,H-.9,0,1.03,.22,11.5,rim);
    for(const side of [-1,1]){
      const z=5.83*side;
      B(i,H,z,.13,4.36,.18,iron);
      if((i+2)%12===0){
        hall.tube(i,0,side*4.3,.51,H-.64,rim,12);
        hall.tube(i,H-1.33,side*4.3,.77,.47,porcelain,12);
        hall.tube(i,0,side*4.3,.69,.85,iron,12);stop(i,side*4.3,1.1,1.1,H-.66);
      }
      if(i>=278)continue;
      if(side>0||i<258){
        glass.box(i+2,H+.16,z,3.94,4.17,.028,'#59b2cd');
        if((i+2)%8===0)beam(i,H+.27,z,i+4,H+4.24,z,.079,rim);
        else beam(i,H+4.24,z,i+4,H+.27,z,.079,rim);
      }
      if((i+2)%8===0)lights.box(i+1.93,H+4.29,side*3.35,3.56,.045,.26,'#fff2bf');
    }
  }
  for(const n of [-1,1]){
    B(138,H+.02,n*5.75,280,.19,.18,iron);
    for(const h of [.53,1.09,3.89])B(138,H+h,n*5.7,280,.07,.083,h===1.09?porcelain:iron);
    B(138,H+.009,n*2.34,280,.019,.086,blue);
    lights.box(138,H+4.47,n*6.26,280,.088,.04,'#ffe9b4');
  }
  B(-2,H,0,.16,4.36,11.76,blue);hall.sign(-1.86,H+1.4,0,4.13,.8,'海 上 厦 门',blue,porcelain,pi/2,'XIAMEN   ·   CRUISE PORT');
  // 封闭转角搭至北端幕墙。实地长廊与游戏楼体轮廓间原来有约 30 米断缝。
  B(269,H-.69,-16,13,.69,20,porcelain);B(269,H+4.36,-16,13,.52,20,porcelain);
  B(278,H,0,.3,4.38,11.7,rim);
  for(const u of [262.68,275.33]){
    glass.box(u,H,-16,.03,4.24,20,'#4489ab');
    for(let j=-6;j> -26;j-=2)B(u,H,j,.16,4.36,.14,iron);
  }
  for(const n of [-1,1]){B(269+4*n,.02,-9,.95,H-.71,.95,iron);stop(269+4*n,-9,.95,.95,H);}
  // 观景电梯不绕过购票/安检，能直接走完整段廊道看靠港的邮轮。
  const X=233;
  B(X,.08,7.33,6,H+4.6,3.26,iron);B(X,.09,9.01,5.42,H+4.26,.14,blue);
  stop(X,7.33,6,3.26,H+4.67);
  for(const f of [.1,H]){
    const z=f===H?5.49:9.12,face=f===H?pi:0;
    for(const n of [-1,1]){
      B(X+.66*n,f,z,1.29,2.81,.15,rim);
      B(X+.66*n,f+1.4,z+.1*(f===H?-1:1),1.11,.14,.06,amber);
    }
    hall.sign(X,f+2.93,z+(f===H?-.2:.2),5.48,.93,f===H?'返回码头':'海景廊桥 · 观景电梯',blue,porcelain,face,'PANORAMIC WALK');
  }
  const lift=(x,z,h,desY,toZ,heading,text)=>{
    const [wx,wz]=w(x,z);
    ctx.grounds?.gate(wx,wz,text,()=>{const [u,v]=w(X,toZ);ctx.grounds.place(u,desY,v,heading);},2.48,h);
  };
  lift(X,10.93,C.g,deck,3.81,angle-pi/2,'乘观景电梯 · 海景廊桥');
  lift(X,3.91,deck,C.g+.1,11.03,angle,'下到码头');
  ctx.surfaces.push((x,z,h)=>{
    if(!inPort(x,z))return null;
    const [i,j]=local(x,z);
    if(i> -2&&i<278&&Math.abs(j)<6&&h>deck-1)return deck;
    return i>=-10&&i<286&&j> -13&&j<32?C.g+.1:null;
  });
  ctx.blockers.push((x,z,h)=>{
    if(h<deck-.46||h>deck+4.55||!inPort(x,z))return false;
    const [i,j]=local(x,z);return i< -1.55||i>277.52||Math.abs(j)>5.31;
  });
  // 登船伸缩桥按实际舷梯标高接合，移动邮轮离港时只留下固定侧塔。
  const arms=new T.Group();root.add(arms);
  if(C.ship)for(const [k,u] of [-104,25].entries()){
    const f=C.ship.face,cs=Math.cos(f),sn=Math.sin(f);
    const [x,z]=local(C.ship.c[0]+u*cs-14.6*sn,C.ship.c[1]-u*sn-14.6*cs);
    const length=z-5.8,run=fitout(T,arms,'伸缩登船桥 '+(k+1)),b=run.box;
    const g=kitchen(T),rise=14.08-deck;
    run.root.position.set(x,H,5.8);run.root.rotation.x=-Math.atan2(rise,length);
    const L=Math.hypot(length,rise);
    b(0,-.35,L*.5,4.72,.37,L,iron);b(0,3.26,L*.5,4.83,.24,L,porcelain);
    for(const s of [-1,1]){
      g.box(s*2.15,.06,L*.5,.055,3.2,L,'#6db5c5');
      for(let i=0;i<3;i++)b(s*2.22,[.15,.96,3.12][i],L*.5,.11,.105,L,porcelain);
      const N=Math.ceil(L/3);
      for(let j=0;j<N;j++){
        const l=j*L/N;
        b(s*2.23,0,l,.18,3.29,.13,rim);
        run.beam(s*2.23,j%2?.2:3,l,s*2.23,j%2?3:.2,l+L/N,.076,rim);
      }
    }
    for(let j=0;j<8;j++)b(0,-.1,L-j*.16,4.72,3.53,.114,j%2?iron:ink);
    run.flush();glaze(g,run.root);
    for(const s of [-1,1]){
      B(x+3.16*s,0,7.26,.48,H+5.24,.58,iron);stop(x+3.16*s,7.26,.5,.6,H+5.21);
      B(x+3.16*s,0,7.26,.91,.96,1.24,blue);
      beam(x+3.16*s,H+5,7.26,x+2.33*s,H+3.31,12,.12,iron);
    }
    B(x,H+4.92,7.26,6.87,.54,.59,iron);
    hall.sign(x,H+2.61,5.4,4.04,.74,'登船桥  0'+(k+1),blue,porcelain,pi);
  }
  function glaze(batch,group){
    const m=batch.mesh(true);m.material.transparent=true;m.material.opacity=.29;
    m.material.depthWrite=false;m.material.forceSinglePass=true;group.add(m);
  }
  hall.flush();port.flush();glaze(glass,root);root.add(lights.mesh(true));
  const home=C.ship?.c.slice();
  ctx.onFrame.push(()=>{
    const p=ctx.camera.position,d=(p.x+2045)**2+(p.z+4960)**2+p.y*p.y;
    root.visible=d<1550**2;if(!root.visible)return;
    port.root.visible=d<465**2;
    arms.visible=!!home&&Math.hypot(home[0]-C.ship.c[0],home[1]-C.ship.c[1])<.35;
    const n=ctx.U.uNight.value;
    for(const m of [hall,port])m.root.children[0].material.color.setRGB(1-.64*n,1-.56*n,1-.38*n);
  });
  C.promenade={w,deck,lift:w(X,10.93),local,arms};
}
