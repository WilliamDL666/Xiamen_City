// 近岸观察。所有滩共用鸟身、左右翼、鹭颈、脚、蟹和影子的实例缓冲。
// 参考黄厝海滨清晨和厦门潮间带资料，不照搬游客照片。
// https://xm.fjsen.com/wap/2023-08/29/content_31396259_2.htm?page=pad
// https://fj.people.com.cn/n2/2020/0805/c181466-34206454.html
import {beachLife} from './beach_life.js?v=1012';
import {masonry} from './coast_batch.js?v=1012';
import {shores,coastPoint,flight,sandLevel} from './tide_plan.js?v=1012';

const {sin,cos,PI}=Math;
function coastRig(ctx,root){
  const T=ctx.THREE,holder=new T.Group(),batches=[],max=68;
  const object=new T.Object3D(),M=new T.Matrix4();
  function part(name,build){
    const q=masonry(ctx,holder,name);
    build(q);
    const m=q.finish({receive:false});
    const o=new T.InstancedMesh(m.geometry,m.material,max);
    o.name='海滩 · '+name;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;
    o.count=0;root.add(o);batches.push(o);
    return (x,y,z,ry,rz,rx,scale,sy=scale,sz=scale)=>{
      if(o.count>=max)return;
      object.position.set(x,y,z);
      object.rotation.set(rx,ry,rz,'YZX');
      object.scale.set(scale,sy,sz);object.updateMatrix();
      o.setMatrixAt(o.count++,M.multiplyMatrices(origin,object.matrix));
    };
  }
  const white='#f7f6e9',off='#d3dfdf',cream='#fffdf8',ink='#152730';
  const body=part('小白鹭',({orb,beam})=>{
    orb(0,0,0,.272,.136,.124,white,.24,1);
    orb(.145,.024,0,.129,.129,.12,cream,.21,1);
    for(let i=-2;i<=2;i++){
      const z=i*.038;
      orb(-.245,-.002,z,.149,.055,.044,i%2?off:white,.24,0,-z*2.3,0,.125);
      beam([-.29,.031,z],[-.438+Math.abs(z)*.8,-.046,z*1.23],.016,white,.21,.044);
    }
  });
  const head=part('觅食',({orb,beam})=>{
    const joints=[[0,0,0,.057], [.072,.087,0,.049],[.071,.142,0,.045],[.014,.213,0,.041],[-.008,.251,0,.038],
      [.017,.298,0,.036],[.093,.345,0,.044]];
    for(let i=0;i<joints.length;i++){
      const p=joints[i],r=p[3];orb(p[0],p[1],0,r,r*1.2,r,white,.248,0);
      if(i)beam(p,joints[i-1],r*1.59,white,.273);
    }
    orb(.132,.356,0,.089,.067,.055,cream,.249,1);
    for(const s of [-1,1]){
      orb(.165,.366,s*.047,.017,.019,.011,'#ffc139',.21,1);
      orb(.168,.366,s*.057,.01,.011,.005,ink,.19,1);
      beam([.085,.389,.011*s],[-.061,.322,.03*s],.009,off,.28);
    }
    beam([.193,.35,0],[.33,.335,0],.028,ink,.28,.032);
    beam([.32,.335,0],[.406,.321,0],.011,ink,.17,.015);
    beam([.207,.328,0],[.385,.321,0],.009,'#bf893c',.35);
  });
  const legs=part('黄趾细足',({beam})=>{
    for(const s of [-1,1]){
      const A=[s*.026,-.064,s*.054],B=[s*.024-.046,-.257,s*.052],C=[s*.081,-.467,s*.054];
      beam(A,B,.023,ink,.14);beam(B,C,.018,ink,.114);
      for(const k of [-1,0,1])beam(C,[C[0]+.091,C[1]-.011,C[2]+k*.043],.011,'#d69d35',.32);
    }
  });
  const wing=[-1,1].map(s=>part('飞羽',({orb,face})=>{
    orb(-.027,0,s*.113,.237,.081,.145,white,.26,1);
    const tip=(x,z,h=0)=>[x,h,s*z];
    face([tip(.097,.03),tip(.185,.247,.029),tip(.143,.434,.007),tip(-.064,.571,-.026),tip(-.236,.29),tip(-.174,.056)],white,.245);
    for(let j=0;j<9;j++){
      const z=.26+.037*j,w=.113+.045*cos(j*.66);
      orb(-.04+.101*sin(.12*j),.016-j*.006,s*z,w+.065,.025,.069,j%2?white:off,.26,0,s*(.22+j*.104));
    }
  }));
  const crab=part('沙蟹',({orb,beam})=>{
    const coral='#dd682e',shell='#f58843',ivory='#ffe4a0';
    orb(0,.066,0,.119,.059,.082,shell,.275,1);
    orb(0,.043,0,.108,.036,.081,ivory,.23);
    for(const s of [-1,1]){
      for(let i=-1;i<2;i++){
        const z=i*.043,B=[s*(.156-.012*i),.087,z*1.6];
        beam([s*.076,.059,z],B,.018,coral,.17);
        beam(B,[s*.183,.009,z*2.09],.013,shell,.23);
      }
      beam([s*.095,.075,.052],[s*.131,.101,.12],.024,coral,.25);
      orb(s*.132,.114,.118,.046,.041,.04,coral,.23,0);
      orb(s*.109,.143,.141,.031,.017,.018,ivory,.33);
      beam([s*.047,.079,.058],[s*.054,.144,.077],.016,ivory,.18);
      orb(s*.054,.145,.077,.015,.021,.014,ink,.15,1);
    }
  });
  const shadow=part('细沙上的影子',({orb})=>orb(0,0,0,1,.004,1,'#805f4a',.2,0));
  const origin=new T.Matrix4();
  return {body,head,legs,wing,crab,shadow,at(x,y,z,a){origin.makeRotationY(a);origin.setPosition(x,y,z);},
    begin(){for(const o of batches)o.count=0;},
    end(){for(const o of batches){o.visible=o.count>0;if(o.visible)o.instanceMatrix.needsUpdate=true;}}
  };
}

function populate(ctx,root,shore){
  const site=shore.site,id=shore.id,[name,X,Z,a]=site;
  const world=(u,v)=>coastPoint(site,u,v),level=(u,v)=>sandLevel(ctx.ground,...world(u,v));
  const origin=new ctx.THREE.Group();origin.position.set(X,0,Z);origin.rotation.y=a;root.add(origin);
  const bank=masonry(ctx,origin,name+' · 贝壳与潮沟'),sides=id%2?-1:1;
  let seed=(id+11)*56779;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const warm=['#ffe6bd','#faf2db','#e3b782','#da9469','#fff5d2'];
  // 每滩留下主开放区，礁石留在浅海，避开椰风寨码头的航线。
  const rough=id===3||id===9||id===10||id===1;
  const rock=['#86705d','#8a7867','#9b816a','#6e7477','#ded0af'];
  for(let i=0;i<(rough?31:10);i++){
    const u=sides*((rough?5:13)+rand()**1.8*(rough?24:11)),v=2+rand()*(rough?9:4);
    const [x,z]=world(u,v);
    if(ctx.ground(x,z)>-.05)continue;
    const r=(rough?2.35:1.14)*(.24+rand()**1.5),c=rock[Math.floor(rand()*4)];
    const h=r*(.42+rand()*.4),yaw=rand()*PI;
    bank.orb(u,-.08,v,1.122*r,h,r*.82,c,'#283448',i%4?0:1,yaw,.28,.2);
    bank.orb(u-.18*r,-.09,v+.2*r,.91*r,h*.68,.975*r,'#464840','#143247',0,yaw);
    if(i%2===0)bank.orb(u+.38*r,.15*h,v+.15*r,.53*r,h*.74,.44*r,rock[2],.22,0,yaw,.18,-.17);
  }
  const here=(u,v)=>{
    let h=level(u,v);
    for(let j=0;j<14&&h<.69;j++){v-=.75;h=level(u,v);}
    return {u,v,h};
  };
  for(let i=0;i<202;i++){
    const u=rand()*59-29.5,v=-7.9-2.8*sin(u*.219)-Math.pow(rand(),2)*9,h=level(u,v);
    if(h<.44||h>1.7)continue;
    const r=.023+rand()**2*.082,c=warm[i%5];
    bank.orb(u,h+.009,v,r,.33*r,.67*r,i%4?c:'#b69a76',.19,0,rand()*5);
    if(i%4===0)bank.orb(u+.22*r,h+.028,v,.71*r,.28*r,.44*r,'#fff6e3',.19);
  }
  for(let j=0;j<4;j++){
    const p=here([-4.2,-.7,3.35,8.6][j]+rand(),-4-rand()*3.1);
    if(p.h>1.62)continue;
    shore.birds.push({...p,phase:rand()*6,sgn:(j%2?1:-1)*sides,scale:.9+rand()*.27,delay:0,elapsed:-1,
      period:6+rand()*2,span:.77+rand()*.477,start:rand()*9+j*4,land:0});
    // 足迹朝海侧渐稀。
    for(let n=1;n<10;n++){
      const x=p.u+.21*n,z=p.v-.14*n+.089*(n%2),h=level(x,z);
      if(h<.6)continue;
      for(const theta of [-.5,0,.5]){
        const d=theta+.36;
        bank.beam([x,h+.008,z],[x-.083*cos(d),h+.008,z+.083*sin(d)],.011,'#a48454',.2,.006);
      }
    }
  }
  for(let i=0;i<9;i++){
    const p=here(i?rand()*32-16:3.2,i?-6-rand()*8.5:-11);
    if(p.h>1.7)continue;
    const right=level(p.u+.97,p.v),left=level(p.u-.97,p.v);
    if(Math.abs(right-p.h)>.14||Math.abs(left-p.h)>.14)continue;
    shore.crabs.push({...p,left,right,phase:rand()*6.28,s:rand()*.38+.78,alert:0});
    bank.orb(p.u,p.h+.004,p.v,.093,.013,.073,'#594430',.3);
    for(let k=0;k<12;k++){
      const a=k*2.4,r=.125+k*.019;
      bank.orb(p.u+r*cos(a),p.h+.017,p.v+r*sin(a),.034,.027,.029,'#ad8b59',.32);
    }
  }
  bank.finish({receive:false});
  shore.origin=origin;
}

export function shoreline(ctx){
  const root=new ctx.THREE.Group();
  root.name='潮间带';root.userData.noFarCull=true;ctx.scene.add(root);
  const idle={birds:0,crabs:0,flying:0,active:0};
  const sites=shores.map((site,id)=>({site,id,birds:[],crabs:[],origin:null,visited:0,visible:false}));
  let rig,time=0,timer=0,near=[];
  ctx.intertidal={sites,state:idle};
  const beach=beachLife(ctx,root);
  (ctx.onFrame||=[]).push(dt=>{
    const camera=ctx.camera.position;
    time+=Math.min(dt,.125);timer-=dt;
    if(timer<=0){
      timer=.24;near=[];
      for(const s of sites){
        const [,X,Z]=s.site,d2=(camera.x-X)**2+camera.y**2+(camera.z-Z)**2;
        if(!s.origin&&d2<284**2)populate(ctx,root,s);
        if(s.origin){
          s.origin.visible=d2<242**2;
          if(d2<123**2)near.push(s);
        }
      }
      if(near.length&&!rig)rig=coastRig(ctx,root);
    }
    if(!rig)return;
    rig.begin();beach.begin();
    idle.birds=idle.crabs=idle.flying=0;idle.active=near.length;
    if(!near.length){rig.end();beach.end();return;}
    const p=ctx.getMode?.()==='walk'&&ctx.__P?ctx.__P:camera,rain=ctx.weather?.rawParams?.()?.rain||0,night=ctx.U.uNight.value;
    for(const shore of near){
      const [,X,Z,a]=shore.site,s=sin(a),c=cos(a);
      beach.render(shore,p,time);
      const ux=(p.x-X)*c-(p.z-Z)*s,vz=(p.x-X)*s+(p.z-Z)*c;
      const fade=Math.max(0,Math.min(1,(117-Math.hypot(camera.x-X,camera.z-Z,camera.y))*.05));
      const calm=Math.max(0,Math.min(1,(.963-night)*4.6,(.87-rain)*3.7));
      if(shore.visible===false){shore.weight=calm;shore.visible=true;}
      shore.weight+=(calm-shore.weight)*Math.min(1,dt*.83);
      const birds=shore.weight*fade;
      if(birds>.014)for(const b of shore.birds){
        const now=time+b.phase,dist=Math.hypot(ux-b.u,vz-b.v),size=b.scale*birds;
        if(b.elapsed<0&&time>b.land&&(dist<5.3||time>b.start+22)&&Math.abs(p.y-b.h)<11){
          b.elapsed=0;b.delay=.063*b.phase;b.land=time+11.4;
        }
        let x=b.u,z=b.v,y=b.h+.473*size,yaw=b.sgn===1?0:PI,air=0;
        if(b.elapsed>=0){
          b.elapsed+=dt;
          if(b.elapsed>b.delay){
            const t=(b.elapsed-b.delay)/b.period,pass=flight(t,b.sgn,b.span);
            if(t>=1){b.elapsed=-1;b.start=time+5*b.phase;}
            else{x+=pass.x;z+=pass.z;y+=pass.y;yaw=pass.yaw;air=pass.fold;idle.flying++;}
          }
        }
        const [wx,wz]=coastPoint(shore.site,x,z);
        rig.at(wx,y,wz,a+yaw);
        const peck=Math.pow(Math.max(0,sin(now*1.88)),7)*(1-air),breathe=.016*sin(now*2.31);
        rig.body(0,0,0,0,-peck*.24+breathe,0,size);
        rig.head(.139*size,(.071-.128*peck)*size,0,.17*sin(now*1.62)*(1-air),-.18-1.149*peck-.467*air+breathe,0,size);
        rig.legs(0,0,0,0,-air*1.29,0,size);
        const sweep=air*(.14-.94*cos(now*11.69)*(.5+.5*sin(now*2.48)));
        for(let j=0;j<2;j++)rig.wing[j](-.059*size,.056*size,(j?1:-1)*.084*size,0,0,(j?-1:1)*sweep,size,size,(.167+.863*air)*size);
        if(air<.1)rig.shadow(0,-.473*size+.016,0,0,0,0,.276*size,1,.125*size);
        idle.birds++;
      }
      if(Math.hypot(camera.x-X,camera.z-Z)<56)for(const b of shore.crabs){
        const dist=Math.hypot(ux-b.u,vz-b.v);
        const hide=dist<.64||b.release>time||rain>.69||night>.72||ctx.swash.value>b.h+.064;
        b.alert+=((hide?1:0)-b.alert)*Math.min(1,dt*(hide?6.1:1.77));
        const t=time*1.94+b.phase,u=(1-b.alert)*(dist<2.75?.86*Math.tanh((b.u-ux)*2)+.08*sin(t*6):sin(t)*Math.max(.05,cos(t*.51))*.9);
        const y=b.h+(u>0?b.right-b.h:b.left-b.h)*Math.abs(u);
        if(b.alert>.982)continue;
        const [x,z]=coastPoint(shore.site,b.u+u,b.v);
        rig.at(x,y,z,a);
        beach.look(p,{x,y,z,time,kind:3,crab:b});
        rig.crab(0,.008-.148*b.alert,0,b.phase,.068*sin(t*11),0,b.s*(1-b.alert));
        idle.crabs++;
      }
    }
    rig.end();beach.end();
  });
}
